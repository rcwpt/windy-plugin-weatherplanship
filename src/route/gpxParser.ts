import { XMLParser } from 'fast-xml-parser';
import type { Waypoint, RouteMetadata } from '../types/route';
import { sanitizeXmlString, parseSafeFloat } from '../utils/validation';

export function parseGpx(xmlContent: string): { metadata: Partial<RouteMetadata>; waypoints: Waypoint[] } {
    const cleanXml = sanitizeXmlString(xmlContent);
    const parser = new XMLParser({
        ignoreAttributes: false,
        attributeNamePrefix: '@_'
    });

    const parsed = parser.parse(cleanXml);
    if (!parsed || (!parsed.gpx && !parsed.GPX)) {
        throw new Error('Invalid GPX document: Missing <gpx> root element.');
    }

    const gpx = parsed.gpx || parsed.GPX;
    const metadata = gpx.metadata || {};
    const routeName = metadata.name || gpx.rte?.name || gpx.trk?.name || 'GPX Marine Route';

    // Check for <rte><rtept>, then <trk><trkseg><trkpt>, then top-level <wpt>
    let rawPoints: any[] = [];
    if (gpx.rte) {
        const rte = Array.isArray(gpx.rte) ? gpx.rte[0] : gpx.rte;
        rawPoints = rte.rtept || [];
    } else if (gpx.trk) {
        const trk = Array.isArray(gpx.trk) ? gpx.trk[0] : gpx.trk;
        const trkseg = trk.trkseg ? (Array.isArray(trk.trkseg) ? trk.trkseg[0] : trk.trkseg) : trk;
        rawPoints = trkseg.trkpt || [];
    } else if (gpx.wpt) {
        rawPoints = gpx.wpt;
    }

    if (!Array.isArray(rawPoints)) {
        rawPoints = [rawPoints];
    }

    if (rawPoints.length === 0) {
        throw new Error('GPX file contains no route points or waypoints.');
    }

    const waypoints: Waypoint[] = rawPoints.map((pt, idx) => {
        const lat = parseSafeFloat(pt['@_lat'] || pt.lat);
        const lon = parseSafeFloat(pt['@_lon'] || pt.lon);
        const name = pt.name || pt['@_name'] || `WP ${(idx + 1).toString().padStart(2, '0')}`;
        const id = `WP${(idx + 1).toString().padStart(2, '0')}`;

        return {
            id,
            index: idx + 1,
            name: String(name),
            lat,
            lon
        };
    });

    return {
        metadata: {
            routeName: String(routeName),
            format: 'GPX'
        },
        waypoints
    };
}
