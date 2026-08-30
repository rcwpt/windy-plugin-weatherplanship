import type { Waypoint, RouteMetadata } from '../types/route';
import { parseSafeFloat } from '../utils/validation';
import { parseDmsToDecimal } from './adcParser';

export function parseCsv(csvContent: string): { metadata: Partial<RouteMetadata>; waypoints: Waypoint[] } {
    // Check if input is a Windy Route Planner URL or semicolon-separated coordinate list
    if (csvContent.includes('/route-planner/') || (csvContent.includes(';') && !csvContent.includes('\n'))) {
        let coordStr = csvContent.trim();
        if (coordStr.includes('/route-planner/')) {
            const match = coordStr.match(/\/route-planner\/[a-z0-9_-]+\/([^?#]+)/i);
            if (match && match[1]) {
                coordStr = match[1];
            }
        }
        const pairs = coordStr.split(';').map(p => p.trim()).filter(p => p.length > 0);
        if (pairs.length >= 2) {
            const wps: Waypoint[] = [];
            pairs.forEach((pair) => {
                const parts = pair.split(',').map(s => s.trim());
                if (parts.length >= 2) {
                    const lat = parseSafeFloat(parts[0]);
                    const lon = parseSafeFloat(parts[1]);
                    if (!isNaN(lat) && !isNaN(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180) {
                        wps.push({
                            id: String(wps.length + 1),
                            index: wps.length + 1,
                            name: `WP ${String(wps.length + 1).padStart(3, '0')}`,
                            lat,
                            lon
                        });
                    }
                }
            });
            if (wps.length >= 2) {
                return {
                    metadata: {
                        routeName: 'Windy Route Import',
                        format: 'CSV'
                    },
                    waypoints: wps
                };
            }
        }
    }

    const lines = csvContent.split(/\r?\n/).map(l => l.trim()).filter(l => l.length > 0);
    if (lines.length === 0) {
        throw new Error('CSV route content is empty.');
    }

    const waypoints: Waypoint[] = [];
    let latIdx = -1;
    let lonIdx = -1;
    let nameIdx = -1;
    let speedIdx = -1;
    let hasHeader = false;

    // Detect delimiter
    const firstLine = lines[0];
    const delimiter = firstLine.includes(';') ? ';' : firstLine.includes('\t') ? '\t' : ',';
    const headerCols = firstLine.split(delimiter).map(c => c.trim().toLowerCase());

    headerCols.forEach((col, idx) => {
        if (/^(lat|latitude|y|pos_lat)/i.test(col)) latIdx = idx;
        else if (/^(lon|long|longitude|x|pos_lon)/i.test(col)) lonIdx = idx;
        else if (/^(name|wp|waypoint|label|id|title)/i.test(col)) nameIdx = idx;
        else if (/^(speed|spd|plan_speed|knots)/i.test(col)) speedIdx = idx;
    });

    let startLine = 0;
    if (latIdx !== -1 && lonIdx !== -1) {
        hasHeader = true;
        startLine = 1;
    } else {
        // Fallback default column assumption: Name, Lat, Lon or Lat, Lon
        const sampleCols = firstLine.split(delimiter).map(c => c.trim());
        if (sampleCols.length >= 3 && isNaN(parseFloat(sampleCols[0]))) {
            nameIdx = 0;
            latIdx = 1;
            lonIdx = 2;
        } else {
            latIdx = 0;
            lonIdx = 1;
        }
    }

    for (let i = startLine; i < lines.length; i++) {
        const line = lines[i];
        if (line.startsWith('#') || line.startsWith('//')) continue;
        
        const cols = line.split(delimiter).map(c => c.trim());
        if (cols.length <= Math.max(latIdx, lonIdx)) continue;

        const latRaw = cols[latIdx];
        const lonRaw = cols[lonIdx];
        if (!latRaw || !lonRaw) continue;

        const lat = /[NSEW]/i.test(latRaw) ? parseDmsToDecimal(latRaw) : parseSafeFloat(latRaw);
        const lon = /[NSEW]/i.test(lonRaw) ? parseDmsToDecimal(lonRaw) : parseSafeFloat(lonRaw);

        if (isNaN(lat) || isNaN(lon)) continue;

        let name = `WP ${(waypoints.length + 1).toString().padStart(2, '0')}`;
        if (nameIdx !== -1 && cols[nameIdx]) {
            name = cols[nameIdx];
        }

        let plannedSpeed: number | undefined = undefined;
        if (speedIdx !== -1 && cols[speedIdx]) {
            const spd = parseSafeFloat(cols[speedIdx]);
            if (spd > 0) plannedSpeed = spd;
        }

        waypoints.push({
            id: `WP${(waypoints.length + 1).toString().padStart(2, '0')}`,
            index: waypoints.length + 1,
            name,
            lat,
            lon,
            plannedSpeedKnots: plannedSpeed
        });
    }

    if (waypoints.length === 0) {
        throw new Error('Could not parse any valid coordinate pairs from CSV.');
    }

    return {
        metadata: {
            routeName: 'CSV Waypoint Route',
            format: 'CSV'
        },
        waypoints
    };
}
