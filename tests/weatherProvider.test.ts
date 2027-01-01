import { describe, it, expect, beforeEach } from 'vitest';
import {
    parseWindyPointForecast,
    parseOpenMeteoResponse,
    clearWeatherSeriesCaches,
} from '../src/weather/weatherProvider';
import { calculateRouteAnalysis } from '../src/analysis/etaCalculator';
import { normalizeRoute } from '../src/route/routeNormalizer';

describe('Weather Provider Timeseries Interpolation & Accuracy', () => {
    beforeEach(() => {
        clearWeatherSeriesCaches();
    });

    it('interpolates Windy wind vector across 359° -> 1° and reads matching ETA timestamp (not index 0)', () => {
        const t0 = Date.UTC(2027, 0, 5, 0, 0);
        const t1 = Date.UTC(2027, 0, 5, 3, 0);
        const tMid = Date.UTC(2027, 0, 5, 1, 30);

        const atmo = {
            ts: [t0, t1],
            // index 0: calm ~0 m/s, index 1: strong 10 m/s southerly (v=+10 -> from 180°)
            'wind_u-surface': [0, 0],
            'wind_v-surface': [0, 10],
            'pressure-surface': [101000, 102000],
        };
        const wave = {
            ts: [t0, t1],
            'waves_height-surface': [1.0, 3.0],
            'waves_direction-surface': [355, 5],
            'waves_period-surface': [6.0, 10.0],
            'swell1_height-surface': [0.5, 1.5],
            'swell1_direction-surface': [350, 10],
            'swell1_period-surface': [10.0, 12.0],
        };

        const sample = parseWindyPointForecast(atmo, wave, 25.0, 122.0, tMid, 'ecmwf');
        expect(sample.isSimulated).toBe(false);
        expect(sample.sourceName).toBe('Windy');
        expect(sample.isInterpolated).toBe(true);
        // Midpoint wind = 5 m/s = 9.72 kt
        expect(sample.windSpeedKnots).toBeCloseTo(9.7, 1);
        expect(sample.windDirectionDeg).toBeCloseTo(180, 0);
        // Wave height midpoint = 2.0m, period = 8.0s, angle wrap 355° <-> 5° = 0°
        expect(sample.waveHeightM).toBeCloseTo(2.0, 2);
        expect(sample.wavePeriodSec).toBeCloseTo(8.0, 1);
        expect(sample.waveDirectionDeg < 2 || sample.waveDirectionDeg > 358).toBe(true);
        expect(sample.swellHeightM).toBeCloseTo(1.0, 2);
        expect(sample.airPressureHpa).toBeCloseTo(1015, 0);
    });

    it('matches exact Open-Meteo multi-day ISO timestamp and converts km/h currents to knots', () => {
        const marine = {
            hourly_units: { ocean_current_velocity: 'km/h' },
            hourly: {
                time: ['2027-01-05T00:00', '2027-01-06T00:00'],
                wave_height: [1.0, 2.5],
                wave_direction: [90, 90],
                wave_period: [6.0, 9.0],
                swell_wave_height: [0.5, 1.2],
                swell_wave_direction: [120, 120],
                swell_wave_period: [10.0, 12.0],
                ocean_current_velocity: [1.852, 3.704], // 1.0 kn, 2.0 kn
                ocean_current_direction: [45, 45],
            },
        };
        const weather = {
            hourly: {
                time: ['2027-01-05T00:00', '2027-01-06T00:00'],
                wind_speed_10m: [10, 20],
                wind_direction_10m: [350, 10],
                pressure_msl: [1012, 1004],
            },
        };
        const target = Date.UTC(2027, 0, 5, 12, 0);
        const s = parseOpenMeteoResponse(marine, weather, 29.5, 122.3, target, 'ecmwf');
        expect(s.isSimulated).toBe(false);
        expect(s.sourceName).toBe('Open-Meteo Marine');
        expect(s.windSpeedKnots).toBeCloseTo(15.0, 1);
        expect(s.windDirectionDeg < 2 || s.windDirectionDeg > 358).toBe(true);
        expect(s.waveHeightM).toBeCloseTo(1.75, 2);
        expect(s.currentSpeedKnots).toBeCloseTo(1.5, 1);
        expect(s.currentDirectionDeg).toBeCloseTo(45, 0);
    });

    it('accumulates non-zero wind/wave/current delta hours in etaCalculator', async () => {
        const route = normalizeRoute(
            [
                { id: '1', index: 1, name: 'Zhoushan', lat: 29.9, lon: 122.2 },
                { id: '2', index: 2, name: 'Taiwan Strait', lat: 25.0, lon: 120.5 },
                { id: '3', index: 3, name: 'South Luzon', lat: 14.5, lon: 119.5 },
            ],
            { routeName: 'Test Accumulation', designSpeedKnots: 12.0, departureTimeUtc: '2027-01-05T00:00:00Z' }
        );
        const analysis = await calculateRouteAnalysis(route);
        const totalDecomp = analysis.summary.netCurrentContributionHours + analysis.summary.netWindLossHours + analysis.summary.netWaveLossHours;
        expect(Math.abs(totalDecomp)).toBeGreaterThan(0.05);
        expect(analysis.legs[0].avgEstimatedSogKnots).toBeGreaterThan(3);
    });
});
