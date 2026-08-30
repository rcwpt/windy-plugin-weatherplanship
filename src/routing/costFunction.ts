import type { OptimizationMode, OptimizationWeights } from '../types/routing';
import type { WeatherSample } from '../types/weather';
import type { VesselProfile, SpeedAnalysisResult } from '../types/vessel';
import type { TropicalCyclone } from '../types/hazards';
import { calculateSpeedEffect } from '../vessel/speedModel';
import { calculateDistanceNm } from '../utils/geo';

export const DEFAULT_OPTIMIZATION_WEIGHTS: Record<OptimizationMode, OptimizationWeights> = {
    FASTEST: {
        etaWeight: 90,
        waveSafetyWeight: 35,
        windWeight: 30,
        currentWeight: 75,
        cycloneSafetyWeight: 100,
        distanceWeight: 10
    },
    WEATHER_SAFER: {
        etaWeight: 40,
        waveSafetyWeight: 95,
        windWeight: 80,
        currentWeight: 30,
        cycloneSafetyWeight: 100,
        distanceWeight: 20
    },
    FUEL_EFFICIENCY: {
        etaWeight: 60,
        waveSafetyWeight: 60,
        windWeight: 65,
        currentWeight: 85,
        cycloneSafetyWeight: 95,
        distanceWeight: 45
    },
    BALANCED: {
        etaWeight: 70,
        waveSafetyWeight: 70,
        windWeight: 50,
        currentWeight: 60,
        cycloneSafetyWeight: 100,
        distanceWeight: 30
    }
};

export interface EdgeCostResult {
    totalCost: number;
    travelDurationHours: number;
    speedResult: SpeedAnalysisResult;
    weatherPenaltyScore: number;
    cyclonePenaltyScore: number;
}

export function evaluateEdgeCost(
    p1: { lat: number; lon: number },
    p2: { lat: number; lon: number },
    bearingDeg: number,
    weather: WeatherSample,
    profile: VesselProfile,
    weights: OptimizationWeights,
    cyclones: TropicalCyclone[] = []
): EdgeCostResult {
    const distNm = calculateDistanceNm(p1, p2);
    const speedResult = calculateSpeedEffect(bearingDeg, weather, profile);

    const estimatedSog = Math.max(1.5, speedResult.estimatedSogKnots);
    const travelDurationHours = distNm / estimatedSog;

    // 1. Time Cost Component
    const timeCost = travelDurationHours * (weights.etaWeight / 50);

    // 2. Wave Penalty Component (Non-linear surge above safe limits)
    let wavePenalty = 0;
    const maxSafeWave = profile.maxSafeWaveHeightM;
    if (weather.waveHeightM > 2.5) {
        const excess = weather.waveHeightM - 2.5;
        wavePenalty = Math.pow(excess, 2.0) * (weights.waveSafetyWeight / 30);
    }
    if (weather.waveHeightM > maxSafeWave) {
        wavePenalty += (weather.waveHeightM - maxSafeWave) * 20.0 * (weights.waveSafetyWeight / 30);
    }

    // 3. Wind Penalty Component
    let windPenalty = 0;
    if (weather.windSpeedKnots > 25) {
        windPenalty = ((weather.windSpeedKnots - 25) / 10) * (weights.windWeight / 40);
    }

    // 4. Current Component (Discount cost for assisting currents, penalize for opposing)
    let currentCostModifier = 0;
    if (speedResult.currentAlongTrackKnots !== 0) {
        currentCostModifier = -speedResult.currentAlongTrackKnots * 0.5 * (weights.currentWeight / 50);
    }

    // 5. Cyclone Proximity Penalty (Very steep exponential barrier inside danger radius)
    let cyclonePenalty = 0;
    for (const storm of cyclones) {
        const d1 = calculateDistanceNm(p1, storm.currentPosition);
        const d2 = calculateDistanceNm(p2, storm.currentPosition);
        const minD = Math.min(d1, d2);

        if (minD < storm.dangerRadiusNm * 1.5) {
            const penetration = Math.max(0, storm.dangerRadiusNm * 1.5 - minD);
            cyclonePenalty += Math.pow(penetration / 10, 2.5) * (weights.cycloneSafetyWeight / 20);
        }
    }

    // 6. Distance Cost Component
    const distanceCost = (distNm / profile.designSpeedKnots) * (weights.distanceWeight / 100);

    const totalCost = Math.max(0.1, timeCost + wavePenalty + windPenalty + currentCostModifier + cyclonePenalty + distanceCost);

    return {
        totalCost: Number(totalCost.toFixed(4)),
        travelDurationHours: Number(travelDurationHours.toFixed(4)),
        speedResult,
        weatherPenaltyScore: Number((wavePenalty + windPenalty).toFixed(2)),
        cyclonePenaltyScore: Number(cyclonePenalty.toFixed(2))
    };
}
