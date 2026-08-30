import type { GraphNode } from './marineGraph';
import type { Waypoint } from '../types/route';
import { calculateDistanceNm, calculateCrossTrackDistanceNm } from '../utils/geo';
import { doesSegmentCrossLand } from './landMask';

/**
 * Simplifies a dense graph path using an ocean-safe Douglas-Peucker reduction.
 * Ensures the simplified polyline never cuts across land.
 */
export function simplifyOceanPath(
    rawNodes: GraphNode[],
    toleranceNm: number = 25
): Waypoint[] {
    if (rawNodes.length <= 2) {
        return rawNodes.map((n, idx) => ({
            id: `OPT_${(idx + 1).toString().padStart(2, '0')}`,
            index: idx + 1,
            name: idx === 0 ? 'Departure' : idx === rawNodes.length - 1 ? 'Destination' : `WP ${(idx + 1).toString().padStart(2, '0')}`,
            lat: n.lat,
            lon: n.lon
        }));
    }

    const simplifiedNodes = douglasPeuckerOcean(rawNodes, toleranceNm);

    return simplifiedNodes.map((n, idx) => ({
        id: `OPT_${(idx + 1).toString().padStart(2, '0')}`,
        index: idx + 1,
        name: idx === 0 ? 'Departure' : idx === simplifiedNodes.length - 1 ? 'Destination' : `WP ${(idx + 1).toString().padStart(2, '0')}`,
        lat: n.lat,
        lon: n.lon
    }));
}

function douglasPeuckerOcean(points: GraphNode[], tolerance: number): GraphNode[] {
    if (points.length <= 2) return points;

    let maxDist = 0;
    let maxIdx = 0;
    const start = points[0];
    const end = points[points.length - 1];

    for (let i = 1; i < points.length - 1; i++) {
        const d = Math.abs(calculateCrossTrackDistanceNm(points[i], start, end));
        if (d > maxDist) {
            maxDist = d;
            maxIdx = i;
        }
    }

    // If candidate simplified edge crosses land, we MUST subdivide regardless of tolerance
    const directCrossesLand = doesSegmentCrossLand(start, end, 8);

    if (maxDist > tolerance || directCrossesLand) {
        const left = douglasPeuckerOcean(points.slice(0, maxIdx + 1), tolerance);
        const right = douglasPeuckerOcean(points.slice(maxIdx), tolerance);
        return [...left.slice(0, left.length - 1), ...right];
    } else {
        return [start, end];
    }
}
