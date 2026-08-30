export interface CurrentAnalysis {
    speedKnots: number;
    directionTowardsDeg: number;
    intensity: 'NEGLIGIBLE' | 'MODERATE' | 'STRONG' | 'VERY_STRONG';
}

export function analyzeCurrent(speedKnots: number, directionTowardsDeg: number): CurrentAnalysis {
    let intensity: CurrentAnalysis['intensity'] = 'NEGLIGIBLE';
    if (speedKnots >= 3.0) intensity = 'VERY_STRONG';
    else if (speedKnots >= 1.5) intensity = 'STRONG';
    else if (speedKnots >= 0.5) intensity = 'MODERATE';

    return {
        speedKnots: Number(speedKnots.toFixed(2)),
        directionTowardsDeg: Number((directionTowardsDeg % 360 + 360) % 360),
        intensity
    };
}
