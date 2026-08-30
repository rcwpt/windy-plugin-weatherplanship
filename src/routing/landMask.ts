import type { LatLon } from '../utils/geo';
import { calculateDistanceNm, interpolateGreatCircle } from '../utils/geo';

// Simplified global continental land polygons in [lat, lon] coordinates
// High-efficiency geometric hulls for continents and major islands
export const CONTINENTAL_POLYGONS: [number, number][][] = [
    // North America
    [
        [70, -165], [72, -130], [70, -75], [60, -65], [45, -60], [40, -73], [30, -81],
        [25, -80], [20, -90], [15, -92], [10, -84], [8.5, -79.5], [8.5, -83],
        [15, -95], [22, -106], [32, -117], [38, -123], [48, -125], [58, -135], [60, -145], [65, -168]
    ],
    // South America
    [
        [11, -73], [10, -62], [5, -52], [-5, -35], [-22, -41], [-35, -55], [-54, -67],
        [-55, -73], [-45, -75], [-30, -72], [-15, -76], [-5, -81], [5, -77], [8.5, -77.5]
    ],
    // Eurasia (Europe + Asia mainland)
    [
        [71, 28], [70, 60], [73, 110], [68, 170], [60, 162], [53, 142], [43, 132],
        [38, 119], [30, 122], [22, 114], [10, 107], [1.3, 103.5], [10, 99], [22, 89],
        [10, 80], [23, 70], [25, 62], [28, 50], [13, 44], [28, 34], [31, 32.5],
        [36, 36], [41, 29], [40, 23], [37, 15], [36, -5.3], [43, -9], [48, -4.7],
        [54, 8], [58, 10], [60, 5], [70, 20]
    ],
    // Africa
    [
        [36, -5.3], [37, 10], [32, 32], [28, 34], [12, 44], [10, 51], [-5, 40],
        [-25, 33], [-34.5, 20], [-34, 18], [-15, 12], [4, 9], [5, -5], [15, -17], [35, -6]
    ],
    // Australia
    [
        [-11, 142], [-15, 145], [-25, 153], [-37, 150], [-38, 145], [-35, 116],
        [-22, 114], [-16, 123], [-12, 132]
    ],
    // Greenland
    [
        [83, -35], [76, -18], [65, -39], [60, -44], [67, -54], [78, -70]
    ],
    // UK & Ireland (approximate hull)
    [
        [58.5, -3], [58, -5], [55, -6], [51, -5], [50, -5], [51, 1], [53, 0], [56, -2]
    ],
    // Japan Main Islands
    [
        [45.5, 142], [43, 145], [35, 140], [33, 132], [34, 129], [37, 137], [41, 140]
    ]
];

// Explicit international navigable straits / canals / corridors (Never blocked as land)
export const NAVIGABLE_CORRIDORS: { name: string; bounds: { minLat: number; maxLat: number; minLon: number; maxLon: number } }[] = [
    { name: 'Strait of Gibraltar', bounds: { minLat: 35.8, maxLat: 36.2, minLon: -5.8, maxLon: -5.2 } },
    { name: 'English Channel', bounds: { minLat: 49.5, maxLat: 51.5, minLon: -5.0, maxLon: 2.0 } },
    { name: 'Strait of Malacca', bounds: { minLat: 1.0, maxLat: 5.5, minLon: 98.0, maxLon: 104.0 } },
    { name: 'Singapore Strait', bounds: { minLat: 1.1, maxLat: 1.4, minLon: 103.5, maxLon: 104.3 } },
    { name: 'Bab-el-Mandeb', bounds: { minLat: 12.4, maxLat: 13.0, minLon: 43.1, maxLon: 43.6 } },
    { name: 'Suez Canal Approach', bounds: { minLat: 27.5, maxLat: 31.5, minLon: 32.0, maxLon: 33.5 } },
    { name: 'Panama Canal Approach', bounds: { minLat: 8.5, maxLat: 9.5, minLon: -80.0, maxLon: -79.3 } },
    { name: 'Dover Strait', bounds: { minLat: 50.8, maxLat: 51.3, minLon: 1.1, maxLon: 1.9 } },
    { name: 'Sunda Strait', bounds: { minLat: -6.1, maxLat: -5.7, minLon: 105.5, maxLon: 106.1 } },
    { name: 'Lombok Strait', bounds: { minLat: -8.8, maxLat: -8.2, minLon: 115.5, maxLon: 116.0 } },
    { name: 'Tsugaru Strait', bounds: { minLat: 41.3, maxLat: 41.7, minLon: 140.2, maxLon: 141.5 } }
];

/**
 * Checks if a single coordinate is on land.
 * Returns true if ON LAND, false if NAVIGABLE OCEAN.
 */
export function isPointOnLand(point: LatLon): boolean {
    const lat = point.lat;
    const lon = point.lon;

    // Check if point is inside any designated navigable shipping corridor
    for (const corridor of NAVIGABLE_CORRIDORS) {
        const b = corridor.bounds;
        if (lat >= b.minLat && lat <= b.maxLat && lon >= b.minLon && lon <= b.maxLon) {
            return false; // Explicitly open water corridor
        }
    }

    // Check against continental land polygons
    for (const poly of CONTINENTAL_POLYGONS) {
        if (isPointInPolygon(lat, lon, poly)) {
            return true;
        }
    }

    return false;
}

/**
 * Checks if a route segment (straight line or Great Circle arc between p1 and p2) intersects land.
 * Uses adaptive sub-sampling along the arc.
 */
export function doesSegmentCrossLand(p1: LatLon, p2: LatLon, checkResolutionNm: number = 10): boolean {
    const dist = calculateDistanceNm(p1, p2);
    const steps = Math.max(2, Math.ceil(dist / checkResolutionNm));

    for (let i = 0; i <= steps; i++) {
        const pt = interpolateGreatCircle(p1, p2, i / steps);
        if (isPointOnLand(pt)) {
            return true;
        }
    }

    return false;
}

/**
 * Standard Ray-Casting algorithm for point-in-polygon testing on lat/lon plane.
 */
function isPointInPolygon(lat: number, lon: number, polygon: [number, number][]): boolean {
    let inside = false;
    for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
        const xi = polygon[i][1], yi = polygon[i][0];
        const xj = polygon[j][1], yj = polygon[j][0];

        const intersect = ((yi > lat) !== (yj > lat)) &&
            (lon < (xj - xi) * (lat - yi) / (yj - yi + 1e-12) + xi);
        if (intersect) inside = !inside;
    }
    return inside;
}
