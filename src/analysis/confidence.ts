export interface ForecastConfidenceResult {
    level: 'HIGH' | 'MODERATE' | 'LOW';
    varianceWaveM: number;
    varianceWindKnots: number;
    description: string;
    modelComparison: {
        ecmwfWaveM: number;
        gfsWaveM: number;
        iconWaveM: number;
    };
}

export function evaluateForecastConfidence(
    ecmwfWave: number,
    gfsWave: number,
    iconWave: number = ecmwfWave
): ForecastConfidenceResult {
    const values = [ecmwfWave, gfsWave, iconWave];
    const avg = values.reduce((a, b) => a + b, 0) / values.length;
    const maxDiff = Math.max(...values) - Math.min(...values);

    let level: 'HIGH' | 'MODERATE' | 'LOW' = 'HIGH';
    let description = 'Strong inter-model agreement across major numerical weather prediction systems.';

    if (maxDiff > 1.5) {
        level = 'LOW';
        description = 'Significant model divergence in wave/wind intensity. Exercise additional safety margins.';
    } else if (maxDiff > 0.8) {
        level = 'MODERATE';
        description = 'Moderate model consensus with slight timing or magnitude variance.';
    }

    return {
        level,
        varianceWaveM: Number(maxDiff.toFixed(2)),
        varianceWindKnots: Number((maxDiff * 4.5).toFixed(1)),
        description,
        modelComparison: {
            ecmwfWaveM: Number(ecmwfWave.toFixed(1)),
            gfsWaveM: Number(gfsWave.toFixed(1)),
            iconWaveM: Number(iconWave.toFixed(1))
        }
    };
}
