import { describe, it, expect } from 'vitest';
import { isPointOnLand, doesSegmentCrossLand } from '../src/routing/landMask';

describe('Marine Land Mask & Navigable Waters Engine', () => {
    it('detects coordinates inside major continental landmasses', () => {
        const centralUS = { lat: 40.0, lon: -100.0 }; // Kansas / Midwest
        const centralSahara = { lat: 25.0, lon: 15.0 }; // Africa
        const centralAustralia = { lat: -25.0, lon: 135.0 }; // Outback

        expect(isPointOnLand(centralUS)).toBe(true);
        expect(isPointOnLand(centralSahara)).toBe(true);
        expect(isPointOnLand(centralAustralia)).toBe(true);
    });

    it('confirms open ocean points are navigable water', () => {
        const midAtlantic = { lat: 35.0, lon: -40.0 };
        const midPacific = { lat: 20.0, lon: -160.0 };
        const midIndianOcean = { lat: -15.0, lon: 80.0 };

        expect(isPointOnLand(midAtlantic)).toBe(false);
        expect(isPointOnLand(midPacific)).toBe(false);
        expect(isPointOnLand(midIndianOcean)).toBe(false);
    });

    it('preserves critical international shipping straits as navigable water', () => {
        const gibraltarStrait = { lat: 35.95, lon: -5.5 };
        const malaccaStrait = { lat: 2.5, lon: 101.5 };
        const singaporeStrait = { lat: 1.25, lon: 103.85 };
        const englishChannel = { lat: 50.2, lon: -1.0 };

        expect(isPointOnLand(gibraltarStrait)).toBe(false);
        expect(isPointOnLand(malaccaStrait)).toBe(false);
        expect(isPointOnLand(singaporeStrait)).toBe(false);
        expect(isPointOnLand(englishChannel)).toBe(false);
    });

    it('detects route segments cutting across land', () => {
        // Direct line from Mediterranean (36°N, 15°E) to North Sea (55°N, 5°E) cuts through Europe mainland
        const medSea = { lat: 36.0, lon: 15.0 };
        const northSea = { lat: 55.0, lon: 5.0 };

        expect(doesSegmentCrossLand(medSea, northSea)).toBe(true);

        // Open ocean segment in Atlantic
        const p1 = { lat: 30.0, lon: -40.0 };
        const p2 = { lat: 35.0, lon: -30.0 };
        expect(doesSegmentCrossLand(p1, p2)).toBe(false);
    });
});
