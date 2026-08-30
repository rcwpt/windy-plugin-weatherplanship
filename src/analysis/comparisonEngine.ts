import type { RouteAnalysis, RouteComparison } from '../types/analysis';
import { generateRouteExplanation } from './explanationEngine';

export function compareRoutes(original: RouteAnalysis, optimized: RouteAnalysis): RouteComparison {
    const deltaDistance = optimized.summary.totalDistanceNm - original.summary.totalDistanceNm;
    const deltaDuration = optimized.summary.totalVoyageDurationHours - original.summary.totalVoyageDurationHours;
    const deltaMaxWave = optimized.summary.maxWaveHeightM - original.summary.maxWaveHeightM;
    const deltaMaxWind = optimized.summary.maxWindSpeedKnots - original.summary.maxWindSpeedKnots;
    const deltaAvgSog = optimized.summary.avgEstimatedSogKnots - original.summary.avgEstimatedSogKnots;

    const explanation = generateRouteExplanation(original, optimized);

    return {
        original,
        optimized,
        deltaDistanceNm: Number(deltaDistance.toFixed(1)),
        deltaVoyageDurationHours: Number(deltaDuration.toFixed(2)),
        deltaMaxWaveHeightM: Number(deltaMaxWave.toFixed(2)),
        deltaMaxWindKnots: Number(deltaMaxWind.toFixed(1)),
        deltaAverageSogKnots: Number(deltaAvgSog.toFixed(2)),
        summaryRecommendation: explanation.recommendation,
        keyPoints: explanation.keyPoints
    };
}
