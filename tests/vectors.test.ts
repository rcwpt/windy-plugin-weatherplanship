import { describe, it, expect } from 'vitest';
import {
    resolveCurrentComponents,
    calculateRelativeAngleDeg,
    classifyWindAspect,
    classifySeaAspect,
    classifyCurrentAspect,
    calculateApparentWind
} from '../src/utils/vectors';

describe('Vector Mathematics & Marine Environmental Aspect (vectors.ts)', () => {
    it('decomposes ocean current into assisting and opposing along-track vectors', () => {
        const vesselCourse = 90; // Heading East
        
        // 1. Direct following current (flowing East towards 90°)
        const following = resolveCurrentComponents(vesselCourse, 2.0, 90);
        expect(following.alongTrackKnots).toBeCloseTo(2.0, 2);
        expect(following.crossTrackKnots).toBeCloseTo(0.0, 2);
        expect(classifyCurrentAspect(following.alongTrackKnots)).toBe('ASSISTING');

        // 2. Direct head current (flowing West towards 270°)
        const opposing = resolveCurrentComponents(vesselCourse, 1.5, 270);
        expect(opposing.alongTrackKnots).toBeCloseTo(-1.5, 2);
        expect(opposing.crossTrackKnots).toBeCloseTo(0.0, 2);
        expect(classifyCurrentAspect(opposing.alongTrackKnots)).toBe('OPPOSING');

        // 3. Pure beam current (flowing North towards 0°)
        const beam = resolveCurrentComponents(vesselCourse, 1.0, 0);
        expect(beam.alongTrackKnots).toBeCloseTo(0.0, 2);
        expect(Math.abs(beam.crossTrackKnots)).toBeCloseTo(1.0, 2);
        expect(classifyCurrentAspect(beam.alongTrackKnots)).toBe('BEAM_NEUTRAL');
    });

    it('calculates relative wind and wave encounter angles correctly', () => {
        const heading = 45;

        // Wind FROM 45° = Headwind (0° relative)
        expect(calculateRelativeAngleDeg(heading, 45)).toBe(0);
        expect(classifyWindAspect(0)).toBe('HEAD');

        // Wind FROM 225° = Following wind (180° relative)
        expect(calculateRelativeAngleDeg(heading, 225)).toBe(180);
        expect(classifyWindAspect(180)).toBe('FOLLOWING');

        // Wind FROM 135° = Starboard beam wind (90° relative)
        expect(calculateRelativeAngleDeg(heading, 135)).toBe(90);
        expect(classifyWindAspect(90)).toBe('BEAM');
    });

    it('calculates apparent wind speed and angle', () => {
        const vesselCourse = 0; // Heading North
        const vesselSpeed = 10; // 10 knots
        const trueWindSpeed = 10; // 10 knots
        const trueWindFrom = 0; // Headwind from North

        const apparent = calculateApparentWind(vesselCourse, vesselSpeed, trueWindSpeed, trueWindFrom);
        expect(apparent.apparentSpeedKnots).toBeCloseTo(20, 1);
        expect(apparent.apparentAngleDeg).toBeCloseTo(0, 1);
    });
});
