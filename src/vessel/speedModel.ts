import type { VesselProfile, SpeedAnalysisResult } from '../types/vessel';
import type { WeatherSample } from '../types/weather';
import { resolveCurrentComponents, calculateRelativeAngleDeg, classifyWindAspect, classifySeaAspect, classifyCurrentAspect } from '../utils/vectors';
import { clamp } from '../utils/validation';

export const DEFAULT_VESSEL_PROFILE: VesselProfile = {
    type: 'GENERIC_COMMERCIAL',
    designSpeedKnots: 13.5,
    lengthOverallM: 220,
    beamM: 32.2,
    draftM: 11.5,
    deadweightTons: 50000,
    blockCoefficient: 0.78,
    transverseWindageAreaM2: 650,
    lateralWindageAreaM2: 2400,
    maxSafeWaveHeightM: 6.0,
    maxSafeWindKnots: 45.0
};

/**
 * Evaluates the empirical hydrodynamic weather loss and ocean current effect on vessel speed.
 * 
 * Based on recognized commercial vessel performance approximations (adapted Kwon formulation):
 * - Speed Through Water (STW) = Design Speed - Wind Loss - Wave Loss - Swell Loss
 * - Estimated Speed Over Ground (SOG) = STW + Longitudinal Current Component
 * 
 * All outputs are explicitly marked as empirical estimates.
 */
export function calculateSpeedEffect(
    vesselCourseDeg: number,
    weather: WeatherSample,
    profile: VesselProfile = DEFAULT_VESSEL_PROFILE,
    overrideDesignSpeed?: number
): SpeedAnalysisResult {
    const rawSpeed = overrideDesignSpeed !== undefined && overrideDesignSpeed > 0 ? overrideDesignSpeed : profile.designSpeedKnots;
    const designSpeed = Math.max(2.0, Math.min(40.0, Number(rawSpeed)));
    
    // 1. Current Effect (Vector resolution)
    const current = resolveCurrentComponents(
        vesselCourseDeg,
        weather.currentSpeedKnots,
        weather.currentDirectionDeg
    );

    // 2. Relative Wind Analysis
    const relWindAngle = calculateRelativeAngleDeg(vesselCourseDeg, weather.windDirectionDeg);
    const windAspect = classifyWindAspect(relWindAngle);

    // Wind Penalty Calculation:
    // Uses empirical speed loss percentage based on true wind speed, angle, and vessel loading
    const windSpeedRatio = Math.max(0, weather.windSpeedKnots - 10) / 10;
    const windAngleFactor = (1 + Math.cos(relWindAngle * Math.PI / 180)) / 2; // 1.0 for headwind, 0.0 for tailwind
    const baseWindLossPercent = 0.025 * Math.pow(windSpeedRatio, 1.6) * windAngleFactor;
    
    // Slight wind assistance on strong tailwind (> 20 kn)
    let windPenaltyKnots = designSpeed * baseWindLossPercent;
    if (relWindAngle > 140 && weather.windSpeedKnots > 20) {
        // Minor tailwind boost (max 0.3 kn)
        windPenaltyKnots = -Math.min(0.3, 0.01 * weather.windSpeedKnots);
    }

    // 3. Wave & Sea Penalty Calculation
    const relWaveAngle = calculateRelativeAngleDeg(vesselCourseDeg, weather.waveDirectionDeg);
    const seaAspect = classifySeaAspect(relWaveAngle);

    // Wave penalty increases quadratically with Significant Wave Height (Hs)
    // Head seas (0-45°) have full penalty factor, beam seas (45-120°) cause roll/rudder drag, following seas have reduced loss
    let waveAngleCoeff = 1.0;
    if (relWaveAngle <= 45) {
        waveAngleCoeff = 1.0;
    } else if (relWaveAngle <= 90) {
        waveAngleCoeff = 0.75;
    } else if (relWaveAngle <= 135) {
        waveAngleCoeff = 0.45;
    } else {
        waveAngleCoeff = 0.20; // Following seas still cause surging/yawing drag
    }

    const hs = Math.max(0, weather.waveHeightM);
    // Empirical quadratic resistance: ΔV_wave = c * Hs^2 * angle_coeff
    const waveLossPercent = (0.012 * Math.pow(hs, 1.85)) * waveAngleCoeff;
    const wavePenaltyKnots = designSpeed * waveLossPercent;

    // 4. Swell Penalty Calculation
    const relSwellAngle = calculateRelativeAngleDeg(vesselCourseDeg, weather.swellDirectionDeg);
    const swellHs = Math.max(0, weather.swellHeightM);
    const swellLossPercent = (0.008 * Math.pow(swellHs, 1.7)) * ((1 + Math.cos(relSwellAngle * Math.PI / 180)) / 2);
    const swellPenaltyKnots = designSpeed * swellLossPercent;

    // 5. Total environmental speed penalty through water
    const totalPenalties = Math.max(0, windPenaltyKnots + wavePenaltyKnots + swellPenaltyKnots);
    
    // Minimum steerageway baseline (ship does not stop dead in water unless extreme)
    const minSteerage = Math.min(2.5, designSpeed * 0.35);
    const stw = Math.max(minSteerage, designSpeed - totalPenalties);

    // 6. Final Estimated Speed Over Ground with strict physical bounding
    const maxCurrentAssist = Math.min(2.5, Math.max(-3.5, current.alongTrackKnots));
    const maxPhysicalSog = Number((designSpeed * 1.15 + 1.5).toFixed(2));
    const estimatedSog = Math.min(maxPhysicalSog, Math.max(1.0, stw + maxCurrentAssist));

    return {
        designSpeedKnots: Number(designSpeed.toFixed(2)),
        currentAlongTrackKnots: current.alongTrackKnots,
        currentCrossTrackKnots: current.crossTrackKnots,
        windPenaltyKnots: Number(Math.max(0, windPenaltyKnots).toFixed(2)),
        wavePenaltyKnots: Number(wavePenaltyKnots.toFixed(2)),
        swellPenaltyKnots: Number(swellPenaltyKnots.toFixed(2)),
        speedThroughWaterKnots: Number(stw.toFixed(2)),
        estimatedSogKnots: Number(estimatedSog.toFixed(2)),
        relativeWindAngleDeg: Number(relWindAngle.toFixed(1)),
        relativeWaveAngleDeg: Number(relWaveAngle.toFixed(1)),
        relativeCurrentAngleDeg: current.relativeAngleDeg,
        windAspect,
        seaAspect,
        currentAspect: classifyCurrentAspect(current.alongTrackKnots)
    };
}
