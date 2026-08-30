import type { RouteLeg, NormalizedRoute } from '../types/route';
import { subdivideLeg, calculateDistanceNm } from '../utils/geo';

export interface SampledPoint {
    legIndex: number;
    subIndex: number;
    lat: number;
    lon: number;
    distanceAlongLegNm: number;
    distanceFromStartNm: number;
    stepDistanceNm: number;
}

/**
 * Subdivides all legs of a normalized route into equidistant sampling points.
 */
export function sampleRoutePoints(
    route: NormalizedRoute,
    maxStepNm: number = 20
): { points: SampledPoint[]; legPointsMap: Map<number, SampledPoint[]> } {
    const points: SampledPoint[] = [];
    const legPointsMap = new Map<number, SampledPoint[]>();
    let cumulativeDistance = 0;

    route.legs.forEach((leg) => {
        const rawPts = subdivideLeg(leg.from, leg.to, maxStepNm);
        const legSamples: SampledPoint[] = [];
        let legCumDist = 0;

        for (let i = 0; i < rawPts.length; i++) {
            const pt = rawPts[i];
            let stepDist = 0;
            if (i > 0) {
                stepDist = calculateDistanceNm(rawPts[i - 1], pt);
                legCumDist += stepDist;
                cumulativeDistance += stepDist;
            }

            const sample: SampledPoint = {
                legIndex: leg.index,
                subIndex: i,
                lat: Number(pt.lat.toFixed(4)),
                lon: Number(pt.lon.toFixed(4)),
                distanceAlongLegNm: Number(legCumDist.toFixed(2)),
                distanceFromStartNm: Number(cumulativeDistance.toFixed(2)),
                stepDistanceNm: Number(stepDist.toFixed(2))
            };

            legSamples.push(sample);
            points.push(sample);
        }

        legPointsMap.set(leg.index, legSamples);
    });

    return { points, legPointsMap };
}
