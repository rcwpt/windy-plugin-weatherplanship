import type { Waypoint, RouteLeg, NormalizedRoute } from './route';
import type { WeatherSample } from './weather';
import type { SpeedAnalysisResult } from './vessel';
import type { RiskLevel } from './hazards';

export type OptimizationMode = 'FASTEST' | 'WEATHER_SAFER' | 'FUEL_EFFICIENCY' | 'BALANCED';

export interface OptimizationWeights {
    etaWeight: number; // 0 to 100
    waveSafetyWeight: number; // 0 to 100
    windWeight: number; // 0 to 100
    currentWeight: number; // 0 to 100
    cycloneSafetyWeight: number; // 0 to 100
    distanceWeight: number; // 0 to 100
}

export interface RoutingNode {
    id: string;
    lat: number;
    lon: number;
    gScore: number; // actual cost from start
    fScore: number; // gScore + heuristic
    timeUtc: number;
    parent?: RoutingNode;
    speedKnots: number;
}

export interface OptimizationProgress {
    phase: string;
    percent: number;
    nodesEvaluated: number;
    currentCost: number;
    message: string;
}

export interface OptimizationResult {
    success: boolean;
    mode: OptimizationMode;
    weights: OptimizationWeights;
    optimizedRoute: NormalizedRoute;
    executionTimeMs: number;
    nodesSearched: number;
    savingsHours: number;
    distanceDeltaNm: number;
    explanation: string[];
    summaryMessage: string;
}
