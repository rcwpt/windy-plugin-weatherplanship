import { describe, it, expect } from 'vitest';
import { calculateRouteAnalysis } from '../src/analysis/etaCalculator';
import { normalizeRoute } from '../src/route/routeNormalizer';
import type { Waypoint } from '../src/types/route';

describe('Sequential Time-Propagated ETA Calculation', () => {
    const waypoints: Waypoint[] = [
        { id: '1', index: 1, name: 'Start WP', lat: 30.0, lon: -40.0 },
        { id: '2', index: 2, name: 'Mid WP', lat: 33.0, lon: -35.0 },
        { id: '3', index: 3, name: 'Dest WP', lat: 36.0, lon: -30.0 }
    ];

    it('calculates sequential leg speed loss and dynamic arrival times', async () => {
        const route = normalizeRoute(waypoints, {
            routeName: 'Mid-Atlantic Test Run',
            designSpeedKnots: 14.0,
            departureTimeUtc: '2026-09-01T12:00:00.000Z'
        });

        const analysis = await calculateRouteAnalysis(route);

        expect(analysis.legs.length).toBe(2);
        expect(analysis.summary.totalDistanceNm).toBeGreaterThan(500);
        expect(analysis.summary.avgEstimatedSogKnots).toBeGreaterThan(5);
        expect(analysis.summary.weatherAdjustedEtaUtc).toContain('2026');
        expect(analysis.legs[0].departureTimeUtc).toContain('12:00');
        // Next leg departure should equal previous leg arrival
        expect(analysis.legs[1].departureTimeUtc).toBe(analysis.legs[0].arrivalTimeUtc);
    });
});
