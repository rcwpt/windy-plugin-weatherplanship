export type ForecastModelType = 'ecmwf' | 'gfs' | 'icon' | 'ecmwfWaves' | 'gfsWaves' | 'auto';

export interface WeatherSample {
    lat: number;
    lon: number;
    timeUtc: number; // Unix timestamp in ms
    formattedTimeUtc: string;
    
    // Wind
    windSpeedKnots: number;
    windDirectionDeg: number; // Meteorological (direction FROM)
    windGustKnots?: number;
    beaufortScale: number;
    beaufortDescription: string;
    
    // Waves & Sea
    waveHeightM: number; // Significant wave height (Hs)
    waveDirectionDeg: number;
    wavePeriodSec: number;
    
    // Swell
    swellHeightM: number;
    swellDirectionDeg: number;
    swellPeriodSec: number;
    
    // Ocean Current
    currentSpeedKnots: number;
    currentDirectionDeg: number; // Oceanographic (direction TOWARDS)
    
    // Atmospheric & Visibility
    airPressureHpa?: number;
    visibilityNm?: number;
    precipitationMm?: number;
    airTemperatureC?: number;
    seaSurfaceTemperatureC?: number;
    
    // Confidence & Provenance
    modelUsed: ForecastModelType;
    isInterpolated: boolean;
    isSimulated?: boolean;
    sourceName?: string;
    confidenceLevel: 'HIGH' | 'MODERATE' | 'LOW';
}

export interface ModelCapability {
    model: ForecastModelType;
    name: string;
    description: string;
    supportsWaves: boolean;
    supportsCurrents: boolean;
    supportsSwell: boolean;
    temporalResolutionHours: number;
    forecastRangeDays: number;
}
