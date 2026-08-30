import { describe, it, expect } from 'vitest';
import {
    calculateDistanceNm,
    calculateInitialBearingDeg,
    calculateFinalBearingDeg,
    calculateDestinationPoint,
    interpolateGreatCircle,
    calculateCrossTrackDistanceNm,
    normalizeLongitude
} from '../src/utils/geo';

describe('Marine Geodesy Engine (geo.ts)', () => {
    // New York Ambrose (approx 40.46°N, 73.83°W) to Bishop Rock (49.85°N, 6.45°W)
    const newYork = { lat: 40.46, lon: -73.83 };
    const bishopRock = { lat: 49.85, lon: -6.45 };

    it('calculates accurate Great Circle distance in Nautical Miles', () => {
        const dist = calculateDistanceNm(newYork, bishopRock);
        // Standard Great circle distance is ~2840-2860 NM
        expect(dist).toBeGreaterThan(2800);
        expect(dist).toBeLessThan(2900);
    });

    it('calculates correct initial and final Great Circle bearings', () => {
        const initialBrng = calculateInitialBearingDeg(newYork, bishopRock);
        const finalBrng = calculateFinalBearingDeg(newYork, bishopRock);

        // Eastbound transatlantic initial course is typically ENE (~60-70°)
        expect(initialBrng).toBeGreaterThan(50);
        expect(initialBrng).toBeLessThan(80);

        // Final bearing curves towards E/ESE approaching English channel
        expect(finalBrng).toBeGreaterThan(initialBrng);
    });

    it('calculates destination point given bearing and distance', () => {
        const p1 = { lat: 0, lon: 0 };
        const destNorth = calculateDestinationPoint(p1, 0, 60); // 60 NM north = 1 degree of latitude
        expect(destNorth.lat).toBeCloseTo(1.0, 1);
        expect(destNorth.lon).toBeCloseTo(0.0, 1);
    });

    it('interpolates intermediate points smoothly along Great Circle arc', () => {
        const midPoint = interpolateGreatCircle(newYork, bishopRock, 0.5);
        const distToMid = calculateDistanceNm(newYork, midPoint);
        const totalDist = calculateDistanceNm(newYork, bishopRock);

        expect(distToMid).toBeCloseTo(totalDist / 2, 0);
    });

    it('calculates cross-track distance (XTD)', () => {
        const p1 = { lat: 0, lon: 0 };
        const p2 = { lat: 0, lon: 10 };
        const offTrackPt = { lat: 1.0, lon: 5.0 }; // 1 degree North (~60 NM off track)

        const xtd = calculateCrossTrackDistanceNm(offTrackPt, p1, p2);
        expect(Math.abs(xtd)).toBeCloseTo(60, 0);
    });

    it('normalizes longitudes to [-180, 180]', () => {
        expect(normalizeLongitude(190)).toBe(-170);
        expect(normalizeLongitude(-200)).toBe(160);
        expect(normalizeLongitude(360)).toBe(0);
        expect(normalizeLongitude(-180)).toBe(-180);
    });
});
