export interface Waypoint {
    id: string;
    index: number;
    name: string;
    lat: number;
    lon: number;
    plannedSpeedKnots?: number;
    turnRadiusNm?: number;
    legDistanceNm?: number;
    legBearingDeg?: number;
    portName?: string;
    notes?: string;
}

export interface RouteLeg {
    index: number;
    from: Waypoint;
    to: Waypoint;
    distanceNm: number;
    bearingDeg: number;
    subdivisionCount: number;
}

export interface RouteMetadata {
    routeName: string;
    vesselName?: string;
    callSign?: string;
    mmsi?: string;
    imoNumber?: string;
    vesselDraftM?: number;
    departurePort?: string;
    destinationPort?: string;
    departureTimeUtc: string; // ISO string
    departureTimezoneOffsetHours?: number; // e.g. +7, +8, -5
    vesselType?: string; // e.g. 'Container Vessel', 'Bulk Carrier'
    designSpeedKnots: number;
    format: 'RTZ' | 'ADC' | 'GPX' | 'CSV' | 'MANUAL';
    sourceFileName?: string;
    importedAtUtc: string;
}

export interface RouteStatistics {
    totalDistanceNm: number;
    waypointCount: number;
    averageLegLengthNm: number;
    maxLegLengthNm: number;
    initialBearingDeg: number;
    finalBearingDeg: number;
    bounds: {
        minLat: number;
        maxLat: number;
        minLon: number;
        maxLon: number;
    };
}

export interface NormalizedRoute {
    metadata: RouteMetadata;
    waypoints: Waypoint[];
    legs: RouteLeg[];
    stats: RouteStatistics;
}

export interface RouteValidationError {
    type: 'ERROR' | 'WARNING' | 'INFO';
    code: string;
    message: string;
    waypointIndex?: number;
    waypointId?: string;
    suggestedFix?: string;
    canAutoFix: boolean;
}

export interface ValidationReport {
    isValid: boolean;
    errors: RouteValidationError[];
    warnings: RouteValidationError[];
}
