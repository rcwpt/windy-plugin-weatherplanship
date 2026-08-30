export interface SwellAnalysis {
    heightM: number;
    directionDeg: number;
    periodSec: number;
    severity: 'LOW' | 'MODERATE' | 'HEAVY';
    isLongPeriodSwell: boolean;
}

export function analyzeSwell(heightM: number, directionDeg: number, periodSec: number = 10): SwellAnalysis {
    let severity: SwellAnalysis['severity'] = 'LOW';
    if (heightM >= 4.0 || (heightM >= 3.0 && periodSec >= 12)) {
        severity = 'HEAVY';
    } else if (heightM >= 2.0) {
        severity = 'MODERATE';
    }

    return {
        heightM: Number(heightM.toFixed(2)),
        directionDeg: Number((directionDeg % 360 + 360) % 360),
        periodSec: Number(periodSec.toFixed(1)),
        severity,
        isLongPeriodSwell: periodSec >= 12
    };
}
