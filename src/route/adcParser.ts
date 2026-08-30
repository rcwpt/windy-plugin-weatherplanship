import { XMLParser } from 'fast-xml-parser';
import type { Waypoint, RouteMetadata } from '../types/route';
import { sanitizeXmlString, parseSafeFloat } from '../utils/validation';

export interface ParsedAdcResult {
    metadata: Partial<RouteMetadata>;
    waypoints: Waypoint[];
}

export function parseAdc(content: string): ParsedAdcResult {
    const trimmed = content.trim();
    if (trimmed.startsWith('<')) {
        return parseAdcXml(trimmed);
    }
    return parseAdcText(trimmed);
}

function parseAdcXml(xmlContent: string): ParsedAdcResult {
    const cleanXml = sanitizeXmlString(xmlContent);
    const parser = new XMLParser({
        ignoreAttributes: false,
        attributeNamePrefix: '@_'
    });

    const parsed = parser.parse(cleanXml);
    const root = parsed.AdmiraltyPassagePlan || parsed.PassagePlan || parsed.AdmiraltyRoute || parsed.passage_plan || parsed;
    
    const routeName = root['@_name'] || root.RouteName || root.name || 'Admiralty Digital Route';
    const departurePort = root.DeparturePort || root.dep_port || undefined;
    const destinationPort = root.DestinationPort || root.dest_port || undefined;

    const wpsContainer = root.Waypoints || root.waypoints || root.WayPointList || root.WpList || root;
    let rawList = wpsContainer.Waypoint || wpsContainer.waypoint || wpsContainer.WP || [];
    if (!Array.isArray(rawList)) {
        rawList = [rawList];
    }

    if (rawList.length === 0) {
        throw new Error('ADC XML contains no identifiable waypoints.');
    }

    const waypoints: Waypoint[] = rawList.map((wp: any, idx: number) => {
        const id = wp['@_id'] || wp.Id || wp.Number || `WP${(idx + 1).toString().padStart(2, '0')}`;
        const name = wp['@_name'] || wp.Name || wp.WaypointName || `WP ${(idx + 1).toString().padStart(2, '0')}`;
        
        let lat = parseSafeFloat(wp['@_lat'] || wp.Lat || wp.Latitude);
        let lon = parseSafeFloat(wp['@_lon'] || wp.Lon || wp.Longitude);

        // Handle possible DMS strings in ADC
        if (typeof wp.Latitude === 'string' && /[NSEW]/i.test(wp.Latitude)) {
            lat = parseDmsToDecimal(wp.Latitude);
        }
        if (typeof wp.Longitude === 'string' && /[NSEW]/i.test(wp.Longitude)) {
            lon = parseDmsToDecimal(wp.Longitude);
        }

        const speed = parseSafeFloat(wp['@_speed'] || wp.Speed || wp.PlannedSpeed, 0);

        return {
            id: String(id),
            index: idx + 1,
            name: String(name),
            lat,
            lon,
            plannedSpeedKnots: speed > 0 ? speed : undefined
        };
    });

    return {
        metadata: {
            routeName: String(routeName),
            departurePort,
            destinationPort,
            format: 'ADC'
        },
        waypoints
    };
}

function parseAdcText(textContent: string): ParsedAdcResult {
    const lines = textContent.split(/\r?\n/).map(l => l.trim()).filter(l => l.length > 0);
    const waypoints: Waypoint[] = [];
    let routeName = 'Admiralty Route Table';

    lines.forEach((line, idx) => {
        if (/^(WP|No|Waypoint|Lat|Name|#)/i.test(line)) {
            // Header line
            return;
        }

        // Split by comma, tab, or multiple spaces
        const parts = line.split(/,|\t| {2,}/).map(p => p.trim());
        if (parts.length < 2) return;

        let name = '';
        let latStr = '';
        let lonStr = '';
        let speedStr = '';

        // Find which columns match latitude / longitude patterns
        const coordIndices: number[] = [];
        parts.forEach((p, pIdx) => {
            if (/[0-9.]+[°\s]+[0-9.]*['\s]*[NSEW]/i.test(p) || (pIdx > 0 && /^[+-]?[0-9]{1,3}\.[0-9]+$/.test(p) && coordIndices.length < 2)) {
                coordIndices.push(pIdx);
            }
        });

        if (coordIndices.length >= 2) {
            latStr = parts[coordIndices[0]];
            lonStr = parts[coordIndices[1]];
            // Name is earlier non-numeric part or part before coords
            for (let i = 0; i < coordIndices[0]; i++) {
                if (isNaN(parseFloat(parts[i])) || parts[i].length > 3) {
                    name = parts[i];
                }
            }
            if (coordIndices[1] + 1 < parts.length) {
                speedStr = parts[coordIndices[1] + 1];
            }
        } else if (parts.length >= 3) {
            if (isNaN(parseFloat(parts[0])) && !/[NSEW]/i.test(parts[0])) {
                name = parts[0];
                latStr = parts[1];
                lonStr = parts[2];
            } else {
                name = parts[1];
                latStr = parts[2];
                lonStr = parts[3] || parts[2];
            }
        } else {
            latStr = parts[0];
            lonStr = parts[1];
        }

        name = name || `WP ${(waypoints.length + 1).toString().padStart(2, '0')}`;
        const lat = /[NSEW]/i.test(latStr) ? parseDmsToDecimal(latStr) : parseSafeFloat(latStr);
        const lon = /[NSEW]/i.test(lonStr) ? parseDmsToDecimal(lonStr) : parseSafeFloat(lonStr);

        if (!isNaN(lat) && !isNaN(lon)) {
            const speed = parseSafeFloat(speedStr, 0);
            waypoints.push({
                id: `WP${(waypoints.length + 1).toString().padStart(2, '0')}`,
                index: waypoints.length + 1,
                name,
                lat,
                lon,
                plannedSpeedKnots: speed > 0 ? speed : undefined
            });
        }
    });

    if (waypoints.length === 0) {
        throw new Error('No valid coordinate rows found in ADC table.');
    }

    return {
        metadata: {
            routeName,
            format: 'ADC'
        },
        waypoints
    };
}

export function parseDmsToDecimal(dmsStr: string): number {
    if (!dmsStr) return NaN;
    const clean = dmsStr.trim().toUpperCase();
    const match = clean.match(/([0-9.]+)[°\s]+([0-9.]+)?['\s]*([0-9.]+)?["\s]*([NSEW])?/);
    if (!match) {
        return parseSafeFloat(clean);
    }

    const deg = parseFloat(match[1]) || 0;
    const min = parseFloat(match[2]) || 0;
    const sec = parseFloat(match[3]) || 0;
    const dir = match[4] || (clean.endsWith('S') || clean.endsWith('W') ? clean.slice(-1) : 'N');

    let dec = deg + min / 60 + sec / 3600;
    if (dir === 'S' || dir === 'W') {
        dec = -dec;
    }
    return dec;
}
