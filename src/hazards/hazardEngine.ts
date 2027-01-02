import type { HazardItem, OverallHazardAssessment, RiskLevel, TropicalCyclone, CycloneIntersectionRisk } from '../types/hazards';
import type { WeatherSample } from '../types/weather';
import type { VesselProfile } from '../types/vessel';
import { getMaxRiskLevel } from './riskScoring';
import { evaluateCycloneRouteRisks } from './cycloneMonitor';
import type { NormalizedRoute } from '../types/route';

export function evaluateSegmentRisk(
    weather: WeatherSample,
    profile?: VesselProfile
): { risk: RiskLevel; reasons: string[] } {
    const reasons: string[] = [];
    let risk: RiskLevel = 'SAFE';

    const maxWave = profile?.maxSafeWaveHeightM || 5.5;
    const maxWind = profile?.maxSafeWindKnots || 45.0;

    // Wave checks
    if (weather.waveHeightM >= 8.0 || weather.waveHeightM > maxWave * 1.4) {
        risk = 'EXTREME';
        reasons.push(`Phenomenal wave height ${weather.waveHeightM.toFixed(1)}m exceeds extreme survival thresholds.`);
    } else if (weather.waveHeightM >= 5.5 || weather.waveHeightM > maxWave) {
        risk = 'DANGER';
        reasons.push(`Significant wave height ${weather.waveHeightM.toFixed(1)}m exceeds vessel safe threshold (${maxWave.toFixed(1)}m).`);
    } else if (weather.waveHeightM >= 3.5) {
        if (risk === 'SAFE' || risk === 'CAUTION') risk = 'WARNING';
        reasons.push(`Rough sea state with ${weather.waveHeightM.toFixed(1)}m significant wave height.`);
    } else if (weather.waveHeightM >= 2.5) {
        if (risk === 'SAFE') risk = 'CAUTION';
        reasons.push(`Moderate seas (${weather.waveHeightM.toFixed(1)}m).`);
    }

    // Wind checks
    if (weather.windSpeedKnots >= 64 || weather.windSpeedKnots > maxWind * 1.4) {
        risk = 'EXTREME';
        reasons.push(`Hurricane force winds (${weather.windSpeedKnots.toFixed(1)} kn) detected.`);
    } else if (weather.windSpeedKnots >= 48 || weather.windSpeedKnots > maxWind) {
        if (risk !== 'EXTREME') risk = 'DANGER';
        reasons.push(`Storm force winds (${weather.windSpeedKnots.toFixed(1)} kn) exceed safe limits.`);
    } else if (weather.windSpeedKnots >= 34) {
        if (risk === 'SAFE' || risk === 'CAUTION') risk = 'WARNING';
        reasons.push(`Gale force winds (${weather.windSpeedKnots.toFixed(1)} kn / BF ${weather.beaufortScale}).`);
    }

    // Swell checks
    if (weather.swellHeightM >= 4.0 && weather.swellPeriodSec >= 12) {
        if (risk === 'SAFE' || risk === 'CAUTION') risk = 'WARNING';
        reasons.push(`Heavy long-period swell (${weather.swellHeightM.toFixed(1)}m @ ${weather.swellPeriodSec.toFixed(0)}s).`);
    }

    // Current checks (opposing strong current)
    if (weather.currentSpeedKnots >= 2.5) {
        if (risk === 'SAFE') risk = 'CAUTION';
        reasons.push(`Strong ocean current (${weather.currentSpeedKnots.toFixed(1)} kn).`);
    }

    return { risk, reasons };
}

export function compileOverallHazards(
    route: NormalizedRoute,
    sampledTimeline: { lat: number; lon: number; timeUtc: number; weather: WeatherSample }[],
    cyclones: TropicalCyclone[] = [],
    profile?: VesselProfile
): OverallHazardAssessment {
    const hazards: HazardItem[] = [];
    const segmentRisks: RiskLevel[] = [];

    sampledTimeline.forEach((pt, idx) => {
        const seg = evaluateSegmentRisk(pt.weather, profile);
        segmentRisks.push(seg.risk);

        if (seg.risk !== 'SAFE') {
            hazards.push({
                id: `HAZARD-${idx + 1}`,
                category: pt.weather.waveHeightM >= 4.0 ? 'WAVE' : pt.weather.windSpeedKnots >= 34 ? 'WIND' : 'SWELL',
                riskLevel: seg.risk,
                title: seg.reasons[0] || 'Weather Hazard',
                description: seg.reasons.length > 1 ? seg.reasons.slice(1).join(' ') : '',
                locationDescription: `Position: ${pt.lat.toFixed(2)}°, ${pt.lon.toFixed(2)}°`,
                lat: pt.lat,
                lon: pt.lon,
                valueFormatted: `Hs ${pt.weather.waveHeightM.toFixed(1)}m, Wind ${pt.weather.windSpeedKnots.toFixed(0)}kn`,
                thresholdFormatted: `Safe limit: Hs ${(profile?.maxSafeWaveHeightM || 5.5).toFixed(1)}m`
            });
        }
    });

    const cycloneRisks = evaluateCycloneRouteRisks(route, sampledTimeline, cyclones);
    cycloneRisks.forEach(cr => {
        segmentRisks.push(cr.riskLevel);
        if (cr.riskLevel !== 'SAFE') {
            hazards.push({
                id: `CYCLONE-${cr.cyclone.id}`,
                category: 'CYCLONE',
                riskLevel: cr.riskLevel,
                title: `Tropical Cyclone Proximity: ${cr.cyclone.name}`,
                description: `${cr.recommendedAction} (Closest Approach: ${cr.closestPointOfApproachNm} NM at ${cr.timeAtCpaUtc})`,
                locationDescription: `CPA at ${cr.vesselLatAtCpa.toFixed(2)}°, ${cr.vesselLonAtCpa.toFixed(2)}°`,
                lat: cr.vesselLatAtCpa,
                lon: cr.vesselLonAtCpa,
                valueFormatted: `CPA ${cr.closestPointOfApproachNm} NM`,
                thresholdFormatted: `Danger Radius: ${cr.cyclone.dangerRadiusNm} NM`
            });
        }
    });

    const highestRisk = getMaxRiskLevel(segmentRisks);

    let safetySummary = 'Route weather profile is favorable with no major marine hazards.';
    if (highestRisk === 'EXTREME') {
        safetySummary = 'CRITICAL: Severe storm or extreme sea state detected along passage. Course adjustment recommended.';
    } else if (highestRisk === 'DANGER') {
        safetySummary = 'WARNING: Hazardous sea states or gale conditions encounter vessel limits.';
    } else if (highestRisk === 'WARNING') {
        safetySummary = 'CAUTION: Heavy weather expected on several legs. Speed loss and rolling predicted.';
    } else if (highestRisk === 'CAUTION') {
        safetySummary = 'Moderate sea states and currents. Overall passage conditions within operating envelope.';
    }

    return {
        highestRisk,
        hazardCount: hazards.length,
        hazards,
        cycloneRisks,
        safetySummary
    };
}
