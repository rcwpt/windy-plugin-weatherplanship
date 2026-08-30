import type { NormalizedRoute } from '../types/route';

/**
 * Generates an IEC 61174 Edition 4 compliant RTZ 1.1 XML Route Exchange document.
 */
export function exportRouteToRtz(route: NormalizedRoute): string {
    const xmlHeader = '<?xml version="1.0" encoding="UTF-8"?>';
    const rtzOpen = '<route version="1.1" xmlns="http://www.cirm.org/RTZ/1/1" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:schemaLocation="http://www.cirm.org/RTZ/1/1 RouteExchangeFormat.xsd">';

    let xml = `${xmlHeader}\n${rtzOpen}\n`;
    xml += `  <routeInfo routeName="${escapeXml(route.metadata.routeName)}"`;
    if (route.metadata.vesselName) xml += ` vesselName="${escapeXml(route.metadata.vesselName)}"`;
    if (route.metadata.imoNumber) xml += ` vesselIMO="${escapeXml(route.metadata.imoNumber)}"`;
    if (route.metadata.vesselDraftM) xml += ` vesselDraft="${route.metadata.vesselDraftM}"`;
    xml += `/>\n`;

    xml += `  <waypoints>\n`;
    route.waypoints.forEach((wp, idx) => {
        const radius = wp.turnRadiusNm || 0.5;
        const planSpeed = wp.plannedSpeedKnots || route.metadata.designSpeedKnots || 13.5;
        xml += `    <waypoint id="${idx + 1}" name="${escapeXml(wp.name)}" radius="${radius}">\n`;
        xml += `      <position lat="${wp.lat.toFixed(6)}" lon="${wp.lon.toFixed(6)}"/>\n`;
        if (idx < route.waypoints.length - 1) {
            xml += `      <leg planSpeed="${planSpeed.toFixed(2)}" speedMin="5.0" speedMax="25.0"/>\n`;
        }
        xml += `    </waypoint>\n`;
    });
    xml += `  </waypoints>\n`;
    xml += `</route>`;

    return xml;
}

function escapeXml(unsafe: string): string {
    return (unsafe || '').replace(/[<>&'"]/g, (c) => {
        switch (c) {
            case '<': return '&lt;';
            case '>': return '&gt;';
            case '&': return '&amp;';
            case '\'': return '&apos;';
            case '"': return '&quot;';
            default: return c;
        }
    });
}
