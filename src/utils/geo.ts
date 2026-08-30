/**
 * High-precision marine geodesy calculations.
 * Uses WGS84 parameters and spherical trigonometry.
 */

const EARTH_RADIUS_NM = 3440.065; // Mean Earth radius in Nautical Miles
const EARTH_RADIUS_M = 6371008.8; // Mean Earth radius in Meters
const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;

export interface LatLon {
    lat: number;
    lon: number;
}

/**
 * Calculates Great Circle distance between two coordinates in Nautical Miles.
 * Uses the Haversine formula with numerical stability.
 */
export function calculateDistanceNm(p1: LatLon, p2: LatLon): number {
    const lat1 = p1.lat * DEG_TO_RAD;
    const lat2 = p2.lat * DEG_TO_RAD;
    const dLat = (p2.lat - p1.lat) * DEG_TO_RAD;
    const dLon = (p2.lon - p1.lon) * DEG_TO_RAD;

    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(Math.max(0, 1 - a)));
    return EARTH_RADIUS_NM * c;
}

/**
 * Calculates Great Circle distance in meters.
 */
export function calculateDistanceMeters(p1: LatLon, p2: LatLon): number {
    return calculateDistanceNm(p1, p2) * 1852;
}

/**
 * Calculates the initial Great Circle bearing (forward azimuth) from p1 to p2 in degrees (0-360°).
 */
export function calculateInitialBearingDeg(p1: LatLon, p2: LatLon): number {
    const lat1 = p1.lat * DEG_TO_RAD;
    const lat2 = p2.lat * DEG_TO_RAD;
    const dLon = (p2.lon - p1.lon) * DEG_TO_RAD;

    const y = Math.sin(dLon) * Math.cos(lat2);
    const x =
        Math.cos(lat1) * Math.sin(lat2) -
        Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLon);

    const brng = Math.atan2(y, x) * RAD_TO_DEG;
    return (brng + 360) % 360;
}

/**
 * Calculates the final Great Circle bearing at p2 coming from p1 in degrees (0-360°).
 */
export function calculateFinalBearingDeg(p1: LatLon, p2: LatLon): number {
    const reverseBearing = calculateInitialBearingDeg(p2, p1);
    return (reverseBearing + 180) % 360;
}

/**
 * Calculates destination point given starting point, initial bearing in degrees, and distance in Nautical Miles.
 */
export function calculateDestinationPoint(p: LatLon, bearingDeg: number, distanceNm: number): LatLon {
    const d = distanceNm / EARTH_RADIUS_NM;
    const brng = bearingDeg * DEG_TO_RAD;
    const lat1 = p.lat * DEG_TO_RAD;
    const lon1 = p.lon * DEG_TO_RAD;

    const lat2 = Math.asin(
        Math.sin(lat1) * Math.cos(d) +
        Math.cos(lat1) * Math.sin(d) * Math.cos(brng)
    );

    const lon2 = lon1 + Math.atan2(
        Math.sin(brng) * Math.sin(d) * Math.cos(lat1),
        Math.cos(d) - Math.sin(lat1) * Math.sin(lat2)
    );

    return {
        lat: lat2 * RAD_TO_DEG,
        lon: normalizeLongitude(lon2 * RAD_TO_DEG)
    };
}

/**
 * Interpolates intermediate point along Great Circle arc at fraction f (0 <= f <= 1).
 */
export function interpolateGreatCircle(p1: LatLon, p2: LatLon, f: number): LatLon {
    if (f <= 0) return { lat: p1.lat, lon: p1.lon };
    if (f >= 1) return { lat: p2.lat, lon: p2.lon };

    const lat1 = p1.lat * DEG_TO_RAD;
    const lon1 = p1.lon * DEG_TO_RAD;
    const lat2 = p2.lat * DEG_TO_RAD;
    const lon2 = p2.lon * DEG_TO_RAD;

    const d = calculateDistanceNm(p1, p2) / EARTH_RADIUS_NM;
    if (d === 0) return { lat: p1.lat, lon: p1.lon };

    const sinD = Math.sin(d);
    const a = Math.sin((1 - f) * d) / sinD;
    const b = Math.sin(f * d) / sinD;

    const x = a * Math.cos(lat1) * Math.cos(lon1) + b * Math.cos(lat2) * Math.cos(lon2);
    const y = a * Math.cos(lat1) * Math.sin(lon1) + b * Math.cos(lat2) * Math.sin(lon2);
    const z = a * Math.sin(lat1) + b * Math.sin(lat2);

    const lat = Math.atan2(z, Math.sqrt(x * x + y * y));
    const lon = Math.atan2(y, x);

    return {
        lat: lat * RAD_TO_DEG,
        lon: normalizeLongitude(lon * RAD_TO_DEG)
    };
}

/**
 * Subdivides a great circle leg into multiple equidistant sampling points with a maximum step distance in NM.
 */
export function subdivideLeg(p1: LatLon, p2: LatLon, maxStepNm: number = 20): LatLon[] {
    const totalDist = calculateDistanceNm(p1, p2);
    if (totalDist <= maxStepNm) {
        return [p1, p2];
    }

    const steps = Math.ceil(totalDist / maxStepNm);
    const points: LatLon[] = [];
    for (let i = 0; i <= steps; i++) {
        points.push(interpolateGreatCircle(p1, p2, i / steps));
    }
    return points;
}

/**
 * Calculates Cross Track Distance (XTD) from point p to Great Circle path from p1 to p2 in NM.
 * Positive = to the right of track, Negative = to the left of track.
 */
export function calculateCrossTrackDistanceNm(p: LatLon, p1: LatLon, p2: LatLon): number {
    const d13 = calculateDistanceNm(p1, p) / EARTH_RADIUS_NM;
    const brng13 = calculateInitialBearingDeg(p1, p) * DEG_TO_RAD;
    const brng12 = calculateInitialBearingDeg(p1, p2) * DEG_TO_RAD;

    const dXt = Math.asin(Math.sin(d13) * Math.sin(brng13 - brng12));
    return dXt * EARTH_RADIUS_NM;
}

/**
 * Normalizes longitude to [-180, 180] degrees.
 */
export function normalizeLongitude(lon: number): number {
    let l = lon % 360;
    if (l > 180) l -= 360;
    if (l < -180) l += 360;
    return l;
}

/**
 * Calculates bounding box of a collection of coordinates with safety margin.
 */
export function calculateBounds(points: LatLon[], marginDeg: number = 0.5) {
    if (!points.length) {
        return { minLat: -90, maxLat: 90, minLon: -180, maxLon: 180 };
    }
    let minLat = points[0].lat;
    let maxLat = points[0].lat;
    let minLon = points[0].lon;
    let maxLon = points[0].lon;

    for (const pt of points) {
        if (pt.lat < minLat) minLat = pt.lat;
        if (pt.lat > maxLat) maxLat = pt.lat;
        if (pt.lon < minLon) minLon = pt.lon;
        if (pt.lon > maxLon) maxLon = pt.lon;
    }

    return {
        minLat: Math.max(-90, minLat - marginDeg),
        maxLat: Math.min(90, maxLat + marginDeg),
        minLon: normalizeLongitude(minLon - marginDeg),
        maxLon: normalizeLongitude(maxLon + marginDeg)
    };
}

/**
 * Finds the exact interpolated geographical position and course heading along a route given a target distance in NM.
 */
export function interpolatePositionAlongRoute(waypoints: LatLon[], targetDistanceNm: number): { lat: number; lon: number; bearing: number } | null {
    if (!waypoints || waypoints.length === 0) return null;
    if (waypoints.length === 1) return { lat: waypoints[0].lat, lon: waypoints[0].lon, bearing: 0 };
    if (targetDistanceNm <= 0) {
        const brng = calculateInitialBearingDeg(waypoints[0], waypoints[1]);
        return { lat: waypoints[0].lat, lon: waypoints[0].lon, bearing: brng };
    }

    let accumulatedDistance = 0;
    for (let i = 0; i < waypoints.length - 1; i++) {
        const p1 = waypoints[i];
        const p2 = waypoints[i + 1];
        const legDist = calculateDistanceNm(p1, p2);

        if (accumulatedDistance + legDist >= targetDistanceNm || i === waypoints.length - 2) {
            const remainingDist = Math.max(0, targetDistanceNm - accumulatedDistance);
            const fraction = legDist > 0 ? Math.min(1.0, remainingDist / legDist) : 0;
            const pt = interpolateGreatCircle(p1, p2, fraction);
            const brng = calculateInitialBearingDeg(p1, p2);
            return { lat: pt.lat, lon: pt.lon, bearing: brng };
        }
        accumulatedDistance += legDist;
    }

    const last = waypoints[waypoints.length - 1];
    const prev = waypoints[waypoints.length - 2];
    return { lat: last.lat, lon: last.lon, bearing: calculateInitialBearingDeg(prev, last) };
}

