import type { NormalizedRoute, ValidationReport } from '../types/route';
import { parseRtz } from './rtzParser';
import { parseAdc } from './adcParser';
import { parseGpx } from './gpxParser';
import { parseCsv } from './csvParser';
import { validateWaypoints, autoFixWaypoints } from './routeValidator';
import { normalizeRoute } from './routeNormalizer';

export interface ImportResult {
    success: boolean;
    route?: NormalizedRoute;
    validation?: ValidationReport;
    error?: string;
    rawFormatDetected?: 'RTZ' | 'ADC' | 'GPX' | 'CSV' | 'MANUAL';
}

export function detectFormat(content: string, fileName: string = ''): 'RTZ' | 'ADC' | 'GPX' | 'CSV' | 'MANUAL' {
    const ext = fileName.split('.').pop()?.toLowerCase();
    if (ext === 'rtz') return 'RTZ';
    if (ext === 'gpx') return 'GPX';
    if (ext === 'csv' || ext === 'txt') return 'CSV';

    const trimmed = content.trim();
    if (trimmed.includes('<route') && trimmed.includes('<waypoints>')) return 'RTZ';
    if (trimmed.includes('<gpx')) return 'GPX';
    if (trimmed.includes('<AdmiraltyPassagePlan') || trimmed.includes('<PassagePlan>') || /WP No\s*,\s*Lat/i.test(trimmed)) return 'ADC';
    if (trimmed.startsWith('<')) return 'RTZ'; // Attempt XML parse
    return 'CSV';
}

export function importRouteData(
    rawContent: string,
    fileName: string = '',
    options: { autoFix?: boolean; designSpeedKnots?: number; departureTimeUtc?: string } = {}
): ImportResult {
    try {
        if (!rawContent || !rawContent.trim()) {
            return { success: false, error: 'Empty file content provided.' };
        }

        const format = detectFormat(rawContent, fileName);
        let parsed: { metadata: any; waypoints: any[] };

        switch (format) {
            case 'RTZ':
                parsed = parseRtz(rawContent);
                break;
            case 'ADC':
                parsed = parseAdc(rawContent);
                break;
            case 'GPX':
                parsed = parseGpx(rawContent);
                break;
            case 'CSV':
            case 'MANUAL':
            default:
                parsed = parseCsv(rawContent);
                break;
        }

        let waypoints = parsed.waypoints;
        let validation = validateWaypoints(waypoints);

        if (!validation.isValid && options.autoFix) {
            waypoints = autoFixWaypoints(waypoints);
            validation = validateWaypoints(waypoints);
        }

        if (!validation.isValid) {
            return {
                success: false,
                validation,
                rawFormatDetected: format,
                error: validation.errors[0]?.message || 'Route contains critical validation errors.'
            };
        }

        parsed.metadata.sourceFileName = fileName;
        parsed.metadata.format = format;
        if (options.designSpeedKnots) {
            parsed.metadata.designSpeedKnots = options.designSpeedKnots;
        }
        if (options.departureTimeUtc) {
            parsed.metadata.departureTimeUtc = options.departureTimeUtc;
        }

        const normalized = normalizeRoute(waypoints, parsed.metadata);
        return {
            success: true,
            route: normalized,
            validation,
            rawFormatDetected: format
        };
    } catch (err: any) {
        return {
            success: false,
            error: err?.message || 'Failed to parse route file.'
        };
    }
}
