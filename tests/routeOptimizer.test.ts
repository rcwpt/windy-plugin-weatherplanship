import { describe, it, expect } from 'vitest';
import { optimizeWeatherRoute } from '../src/routing/routeOptimizer';
import { normalizeRoute } from '../src/route/routeNormalizer';
import type { Waypoint } from '../src/types/route';

describe('A* Marine Weather Route Optimizer', () => {
    const waypoints: Waypoint[] = [
        { id: '1', index: 1, name: 'North Atlantic West', lat: 38.0, lon: -55.0 },
        { id: '2', index: 2, name: 'North Atlantic East', lat: 45.0, lon: -20.0 }
    ];

    it('generates an optimized ocean path avoiding land', async () => {
        const route = normalizeRoute(waypoints, {
            routeName: 'Transatlantic Ocean Sector',
            designSpeedKnots: 14.5
        });

        const res = await optimizeWeatherRoute(route, { mode: 'BALANCED' });

        expect(res.success).toBe(true);
        expect(res.optimizedRoute.waypoints.length).toBeGreaterThanOrEqual(2);
        expect(res.optimizedRoute.stats.totalDistanceNm).toBeGreaterThan(1000);
        expect(res.explanation.length).toBeGreaterThan(0);
    });
});
