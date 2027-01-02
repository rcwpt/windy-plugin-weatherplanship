/**
 * Regional NOAA ETOPO180 Bathymetry Helper
 * Source: D:\SHIP\Navigation\ENC Manager Pro v2\sir099_v2\bathymetry_data.js
 * Coverage: -15..45N, 90..155E (4 arc-min / ~4 NM grid, base64 Int16LE elevation in meters)
 * Negative values = underwater depth (m); >= 0 = land.
 *
 * NOTE: Heuristic for routing & shallow-water avoidance ONLY.
 * NEVER replaces official ENC depths for UKC calculations.
 */

export interface BathymetryMeta {
    latMin: number;
    latMax: number;
    lonMin: number;
    lonMax: number;
    stepLat: number;
    stepLon: number;
    rows: number;
    cols: number;
}

interface BathymetryStore {
    meta: BathymetryMeta;
    data: Int16Array;
}

let cachedStore: BathymetryStore | null = null;
let attemptedInit = false;

function decodeBase64ToInt16(b64: string): Int16Array {
    const binary = atob(b64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
    }
    return new Int16Array(bytes.buffer);
}

/**
 * Attempts to read the offline bathymetry DB if attached to window (e.g. SIR099_BATHY).
 * Fails silently with null when not loaded so the plugin stays lightweight.
 */
export function getBathymetryStore(): BathymetryStore | null {
    if (cachedStore) return cachedStore;
    if (attemptedInit) return null;
    attemptedInit = true;

    try {
        const g = (typeof window !== 'undefined' ? window : globalThis) as any;
        const raw = g.SIR099_BATHY;
        if (raw && raw.meta && typeof raw.b64 === 'string') {
            cachedStore = {
                meta: raw.meta,
                data: decodeBase64ToInt16(raw.b64)
            };
            return cachedStore;
        }
        if (raw && typeof raw.getDepth === 'function') {
            return null; // Handled via fallback below
        }
    } catch {
        // Ignore decode errors
    }
    return null;
}

/**
 * Returns elevation in meters at (lat, lon):
 * - Negative value = water depth (e.g. -45 means 45m deep)
 * - >= 0 = land
 * - null = outside regional ETOPO180 coverage or DB not loaded
 */
export function getBathymetryElevationM(lat: number, lon: number): number | null {
    const g = (typeof window !== 'undefined' ? window : globalThis) as any;
    if (g?.SIR099_BATHY && typeof g.SIR099_BATHY.getElevation === 'function') {
        const val = g.SIR099_BATHY.getElevation(lat, lon);
        return typeof val === 'number' ? val : null;
    }

    const store = getBathymetryStore();
    if (!store) return null;

    const m = store.meta;
    if (lat < m.latMin || lat > m.latMax || lon < m.lonMin || lon > m.lonMax) {
        return null;
    }

    const r = Math.round((lat - m.latMin) / m.stepLat);
    const c = Math.round((lon - m.lonMin) / m.stepLon);
    if (r < 0 || r >= m.rows || c < 0 || c >= m.cols) return null;

    return store.data[r * m.cols + c];
}

/**
 * Returns true if (lat, lon) is land or shallower than minSafeDepthM (meters).
 * Returns false if outside coverage or DB unavailable (defers to landMask polygons).
 */
export function isShallowOrLand(lat: number, lon: number, minSafeDepthM = 15): boolean {
    const elev = getBathymetryElevationM(lat, lon);
    if (elev === null) return false;
    return elev >= -minSafeDepthM;
}
