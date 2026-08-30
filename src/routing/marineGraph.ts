import type { LatLon } from '../utils/geo';
import { calculateDistanceNm, calculateInitialBearingDeg, calculateDestinationPoint, interpolateGreatCircle } from '../utils/geo';
import { isPointOnLand, doesSegmentCrossLand } from './landMask';

export interface GraphNode {
    id: string;
    lat: number;
    lon: number;
    stageIndex: number; // longitudinal step along passage
    offsetNm: number;   // lateral offset from base great circle track
}

export interface GraphEdge {
    from: GraphNode;
    to: GraphNode;
    distanceNm: number;
    bearingDeg: number;
}

/**
 * Builds a structured marine navigation mesh between start and destination.
 * Generates forward-propagating stages with lateral ocean exploration branches.
 */
export function generateMarineSearchMesh(
    start: LatLon,
    destination: LatLon,
    options: {
        stageIntervalNm?: number;
        maxLateralOffsetNm?: number;
        lateralStepNm?: number;
    } = {}
): { nodes: GraphNode[]; stages: GraphNode[][] } {
    const totalDist = calculateDistanceNm(start, destination);
    const stageInterval = options.stageIntervalNm || Math.max(30, Math.min(100, totalDist / 12));
    const maxOffset = options.maxLateralOffsetNm || Math.min(450, totalDist * 0.25);
    const lateralStep = options.lateralStepNm || 45;

    const stagesCount = Math.max(3, Math.ceil(totalDist / stageInterval));
    const allNodes: GraphNode[] = [];
    const stages: GraphNode[][] = [];

    // Stage 0: Start Node
    const startNode: GraphNode = {
        id: 'START',
        lat: start.lat,
        lon: start.lon,
        stageIndex: 0,
        offsetNm: 0
    };
    allNodes.push(startNode);
    stages.push([startNode]);

    // Intermediate stages
    for (let s = 1; s < stagesCount; s++) {
        const fraction = s / stagesCount;
        const basePoint = interpolateGreatCircle(start, destination, fraction);
        const baseBearing = calculateInitialBearingDeg(start, destination);
        const stageNodes: GraphNode[] = [];

        // Center track point
        if (!isPointOnLand(basePoint)) {
            const centerNode: GraphNode = {
                id: `N_${s}_0`,
                lat: Number(basePoint.lat.toFixed(4)),
                lon: Number(basePoint.lon.toFixed(4)),
                stageIndex: s,
                offsetNm: 0
            };
            stageNodes.push(centerNode);
            allNodes.push(centerNode);
        }

        // Port & Starboard offsets perpendicular to track
        const portBearing = (baseBearing - 90 + 360) % 360;
        const stbdBearing = (baseBearing + 90) % 360;

        for (let offset = lateralStep; offset <= maxOffset; offset += lateralStep) {
            // Starboard node
            const stbdPt = calculateDestinationPoint(basePoint, stbdBearing, offset);
            if (!isPointOnLand(stbdPt)) {
                const node: GraphNode = {
                    id: `N_${s}_+${offset}`,
                    lat: Number(stbdPt.lat.toFixed(4)),
                    lon: Number(stbdPt.lon.toFixed(4)),
                    stageIndex: s,
                    offsetNm: offset
                };
                stageNodes.push(node);
                allNodes.push(node);
            }

            // Port node
            const portPt = calculateDestinationPoint(basePoint, portBearing, offset);
            if (!isPointOnLand(portPt)) {
                const node: GraphNode = {
                    id: `N_${s}_-${offset}`,
                    lat: Number(portPt.lat.toFixed(4)),
                    lon: Number(portPt.lon.toFixed(4)),
                    stageIndex: s,
                    offsetNm: -offset
                };
                stageNodes.push(node);
                allNodes.push(node);
            }
        }

        // If entire stage was blocked by land, ensure at least ocean nodes exist
        if (stageNodes.length > 0) {
            stages.push(stageNodes);
        }
    }

    // Destination Stage
    const destNode: GraphNode = {
        id: 'DEST',
        lat: destination.lat,
        lon: destination.lon,
        stageIndex: stages.length,
        offsetNm: 0
    };
    allNodes.push(destNode);
    stages.push([destNode]);

    return { nodes: allNodes, stages };
}
