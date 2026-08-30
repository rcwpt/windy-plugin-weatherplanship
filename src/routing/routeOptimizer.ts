import type { NormalizedRoute } from '../types/route';
import type { OptimizationMode, OptimizationWeights, OptimizationResult, OptimizationProgress } from '../types/routing';
import type { VesselProfile } from '../types/vessel';
import type { TropicalCyclone } from '../types/hazards';
import { generateMarineSearchMesh } from './marineGraph';
import { findOptimalOceanPath } from './aStar';
import { simplifyOceanPath } from './routeSimplifier';
import { normalizeRoute } from '../route/routeNormalizer';
import { DEFAULT_OPTIMIZATION_WEIGHTS } from './costFunction';
import { DEFAULT_VESSEL_PROFILE } from '../vessel/speedModel';

export async function optimizeWeatherRoute(
    originalRoute: NormalizedRoute,
    options: {
        mode?: OptimizationMode;
        customWeights?: Partial<OptimizationWeights>;
        profile?: VesselProfile;
        cyclones?: TropicalCyclone[];
        onProgress?: (progress: OptimizationProgress) => void;
    } = {}
): Promise<OptimizationResult> {
    const startTime = Date.now();
    const mode = options.mode || 'BALANCED';
    const baseWeights = DEFAULT_OPTIMIZATION_WEIGHTS[mode];
    const weights: OptimizationWeights = { ...baseWeights, ...(options.customWeights || {}) };
    const profile = options.profile || DEFAULT_VESSEL_PROFILE;
    const cyclones = options.cyclones || [];

    const reportProgress = (percent: number, message: string) => {
        if (options.onProgress) {
            options.onProgress({
                phase: 'OPTIMIZATION',
                percent,
                nodesEvaluated: 0,
                currentCost: 0,
                message
            });
        }
    };

    reportProgress(5, 'Validating start & destination coordinates...');
    if (originalRoute.waypoints.length < 2) {
        throw new Error('Routing requires valid Start and Destination waypoints.');
    }

    const startWp = originalRoute.waypoints[0];
    const destWp = originalRoute.waypoints[originalRoute.waypoints.length - 1];
    const departureTimeUtc = new Date(originalRoute.metadata.departureTimeUtc).getTime() || Date.now();

    reportProgress(15, 'Generating ocean search mesh & filtering land barriers...');
    const { nodes, stages } = generateMarineSearchMesh(startWp, destWp);

    reportProgress(30, 'Initiating time-dependent A* weather search...');
    const searchResult = await findOptimalOceanPath(
        stages,
        departureTimeUtc,
        profile,
        weights,
        cyclones,
        (p, msg) => reportProgress(30 + Math.round(p * 0.5), msg)
    );

    if (!searchResult || searchResult.path.length === 0) {
        throw new Error('Unable to find a navigable water route between start and destination that clears all land barriers.');
    }

    reportProgress(85, 'Smoothing path & reducing redundant waypoints...');
    const simplifiedWps = simplifyOceanPath(searchResult.path, 30);

    reportProgress(95, 'Building optimized route representation...');
    const optimizedRoute = normalizeRoute(simplifiedWps, {
        ...originalRoute.metadata,
        routeName: `${originalRoute.metadata.routeName} (Weather Optimized)`,
        format: 'MANUAL'
    });

    const executionTimeMs = Date.now() - startTime;
    const distanceDelta = optimizedRoute.stats.totalDistanceNm - originalRoute.stats.totalDistanceNm;
    
    // Estimate baseline design duration vs optimized duration
    const origDurationHours = originalRoute.stats.totalDistanceNm / profile.designSpeedKnots;
    const savingsHours = origDurationHours - searchResult.totalDurationHours;

    const explanation: string[] = [];
    if (distanceDelta > 10) {
        explanation.push(`Route diversion adds ${distanceDelta.toFixed(1)} NM to circumvent unfavorable sea conditions and capitalize on favorable currents.`);
    } else if (distanceDelta < -10) {
        explanation.push(`Direct Great Circle ocean trajectory reduces passage distance by ${Math.abs(distanceDelta).toFixed(1)} NM.`);
    } else {
        explanation.push(`Track maintains similar distance (${optimizedRoute.stats.totalDistanceNm.toFixed(1)} NM) with optimized weather exposure.`);
    }

    if (savingsHours > 0.5) {
        explanation.push(`Estimated arrival is approximately ${savingsHours.toFixed(1)} hours earlier due to reduced wave resistance and current assistance.`);
    }

    reportProgress(100, 'Route optimization complete.');

    return {
        success: true,
        mode,
        weights,
        optimizedRoute,
        executionTimeMs,
        nodesSearched: nodes.length,
        savingsHours: Number(savingsHours.toFixed(2)),
        distanceDeltaNm: Number(distanceDelta.toFixed(1)),
        explanation,
        summaryMessage: `Optimized ocean route generated in ${(executionTimeMs / 1000).toFixed(2)}s.`
    };
}
