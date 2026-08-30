import { describe, it, expect } from 'vitest';
import { evaluateCycloneRouteRisks } from '../src/hazards/cycloneMonitor';
import { evaluateSegmentRisk } from '../src/hazards/hazardEngine';
import { normalizeRoute } from '../src/route/routeNormalizer';
import type { TropicalCyclone } from '../src/types/hazards';
import type { WeatherSample } from '../src/types/weather';

describe('Tropical Cyclone & Marine Hazard Assessment Engine', () => {
    const cyclone: TropicalCyclone = {
        id: 'TC-TEST',
        name: 'Super Typhoon GAEMI',
        basin: 'Western Pacific',
        currentPosition: {
            lat: 20.0,
            lon: 130.0,
            timeUtc: 1700000000000
        },
        movementDirectionDeg: 300,
        movementSpeedKnots: 12,
        maxWindKnots: 110,
        forecastTrack: [],
        dangerRadiusNm: 150
    };

    it('identifies dangerous CPA when route intersects storm perimeter', () => {
        const route = normalizeRoute([
            { id: '1', index: 1, name: 'WP1', lat: 18.0, lon: 128.0 },
            { id: '2', index: 2, name: 'WP2', lat: 22.0, lon: 132.0 }
        ]);

        const samplePoints = [
            { lat: 20.1, lon: 130.2, timeUtc: 1700000000000 } // Right in storm core
        ];

        const risks = evaluateCycloneRouteRisks(route, samplePoints, [cyclone]);
        expect(risks.length).toBe(1);
        expect(risks[0].closestPointOfApproachNm).toBeLessThan(50);
        expect(risks[0].riskLevel).toBe('EXTREME');
    });

    it('evaluates extreme wave conditions as DANGER / EXTREME', () => {
        const extremeWeather: WeatherSample = {
            lat: 0,
            lon: 0,
            timeUtc: 0,
            formattedTimeUtc: '',
            windSpeedKnots: 55,
            windDirectionDeg: 0,
            beaufortScale: 10,
            beaufortDescription: 'Storm',
            waveHeightM: 8.5, // Phenomenal waves
            waveDirectionDeg: 0,
            wavePeriodSec: 12,
            swellHeightM: 4.0,
            swellDirectionDeg: 0,
            swellPeriodSec: 14,
            currentSpeedKnots: 0,
            currentDirectionDeg: 0,
            modelUsed: 'ecmwf',
            isInterpolated: false,
            confidenceLevel: 'HIGH'
        };

        const res = evaluateSegmentRisk(extremeWeather);
        expect(res.risk).toBe('EXTREME');
        expect(res.reasons.length).toBeGreaterThan(0);
    });
});
