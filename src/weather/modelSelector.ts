import type { ForecastModelType, ModelCapability } from '../types/weather';

export const SUPPORTED_MODELS: Record<string, ModelCapability> = {
    ecmwf: {
        model: 'ecmwf',
        name: 'ECMWF IFS (9km)',
        description: 'European Centre for Medium-Range Weather Forecasts (Global Gold Standard)',
        supportsWaves: true,
        supportsCurrents: true,
        supportsSwell: true,
        temporalResolutionHours: 3,
        forecastRangeDays: 10
    },
    gfs: {
        model: 'gfs',
        name: 'NOAA GFS (22km)',
        description: 'Global Forecast System by NOAA / NCEP',
        supportsWaves: true,
        supportsCurrents: true,
        supportsSwell: true,
        temporalResolutionHours: 3,
        forecastRangeDays: 10
    },
    icon: {
        model: 'icon',
        name: 'DWD ICON (13km)',
        description: 'Deutscher Wetterdienst Global Model',
        supportsWaves: true,
        supportsCurrents: false,
        supportsSwell: true,
        temporalResolutionHours: 3,
        forecastRangeDays: 7
    },
    ecmwfWaves: {
        model: 'ecmwfWaves',
        name: 'ECMWF WAM Wave Model',
        description: 'High-resolution ocean wave spectra and swell decomposition',
        supportsWaves: true,
        supportsCurrents: false,
        supportsSwell: true,
        temporalResolutionHours: 3,
        forecastRangeDays: 10
    },
    gfsWaves: {
        model: 'gfsWaves',
        name: 'NOAA WaveWatch III',
        description: 'Global ocean wave generation and swell propagation',
        supportsWaves: true,
        supportsCurrents: false,
        supportsSwell: true,
        temporalResolutionHours: 3,
        forecastRangeDays: 10
    }
};

export function getModelCapability(model: ForecastModelType): ModelCapability {
    if (model === 'auto') return SUPPORTED_MODELS.ecmwf;
    return SUPPORTED_MODELS[model] || SUPPORTED_MODELS.ecmwf;
}

export function validateModelForMarine(model: ForecastModelType): { isCompatible: boolean; warning?: string } {
    const cap = getModelCapability(model);
    if (!cap.supportsWaves) {
        return {
            isCompatible: false,
            warning: `Selected model '${cap.name}' does not provide complete ocean wave forecast spectra. Falling back to ECMWF Marine.`
        };
    }
    return { isCompatible: true };
}
