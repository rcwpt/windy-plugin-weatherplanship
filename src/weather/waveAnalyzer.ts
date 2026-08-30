export interface WaveAnalysis {
    heightM: number;
    directionDeg: number;
    periodSec: number;
    seaStateCategory: 'CALM' | 'SMOOTH' | 'SLIGHT' | 'MODERATE' | 'ROUGH' | 'VERY_ROUGH' | 'HIGH' | 'VERY_HIGH' | 'PHENOMENAL';
    isRoughSea: boolean;
    isDangerousSea: boolean;
}

export function analyzeWave(heightM: number, directionDeg: number, periodSec: number = 7): WaveAnalysis {
    let category: WaveAnalysis['seaStateCategory'] = 'MODERATE';
    if (heightM < 0.1) category = 'CALM';
    else if (heightM < 0.5) category = 'SMOOTH';
    else if (heightM < 1.25) category = 'SLIGHT';
    else if (heightM < 2.5) category = 'MODERATE';
    else if (heightM < 4.0) category = 'ROUGH';
    else if (heightM < 6.0) category = 'VERY_ROUGH';
    else if (heightM < 9.0) category = 'HIGH';
    else if (heightM < 14.0) category = 'VERY_HIGH';
    else category = 'PHENOMENAL';

    return {
        heightM: Number(heightM.toFixed(2)),
        directionDeg: Number((directionDeg % 360 + 360) % 360),
        periodSec: Number(periodSec.toFixed(1)),
        seaStateCategory: category,
        isRoughSea: heightM >= 4.0,
        isDangerousSea: heightM >= 6.0
    };
}
