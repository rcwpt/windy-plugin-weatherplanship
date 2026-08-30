import { describe, it, expect } from 'vitest';
import { calculateSpeedEffect, DEFAULT_VESSEL_PROFILE } from '../src/vessel/speedModel';
import type { WeatherSample } from '../src/types/weather';

describe('Empirical Vessel Speed & Weather Loss Model', () => {
    const baseWeather: WeatherSample = {
        lat: 30,
        lon: -40,
        timeUtc: Date.now(),
        formattedTimeUtc: '',
        windSpeedKnots: 10,
        windDirectionDeg: 0,
        beaufortScale: 3,
        beaufortDescription: 'Gentle breeze',
        waveHeightM: 1.0,
        waveDirectionDeg: 0,
        wavePeriodSec: 6.0,
        swellHeightM: 0.5,
        swellDirectionDeg: 0,
        swellPeriodSec: 9.0,
        currentSpeedKnots: 0.0,
        currentDirectionDeg: 0,
        modelUsed: 'ecmwf',
        isInterpolated: false,
        confidenceLevel: 'HIGH'
    };

    it('calculates higher SOG with assisting ocean current', () => {
        const vesselCourse = 0; // Heading North
        const assistingWeather: WeatherSample = {
            ...baseWeather,
            currentSpeedKnots: 1.5,
            currentDirectionDeg: 0 // Flowing North
        };

        const res = calculateSpeedEffect(vesselCourse, assistingWeather, DEFAULT_VESSEL_PROFILE, 14.0);
        expect(res.currentAlongTrackKnots).toBeCloseTo(1.5, 1);
        expect(res.estimatedSogKnots).toBeGreaterThan(14.0);
    });

    it('applies quadratic wave resistance penalty in head seas', () => {
        const vesselCourse = 0;
        // Head seas 4.5m vs Calm 1.0m
        const roughHeadSeas: WeatherSample = {
            ...baseWeather,
            waveHeightM: 4.5,
            waveDirectionDeg: 0 // Waves coming FROM North
        };

        const res = calculateSpeedEffect(vesselCourse, roughHeadSeas, DEFAULT_VESSEL_PROFILE, 14.0);
        expect(res.wavePenaltyKnots).toBeGreaterThan(1.0);
        expect(res.estimatedSogKnots).toBeLessThan(13.0);
    });

    it('handles decimal design speeds with high precision', () => {
        const res = calculateSpeedEffect(0, baseWeather, DEFAULT_VESSEL_PROFILE, 13.25);
        expect(res.designSpeedKnots).toBe(13.25);
    });
});
