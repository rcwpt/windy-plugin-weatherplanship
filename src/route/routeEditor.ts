import type { NormalizedRoute, Waypoint } from '../types/route';
import { normalizeRoute } from './routeNormalizer';

export function updateWaypoint(
    route: NormalizedRoute,
    index: number,
    patch: Partial<Waypoint>
): NormalizedRoute {
    const waypoints = route.waypoints.map((wp, i) => {
        if (i === index) {
            return { ...wp, ...patch };
        }
        return wp;
    });
    return normalizeRoute(waypoints, route.metadata);
}

export function insertWaypoint(
    route: NormalizedRoute,
    afterIndex: number,
    newWp: { name: string; lat: number; lon: number }
): NormalizedRoute {
    const waypoints = [...route.waypoints];
    const inserted: Waypoint = {
        id: `WP${(waypoints.length + 1).toString().padStart(2, '0')}`,
        index: afterIndex + 2,
        name: newWp.name || `WP ${(afterIndex + 2).toString().padStart(2, '0')}`,
        lat: newWp.lat,
        lon: newWp.lon
    };
    waypoints.splice(afterIndex + 1, 0, inserted);
    return normalizeRoute(waypoints, route.metadata);
}

export function deleteWaypoint(
    route: NormalizedRoute,
    index: number
): NormalizedRoute {
    if (route.waypoints.length <= 2) {
        throw new Error('Cannot delete waypoint: Route must maintain at least 2 waypoints.');
    }
    const waypoints = route.waypoints.filter((_, i) => i !== index);
    return normalizeRoute(waypoints, route.metadata);
}

export function reverseRoute(route: NormalizedRoute): NormalizedRoute {
    const waypoints = [...route.waypoints].reverse().map((wp, i) => ({
        ...wp,
        index: i + 1,
        id: `WP${(i + 1).toString().padStart(2, '0')}`
    }));

    const metadata = {
        ...route.metadata,
        departurePort: route.metadata.destinationPort,
        destinationPort: route.metadata.departurePort,
        routeName: `${route.metadata.routeName} (Inverted)`
    };

    return normalizeRoute(waypoints, metadata);
}
