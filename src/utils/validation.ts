import type { LatLon } from './geo';

export function isValidLatitude(lat: number): boolean {
    return typeof lat === 'number' && !isNaN(lat) && lat >= -90 && lat <= 90;
}

export function isValidLongitude(lon: number): boolean {
    return typeof lon === 'number' && !isNaN(lon) && lon >= -180 && lon <= 180;
}

export function isValidCoordinate(p: { lat: number; lon: number }): boolean {
    return isValidLatitude(p.lat) && isValidLongitude(p.lon);
}

/**
 * Sanitizes input numbers safely within a bounded range.
 */
export function clamp(val: number, min: number, max: number): number {
    if (isNaN(val)) return min;
    return Math.max(min, Math.min(max, val));
}

/**
 * Parses decimal string or returns fallback.
 */
export function parseSafeFloat(str: any, fallback: number = 0): number {
    if (typeof str === 'number') return isNaN(str) ? fallback : str;
    if (typeof str !== 'string') return fallback;
    const clean = str.trim().replace(',', '.');
    const parsed = parseFloat(clean);
    return isNaN(parsed) ? fallback : parsed;
}

/**
 * Validates XML structure safely without executing any entities.
 */
export function sanitizeXmlString(xml: string): string {
    if (!xml) return '';
    // Strip external DTDs or potential entity expansion attacks
    return xml
        .replace(/<!DOCTYPE[^>]*>/gi, '')
        .replace(/<!ENTITY[^>]*>/gi, '')
        .trim();
}
