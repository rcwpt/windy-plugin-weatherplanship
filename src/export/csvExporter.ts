import type { RouteAnalysis } from '../types/analysis';

export function exportAnalysisToCsv(analysis: RouteAnalysis): string {
    const headers = [
        'Leg',
        'From_Waypoint',
        'To_Waypoint',
        'From_Lat',
        'From_Lon',
        'To_Lat',
        'To_Lon',
        'Bearing_Deg',
        'Distance_NM',
        'Design_Speed_Knots',
        'Avg_Wind_Knots',
        'Max_Wind_Knots',
        'Wind_Dir_Deg',
        'Avg_Wave_M',
        'Max_Wave_M',
        'Wave_Dir_Deg',
        'Avg_Swell_M',
        'Avg_Current_Knots',
        'Current_Effect_Knots',
        'Wind_Penalty_Knots',
        'Wave_Penalty_Knots',
        'Estimated_Avg_SOG_Knots',
        'Travel_Duration_Hours',
        'Departure_UTC',
        'Arrival_UTC',
        'Risk_Level'
    ];

    const rows: string[] = [headers.join(',')];

    analysis.legs.forEach(leg => {
        const row = [
            leg.legIndex,
            `"${leg.from.name.replace(/"/g, '""')}"`,
            `"${leg.to.name.replace(/"/g, '""')}"`,
            leg.from.lat.toFixed(5),
            leg.from.lon.toFixed(5),
            leg.to.lat.toFixed(5),
            leg.to.lon.toFixed(5),
            leg.bearingDeg.toFixed(1),
            leg.distanceNm.toFixed(2),
            leg.designSpeedKnots.toFixed(2),
            leg.avgWindSpeedKnots.toFixed(1),
            leg.maxWindSpeedKnots.toFixed(1),
            leg.dominantWindDirDeg.toFixed(0),
            leg.avgWaveHeightM.toFixed(2),
            leg.maxWaveHeightM.toFixed(2),
            leg.dominantWaveDirDeg.toFixed(0),
            leg.avgSwellHeightM.toFixed(2),
            leg.avgCurrentSpeedKnots.toFixed(2),
            leg.avgCurrentEffectKnots.toFixed(2),
            leg.avgWindPenaltyKnots.toFixed(2),
            leg.avgWavePenaltyKnots.toFixed(2),
            leg.avgEstimatedSogKnots.toFixed(2),
            leg.travelDurationHours.toFixed(2),
            `"${leg.departureTimeUtc}"`,
            `"${leg.arrivalTimeUtc}"`,
            leg.highestRisk
        ];
        rows.push(row.join(','));
    });

    return rows.join('\r\n');
}
