import type { RouteComparison, RouteAnalysis } from '../types/analysis';
import { formatDurationHours } from '../utils/time';

export function generateRouteExplanation(original: RouteAnalysis, optimized: RouteAnalysis): {
    recommendation: string;
    keyPoints: string[];
    whyText: string;
} {
    const origSummary = original.summary;
    const optSummary = optimized.summary;

    const deltaDist = optSummary.totalDistanceNm - origSummary.totalDistanceNm;
    const deltaHours = origSummary.totalVoyageDurationHours - optSummary.totalVoyageDurationHours;
    const deltaWave = origSummary.maxWaveHeightM - optSummary.maxWaveHeightM;
    const deltaWind = origSummary.maxWindSpeedKnots - optSummary.maxWindSpeedKnots;

    const keyPoints: string[] = [];

    if (deltaHours > 0.5) {
        keyPoints.push(`Arrives approximately ${formatDurationHours(deltaHours)} earlier than baseline passage.`);
    } else if (deltaHours < -0.5) {
        keyPoints.push(`Accepts slight time increase (+${formatDurationHours(Math.abs(deltaHours))}) to maximize vessel safety envelope.`);
    }

    if (deltaWave > 0.5) {
        keyPoints.push(`Reduces peak significant wave exposure by ${deltaWave.toFixed(1)}m (from ${origSummary.maxWaveHeightM.toFixed(1)}m down to ${optSummary.maxWaveHeightM.toFixed(1)}m).`);
    }

    if (deltaWind > 5) {
        keyPoints.push(`Circumvents heavy gale sectors, reducing peak wind exposure by ${deltaWind.toFixed(0)} knots.`);
    }

    if (optSummary.hazardAssessment.highestRisk !== origSummary.hazardAssessment.highestRisk) {
        keyPoints.push(`Lowers overall passage risk index from ${origSummary.hazardAssessment.highestRisk} to ${optSummary.hazardAssessment.highestRisk}.`);
    }

    let recommendation = 'Alternative Route is recommended for improved vessel performance and weather safety.';
    if (deltaHours > 0 && deltaWave >= 0) {
        recommendation = `Recommended: Alternative Route is estimated to arrive ${formatDurationHours(deltaHours)} earlier with lower wave and wind resistance.`;
    } else if (deltaWave > 1.0) {
        recommendation = `Recommended: Alternative Route significantly reduces severe sea state exposure while maintaining viable ETA.`;
    }

    let whyText = `The alternative route is ${Math.abs(deltaDist).toFixed(1)} NM ${deltaDist >= 0 ? 'longer' : 'shorter'} than the baseline route, `;
    if (deltaHours > 0) {
        whyText += `but benefits from favorable ocean currents and diminished wave resistance, achieving an estimated time saving of ${formatDurationHours(deltaHours)}.`;
    } else {
        whyText += `prioritizing hull safety and cargo integrity by steering clear of hazardous sea states.`;
    }

    return {
        recommendation,
        keyPoints,
        whyText
    };
}
