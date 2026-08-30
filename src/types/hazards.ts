export type RiskLevel = 'SAFE' | 'CAUTION' | 'WARNING' | 'DANGER' | 'EXTREME';

export interface CycloneTrackPoint {
    timeUtc: number;
    lat: number;
    lon: number;
    windSpeedKnots: number;
    pressureHpa?: number;
    category?: string; // e.g. "Cat 1", "Super Typhoon"
    galeRadiusNm?: number;
}

export interface TropicalCyclone {
    id: string;
    name: string;
    basin: string; // e.g. "W-Pac", "N-Atl", "N-Ind"
    currentPosition: {
        lat: number;
        lon: number;
        timeUtc: number;
    };
    movementDirectionDeg: number;
    movementSpeedKnots: number;
    maxWindKnots: number;
    centralPressureHpa?: number;
    forecastTrack: CycloneTrackPoint[];
    dangerRadiusNm: number;
}

export interface CycloneIntersectionRisk {
    cyclone: TropicalCyclone;
    closestPointOfApproachNm: number;
    timeAtCpaUtc: string;
    vesselLatAtCpa: number;
    vesselLonAtCpa: number;
    cycloneLatAtCpa: number;
    cycloneLonAtCpa: number;
    riskLevel: RiskLevel;
    recommendedAction: string;
}

export interface HazardItem {
    id: string;
    category: 'WAVE' | 'WIND' | 'SWELL' | 'CURRENT' | 'CYCLONE' | 'NAVIGATIONAL';
    riskLevel: RiskLevel;
    title: string;
    description: string;
    locationDescription: string;
    legIndex?: number;
    waypointId?: string;
    lat: number;
    lon: number;
    valueFormatted: string;
    thresholdFormatted: string;
}

export interface OverallHazardAssessment {
    highestRisk: RiskLevel;
    hazardCount: number;
    hazards: HazardItem[];
    cycloneRisks: CycloneIntersectionRisk[];
    safetySummary: string;
}
