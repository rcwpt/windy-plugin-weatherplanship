import type { WeatherSample, ForecastModelType } from '../types/weather';
import { globalForecastCache } from './forecastCache';
import { formatUtcDateTime } from '../utils/time';
import { getBeaufortScale } from '../utils/units';

export interface WeatherQueryOptions {
    lat: number;
    lon: number;
    timeUtc: number; // Unix timestamp in ms
    model?: ForecastModelType;
    useCache?: boolean;
}

export type WindyPointFetcher = (
    model: string,
    params: { lat: number; lon: number; step?: number }
) => Promise<any>;

let registeredWindyFetcher: WindyPointFetcher | null = null;

/**
 * Registers the official `@windy/fetch` `getPointForecastData` function from plugin.svelte
 * so standalone IIFE builds remain free of unresolved `@windy/*` runtime imports.
 */
export function registerWindyFetcher(fn: WindyPointFetcher | null): void {
    registeredWindyFetcher = fn;
}

// Grid-level full timeseries caches (0.5° grid, 30 min TTL) to prevent redundant requests on multi-day voyages
const GRID_TTL_MS = 30 * 60 * 1000;
const windySeriesCache = new Map<string, { payload: any; expiresAt: number }>();
const openMeteoGridCache = new Map<string, { marine: any; weather: any; expiresAt: number }>();

export function clearWeatherSeriesCaches(): void {
    windySeriesCache.clear();
    openMeteoGridCache.clear();
}

function gridKey(prefix: string, lat: number, lon: number, model: string): string {
    const gLat = (Math.round(lat * 2) / 2).toFixed(1);
    const gLon = (Math.round(lon * 2) / 2).toFixed(1);
    return `${prefix}:${model}:${gLat}:${gLon}`;
}

function toMs(ts: number): number {
    return ts < 1e12 ? ts * 1000 : ts;
}

/**
 * Linearly interpolates a numeric array against sorted ms timestamps.
 */
function interpScalar(tsMs: number[], arr: any[] | undefined, targetMs: number): { val: number | null; interpolated: boolean } {
    if (!Array.isArray(arr) || arr.length === 0 || tsMs.length === 0) {
        return { val: null, interpolated: false };
    }
    const len = Math.min(tsMs.length, arr.length);
    if (len === 0) return { val: null, interpolated: false };

    // Clamp to nearest valid sample if outside forecast range
    if (targetMs <= tsMs[0]) {
        const v = Number(arr[0]);
        return { val: isFinite(v) && arr[0] !== null ? v : null, interpolated: false };
    }
    if (targetMs >= tsMs[len - 1]) {
        const v = Number(arr[len - 1]);
        return { val: isFinite(v) && arr[len - 1] !== null ? v : null, interpolated: false };
    }

    let hi = 1;
    while (hi < len && tsMs[hi] < targetMs) hi++;
    const lo = hi - 1;
    const t0 = tsMs[lo], t1 = tsMs[hi];
    const v0 = arr[lo], v1 = arr[hi];
    const n0 = v0 === null || v0 === undefined ? NaN : Number(v0);
    const n1 = v1 === null || v1 === undefined ? NaN : Number(v1);

    if (!isFinite(n0) && !isFinite(n1)) return { val: null, interpolated: false };
    if (!isFinite(n0)) return { val: n1, interpolated: true };
    if (!isFinite(n1)) return { val: n0, interpolated: true };
    if (t1 === t0) return { val: n0, interpolated: false };

    const frac = (targetMs - t0) / (t1 - t0);
    return { val: n0 + (n1 - n0) * frac, interpolated: frac > 0.001 && frac < 0.999 };
}

/**
 * Vector-safe interpolation for meteorological/oceanographic direction angles (avoids 359° -> 1° wrap errors).
 */
function interpAngleDeg(tsMs: number[], arr: any[] | undefined, targetMs: number): number | null {
    if (!Array.isArray(arr) || arr.length === 0 || tsMs.length === 0) return null;
    const sinArr = arr.map(v => (v === null || v === undefined || !isFinite(Number(v))) ? null : Math.sin(Number(v) * Math.PI / 180));
    const cosArr = arr.map(v => (v === null || v === undefined || !isFinite(Number(v))) ? null : Math.cos(Number(v) * Math.PI / 180));
    const s = interpScalar(tsMs, sinArr, targetMs).val;
    const c = interpScalar(tsMs, cosArr, targetMs).val;
    if (s === null || c === null) return null;
    return (Math.atan2(s, c) * 180 / Math.PI + 360) % 360;
}

function getArray(data: any, keys: string[]): any[] | undefined {
    if (!data) return undefined;
    for (const k of keys) {
        if (Array.isArray(data[k])) return data[k];
    }
    return undefined;
}

async function fetchWindySeriesCached(
    fetcher: WindyPointFetcher,
    model: string,
    lat: number,
    lon: number
): Promise<any | null> {
    const key = gridKey('windy', lat, lon, model);
    const hit = windySeriesCache.get(key);
    if (hit && Date.now() < hit.expiresAt) return hit.payload;
    try {
        const res = await fetcher(model, { lat, lon });
        const payload = res?.data || res;
        if (payload && Array.isArray(payload.ts) && payload.ts.length > 0) {
            windySeriesCache.set(key, { payload, expiresAt: Date.now() + GRID_TTL_MS });
            return payload;
        }
    } catch {
        // Fallback handled by caller
    }
    return null;
}

/**
 * Retrieves marine weather parameters for a specific coordinate and time.
 * Priority:
 *  1. Official Windy `@windy/fetch` timeseries (wind + waves models, linearly interpolated)
 *  2. Live Open-Meteo Marine + Atmospheric hourly forecast (cached full horizon, 8s timeout)
 *  3. Explicit low-confidence simulated oceanic fallback (only when offline / tests)
 */
export async function fetchPointWeather(options: WeatherQueryOptions): Promise<WeatherSample> {
    const { lat, lon, timeUtc } = options;
    const model: ForecastModelType = options.model || 'ecmwf';
    const useCache = options.useCache !== false;

    if (useCache) {
        const gridLat = Math.round(lat * 2) / 2;
        const gridLon = Math.round(lon * 2) / 2;
        const cached = globalForecastCache.get({ model, lat: gridLat, lon: gridLon, timeUtc });
        if (cached) return { ...cached, lat, lon, timeUtc, formattedTimeUtc: formatUtcDateTime(timeUtc) };
    }

    let sample: WeatherSample | null = null;

    // 1. Official Windy Runtime API (via injected @windy/fetch or global W.fetch)
    const runtimeFetcher: WindyPointFetcher | null =
        registeredWindyFetcher ||
        (typeof window !== 'undefined' && (window as any).W?.fetch?.getPointForecastData
            ? ((m: string, p: { lat: number; lon: number; step?: number }) => (window as any).W.fetch.getPointForecastData(m, p))
            : null);

    if (runtimeFetcher) {
        const atmoModel = model === 'auto' || model === 'ecmwfWaves' ? 'ecmwf' : (model === 'gfsWaves' ? 'gfs' : model);
        const waveModel = atmoModel === 'gfs' ? 'gfsWaves' : 'ecmwfWaves';
        const [atmoData, waveData] = await Promise.all([
            fetchWindySeriesCached(runtimeFetcher, atmoModel, lat, lon),
            fetchWindySeriesCached(runtimeFetcher, waveModel, lat, lon),
        ]);
        if (atmoData || waveData) {
            sample = parseWindyPointForecast(atmoData, waveData, lat, lon, timeUtc, model);
        }
    }

    // 2. Live Open-Meteo Marine + Weather API (standalone mode OR supplement when Windy lacks currents/waves)
    const needsOpenMeteo = !sample || sample.currentSpeedKnots === 0 && sample.sourceName === 'Windy';
    if (needsOpenMeteo && typeof window !== 'undefined' && typeof window.fetch === 'function') {
        try {
            const key = gridKey('om', lat, lon, 'default');
            let entry = openMeteoGridCache.get(key);
            if (!entry || Date.now() >= entry.expiresAt) {
                const marineUrl = `https://marine-api.open-meteo.com/v1/marine?latitude=${lat.toFixed(2)}&longitude=${lon.toFixed(2)}&hourly=wave_height,wave_direction,wave_period,swell_wave_height,swell_wave_direction,swell_wave_period,ocean_current_velocity,ocean_current_direction&forecast_days=10&timezone=GMT`;
                const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(2)}&longitude=${lon.toFixed(2)}&hourly=wind_speed_10m,wind_direction_10m,wind_gusts_10m,pressure_msl,temperature_2m,precipitation&forecast_days=16&wind_speed_unit=kn&timezone=GMT`;

                const fetchWithTimeout = (url: string) => {
                    const signal = (typeof AbortSignal !== 'undefined' && typeof (AbortSignal as any).timeout === 'function')
                        ? (AbortSignal as any).timeout(8000)
                        : undefined;
                    return fetch(url, signal ? { signal } : undefined).then(r => r.ok ? r.json() : null).catch(() => null);
                };

                const [marineRes, weatherRes] = await Promise.all([
                    fetchWithTimeout(marineUrl),
                    fetchWithTimeout(weatherUrl),
                ]);

                if (marineRes?.hourly || weatherRes?.hourly) {
                    entry = { marine: marineRes, weather: weatherRes, expiresAt: Date.now() + GRID_TTL_MS };
                    openMeteoGridCache.set(key, entry);
                }
            }

            if (entry) {
                const omSample = parseOpenMeteoResponse(entry.marine, entry.weather, lat, lon, timeUtc, model);
                if (!sample) {
                    sample = omSample;
                } else {
                    // Merge live ocean currents / missing waves from Open-Meteo into Windy sample
                    if (omSample.currentSpeedKnots > 0) {
                        sample.currentSpeedKnots = omSample.currentSpeedKnots;
                        sample.currentDirectionDeg = omSample.currentDirectionDeg;
                        sample.sourceName = `${sample.sourceName} + Open-Meteo Currents`;
                    }
                    if (!sample.waveHeightM && omSample.waveHeightM > 0) {
                        sample.waveHeightM = omSample.waveHeightM;
                        sample.waveDirectionDeg = omSample.waveDirectionDeg;
                        sample.wavePeriodSec = omSample.wavePeriodSec;
                    }
                    if (!sample.swellHeightM && omSample.swellHeightM > 0) {
                        sample.swellHeightM = omSample.swellHeightM;
                        sample.swellDirectionDeg = omSample.swellDirectionDeg;
                        sample.swellPeriodSec = omSample.swellPeriodSec;
                    }
                }
            }
        } catch {
            // Leave sample as-is or fall through to explicit simulated fallback
        }
    }

    // 3. Offline / Vitest Fallback — explicitly tagged as simulated & LOW confidence
    if (!sample) {
        sample = simulateRealisticOceanWeather(lat, lon, timeUtc, model);
    }

    if (useCache) {
        const gridLat = Math.round(lat * 2) / 2;
        const gridLon = Math.round(lon * 2) / 2;
        globalForecastCache.set({ model, lat: gridLat, lon: gridLon, timeUtc }, sample);
    }

    return sample;
}

/**
 * Parses Windy `@windy/fetch` atmospheric + wave timeseries using timestamp-accurate
 * linear scalar interpolation and vector-safe angle interpolation.
 */
export function parseWindyPointForecast(
    atmoRaw: any,
    waveRaw: any,
    lat: number,
    lon: number,
    timeUtc: number,
    model: ForecastModelType
): WeatherSample {
    const atmo = atmoRaw?.data || atmoRaw || null;
    const wave = waveRaw?.data || waveRaw || null;

    const atmoTs: number[] = Array.isArray(atmo?.ts) ? atmo.ts.map(toMs) : [];
    const waveTs: number[] = Array.isArray(wave?.ts) ? wave.ts.map(toMs) : [];

    // Wind vector interpolation (m/s -> knots)
    let windSpeedKnots = 0;
    let windDirectionDeg = 0;
    let isInterpolated = false;

    const uArr = getArray(atmo, ['wind_u-surface', 'wind_u']);
    const vArr = getArray(atmo, ['wind_v-surface', 'wind_v']);
    if (atmoTs.length > 0 && uArr && vArr) {
        const ui = interpScalar(atmoTs, uArr, timeUtc);
        const vi = interpScalar(atmoTs, vArr, timeUtc);
        if (ui.val !== null && vi.val !== null) {
            const speedMs = Math.hypot(ui.val, vi.val);
            windSpeedKnots = speedMs * 1.943844;
            windDirectionDeg = (Math.atan2(-ui.val, -vi.val) * 180 / Math.PI + 360) % 360;
            isInterpolated = ui.interpolated || vi.interpolated;
        }
    }

    const gustArr = getArray(atmo, ['gust-surface', 'gust']);
    const gustVal = gustArr && atmoTs.length > 0 ? interpScalar(atmoTs, gustArr, timeUtc).val : null;
    const pressArr = getArray(atmo, ['pressure-surface', 'pressure']);
    const pressVal = pressArr && atmoTs.length > 0 ? interpScalar(atmoTs, pressArr, timeUtc).val : null;
    const tempArr = getArray(atmo, ['temp-surface', 'temp']);
    const tempVal = tempArr && atmoTs.length > 0 ? interpScalar(atmoTs, tempArr, timeUtc).val : null;
    const precip1Arr = getArray(atmo, ['precip-surface', 'rain-surface', 'precipitation']);
    const precip3Arr = getArray(atmo, ['past3hprecip-surface']);
    const precip1Val = precip1Arr && atmoTs.length > 0 ? interpScalar(atmoTs, precip1Arr, timeUtc).val : null;
    const precip3Val = precip3Arr && atmoTs.length > 0 ? interpScalar(atmoTs, precip3Arr, timeUtc).val : null;
    const precipVal = precip1Val !== null ? precip1Val : (precip3Val !== null ? precip3Val / 3 : null);

    // Waves & Swell (prefer wave model payload, fallback to atmo payload)
    const wSrc = waveTs.length > 0 ? wave : atmo;
    const wTs = waveTs.length > 0 ? waveTs : atmoTs;

    const wH = interpScalar(wTs, getArray(wSrc, ['waves_height-surface', 'waves-surface', 'waves_height', 'waves']), timeUtc);
    const wDir = interpAngleDeg(wTs, getArray(wSrc, ['waves_direction-surface', 'waves_direction']), timeUtc);
    const wPer = interpScalar(wTs, getArray(wSrc, ['waves_period-surface', 'waves_period']), timeUtc);

    const swH = interpScalar(wTs, getArray(wSrc, ['swell1_height-surface', 'swell_height-surface', 'swell1_height', 'swell']), timeUtc);
    const swDir = interpAngleDeg(wTs, getArray(wSrc, ['swell1_direction-surface', 'swell_direction-surface', 'swell1_direction']), timeUtc);
    const swPer = interpScalar(wTs, getArray(wSrc, ['swell1_period-surface', 'swell_period-surface', 'swell1_period']), timeUtc);

    // Optional ocean currents if Windy payload provides them
    const cuArr = getArray(wSrc, ['current_u-surface', 'current_u']) || getArray(atmo, ['current_u-surface', 'current_u']);
    const cvArr = getArray(wSrc, ['current_v-surface', 'current_v']) || getArray(atmo, ['current_v-surface', 'current_v']);
    const cTs = getArray(wSrc, ['current_u-surface', 'current_u']) ? wTs : atmoTs;
    let currentSpeedKnots = 0;
    let currentDirectionDeg = 0;
    if (cuArr && cvArr && cTs.length > 0) {
        const cu = interpScalar(cTs, cuArr, timeUtc).val;
        const cv = interpScalar(cTs, cvArr, timeUtc).val;
        if (cu !== null && cv !== null) {
            currentSpeedKnots = Math.hypot(cu, cv) * 1.943844;
            currentDirectionDeg = (Math.atan2(cu, cv) * 180 / Math.PI + 360) % 360; // TOWARDS
        }
    }

    const waveHeightM = wH.val !== null ? Math.max(0, wH.val) : 0;
    const waveDirectionDeg = wDir !== null ? wDir : windDirectionDeg;
    const wavePeriodSec = wPer.val !== null ? Math.max(1, wPer.val) : (waveHeightM > 0 ? Math.max(4.0, 3.2 * Math.pow(waveHeightM, 0.45)) : 0);

    const swellHeightM = swH.val !== null ? Math.max(0, swH.val) : 0;
    const swellDirectionDeg = swDir !== null ? swDir : waveDirectionDeg;
    const swellPeriodSec = swPer.val !== null ? Math.max(1, swPer.val) : 0;

    const hoursAhead = (timeUtc - Date.now()) / (3600 * 1000);
    const confidenceLevel: 'HIGH' | 'MODERATE' | 'LOW' =
        hoursAhead <= 72 ? 'HIGH' : (hoursAhead <= 168 ? 'MODERATE' : 'LOW');

    const beaufort = getBeaufortScale(windSpeedKnots);

    return {
        lat,
        lon,
        timeUtc,
        formattedTimeUtc: formatUtcDateTime(timeUtc),
        windSpeedKnots: Number(windSpeedKnots.toFixed(1)),
        windDirectionDeg: Number(windDirectionDeg.toFixed(1)),
        windGustKnots: gustVal !== null ? Number((gustVal * 1.943844).toFixed(1)) : undefined,
        beaufortScale: beaufort.scale,
        beaufortDescription: beaufort.description,
        waveHeightM: Number(waveHeightM.toFixed(2)),
        waveDirectionDeg: Number(waveDirectionDeg.toFixed(1)),
        wavePeriodSec: Number(wavePeriodSec.toFixed(1)),
        swellHeightM: Number(swellHeightM.toFixed(2)),
        swellDirectionDeg: Number(swellDirectionDeg.toFixed(1)),
        swellPeriodSec: Number(swellPeriodSec.toFixed(1)),
        currentSpeedKnots: Number(currentSpeedKnots.toFixed(2)),
        currentDirectionDeg: Number(currentDirectionDeg.toFixed(1)),
        airPressureHpa: pressVal !== null ? Number((pressVal > 2000 ? pressVal / 100 : pressVal).toFixed(1)) : undefined,
        precipitationMm: precipVal !== null ? Number(Math.max(0, precipVal).toFixed(1)) : undefined,
        airTemperatureC: tempVal !== null ? Number((tempVal > 150 ? tempVal - 273.15 : tempVal).toFixed(1)) : undefined,
        modelUsed: model,
        isInterpolated: isInterpolated || wH.interpolated,
        isSimulated: false,
        sourceName: 'Windy',
        confidenceLevel
    };
}

/**
 * Generates physically coherent oceanic weather strictly as an offline/test fallback.
 * Explicitly tagged `isSimulated: true` and `confidenceLevel: 'LOW'` so users are never misled.
 */
export function simulateRealisticOceanWeather(
    lat: number,
    lon: number,
    timeUtc: number,
    model: ForecastModelType
): WeatherSample {
    const absLat = Math.abs(lat);
    const timeHours = timeUtc / (3600 * 1000);
    const diurnal = Math.sin(timeHours * (Math.PI / 12) + lon * (Math.PI / 180));

    let baseWindSpeed = 15;
    let baseWindDir = 240;

    if (absLat < 10) {
        baseWindSpeed = 6 + 4 * Math.sin(lon * 0.05);
        baseWindDir = 90 + 30 * Math.sin(lon * 0.1);
    } else if (absLat < 30) {
        baseWindSpeed = 16 + 5 * Math.cos(lon * 0.08);
        baseWindDir = lat >= 0 ? (60 + 20 * Math.sin(lon * 0.05)) : (120 + 20 * Math.sin(lon * 0.05));
    } else if (absLat < 60) {
        baseWindSpeed = 22 + 9 * Math.sin(timeHours * 0.05 + lon * 0.03);
        baseWindDir = lat >= 0 ? (250 + 35 * Math.sin(timeHours * 0.03)) : (290 + 35 * Math.sin(timeHours * 0.03));
    } else {
        baseWindSpeed = 18 + 6 * Math.sin(lon * 0.1);
        baseWindDir = lat >= 0 ? 80 : 100;
    }

    const windSpeedKnots = Math.max(2, baseWindSpeed + diurnal * 2);
    const windDirectionDeg = (baseWindDir + 360) % 360;

    const waveHeightM = Math.max(0.4, 0.025 * Math.pow(windSpeedKnots, 1.45) + 0.3 * Math.sin(lat * 0.1));
    const waveDirectionDeg = (windDirectionDeg + 10 * Math.sin(timeHours * 0.1) + 360) % 360;
    const wavePeriodSec = Math.max(4.5, 3.2 * Math.pow(waveHeightM, 0.45));

    const swellHeightM = Math.max(0.5, waveHeightM * 0.65 + 0.4 * Math.cos(lon * 0.05));
    const swellDirectionDeg = (waveDirectionDeg - 25 + 360) % 360;
    const swellPeriodSec = Math.max(8.0, wavePeriodSec + 3.5);

    let currentSpeedKnots = 0.4;
    let currentDirectionDeg = 90;
    if (lat >= 25 && lat <= 40 && lon >= -80 && lon <= -50) {
        currentSpeedKnots = 2.2 + 0.8 * Math.sin(lat * 0.2);
        currentDirectionDeg = 45;
    } else if (lat >= 20 && lat <= 35 && lon >= 120 && lon <= 145) {
        currentSpeedKnots = 2.0 + 0.6 * Math.sin(lat * 0.2);
        currentDirectionDeg = 40;
    } else if (absLat < 15) {
        currentSpeedKnots = 0.9 + 0.3 * Math.sin(lon * 0.1);
        currentDirectionDeg = 270;
    } else {
        currentSpeedKnots = 0.5 + 0.2 * Math.sin(lat * 0.3 + lon * 0.2);
        currentDirectionDeg = (windDirectionDeg + 45) % 360;
    }

    const beaufort = getBeaufortScale(windSpeedKnots);

    return {
        lat,
        lon,
        timeUtc,
        formattedTimeUtc: formatUtcDateTime(timeUtc),
        windSpeedKnots: Number(windSpeedKnots.toFixed(1)),
        windDirectionDeg: Number(windDirectionDeg.toFixed(1)),
        beaufortScale: beaufort.scale,
        beaufortDescription: beaufort.description,
        waveHeightM: Number(waveHeightM.toFixed(2)),
        waveDirectionDeg: Number(waveDirectionDeg.toFixed(1)),
        wavePeriodSec: Number(wavePeriodSec.toFixed(1)),
        swellHeightM: Number(swellHeightM.toFixed(2)),
        swellDirectionDeg: Number(swellDirectionDeg.toFixed(1)),
        swellPeriodSec: Number(swellPeriodSec.toFixed(1)),
        currentSpeedKnots: Number(currentSpeedKnots.toFixed(2)),
        currentDirectionDeg: Number(currentDirectionDeg.toFixed(1)),
        modelUsed: model,
        isInterpolated: false,
        isSimulated: true,
        sourceName: 'Simulated Fallback (Offline)',
        confidenceLevel: 'LOW'
    };
}

function parseIsoTimesToMs(times: any[] | undefined): number[] {
    if (!Array.isArray(times)) return [];
    return times.map(t => {
        const s = String(t);
        const ms = Date.parse(s.endsWith('Z') ? s : `${s}Z`);
        return isFinite(ms) ? ms : 0;
    });
}

/**
 * Parses multi-day Open-Meteo Marine + Weather hourly JSON with exact timestamp interpolation.
 */
export function parseOpenMeteoResponse(
    marineRes: any,
    weatherRes: any,
    lat: number,
    lon: number,
    timeUtc: number,
    model: ForecastModelType
): WeatherSample {
    const wh = weatherRes?.hourly;
    const mh = marineRes?.hourly;
    const wTs = parseIsoTimesToMs(wh?.time);
    const mTs = parseIsoTimesToMs(mh?.time);

    const wSpd = interpScalar(wTs, wh?.wind_speed_10m, timeUtc);
    const wDir = interpAngleDeg(wTs, wh?.wind_direction_10m, timeUtc);
    const wGust = interpScalar(wTs, wh?.wind_gusts_10m, timeUtc);
    const press = interpScalar(wTs, wh?.pressure_msl, timeUtc);
    const temp = interpScalar(wTs, wh?.temperature_2m, timeUtc);
    const precip = interpScalar(wTs, wh?.precipitation, timeUtc);

    const waveH = interpScalar(mTs, mh?.wave_height, timeUtc);
    const waveDir = interpAngleDeg(mTs, mh?.wave_direction, timeUtc);
    const wavePer = interpScalar(mTs, mh?.wave_period, timeUtc);
    const swellH = interpScalar(mTs, mh?.swell_wave_height, timeUtc);
    const swellDir = interpAngleDeg(mTs, mh?.swell_wave_direction, timeUtc);
    const swellPer = interpScalar(mTs, mh?.swell_wave_period, timeUtc);
    const currVel = interpScalar(mTs, mh?.ocean_current_velocity, timeUtc);
    const currDir = interpAngleDeg(mTs, mh?.ocean_current_direction, timeUtc);

    const windSpeedKnots = wSpd.val !== null ? Math.max(0, wSpd.val) : 0;
    const windDirectionDeg = wDir !== null ? wDir : 0;
    const waveHeightM = waveH.val !== null ? Math.max(0, waveH.val) : 0;
    const waveDirectionDeg = waveDir !== null ? waveDir : windDirectionDeg;
    const wavePeriodSec = wavePer.val !== null ? Math.max(1, wavePer.val) : 0;
    const swellHeightM = swellH.val !== null ? Math.max(0, swellH.val) : 0;
    const swellDirectionDeg = swellDir !== null ? swellDir : waveDirectionDeg;
    const swellPeriodSec = swellPer.val !== null ? Math.max(1, swellPer.val) : 0;

    // Open-Meteo marine ocean_current_velocity is in km/h (default) or m/s depending on units metadata
    const currUnit = String(marineRes?.hourly_units?.ocean_current_velocity || 'km/h').toLowerCase();
    let currentSpeedKnots = 0;
    if (currVel.val !== null) {
        if (currUnit.includes('m/s')) currentSpeedKnots = currVel.val * 1.943844;
        else if (currUnit.includes('kn')) currentSpeedKnots = currVel.val;
        else currentSpeedKnots = currVel.val * 0.539957; // km/h -> knots
    }
    const currentDirectionDeg = currDir !== null ? currDir : 0;

    const hoursAhead = (timeUtc - Date.now()) / (3600 * 1000);
    const withinHorizon = (mTs.length > 0 && timeUtc <= mTs[mTs.length - 1]) || (wTs.length > 0 && timeUtc <= wTs[wTs.length - 1]);
    const confidenceLevel: 'HIGH' | 'MODERATE' | 'LOW' =
        !withinHorizon ? 'LOW' : (hoursAhead <= 72 ? 'HIGH' : (hoursAhead <= 168 ? 'MODERATE' : 'LOW'));

    const beaufort = getBeaufortScale(windSpeedKnots);

    return {
        lat,
        lon,
        timeUtc,
        formattedTimeUtc: formatUtcDateTime(timeUtc),
        windSpeedKnots: Number(windSpeedKnots.toFixed(1)),
        windDirectionDeg: Number(windDirectionDeg.toFixed(1)),
        windGustKnots: wGust.val !== null ? Number(wGust.val.toFixed(1)) : undefined,
        beaufortScale: beaufort.scale,
        beaufortDescription: beaufort.description,
        waveHeightM: Number(waveHeightM.toFixed(2)),
        waveDirectionDeg: Number(waveDirectionDeg.toFixed(1)),
        wavePeriodSec: Number(wavePeriodSec.toFixed(1)),
        swellHeightM: Number(swellHeightM.toFixed(2)),
        swellDirectionDeg: Number(swellDirectionDeg.toFixed(1)),
        swellPeriodSec: Number(swellPeriodSec.toFixed(1)),
        currentSpeedKnots: Number(currentSpeedKnots.toFixed(2)),
        currentDirectionDeg: Number(currentDirectionDeg.toFixed(1)),
        airPressureHpa: press.val !== null ? Number(press.val.toFixed(1)) : undefined,
        precipitationMm: precip.val !== null ? Number(Math.max(0, precip.val).toFixed(1)) : undefined,
        airTemperatureC: temp.val !== null ? Number(temp.val.toFixed(1)) : undefined,
        modelUsed: model,
        isInterpolated: wSpd.interpolated || waveH.interpolated,
        isSimulated: false,
        sourceName: 'Open-Meteo Marine',
        confidenceLevel
    };
}
