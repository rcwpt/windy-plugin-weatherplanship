import type { NormalizedRoute } from '../types/route';
import type { VesselProfile } from '../types/vessel';
import type { ForecastModelType } from '../types/weather';
import type { LegAnalysis, SubSampleAnalysis, RouteAnalysis, VoyageSummary } from '../types/analysis';
import type { TropicalCyclone } from '../types/hazards';
import { sampleRoutePoints } from './routeSampler';
import { fetchPointWeather } from '../weather/weatherProvider';
import { calculateSpeedEffect, DEFAULT_VESSEL_PROFILE } from '../vessel/speedModel';
import { evaluateSegmentRisk, compileOverallHazards } from '../hazards/hazardEngine';
import { getMaxRiskLevel } from '../hazards/riskScoring';
import { formatUtcDateTime, formatIsoUtc } from '../utils/time';
import { calculateInitialBearingDeg } from '../utils/geo';

function circularMeanDeg(angles: number[]): number {
    if (!angles.length) return 0;
    let sumSin = 0, sumCos = 0;
    for (const a of angles) {
        const rad = a * Math.PI / 180;
        sumSin += Math.sin(rad);
        sumCos += Math.cos(rad);
    }
    return Number(((Math.atan2(sumSin, sumCos) * 180 / Math.PI + 360) % 360).toFixed(1));
}

export async function calculateRouteAnalysis(
    route: NormalizedRoute,
    options: {
        profile?: VesselProfile;
        model?: ForecastModelType;
        cyclones?: TropicalCyclone[];
        onProgress?: (percent: number, message: string) => void;
    } = {}
): Promise<RouteAnalysis> {
    const profile = options.profile || DEFAULT_VESSEL_PROFILE;
    const model = options.model || 'ecmwf';
    const cyclones = options.cyclones || [];

    const stepNm = Math.max(30, Math.min(75, route.stats.totalDistanceNm / 45));
    const { legPointsMap } = sampleRoutePoints(route, stepNm);
    const departureTimeMs = new Date(route.metadata.departureTimeUtc).getTime() || Date.now();
    let currentVesselTimeMs = departureTimeMs;

    const legsAnalysis: LegAnalysis[] = [];
    const fullTimeline: { lat: number; lon: number; timeUtc: number; weather: any }[] = [];

    let totalDurationHours = 0;
    let totalDesignDurationHours = 0;
    let netCurrentHours = 0;
    let netWindHours = 0;
    let netWaveHours = 0;

    let maxWave = 0;
    let maxWind = 0;
    let maxCurrent = 0;
    let maxSwell = 0;

    const legKeys = Array.from(legPointsMap.keys());
    for (let lIdx = 0; lIdx < legKeys.length; lIdx++) {
        const legNum = legKeys[lIdx];
        const leg = route.legs[lIdx];
        const subPts = legPointsMap.get(legNum) || [];
        const legDepartureTimeUtc = formatUtcDateTime(currentVesselTimeMs);
        const legSubAnalyses: SubSampleAnalysis[] = [];

        let legTravelHours = 0;
        let legCumDist = 0;
        let sumSog = 0;
        let sumStw = 0;
        let sumCurrent = 0;
        let sumWindLoss = 0;
        let sumWaveLoss = 0;
        let sumSwellLoss = 0;
        let sumWindSpeed = 0;
        let legMaxWind = 0;
        let sumWaveHeight = 0;
        let legMaxWave = 0;
        let sumSwellHeight = 0;
        let sumCurrentSpeed = 0;

        const subCount = subPts.length > 1 ? subPts.length - 1 : 1;

        if (options.onProgress) {
            const p = Math.round((lIdx / legKeys.length) * 100);
            options.onProgress(p, `Propagating time & weather for Leg ${lIdx + 1}/${legKeys.length}...`);
        }

        for (let i = 0; i < subPts.length - 1; i++) {
            const p1 = subPts[i];
            const p2 = subPts[i + 1];
            const stepDist = p2.stepDistanceNm;
            const bearing = calculateInitialBearingDeg(p1, p2);

            // Fetch weather at the estimated arrival time for this specific segment
            const weather = await fetchPointWeather({
                lat: (p1.lat + p2.lat) / 2,
                lon: (p1.lon + p2.lon) / 2,
                timeUtc: currentVesselTimeMs,
                model
            });

            fullTimeline.push({
                lat: p1.lat,
                lon: p1.lon,
                timeUtc: currentVesselTimeMs,
                weather
            });

            const speedRes = calculateSpeedEffect(bearing, weather, profile, route.metadata.designSpeedKnots);
            const sog = Math.max(1.0, speedRes.estimatedSogKnots);
            const stepHours = stepDist / sog;
            const designSpeed = route.metadata.designSpeedKnots || 13.5;
            const designStepHours = stepDist / designSpeed;

            // Decompose real-time delta hours across current, wind, and wave+swell
            const stwNoCurr = Math.max(1.0, speedRes.speedThroughWaterKnots);
            const currDeltaHrs = (stepDist / sog) - (stepDist / stwNoCurr); // negative = gain (saved time), positive = delay
            const stwDeltaHrs = (stepDist / stwNoCurr) - designStepHours;
            const totalPenalty = speedRes.windPenaltyKnots + speedRes.wavePenaltyKnots + speedRes.swellPenaltyKnots;
            if (totalPenalty > 0) {
                netWindHours += stwDeltaHrs * (speedRes.windPenaltyKnots / totalPenalty);
                netWaveHours += stwDeltaHrs * ((speedRes.wavePenaltyKnots + speedRes.swellPenaltyKnots) / totalPenalty);
            }
            netCurrentHours += currDeltaHrs;

            const sampleTimeMs = currentVesselTimeMs;
            // Advance vessel timeline forward
            currentVesselTimeMs += stepHours * 3600 * 1000;
            legTravelHours += stepHours;
            totalDurationHours += stepHours;
            legCumDist += stepDist;

            totalDesignDurationHours += designStepHours;

            // Aggregate metrics
            sumSog += sog;
            sumStw += speedRes.speedThroughWaterKnots;
            sumCurrent += speedRes.currentAlongTrackKnots;
            sumWindLoss += speedRes.windPenaltyKnots;
            sumWaveLoss += speedRes.wavePenaltyKnots;
            sumSwellLoss += speedRes.swellPenaltyKnots;

            sumWindSpeed += weather.windSpeedKnots;
            if (weather.windSpeedKnots > legMaxWind) legMaxWind = weather.windSpeedKnots;
            if (weather.windSpeedKnots > maxWind) maxWind = weather.windSpeedKnots;

            sumWaveHeight += weather.waveHeightM;
            if (weather.waveHeightM > legMaxWave) legMaxWave = weather.waveHeightM;
            if (weather.waveHeightM > maxWave) maxWave = weather.waveHeightM;

            sumSwellHeight += weather.swellHeightM;
            if (weather.swellHeightM > maxSwell) maxSwell = weather.swellHeightM;

            sumCurrentSpeed += weather.currentSpeedKnots;
            if (weather.currentSpeedKnots > maxCurrent) maxCurrent = weather.currentSpeedKnots;

            const segRisk = evaluateSegmentRisk(weather, profile);
            legSubAnalyses.push({
                lat: p1.lat,
                lon: p1.lon,
                distanceAlongLegNm: p1.distanceAlongLegNm,
                timeUtc: sampleTimeMs,
                weather,
                speedResult: speedRes,
                travelDurationHours: Number(stepHours.toFixed(2)),
                risk: segRisk.risk
            });
        }

        const legArrivalTimeUtc = formatUtcDateTime(currentVesselTimeMs);
        const legRisks = legSubAnalyses.map(s => s.risk);
        const legHighestRisk = getMaxRiskLevel(legRisks);

        const weightedAvgSog = legTravelHours > 0 ? (legCumDist / legTravelHours) : (route.metadata.designSpeedKnots || 13.5);
        legsAnalysis.push({
            legIndex: leg.index,
            from: leg.from,
            to: leg.to,
            distanceNm: leg.distanceNm,
            bearingDeg: leg.bearingDeg,
            departureTimeUtc: legDepartureTimeUtc,
            arrivalTimeUtc: legArrivalTimeUtc,
            travelDurationHours: Number(legTravelHours.toFixed(2)),
            designSpeedKnots: route.metadata.designSpeedKnots || 13.5,
            avgSpeedThroughWaterKnots: Number((sumStw / subCount).toFixed(2)),
            avgEstimatedSogKnots: Number(weightedAvgSog.toFixed(2)),
            avgCurrentEffectKnots: Number((sumCurrent / subCount).toFixed(2)),
            avgWindPenaltyKnots: Number((sumWindLoss / subCount).toFixed(2)),
            avgWavePenaltyKnots: Number((sumWaveLoss / subCount).toFixed(2)),
            avgSwellPenaltyKnots: Number((sumSwellLoss / subCount).toFixed(2)),
            avgWindSpeedKnots: Number((sumWindSpeed / subCount).toFixed(1)),
            maxWindSpeedKnots: Number(legMaxWind.toFixed(1)),
            dominantWindDirDeg: circularMeanDeg(legSubAnalyses.map(s => s.weather.windDirectionDeg)),
            avgWaveHeightM: Number((sumWaveHeight / subCount).toFixed(2)),
            maxWaveHeightM: Number(legMaxWave.toFixed(2)),
            dominantWaveDirDeg: circularMeanDeg(legSubAnalyses.map(s => s.weather.waveDirectionDeg)),
            avgSwellHeightM: Number((sumSwellHeight / subCount).toFixed(2)),
            avgCurrentSpeedKnots: Number((sumCurrentSpeed / subCount).toFixed(2)),
            highestRisk: legHighestRisk,
            riskReasons: [],
            samples: legSubAnalyses
        });
    }

    const originalEtaMs = departureTimeMs + totalDesignDurationHours * 3600 * 1000;
    const weatherAdjustedEtaMs = departureTimeMs + totalDurationHours * 3600 * 1000;
    const weatherDelayHours = (weatherAdjustedEtaMs - originalEtaMs) / (3600 * 1000);
    const avgSog = route.stats.totalDistanceNm / totalDurationHours;

    const hazardAssessment = compileOverallHazards(route, fullTimeline, cyclones, profile);

    const summary: VoyageSummary = {
        totalDistanceNm: route.stats.totalDistanceNm,
        departureTimeUtc: formatUtcDateTime(departureTimeMs),
        originalEtaUtc: formatUtcDateTime(originalEtaMs),
        weatherAdjustedEtaUtc: formatUtcDateTime(weatherAdjustedEtaMs),
        weatherDelayHours: Number(weatherDelayHours.toFixed(2)),
        avgEstimatedSogKnots: Number(avgSog.toFixed(2)),
        designSpeedKnots: route.metadata.designSpeedKnots || 13.5,
        totalVoyageDurationHours: Number(totalDurationHours.toFixed(2)),
        maxWaveHeightM: Number(maxWave.toFixed(2)),
        maxWindSpeedKnots: Number(maxWind.toFixed(1)),
        maxCurrentSpeedKnots: Number(maxCurrent.toFixed(2)),
        maxSwellHeightM: Number(maxSwell.toFixed(2)),
        netCurrentContributionHours: Number(netCurrentHours.toFixed(2)),
        netWindLossHours: Number(netWindHours.toFixed(2)),
        netWaveLossHours: Number(netWaveHours.toFixed(2)),
        hazardAssessment,
        forecastModelUsed: model.toUpperCase(),
        calculatedAtUtc: formatUtcDateTime(Date.now())
    };

    return {
        route,
        summary,
        legs: legsAnalysis
    };
}
