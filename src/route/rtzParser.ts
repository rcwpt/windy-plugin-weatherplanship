import { XMLParser } from 'fast-xml-parser';
import type { Waypoint, RouteMetadata } from '../types/route';
import { sanitizeXmlString, parseSafeFloat } from '../utils/validation';

export interface ParsedRtzResult {
    metadata: Partial<RouteMetadata>;
    waypoints: Waypoint[];
}

export function parseRtz(xmlContent: string): ParsedRtzResult {
    const cleanXml = sanitizeXmlString(xmlContent);
    const parser = new XMLParser({
        ignoreAttributes: false,
        attributeNamePrefix: '@_',
        allowBooleanAttributes: true
    });

    const parsed = parser.parse(cleanXml);
    if (!parsed || (!parsed.route && !parsed.Route)) {
        throw new Error('Invalid RTZ document: Missing <route> root element.');
    }

    const routeRoot = parsed.route || parsed.Route;
    const routeInfo = routeRoot.routeInfo || routeRoot.RouteInfo || {};
    
    const routeName = routeInfo['@_routeName'] || routeInfo.routeName || routeRoot['@_version'] ? `RTZ Route (${routeInfo['@_routeName'] || 'Imported'})` : 'RTZ Voyage';
    const vesselName = routeInfo['@_vesselName'] || routeInfo.vesselName || undefined;
    const imoNumber = routeInfo['@_vesselIMO'] || routeInfo.vesselIMO || undefined;
    const vesselDraft = parseSafeFloat(routeInfo['@_vesselDraft'] || routeInfo.vesselDraft, 0);

    const waypointsContainer = routeRoot.waypoints || routeRoot.Waypoints || {};
    let rawWpList = waypointsContainer.waypoint || waypointsContainer.Waypoint || [];
    if (!Array.isArray(rawWpList)) {
        rawWpList = [rawWpList];
    }

    if (rawWpList.length === 0) {
        throw new Error('RTZ file contains no valid <waypoint> entries.');
    }

    const waypoints: Waypoint[] = [];
    rawWpList.forEach((wp: any, idx: number) => {
        const id = wp['@_id'] || wp.id || `WP${(idx + 1).toString().padStart(2, '0')}`;
        const name = wp['@_name'] || wp.name || `WP ${(idx + 1).toString().padStart(2, '0')}`;
        const turnRadius = parseSafeFloat(wp['@_radius'] || wp.radius, 0);

        // Position can be in position child or attributes
        const pos = wp.position || wp.Position || {};
        let lat = parseSafeFloat(pos['@_lat'] || pos.lat || wp['@_lat'] || wp.lat);
        let lon = parseSafeFloat(pos['@_lon'] || pos.lon || wp['@_lon'] || wp.lon);

        // Leg information if present
        const leg = wp.leg || wp.Leg || {};
        const plannedSpeed = parseSafeFloat(leg['@_planSpeed'] || leg.planSpeed || leg['@_speedMax'] || leg.speedMax, 0);

        waypoints.push({
            id: String(id),
            index: idx + 1,
            name: String(name),
            lat,
            lon,
            turnRadiusNm: turnRadius > 0 ? turnRadius : undefined,
            plannedSpeedKnots: plannedSpeed > 0 ? plannedSpeed : undefined
        });
    });

    return {
        metadata: {
            routeName,
            vesselName,
            imoNumber,
            vesselDraftM: vesselDraft > 0 ? vesselDraft : undefined,
            format: 'RTZ'
        },
        waypoints
    };
}
