import { getBeaufortScale } from '../utils/units';

export interface WindAnalysis {
    speedKnots: number;
    directionDeg: number;
    beaufortScale: number;
    beaufortDescription: string;
    isGaleWarning: boolean;
    isStormWarning: boolean;
    isHurricaneWarning: boolean;
}

export function analyzeWind(speedKnots: number, directionDeg: number): WindAnalysis {
    const beaufort = getBeaufortScale(speedKnots);
    return {
        speedKnots: Number(speedKnots.toFixed(1)),
        directionDeg: Number((directionDeg % 360 + 360) % 360),
        beaufortScale: beaufort.scale,
        beaufortDescription: beaufort.description,
        isGaleWarning: speedKnots >= 34,
        isStormWarning: speedKnots >= 48,
        isHurricaneWarning: speedKnots >= 64
    };
}
