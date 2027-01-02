import type { GraphNode } from './marineGraph';
import type { OptimizationWeights } from '../types/routing';
import type { VesselProfile } from '../types/vessel';
import type { TropicalCyclone } from '../types/hazards';
import { calculateDistanceNm, calculateInitialBearingDeg } from '../utils/geo';
import { doesSegmentCrossLand } from './landMask';
import { isShallowOrLand } from './bathymetry';
import { fetchPointWeather } from '../weather/weatherProvider';
import { evaluateEdgeCost } from './costFunction';

type CachedWeather = Awaited<ReturnType<typeof fetchPointWeather>>;

// Coarse in-memory weather cache (2° x 2° grid, 6h time bucket) to prevent
// per-node HTTP storms during A* optimization.
const weatherGridCache = new Map<string, CachedWeather>();

async function fetchCachedWeather(lat: number, lon: number, timeUtc: number): Promise<CachedWeather> {
    const latBucket = Math.round(lat / 2) * 2;
    const lonBucket = Math.round(lon / 2) * 2;
    const timeBucket = Math.round(timeUtc / (6 * 3600 * 1000));
    const key = `${latBucket},${lonBucket},${timeBucket}`;

    const cached = weatherGridCache.get(key);
    if (cached) return cached;

    const wp = await fetchPointWeather({ lat, lon, timeUtc });
    weatherGridCache.set(key, wp);
    return wp;
}

export interface AStarState {
    node: GraphNode;
    gScore: number; // accumulated cost
    fScore: number; // gScore + heuristic
    timeUtc: number;
    parent?: AStarState;
    distanceNm: number;
}

export async function findOptimalOceanPath(
    stages: GraphNode[][],
    departureTimeUtc: number,
    profile: VesselProfile,
    weights: OptimizationWeights,
    cyclones: TropicalCyclone[] = [],
    onProgress?: (percent: number, message: string) => void
): Promise<{ path: GraphNode[]; totalCost: number; totalDurationHours: number } | null> {
    if (stages.length < 2) return null;

    const startNode = stages[0][0];
    const destNode = stages[stages.length - 1][0];
    const maxVesselSpeed = profile.designSpeedKnots + 3.0; // optimistic speed for admissible heuristic

    const stateMap = new Map<string, AStarState>();
    const openSet: AStarState[] = [];

    const startState: AStarState = {
        node: startNode,
        gScore: 0,
        fScore: calculateDistanceNm(startNode, destNode) / maxVesselSpeed,
        timeUtc: departureTimeUtc,
        distanceNm: 0
    };

    stateMap.set(startNode.id, startState);
    openSet.push(startState);

    // Dynamic stage-by-stage forward search
    for (let s = 0; s < stages.length - 1; s++) {
        const currentStageNodes = stages[s];
        const nextStageNodes = stages[s + 1];
        const progressPercent = Math.round((s / (stages.length - 1)) * 90);
        
        if (onProgress) {
            onProgress(progressPercent, `Evaluating weather & ocean currents for stage ${s + 1} of ${stages.length}...`);
        }

        // Allow UI event loop breathing
        await new Promise(resolve => setTimeout(resolve, 0));

        for (const curr of currentStageNodes) {
            const currState = stateMap.get(curr.id);
            if (!currState) continue;

            for (const next of nextStageNodes) {
                // Exempt coastal port approach radius (25 NM) around start & destination
                // so simplified continental hulls don't reject valid harbor departures/arrivals.
                const nearStart = calculateDistanceNm(curr, startNode) < 25;
                const nearDest = calculateDistanceNm(next, destNode) < 25;
                if (!nearStart && !nearDest) {
                    // Strict land avoidance: Reject any edge intersecting land polygons
                    if (doesSegmentCrossLand(curr, next, 12)) {
                        continue; // Impassable land barrier
                    }
                    // Bathymetry shallow-water check (when regional ETOPO180 DB is loaded)
                    const midLat = (curr.lat + next.lat) / 2;
                    const midLon = (curr.lon + next.lon) / 2;
                    if (isShallowOrLand(midLat, midLon, 15)) {
                        continue; // Too shallow or land
                    }
                }

                const dist = calculateDistanceNm(curr, next);
                const bearing = calculateInitialBearingDeg(curr, next);

                // Sample weather using coarse grid cache (2° x 2°, 6h bucket)
                const weather = await fetchCachedWeather(
                    (curr.lat + next.lat) / 2,
                    (curr.lon + next.lon) / 2,
                    currState.timeUtc
                );

                const edgeCost = evaluateEdgeCost(
                    curr,
                    next,
                    bearing,
                    weather,
                    profile,
                    weights,
                    cyclones
                );

                const tentativeG = currState.gScore + edgeCost.totalCost;
                const nextTimeUtc = currState.timeUtc + edgeCost.travelDurationHours * 3600 * 1000;
                const hScore = calculateDistanceNm(next, destNode) / maxVesselSpeed;
                const tentativeF = tentativeG + hScore;

                const existingState = stateMap.get(next.id);
                if (!existingState || tentativeG < existingState.gScore) {
                    const newState: AStarState = {
                        node: next,
                        gScore: tentativeG,
                        fScore: tentativeF,
                        timeUtc: nextTimeUtc,
                        parent: currState,
                        distanceNm: currState.distanceNm + dist
                    };
                    stateMap.set(next.id, newState);
                    openSet.push(newState);
                }
            }
        }
    }

    const finalDestState = stateMap.get(destNode.id);
    if (!finalDestState) {
        return null; // No navigable water path found
    }

    // Reconstruct path
    const path: GraphNode[] = [];
    let curr: AStarState | undefined = finalDestState;
    while (curr) {
        path.unshift(curr.node);
        curr = curr.parent;
    }

    const totalDurationHours = (finalDestState.timeUtc - departureTimeUtc) / (3600 * 1000);

    return {
        path,
        totalCost: finalDestState.gScore,
        totalDurationHours
    };
}
