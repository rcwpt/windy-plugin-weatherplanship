import type { GraphNode } from './marineGraph';
import type { OptimizationWeights } from '../types/routing';
import type { VesselProfile } from '../types/vessel';
import type { TropicalCyclone } from '../types/hazards';
import { calculateDistanceNm, calculateInitialBearingDeg } from '../utils/geo';
import { doesSegmentCrossLand } from './landMask';
import { fetchPointWeather } from '../weather/weatherProvider';
import { evaluateEdgeCost } from './costFunction';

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
                // Strict land avoidance: Reject any edge intersecting land polygons
                if (doesSegmentCrossLand(curr, next, 8)) {
                    continue; // Impassable land barrier
                }

                const dist = calculateDistanceNm(curr, next);
                const bearing = calculateInitialBearingDeg(curr, next);

                // Sample weather at arrival time
                const weather = await fetchPointWeather({
                    lat: (curr.lat + next.lat) / 2,
                    lon: (curr.lon + next.lon) / 2,
                    timeUtc: currState.timeUtc
                });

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
