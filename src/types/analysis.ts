import type { Waypoint, RouteLeg, NormalizedRoute } from './route';
import type { WeatherSample } from './weather';
import type { SpeedAnalysisResult } from './vessel';
import type { RiskLevel, OverallHazardAssessment } from './hazards';

export interface SubSampleAnalysis {
    lat: number;
    lon: number;
    distanceAlongLegNm: number;
    timeUtc: number;
    weather: WeatherSample;
    speedResult: SpeedAnalysisResult;
    travelDurationHours: number;
    risk: RiskLevel;
}

export interface LegAnalysis {
    legIndex: number;
    from: Waypoint;
    to: Waypoint;
    distanceNm: number;
    bearingDeg: number;
    departureTimeUtc: string;
    arrivalTimeUtc: string;
    travelDurationHours: number;
    
    // Performance & Weather Averages along leg
    designSpeedKnots: number;
    avgSpeedThroughWaterKnots: number;
    avgEstimatedSogKnots: number;
    avgCurrentEffectKnots: number;
    avgWindPenaltyKnots: number;
    avgWavePenaltyKnots: number;
    avgSwellPenaltyKnots: number;
    
    // Weather summary
    avgWindSpeedKnots: number;
    maxWindSpeedKnots: number;
    dominantWindDirDeg: number;
    avgWaveHeightM: number;
    maxWaveHeightM: number;
    dominantWaveDirDeg: number;
    avgSwellHeightM: number;
    avgCurrentSpeedKnots: number;
    
    highestRisk: RiskLevel;
    riskReasons: string[];
    samples: SubSampleAnalysis[];
}

export interface VoyageSummary {
    totalDistanceNm: number;
    departureTimeUtc: string;
    originalEtaUtc: string; // purely design speed
    weatherAdjustedEtaUtc: string; // accounting for environmental effects
    weatherDelayHours: number; // positive = delayed, negative = earlier
    
    avgEstimatedSogKnots: number;
    designSpeedKnots: number;
    totalVoyageDurationHours: number;
    
    maxWaveHeightM: number;
    maxWindSpeedKnots: number;
    maxCurrentSpeedKnots: number;
    maxSwellHeightM: number;
    
    netCurrentContributionHours: number; // time saved or lost from current
    netWindLossHours: number;
    netWaveLossHours: number;
    
    hazardAssessment: OverallHazardAssessment;
    forecastModelUsed: string;
    calculatedAtUtc: string;
}

export interface RouteAnalysis {
    route: NormalizedRoute;
    summary: VoyageSummary;
    legs: LegAnalysis[];
}

export interface RouteComparison {
    original: RouteAnalysis;
    optimized: RouteAnalysis;
    deltaDistanceNm: number;
    deltaVoyageDurationHours: number;
    deltaMaxWaveHeightM: number;
    deltaMaxWindKnots: number;
    deltaAverageSogKnots: number;
    summaryRecommendation: string;
    keyPoints: string[];
}
