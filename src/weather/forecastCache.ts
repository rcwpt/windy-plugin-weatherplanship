import type { WeatherSample, ForecastModelType } from '../types/weather';

export interface CacheKeyParams {
    model: ForecastModelType;
    lat: number;
    lon: number;
    timeUtc: number; // Unix timestamp in ms
}

export interface CacheStats {
    hits: number;
    misses: number;
    size: number;
    requestsSaved: number;
}

export class ForecastCache {
    private cache: Map<string, { sample: WeatherSample; expiresAt: number }> = new Map();
    private maxEntries: number;
    private ttlMs: number;
    private hits: number = 0;
    private misses: number = 0;

    constructor(maxEntries: number = 5000, ttlMinutes: number = 60) {
        this.maxEntries = maxEntries;
        this.ttlMs = ttlMinutes * 60 * 1000;
    }

    private makeKey(p: CacheKeyParams): string {
        // Grid resolution for caching: ~0.1 deg (~6 NM) and 1 hour time bucket
        const roundedLat = (Math.round(p.lat * 10) / 10).toFixed(1);
        const roundedLon = (Math.round(p.lon * 10) / 10).toFixed(1);
        const hourBucket = Math.floor(p.timeUtc / (3600 * 1000));
        return `${p.model}:${roundedLat}:${roundedLon}:${hourBucket}`;
    }

    public get(params: CacheKeyParams): WeatherSample | null {
        const key = this.makeKey(params);
        const entry = this.cache.get(key);
        if (!entry) {
            this.misses++;
            return null;
        }

        if (Date.now() > entry.expiresAt) {
            this.cache.delete(key);
            this.misses++;
            return null;
        }

        this.hits++;
        return entry.sample;
    }

    public set(params: CacheKeyParams, sample: WeatherSample): void {
        if (this.cache.size >= this.maxEntries) {
            // Evict oldest item
            const firstKey = this.cache.keys().next().value;
            if (firstKey) this.cache.delete(firstKey);
        }

        const key = this.makeKey(params);
        this.cache.set(key, {
            sample,
            expiresAt: Date.now() + this.ttlMs
        });
    }

    public clear(): void {
        this.cache.clear();
        this.hits = 0;
        this.misses = 0;
    }

    public getStats(): CacheStats {
        return {
            hits: this.hits,
            misses: this.misses,
            size: this.cache.size,
            requestsSaved: this.hits
        };
    }
}

export const globalForecastCache = new ForecastCache();
