import type { Waypoint, RouteLeg, NormalizedRoute, RouteMetadata, RouteStatistics } from '../types/route';
import { calculateDistanceNm, calculateInitialBearingDeg, calculateBounds } from '../utils/geo';
import { formatIsoUtc } from '../utils/time';

export function normalizeRoute(
    waypoints: Waypoint[],
    metadataPartial: Partial<RouteMetadata> = {}
): NormalizedRoute {
    if (!waypoints || waypoints.length < 2) {
        throw new Error('A valid marine route requires at least 2 waypoints (Departure and Destination).');
    }

    const defaultSpeed = metadataPartial.designSpeedKnots || 13.5;
    const defaultDeparture = metadataPartial.departureTimeUtc || formatIsoUtc(new Date());

    const updatedWaypoints: Waypoint[] = [];
    const legs: RouteLeg[] = [];
    let totalDistanceNm = 0;
    let maxLegLengthNm = 0;

    for (let i = 0; i < waypoints.length; i++) {
        const wp = { ...waypoints[i], index: i + 1 };
        
        if (i < waypoints.length - 1) {
            const nextWp = waypoints[i + 1];
            const dist = calculateDistanceNm(wp, nextWp);
            const brng = calculateInitialBearingDeg(wp, nextWp);

            wp.legDistanceNm = Number(dist.toFixed(2));
            wp.legBearingDeg = Number(brng.toFixed(1));

            totalDistanceNm += dist;
            if (dist > maxLegLengthNm) maxLegLengthNm = dist;

            // Compute default sampling subdivisions (approx 15-20 NM per sample)
            const subdivisions = Math.max(1, Math.ceil(dist / 20));

            legs.push({
                index: i + 1,
                from: wp,
                to: nextWp,
                distanceNm: Number(dist.toFixed(2)),
                bearingDeg: Number(brng.toFixed(1)),
                subdivisionCount: subdivisions
            });
        }

        updatedWaypoints.push(wp);
    }

    const initialBearing = legs.length > 0 ? legs[0].bearingDeg : 0;
    const finalBearing = legs.length > 0 ? legs[legs.length - 1].bearingDeg : 0;
    const bounds = calculateBounds(updatedWaypoints, 1.0);

    const stats: RouteStatistics = {
        totalDistanceNm: Number(totalDistanceNm.toFixed(2)),
        waypointCount: updatedWaypoints.length,
        averageLegLengthNm: Number((totalDistanceNm / (updatedWaypoints.length - 1)).toFixed(2)),
        maxLegLengthNm: Number(maxLegLengthNm.toFixed(2)),
        initialBearingDeg: initialBearing,
        finalBearingDeg: finalBearing,
        bounds
    };

    const metadata: RouteMetadata = {
        routeName: metadataPartial.routeName || 'Voyage Plan',
        vesselName: metadataPartial.vesselName || 'M/V Ocean Voyager',
        callSign: metadataPartial.callSign,
        mmsi: metadataPartial.mmsi,
        imoNumber: metadataPartial.imoNumber,
        vesselDraftM: metadataPartial.vesselDraftM,
        departurePort: metadataPartial.departurePort || updatedWaypoints[0].name,
        destinationPort: metadataPartial.destinationPort || updatedWaypoints[updatedWaypoints.length - 1].name,
        departureTimeUtc: defaultDeparture,
        departureTimezoneOffsetHours: metadataPartial.departureTimezoneOffsetHours !== undefined ? metadataPartial.departureTimezoneOffsetHours : 7,
        vesselType: metadataPartial.vesselType || 'Container Vessel',
        designSpeedKnots: defaultSpeed,
        format: metadataPartial.format || 'MANUAL',
        sourceFileName: metadataPartial.sourceFileName,
        importedAtUtc: metadataPartial.importedAtUtc || formatIsoUtc(new Date())
    };

    return {
        metadata,
        waypoints: updatedWaypoints,
        legs,
        stats
    };
}
