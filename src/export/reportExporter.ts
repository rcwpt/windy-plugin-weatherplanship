import type { RouteAnalysis, RouteComparison, LegAnalysis } from '../types/analysis';
import type { Waypoint } from '../types/route';
import type { WeatherSample } from '../types/weather';
import { formatDegreesMinutes } from '../utils/units';
import { interpolatePositionAlongRoute } from '../utils/geo';
import { renderTinyWorldTrackingMapSvg, type SynopticMapCheckpoint, type TrackingMapLegColor } from './tinyWorldMap';

function escapeHtml(str: string): string {
    return (str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

function getCompass16(deg: number): string {
    const d = ((deg % 360) + 360) % 360;
    const sectors = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
    return sectors[Math.round(d / 22.5) % 16];
}

function circularMeanDeg(angles: number[]): number | null {
    if (!angles.length) return null;
    let sumSin = 0;
    let sumCos = 0;
    for (const a of angles) {
        const rad = a * Math.PI / 180;
        sumSin += Math.sin(rad);
        sumCos += Math.cos(rad);
    }
    if (Math.abs(sumSin) < 1e-9 && Math.abs(sumCos) < 1e-9) return null;
    return (Math.atan2(sumSin, sumCos) * 180 / Math.PI + 360) % 360;
}

function meanOpt(values: Array<number | undefined | null>): number | null {
    const valid = values.filter((v): v is number => typeof v === 'number' && isFinite(v));
    if (!valid.length) return null;
    return valid.reduce((a, b) => a + b, 0) / valid.length;
}

function maxOpt(values: Array<number | undefined | null>): number | null {
    const valid = values.filter((v): v is number => typeof v === 'number' && isFinite(v));
    if (!valid.length) return null;
    return Math.max(...valid);
}

interface LegWeatherStats {
    avgTempC: number | null;
    avgRainMm: number | null;
    maxRainMm: number | null;
    avgGustKnots: number | null;
    maxGustKnots: number | null;
    avgWavePeriodSec: number | null;
    avgSwellDirDeg: number | null;
    avgSwellPeriodSec: number | null;
    dominantCurrentDirDeg: number | null;
    avgPressureHpa: number | null;
    sourceNames: string[];
    isSimulated: boolean;
}

function computeLegStats(leg: LegAnalysis): LegWeatherStats {
    const samples = leg.samples || [];
    const weathers: WeatherSample[] = samples.map(s => s.weather).filter(Boolean);
    const sources = Array.from(new Set(weathers.map(w => w.sourceName || 'Unknown')));
    const isSimulated = weathers.some(w => w.isSimulated === true);

    const swellAngles = weathers
        .filter(w => w.swellHeightM > 0 && isFinite(w.swellDirectionDeg))
        .map(w => w.swellDirectionDeg);
    const currentAngles = weathers
        .filter(w => w.currentSpeedKnots > 0 && isFinite(w.currentDirectionDeg))
        .map(w => w.currentDirectionDeg);

    return {
        avgTempC: meanOpt(weathers.map(w => w.airTemperatureC)),
        avgRainMm: meanOpt(weathers.map(w => w.precipitationMm)),
        maxRainMm: maxOpt(weathers.map(w => w.precipitationMm)),
        avgGustKnots: meanOpt(weathers.map(w => w.windGustKnots)),
        maxGustKnots: maxOpt(weathers.map(w => w.windGustKnots)),
        avgWavePeriodSec: meanOpt(weathers.map(w => w.wavePeriodSec > 0 ? w.wavePeriodSec : null)),
        avgSwellDirDeg: circularMeanDeg(swellAngles),
        avgSwellPeriodSec: meanOpt(weathers.map(w => w.swellHeightM > 0 && w.swellPeriodSec > 0 ? w.swellPeriodSec : null)),
        dominantCurrentDirDeg: circularMeanDeg(currentAngles),
        avgPressureHpa: meanOpt(weathers.map(w => w.airPressureHpa)),
        sourceNames: sources,
        isSimulated
    };
}

function formatShortUtcLabel(utcStr: string): string {
    const d = new Date(utcStr);
    if (!isNaN(d.getTime())) {
        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        const dd = String(d.getUTCDate()).padStart(2, '0');
        const hh = String(d.getUTCHours()).padStart(2, '0');
        const mm = String(d.getUTCMinutes()).padStart(2, '0');
        return `${dd} ${months[d.getUTCMonth()]} ${hh}:${mm}Z`;
    }
    const parts = (utcStr || '').trim().split(/\s+/);
    if (parts.length >= 4) return `${parts[0]} ${parts[1]} ${parts[3].slice(0, 5)}Z`;
    return utcStr;
}

function extractVoyageNumber(routeName?: string, sourceFileName?: string): string {
    const candidates = [routeName || '', sourceFileName || ''];
    for (const c of candidates) {
        const m = c.match(/\b(V\d{4}[A-Z0-9-]*)\b/i);
        if (m) return m[1].toUpperCase();
    }
    return '—';
}

function getWindHeatmapStyle(knots: number): string {
    if (knots < 10) return 'background:rgba(14, 165, 233, 0.14); color:#0369a1; font-weight:700;';
    if (knots <= 15) return 'background:rgba(34, 197, 94, 0.18); color:#15803d; font-weight:700;';
    if (knots <= 21) return 'background:rgba(245, 158, 11, 0.22); color:#b45309; font-weight:700;';
    if (knots <= 27) return 'background:rgba(249, 115, 22, 0.28); color:#c2410c; font-weight:700;';
    return 'background:rgba(239, 68, 68, 0.30); color:#991b1b; font-weight:800;';
}

function getWaveHeatmapStyle(m: number): string {
    if (m <= 1.25) return 'background:rgba(14, 165, 233, 0.14); color:#0369a1; font-weight:700;';
    if (m <= 2.0) return 'background:rgba(99, 102, 241, 0.18); color:#4338ca; font-weight:700;';
    if (m <= 3.0) return 'background:rgba(217, 70, 239, 0.24); color:#86198f; font-weight:700;';
    return 'background:#dc2626; color:#ffffff; font-weight:800;';
}

function weatherIconFor(waveM: number, windKt: number, rainMm: number | null): string {
    if (waveM >= 3.5 || windKt >= 30) return '⛈️';
    if (rainMm !== null && rainMm >= 0.8) return '🌧️';
    if (waveM >= 2.2 || windKt >= 20) return '🌬️';
    if (windKt >= 13) return '⛅';
    return '☀️';
}

function formatTempC(val: number | null | undefined): string {
    if (typeof val !== 'number' || !isFinite(val)) return '—';
    const rounded = Math.round(val);
    return `${rounded === 0 ? 0 : rounded}°C`;
}

function buildCoordHtml(lat: number, lon: number): string {
    return `<div style="white-space:nowrap;">${formatDegreesMinutes(lat, true)}</div><div style="white-space:nowrap;">${formatDegreesMinutes(lon, false)}</div>`;
}

/**
 * Generates an Advanced Passage Weather & Routing Report with an Interactive Print & Layout Studio Sidebar.
 * All meteorological metrics are sourced directly from forecast samples (missing fields render as "—").
 * Section 4 renders dual stacked high-DPI Chart.js trend charts; Section 5 embeds an offline Web Mercator TinyWorldMap SVG.
 */
export function generatePrintableReportHtml(analysis: RouteAnalysis, comparison?: RouteComparison): string {
    const s = analysis.summary;
    const meta = analysis.route.metadata;
    const nowUtc = new Date().toUTCString();

    const routeDisplayName = escapeHtml(meta.routeName || 'Voyage Plan');
    const vesselName = escapeHtml(meta.vesselName?.trim() || '—');
    const vesselType = escapeHtml(meta.vesselType || 'Merchant Vessel');
    const voyageNum = escapeHtml(extractVoyageNumber(meta.routeName, meta.sourceFileName));

    const depWp = analysis.route.waypoints[0];
    const arrWp = analysis.route.waypoints[analysis.route.waypoints.length - 1];

    const depPortName = escapeHtml(meta.departurePort || depWp.name || 'Departure');
    const arrPortName = escapeHtml(meta.destinationPort || arrWp.name || 'Destination');

    // Local Departure Time with Timezone Offset
    const depOffset = meta.departureTimezoneOffsetHours !== undefined ? meta.departureTimezoneOffsetHours : 0;
    const depOffsetStr = `${depOffset >= 0 ? '+' : ''}${depOffset}:00`;
    const depUtcDate = new Date(meta.departureTimeUtc || Date.now());
    const depLocalDate = new Date(depUtcDate.getTime() + depOffset * 3600 * 1000);
    const depLocalStr = !isNaN(depLocalDate.getTime()) ? `${depLocalDate.toISOString().slice(0, 10)} ${depLocalDate.toISOString().slice(11, 16)}` : '—';
    const depUtcStr = !isNaN(depUtcDate.getTime()) ? `${depUtcDate.toISOString().slice(0, 10)} ${depUtcDate.toISOString().slice(11, 16)} UTC` : '—';

    const dtgNm = s.totalDistanceNm;
    const ttgHours = s.totalVoyageDurationHours;
    const commandedSpeed = s.designSpeedKnots;
    const avgSog = s.avgEstimatedSogKnots;
    const weatherDelayHours = s.weatherDelayHours;
    const delayPct = ttgHours > 0 ? ((weatherDelayHours / (ttgHours - weatherDelayHours || ttgHours)) * 100) : 0;
    const speedDelta = avgSog - commandedSpeed;
    const weatherFactor = commandedSpeed > 0 ? (avgSog / commandedSpeed).toFixed(3) : '1.000';

    // Distance-weighted leg stats for accurate voyage summary
    const legStatsList = analysis.legs.map(computeLegStats);
    const totalLegDist = analysis.legs.reduce((acc, l) => acc + Math.max(0.01, l.distanceNm), 0) || 1;
    const weightedAvgWind = analysis.legs.reduce((acc, l) => acc + l.avgWindSpeedKnots * Math.max(0.01, l.distanceNm), 0) / totalLegDist;
    const weightedAvgCurrent = analysis.legs.reduce((acc, l) => acc + l.avgCurrentEffectKnots * Math.max(0.01, l.distanceNm), 0) / totalLegDist;
    const allSources = Array.from(new Set(legStatsList.flatMap(st => st.sourceNames)));
    const anySimulated = legStatsList.some(st => st.isSimulated);
    const dataSourceLabel = allSources.length > 0
        ? `${allSources.join(' / ')} (${s.forecastModelUsed})`
        : `${s.forecastModelUsed} Forecast`;

    // Find peak wind/wave leg & calmest leg for accurate narrative
    let peakLeg = analysis.legs[0];
    let minSog = avgSog;
    let maxSog = avgSog;
    for (const l of analysis.legs) {
        if (!peakLeg || l.maxWaveHeightM > peakLeg.maxWaveHeightM || (l.maxWaveHeightM === peakLeg.maxWaveHeightM && l.maxWindSpeedKnots > peakLeg.maxWindSpeedKnots)) {
            peakLeg = l;
        }
        if (l.avgEstimatedSogKnots < minSog) minSog = l.avgEstimatedSogKnots;
        if (l.avgEstimatedSogKnots > maxSog) maxSog = l.avgEstimatedSogKnots;
    }

    const passageClass = dtgNm >= 2500
        ? 'Transoceanic Passage'
        : dtgNm >= 900
            ? 'Regional Sea Passage'
            : 'Coastal / Short-Sea Passage';

    const speedImpactSentence = speedDelta >= 0.01
        ? `a <strong>net speed gain of +${speedDelta.toFixed(2)} knots</strong> (overall speed factor <strong>${weatherFactor}</strong>), saving <strong>${Math.abs(weatherDelayHours).toFixed(1)} hours</strong> relative to the constant-speed baseline`
        : speedDelta <= -0.01
            ? `a <strong>net speed loss of ${Math.abs(speedDelta).toFixed(2)} knots</strong> (overall speed factor <strong>${weatherFactor}</strong>), adding <strong>+${weatherDelayHours.toFixed(1)} hours</strong> relative to the constant-speed baseline`
            : `<strong>essentially neutral net speed impact</strong> (${speedDelta >= 0 ? '+' : ''}${speedDelta.toFixed(2)} kts, speed factor <strong>${weatherFactor}</strong>)`;

    const currentImpactSentence = weightedAvgCurrent >= 0.05
        ? `Distance-weighted along-track ocean currents provide a net favorable assistance of <strong>+${weightedAvgCurrent.toFixed(2)} knots</strong>${s.netCurrentContributionHours < 0 ? ` (${Math.abs(s.netCurrentContributionHours).toFixed(1)} hrs saved)` : ''}.`
        : weightedAvgCurrent <= -0.05
            ? `Distance-weighted along-track ocean currents create a net opposing drift of <strong>${weightedAvgCurrent.toFixed(2)} knots</strong>${s.netCurrentContributionHours > 0 ? ` (+${s.netCurrentContributionHours.toFixed(1)} hrs delay)` : ''}.`
            : `Distance-weighted along-track ocean currents are near neutral (<strong>${weightedAvgCurrent >= 0 ? '+' : ''}${weightedAvgCurrent.toFixed(2)} knots</strong>).`;

    // Chart.js arrays (include DEP starting point if legs exist)
    const timeLabels: string[] = [];
    const sogArray: number[] = [];
    const windArray: number[] = [];
    const gustArray: Array<number | null> = [];
    const waveArray: number[] = [];
    const currentArray: number[] = [];
    const designSpeedArray: number[] = [];

    if (analysis.legs.length > 0 && analysis.legs[0].samples.length > 0) {
        const firstW = analysis.legs[0].samples[0].weather;
        timeLabels.push(formatShortUtcLabel(analysis.legs[0].departureTimeUtc));
        sogArray.push(Number(analysis.legs[0].avgEstimatedSogKnots.toFixed(2)));
        windArray.push(Number(firstW.windSpeedKnots.toFixed(1)));
        gustArray.push(typeof firstW.windGustKnots === 'number' ? Number(firstW.windGustKnots.toFixed(1)) : null);
        waveArray.push(Number(firstW.waveHeightM.toFixed(2)));
        currentArray.push(Number((analysis.legs[0].samples[0].speedResult?.currentAlongTrackKnots || 0).toFixed(2)));
        designSpeedArray.push(Number(commandedSpeed.toFixed(2)));
    }
    analysis.legs.forEach((l, i) => {
        const st = legStatsList[i];
        timeLabels.push(formatShortUtcLabel(l.arrivalTimeUtc));
        sogArray.push(Number(l.avgEstimatedSogKnots.toFixed(2)));
        windArray.push(Number(l.avgWindSpeedKnots.toFixed(1)));
        gustArray.push(st.maxGustKnots !== null ? Number(st.maxGustKnots.toFixed(1)) : null);
        waveArray.push(Number(l.avgWaveHeightM.toFixed(2)));
        currentArray.push(Number(l.avgCurrentEffectKnots.toFixed(2)));
        designSpeedArray.push(Number(commandedSpeed.toFixed(2)));
    });
    const hasRealGusts = gustArray.some(g => g !== null);

    // Extract Tropical Cyclone Hazards
    const cycloneHazards = s.hazardAssessment?.hazards
        ? s.hazardAssessment.hazards.filter(h => h.category === 'CYCLONE')
        : [];

    // ── Section 3: Unified Waypoint Matrix (starts with WP001 Departure Row!) ──
    const matrixRowParts: string[] = [];

    if (analysis.legs.length > 0) {
        const firstSample = analysis.legs[0].samples?.[0];
        const fw = firstSample?.weather;
        const depTemp = formatTempC(fw?.airTemperatureC);
        const depRain = typeof fw?.precipitationMm === 'number' ? `${fw.precipitationMm.toFixed(1)}` : null;
        const depWindKt = fw ? fw.windSpeedKnots : null;
        const depWindDir = fw ? fw.windDirectionDeg : null;
        const depGust = typeof fw?.windGustKnots === 'number' ? fw.windGustKnots : null;
        const depWaveM = fw ? fw.waveHeightM : null;
        const depWavePer = fw && fw.wavePeriodSec > 0 ? fw.wavePeriodSec : null;
        const depSwellM = fw ? fw.swellHeightM : null;
        const depSwellPer = fw && fw.swellPeriodSec > 0 ? fw.swellPeriodSec : null;
        const depSwellDir = fw ? fw.swellDirectionDeg : null;
        const depCurSpd = fw ? fw.currentSpeedKnots : null;
        const depCurDir = fw ? fw.currentDirectionDeg : null;
        const depCurEff = firstSample?.speedResult?.currentAlongTrackKnots ?? null;

        matrixRowParts.push(`
        <tr style="background:#f0fdf4;">
            <td class="font-mono text-center" style="white-space:nowrap;">
                <span style="display:inline-block; background:#15803d; color:#fff; font-weight:800; font-size:8px; padding:1px 5px; border-radius:3px;">DEP</span><br>
                <span style="font-size:8px; color:#334155;">${escapeHtml(formatShortUtcLabel(analysis.legs[0].departureTimeUtc))}</span>
            </td>
            <td class="font-mono" style="font-size:8.5px;">
                <strong style="color:#0f172a;">${escapeHtml(depWp.name || 'WP001')}</strong>
                <div style="color:#475569;">${buildCoordHtml(depWp.lat, depWp.lon)}</div>
            </td>
            <td class="font-mono" style="font-size:8.5px; white-space:nowrap;">
                <div>Dist: <strong>0.0 nm</strong></div>
                <div style="color:#64748b;">Cum: 0.0 nm</div>
                <div>ETD Baseline</div>
            </td>
            <td class="text-center">
                <span style="font-size:14px;">${depWindKt !== null && depWaveM !== null ? weatherIconFor(depWaveM, depWindKt, depRain !== null ? Number(depRain) : null) : '⚓'}</span><br>
                <span class="font-mono" style="font-size:9px; font-weight:700;">${depTemp}</span>
            </td>
            <td class="text-center font-mono" style="font-size:8.5px;">
                ${depRain !== null ? `<div class="rain-pill"><div class="rain-fill" style="width:${Math.min(100, Number(depRain) > 0 ? Math.max(12, Number(depRain) * 18) : 0)}%;"></div><span>${depRain}</span></div>` : '<span style="color:#94a3b8;">—</span>'}
            </td>
            <td class="heatmap-badge" style="${depWindKt !== null ? getWindHeatmapStyle(depWindKt) : 'background:#f8fafc;color:#64748b;'}">
                ${depWindKt !== null && depWindDir !== null ? `
                    <div class="font-mono" style="font-size:8.5px;"><strong>${getCompass16(depWindDir)} (${depWindDir.toFixed(0)}°)</strong></div>
                    <div class="font-mono" style="font-size:10px; font-weight:800;">${depWindKt.toFixed(1)} kt</div>
                    <div class="font-mono" style="font-size:8px; opacity:0.85;">Gust: ${depGust !== null ? `${depGust.toFixed(1)} kt` : '—'}</div>
                ` : '—'}
            </td>
            <td class="font-mono" style="font-size:8px;">
                <div>Tp: <strong>${depWavePer !== null ? `${depWavePer.toFixed(1)}s` : '—'}</strong></div>
                <div style="color:#475569;">Swell: ${depSwellM !== null && depSwellM > 0 ? `${depSwellDir !== null ? `${getCompass16(depSwellDir)} ` : ''}${depSwellM.toFixed(1)}m${depSwellPer !== null ? ` @ ${depSwellPer.toFixed(1)}s` : ''}` : '—'}</div>
            </td>
            <td class="text-center font-mono heatmap-badge" style="${depWaveM !== null ? getWaveHeatmapStyle(depWaveM) : 'background:#f8fafc;color:#64748b;'}">
                <span style="font-size:11px;">${depWaveM !== null ? `${depWaveM.toFixed(1)}m` : '—'}</span>
            </td>
            <td class="font-mono text-right" style="font-size:8px; white-space:nowrap;">
                ${depCurSpd !== null && depCurSpd > 0 ? `${depCurDir !== null ? `${depCurDir.toFixed(0)}°T, ` : ''}${depCurSpd.toFixed(1)} kt<br><span style="color:${(depCurEff || 0) >= 0 ? '#15803d' : '#b91c1c'}; font-weight:700;">${(depCurEff || 0) >= 0 ? '+' : ''}${(depCurEff || 0).toFixed(2)} kt</span>` : '0.0 kt<br><span style="color:#64748b;">Neutral</span>'}
            </td>
        </tr>`);
    }

    let cumDist = 0;
    analysis.legs.forEach((leg, i) => {
        cumDist += leg.distanceNm;
        const st = legStatsList[i];
        const isLast = i === analysis.legs.length - 1;
        const icon = weatherIconFor(leg.avgWaveHeightM, leg.avgWindSpeedKnots, st.avgRainMm);
        const windDirCompass = getCompass16(leg.dominantWindDirDeg);
        const windStyle = getWindHeatmapStyle(leg.avgWindSpeedKnots);
        const waveStyle = getWaveHeatmapStyle(leg.avgWaveHeightM);
        const sogColor = leg.avgEstimatedSogKnots >= (commandedSpeed - 0.1) ? '#15803d' : '#b91c1c';
        const curEffSign = leg.avgCurrentEffectKnots >= 0 ? '+' : '';
        const curEffColor = leg.avgCurrentEffectKnots >= 0 ? '#15803d' : '#b91c1c';

        const swellText = leg.avgSwellHeightM > 0
            ? `${st.avgSwellDirDeg !== null ? `${getCompass16(st.avgSwellDirDeg)} (${st.avgSwellDirDeg.toFixed(0)}°) ` : ''}${leg.avgSwellHeightM.toFixed(1)}m${st.avgSwellPeriodSec !== null ? ` @ ${st.avgSwellPeriodSec.toFixed(1)}s` : ''}`
            : '—';

        const rainHtml = st.maxRainMm !== null
            ? `<div class="rain-pill" title="Avg ${st.avgRainMm?.toFixed(1) ?? '0.0'} / Max ${st.maxRainMm.toFixed(1)} mm/h"><div class="rain-fill" style="width:${Math.min(100, st.maxRainMm > 0 ? Math.max(12, st.maxRainMm * 18) : 0)}%;"></div><span>${st.maxRainMm.toFixed(1)}</span></div>`
            : `<span style="color:#94a3b8;">—</span>`;

        const curHtml = leg.avgCurrentSpeedKnots > 0
            ? `<div>${st.dominantCurrentDirDeg !== null ? `${st.dominantCurrentDirDeg.toFixed(0)}°T, ` : ''}${leg.avgCurrentSpeedKnots.toFixed(1)} kt</div><div style="color:${curEffColor}; font-weight:700;">${curEffSign}${leg.avgCurrentEffectKnots.toFixed(2)} kt</div>`
            : `<div>0.0 kt</div><div style="color:#64748b;">Neutral</div>`;

        matrixRowParts.push(`
        <tr${isLast ? ' style="background:#fef2f2;"' : ''}>
            <td class="font-mono text-center" style="white-space:nowrap;">
                ${isLast
                    ? `<span style="display:inline-block; background:#b91c1c; color:#fff; font-weight:800; font-size:8px; padding:1px 5px; border-radius:3px;">ARR</span>`
                    : `<strong>L${leg.legIndex}</strong>`}
                <br><span style="font-size:8px; color:#475569;">${escapeHtml(formatShortUtcLabel(leg.arrivalTimeUtc))}</span>
            </td>
            <td class="font-mono" style="font-size:8.5px;">
                <strong style="color:#0f172a;">${escapeHtml(leg.to.name || `WP${leg.legIndex + 1}`)}</strong>
                <div style="color:#475569;">${buildCoordHtml(leg.to.lat, leg.to.lon)}</div>
            </td>
            <td class="font-mono" style="font-size:8.5px; white-space:nowrap;">
                <div>Dist: <strong>${leg.distanceNm.toFixed(1)} nm</strong></div>
                <div style="color:#64748b;">Cum: ${cumDist.toFixed(1)} nm</div>
                <div>COG: <strong>${leg.bearingDeg.toFixed(1)}°T</strong></div>
                <div>SOG: <strong style="color:${sogColor};">${leg.avgEstimatedSogKnots.toFixed(2)} kt</strong></div>
            </td>
            <td class="text-center">
                <span style="font-size:14px;">${icon}</span><br>
                <span class="font-mono" style="font-size:9px; font-weight:700;">${formatTempC(st.avgTempC)}</span>
            </td>
            <td class="text-center font-mono" style="font-size:8.5px;">${rainHtml}</td>
            <td class="heatmap-badge" style="${windStyle}">
                <div class="font-mono" style="font-size:8.5px;"><strong>${windDirCompass} (${leg.dominantWindDirDeg.toFixed(0)}°)</strong></div>
                <div class="font-mono" style="font-size:10px; font-weight:800;">${leg.avgWindSpeedKnots.toFixed(1)} kt</div>
                <div class="font-mono" style="font-size:8px; opacity:0.85;">Gust: ${st.maxGustKnots !== null ? `${st.maxGustKnots.toFixed(1)} kt` : '—'}</div>
            </td>
            <td class="font-mono" style="font-size:8px;">
                <div>Tp: <strong>${st.avgWavePeriodSec !== null ? `${st.avgWavePeriodSec.toFixed(1)}s` : '—'}</strong> (Max ${leg.maxWaveHeightM.toFixed(1)}m)</div>
                <div style="color:#475569;">Swell: ${swellText}</div>
            </td>
            <td class="text-center font-mono heatmap-badge" style="${waveStyle}">
                <span style="font-size:11px;">${leg.avgWaveHeightM.toFixed(1)}m</span>
            </td>
            <td class="font-mono text-right" style="font-size:8px; white-space:nowrap;">${curHtml}</td>
        </tr>`);
    });
    const matrixRows = matrixRowParts.join('\n');

    // ── Section 5: Dynamic 00:00 UTC Synoptic Checkpoints (strictly within voyage window!) ──
    const waypointsLatLon = analysis.route.waypoints.map((w: Waypoint) => ({ lat: w.lat, lon: w.lon }));
    const depMs = new Date(meta.departureTimeUtc || Date.now()).getTime();
    const parsedArrMs = new Date(s.weatherAdjustedEtaUtc).getTime();
    const arrMs = !isNaN(parsedArrMs) && parsedArrMs > depMs ? parsedArrMs : (depMs + ttgHours * 3600 * 1000);
    const totalDistNm = s.totalDistanceNm;

    interface DailyCheckpointData extends SynopticMapCheckpoint {
        distTraveledNm: number;
        dtgNm: number;
        tempC: number | null;
        swellPeriodSec: number | null;
        currentKnots: number;
        sogKnots: number;
        statusText: string;
    }

    const findNearestSample = (targetMs: number): { leg: LegAnalysis; sampleWeather: WeatherSample | null } => {
        let bestLeg = analysis.legs[0];
        let bestSample: WeatherSample | null = null;
        let bestDiff = Infinity;
        for (const l of analysis.legs) {
            for (const smp of l.samples || []) {
                const diff = Math.abs(smp.timeUtc - targetMs);
                if (diff < bestDiff) {
                    bestDiff = diff;
                    bestLeg = l;
                    bestSample = smp.weather;
                }
            }
        }
        return { leg: bestLeg, sampleWeather: bestSample };
    };

    const dailyProgression: DailyCheckpointData[] = [];
    const firstMidnight = new Date(depMs);
    firstMidnight.setUTCHours(24, 0, 0, 0); // next 00:00 UTC strictly after departure

    const candidateTimes: Array<{ ms: number; label: string }> = [];
    let dayNum = 1;
    for (let t = firstMidnight.getTime(); t < arrMs && candidateTimes.length < 6; t += 24 * 3600 * 1000) {
        candidateTimes.push({ ms: t, label: `DAY ${dayNum} • 0000Z` });
        dayNum++;
    }
    // If voyage finishes before any 00:00 UTC crossing (e.g. <24h), add one mid-voyage checkpoint
    if (candidateTimes.length === 0) {
        const midMs = Math.round((depMs + arrMs) / 2);
        candidateTimes.push({ ms: midMs, label: 'MID-VOYAGE' });
    }

    candidateTimes.forEach((ct, i) => {
        const frac = Math.max(0, Math.min(1, (ct.ms - depMs) / Math.max(1, arrMs - depMs)));
        const distTraveled = frac * totalDistNm;
        const pos = interpolatePositionAlongRoute(waypointsLatLon, distTraveled) || { lat: depWp.lat, lon: depWp.lon, bearing: 0 };
        const { leg, sampleWeather } = findNearestSample(ct.ms);
        const wKt = sampleWeather ? sampleWeather.windSpeedKnots : leg.avgWindSpeedKnots;
        const wDir = sampleWeather ? sampleWeather.windDirectionDeg : leg.dominantWindDirDeg;
        const hM = sampleWeather ? sampleWeather.waveHeightM : leg.avgWaveHeightM;
        const rain = sampleWeather && typeof sampleWeather.precipitationMm === 'number' ? sampleWeather.precipitationMm : null;
        const temp = sampleWeather && typeof sampleWeather.airTemperatureC === 'number' ? sampleWeather.airTemperatureC : null;
        const swPer = sampleWeather && sampleWeather.swellPeriodSec > 0 ? sampleWeather.swellPeriodSec : (sampleWeather && sampleWeather.wavePeriodSec > 0 ? sampleWeather.wavePeriodSec : null);

        dailyProgression.push({
            dayIndex: i + 1,
            labelTitle: ct.label,
            dateUtcStr: new Date(ct.ms).toISOString().slice(0, 16).replace('T', ' ') + ' UTC',
            lat: pos.lat,
            lon: pos.lon,
            weatherIcon: weatherIconFor(hM, wKt, rain),
            windSpeedKnots: wKt,
            windCompass: getCompass16(wDir),
            waveHeightM: hM,
            distTraveledNm: distTraveled,
            dtgNm: Math.max(0, totalDistNm - distTraveled),
            tempC: temp,
            swellPeriodSec: swPer,
            currentKnots: leg.avgCurrentEffectKnots,
            sogKnots: leg.avgEstimatedSogKnots,
            statusText: 'En Route'
        });
    });

    const legSegmentsForMap: TrackingMapLegColor[] = analysis.legs.map(l => ({
        fromLat: l.from.lat,
        fromLon: l.from.lon,
        toLat: l.to.lat,
        toLon: l.to.lon,
        color: l.avgEstimatedSogKnots >= (commandedSpeed - 0.1) ? '#059669' : '#dc2626'
    }));

    const tinyWorldMapSvg = renderTinyWorldTrackingMapSvg({
        waypoints: analysis.route.waypoints,
        checkpoints: dailyProgression,
        legSegments: legSegmentsForMap,
        depPortName: meta.departurePort || depWp.name || 'DEP',
        arrPortName: meta.destinationPort || arrWp.name || 'ARR',
        width: 760,
        height: 390
    });

    const dailyCardCount = dailyProgression.length;
    const synopticHeadingLabel = dailyCardCount === 1 && dailyProgression[0].labelTitle === 'MID-VOYAGE'
        ? 'Synoptic Mid-Voyage Progression & Vessel Tracking Map'
        : `${dailyCardCount}-Day 00:00 UTC Synoptic Progression & Vessel Tracking Map`;

    const dailyCardsHtml = dailyProgression.map(d => {
        const windStyle = getWindHeatmapStyle(d.windSpeedKnots);
        const waveStyle = getWaveHeatmapStyle(d.waveHeightM);
        return `
            <div class="day-synoptic-card">
                <div class="day-card-header">
                    <span class="day-badge-title">${escapeHtml(d.labelTitle)}</span>
                    <span class="day-weather-icon">${d.weatherIcon}</span>
                </div>
                <div class="day-card-date">${escapeHtml(d.dateUtcStr)}</div>
                <div class="day-card-body">
                    <div class="day-row"><span class="lbl">Pos:</span> <span class="val font-mono">${formatDegreesMinutes(d.lat, true)}<br>${formatDegreesMinutes(d.lon, false)}</span></div>
                    <div class="day-row"><span class="lbl">Dist / DTG:</span> <span class="val font-mono">${d.distTraveledNm.toFixed(0)} / ${d.dtgNm.toFixed(0)} nm</span></div>
                    <div class="day-row"><span class="lbl">Wind:</span> <span class="val font-mono" style="${windStyle} padding:1px 4px; border-radius:3px;">${d.windSpeedKnots.toFixed(0)} kt ${d.windCompass}</span></div>
                    <div class="day-row"><span class="lbl">Sig. Wave:</span> <span class="val font-mono" style="${waveStyle} padding:1px 4px; border-radius:3px;">${d.waveHeightM.toFixed(1)} m${d.swellPeriodSec !== null ? ` (${d.swellPeriodSec.toFixed(0)}s)` : ''}</span></div>
                    <div class="day-row"><span class="lbl">Temp:</span> <span class="val font-mono">${formatTempC(d.tempC)}</span></div>
                    <div class="day-row"><span class="lbl">SOG / Curr:</span> <span class="val font-mono font-bold">${d.sogKnots.toFixed(1)} / ${d.currentKnots >= 0 ? '+' : ''}${d.currentKnots.toFixed(1)} kt</span></div>
                </div>
            </div>
        `;
    }).join('\n');

    return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Passage Weather &amp; Routing Report - ${routeDisplayName}</title>
    <script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.1/dist/chart.umd.min.js"></script>
    <style>
        :root {
            --doc-font: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
            --doc-margin: 10mm 9mm;
            --doc-font-size: 10.5px;
            --table-cell-padding: 4px 5px;
            --table-width: 100%;
        }
        *, *::before, *::after { box-sizing: border-box; }
        body {
            margin: 0;
            padding: 0;
            background: #e2e8f0;
            color: #0f172a;
            font-family: var(--doc-font);
            font-size: var(--doc-font-size);
            line-height: 1.4;
            display: flex;
            min-height: 100vh;
        }
        .studio-sidebar {
            width: 300px;
            min-width: 300px;
            background: #ffffff;
            border-right: 1px solid #cbd5e1;
            box-shadow: 2px 0 12px rgba(0, 0, 0, 0.06);
            display: flex;
            flex-direction: column;
            height: 100vh;
            position: sticky;
            top: 0;
            z-index: 100;
            user-select: none;
        }
        .sidebar-header { padding: 14px 16px; background: #0f172a; color: #ffffff; border-bottom: 1px solid #1e293b; }
        .sidebar-title { font-size: 13.5px; font-weight: 800; color: #38bdf8; letter-spacing: 0.4px; }
        .sidebar-subtitle { font-size: 10px; color: #94a3b8; margin-top: 2px; }
        .sidebar-content { flex: 1; overflow-y: auto; padding: 12px 14px; display: flex; flex-direction: column; gap: 12px; }
        .control-group { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 9px 11px; display: flex; flex-direction: column; gap: 7px; }
        .group-label { font-size: 10.5px; font-weight: 800; color: #0369a1; text-transform: uppercase; letter-spacing: 0.4px; border-bottom: 1px solid #e2e8f0; padding-bottom: 4px; }
        .control-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
        .field-label { font-size: 10.5px; font-weight: 600; color: #475569; }
        .select-input { background: #fff; border: 1px solid #cbd5e1; color: #0f172a; padding: 4px 6px; border-radius: 4px; font-size: 10.5px; font-weight: 600; }
        .btn-toggle-group { display: grid; grid-template-columns: 1fr 1fr; gap: 3px; background: #e2e8f0; padding: 2px; border-radius: 4px; }
        .btn-toggle { padding: 4px 8px; border: none; background: transparent; color: #475569; font-size: 10.5px; font-weight: 700; border-radius: 3px; cursor: pointer; }
        .btn-toggle.active { background: #0284c7; color: #fff; }
        .checkbox-label { display: flex; align-items: center; gap: 7px; font-size: 10.5px; color: #334155; cursor: pointer; }
        .checkbox-label input { accent-color: #0284c7; cursor: pointer; }
        .sidebar-footer { padding: 12px 14px; background: #fff; border-top: 1px solid #cbd5e1; display: flex; flex-direction: column; gap: 7px; }
        .btn-action-primary { width: 100%; padding: 9px 12px; background: #0284c7; color: #fff; font-size: 11.5px; font-weight: 800; border: none; border-radius: 6px; cursor: pointer; }
        .btn-action-primary:hover { background: #0369a1; }
        .btn-action-secondary { width: 100%; padding: 7px 12px; background: #f1f5f9; color: #334155; font-size: 10.5px; font-weight: 700; border: 1px solid #cbd5e1; border-radius: 6px; cursor: pointer; }
        .btn-action-secondary:hover { background: #e2e8f0; }

        .workspace { flex: 1; overflow-y: auto; padding: 20px; display: flex; justify-content: center; background: #e2e8f0; }
        .paper-sheet { background: #fff; color: #0f172a; box-shadow: 0 6px 24px rgba(15, 23, 42, 0.14); border-radius: 4px; padding: var(--doc-margin); width: 210mm; min-height: 297mm; transform-origin: top center; }

        .report-header { display: flex; justify-content: space-between; align-items: flex-start; gap: 14px; border-bottom: 2.5px solid #0f172a; padding-bottom: 9px; margin-bottom: 11px; }
        .doc-badge { display: inline-block; background: #0284c7; color: #fff; font-size: 0.72em; font-weight: 800; padding: 2px 7px; border-radius: 3px; letter-spacing: 0.5px; margin-bottom: 4px; }
        .doc-title-main { font-size: 1.48em; font-weight: 900; color: #0f172a; margin: 0; letter-spacing: -0.3px; }
        .doc-sub { font-size: 0.84em; color: #475569; margin: 2px 0 0 0; }
        .doc-meta { text-align: right; font-size: 0.78em; color: #475569; line-height: 1.38; flex-shrink: 0; max-width: 245px; }
        .sim-banner { background: #fffbeb; border: 1px solid #f59e0b; border-left: 4px solid #d97706; color: #92400e; padding: 6px 10px; border-radius: 4px; font-size: 0.82em; margin-bottom: 10px; }

        .section-box { margin-bottom: 11px; break-inside: auto; }
        .page-break-before { page-break-before: always !important; break-before: page !important; }
        .section-header { background: #0f172a; color: #fff; padding: 5px 10px; font-weight: 800; font-size: 0.92em; letter-spacing: 0.3px; border-radius: 4px 4px 0 0; display: flex; justify-content: space-between; align-items: center; gap: 8px; }
        .section-subtag { font-size: 0.78em; font-weight: 500; color: #cbd5e1; white-space: nowrap; }

        .exec-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; margin-bottom: 9px; }
        .exec-card { background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 0 0 5px 5px; padding: 7px 10px; }
        .exec-row { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; padding: 3px 0; border-bottom: 1px dashed #e2e8f0; }
        .exec-row:last-child { border-bottom: none; }
        .exec-label { font-weight: 600; color: #475569; white-space: nowrap; }
        .exec-val { font-weight: 700; color: #0f172a; text-align: right; }

        .kpi-banner { display: grid; grid-template-columns: repeat(4, 1fr); gap: 7px; margin-bottom: 10px; }
        .kpi-box { background: #f8fafc; border: 1px solid #cbd5e1; border-left: 3.5px solid #0284c7; border-radius: 5px; padding: 7px 8px; text-align: center; }
        .kpi-title { font-size: 0.72em; font-weight: 800; color: #475569; text-transform: uppercase; letter-spacing: 0.25px; }
        .kpi-num { font-size: 1.38em; font-weight: 900; color: #0f172a; font-family: ui-monospace, monospace; margin: 2px 0; }
        .kpi-sub { font-size: 0.72em; color: #64748b; }

        .text-synopsis { background: #f8fafc; border: 1px solid #cbd5e1; border-left: 3.5px solid #0284c7; border-radius: 0 0 5px 5px; padding: 9px 11px; font-size: 0.89em; line-height: 1.5; color: #1e293b; }
        .synopsis-p { margin: 0 0 6px 0; text-align: justify; }
        .synopsis-p:last-child { margin-bottom: 0; }

        .table-wrapper { width: 100%; overflow-x: auto; }
        .report-table { width: var(--table-width); border-collapse: collapse; table-layout: fixed; font-size: 0.82em; margin: 0 auto; }
        .report-table th { background: #1e293b; color: #fff; font-weight: 700; padding: var(--table-cell-padding); text-align: left; text-transform: uppercase; font-size: 0.76em; border: 1px solid #334155; letter-spacing: 0.2px; }
        .report-table td { padding: var(--table-cell-padding); border: 1px solid #cbd5e1; color: #0f172a; vertical-align: middle; word-wrap: break-word; }
        .report-table tr:nth-child(even) { background: #f8fafc; }

        .rain-pill { position: relative; background: rgba(14, 165, 233, 0.1); border: 1px solid #7dd3fc; border-radius: 3px; height: 17px; display: flex; align-items: center; justify-content: center; overflow: hidden; min-width: 34px; margin: 0 auto; }
        .rain-fill { position: absolute; left: 0; top: 0; bottom: 0; background: linear-gradient(90deg, #38bdf8, #0284c7); opacity: 0.45; }
        .rain-pill span { position: relative; z-index: 1; font-weight: 700; font-size: 8.5px; color: #0369a1; }

        /* ── SECTION 4: DUAL STACKED PERFORMANCE DASHBOARD ── */
        .perf-dashboard { background: #fff; border: 1px solid #cbd5e1; border-radius: 0 0 5px 5px; padding: 9px 10px 10px; display: flex; flex-direction: column; gap: 9px; break-inside: avoid; }
        .perf-chips { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; }
        .perf-chip { background: #f1f5f9; border: 1px solid #e2e8f0; border-radius: 4px; padding: 4px 8px; display: flex; justify-content: space-between; align-items: baseline; font-size: 0.8em; }
        .perf-chip span { color: #475569; font-weight: 600; }
        .perf-chip strong { color: #0f172a; font-family: ui-monospace, monospace; font-size: 1.05em; }
        .chart-panel { border: 1px solid #e2e8f0; border-radius: 5px; padding: 7px 8px 4px; background: linear-gradient(180deg, #ffffff 0%, #f8fafc 100%); }
        .chart-panel-head { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 6px; margin-bottom: 4px; padding: 0 2px; }
        .chart-panel-title { font-size: 0.84em; font-weight: 800; color: #0f172a; letter-spacing: 0.2px; }
        .chart-inline-legend { display: flex; flex-wrap: wrap; gap: 10px; font-size: 0.76em; color: #334155; }
        .leg-dot { display: inline-block; width: 11px; height: 3px; border-radius: 2px; vertical-align: middle; margin-right: 3px; }
        .leg-bar { display: inline-block; width: 8px; height: 8px; border-radius: 1.5px; vertical-align: middle; margin-right: 3px; }
        .chart-canvas-wrap { position: relative; width: 100%; height: 185px; overflow: hidden; }
        .chart-canvas-wrap.tall { height: 200px; }
        .chart-canvas-wrap canvas { max-width: 100% !important; }
        .print-chart-img { display: none; width: 100%; height: auto; max-width: 100%; }

        /* ── SECTION 5: TINYWORLD SYNOPTIC TRACKING MAP ── */
        .synoptic-map-card { background: #fff; border: 1px solid #cbd5e1; border-radius: 0 0 5px 5px; padding: 8px; display: flex; flex-direction: column; gap: 8px; break-inside: avoid; }
        .synoptic-svg-container { width: 100%; background: #f8fafc; border: 1px solid #94a3b8; border-radius: 4px; overflow: hidden; }
        .synoptic-svg-container svg { width: 100%; height: auto; display: block; }
        .day-cards-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(112px, 1fr)); gap: 6px; }
        .day-synoptic-card { background: #f8fafc; border: 1px solid #cbd5e1; border-top: 3px solid #0284c7; border-radius: 4px; padding: 6px 7px; display: flex; flex-direction: column; gap: 2px; }
        .day-card-header { display: flex; justify-content: space-between; align-items: center; }
        .day-badge-title { font-size: 8.5px; font-weight: 800; color: #0369a1; font-family: ui-monospace, monospace; }
        .day-weather-icon { font-size: 11px; }
        .day-card-date { font-size: 7.8px; font-weight: 700; color: #475569; margin-bottom: 2px; }
        .day-card-body { display: flex; flex-direction: column; gap: 2px; font-size: 7.9px; }
        .day-row { display: flex; justify-content: space-between; align-items: baseline; gap: 4px; line-height: 1.25; }
        .day-row .lbl { color: #64748b; white-space: nowrap; }
        .day-row .val { color: #0f172a; text-align: right; }

        .font-mono { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-variant-numeric: tabular-nums; }
        .font-bold { font-weight: 700; }
        .text-center { text-align: center; }
        .text-right { text-align: right; }
        .disclaimer-container { border-top: 2px solid #0f172a; padding-top: 6px; margin-top: 12px; font-size: 0.72em; color: #475569; text-align: justify; line-height: 1.35; }

        @media print {
            body { background: #fff !important; color: #000 !important; }
            .studio-sidebar { display: none !important; }
            .workspace { padding: 0 !important; margin: 0 !important; background: transparent !important; }
            .paper-sheet { box-shadow: none !important; border: none !important; border-radius: 0 !important; padding: var(--doc-margin) !important; width: 100% !important; min-height: auto !important; transform: none !important; }
            .perf-dashboard, .synoptic-map-card, .chart-panel, tr { break-inside: avoid; page-break-inside: avoid; }
            .chart-canvas-wrap { height: auto !important; overflow: visible !important; }
            .chart-canvas-wrap canvas { display: none !important; }
            .print-chart-img { display: block !important; width: 100% !important; height: auto !important; }
        }
    </style>
</head>
<body>
    <aside class="studio-sidebar" id="studioSidebar">
        <div class="sidebar-header">
            <div class="sidebar-title">🖨️ PRINT &amp; LAYOUT STUDIO</div>
            <div class="sidebar-subtitle">Passage Weather Report Generator &bull; Light Theme</div>
        </div>
        <div class="sidebar-content">
            <div class="control-group">
                <div class="group-label">📐 Paper &amp; Layout</div>
                <div class="control-row">
                    <label class="field-label" for="paperSizeSelect">Paper Size:</label>
                    <select id="paperSizeSelect" class="select-input" onchange="updatePageLayout()">
                        <option value="A4" selected>A4 (210 × 297 mm)</option>
                        <option value="A3">A3 (297 × 420 mm)</option>
                        <option value="Letter">Letter (8.5 × 11 in)</option>
                        <option value="Legal">Legal (8.5 × 14 in)</option>
                    </select>
                </div>
                <div class="control-row">
                    <label class="field-label">Orientation:</label>
                    <div class="btn-toggle-group">
                        <button id="btnPortrait" class="btn-toggle active" onclick="setOrientation('portrait')">Portrait</button>
                        <button id="btnLandscape" class="btn-toggle" onclick="setOrientation('landscape')">Landscape</button>
                    </div>
                </div>
                <div class="control-row">
                    <label class="field-label" for="marginSelect">Margins:</label>
                    <select id="marginSelect" class="select-input" onchange="updateMargins()">
                        <option value="narrow">Narrow (6mm)</option>
                        <option value="standard" selected>Standard (10mm)</option>
                        <option value="wide">Wide (16mm)</option>
                    </select>
                </div>
            </div>

            <div class="control-group">
                <div class="group-label">📄 Page Break on Headings</div>
                <div class="control-row">
                    <label class="field-label" for="pageBreakSelect">Break Mode:</label>
                    <select id="pageBreakSelect" class="select-input" onchange="applyPageBreakPreset(this.value)">
                        <option value="auto" selected>Continuous (Auto Flow)</option>
                        <option value="break-chart-map">Break on Trends &amp; Map</option>
                        <option value="break-all">Break Before Every Section</option>
                    </select>
                </div>
                <label class="checkbox-label"><input type="checkbox" id="chkBreakSec2" onchange="toggleHeadingBreak('sec2', this.checked)"><span>Break before 2. Meteorological Synopsis</span></label>
                <label class="checkbox-label"><input type="checkbox" id="chkBreakSec3" onchange="toggleHeadingBreak('sec3', this.checked)"><span>Break before 3. Detailed Weather Matrix</span></label>
                <label class="checkbox-label"><input type="checkbox" id="chkBreakSec4" onchange="toggleHeadingBreak('sec4', this.checked)"><span>Break before 4. Performance Trends</span></label>
                <label class="checkbox-label"><input type="checkbox" id="chkBreakSec5" onchange="toggleHeadingBreak('sec5', this.checked)"><span>Break before 5. Synoptic Tracking Map</span></label>
            </div>

            <div class="control-group">
                <div class="group-label">📊 Table Width &amp; Density</div>
                <div class="control-row">
                    <label class="field-label" for="tableWidthSelect">Table Width:</label>
                    <select id="tableWidthSelect" class="select-input" onchange="updateTableWidth()">
                        <option value="100%" selected>100% (Fit Page)</option>
                        <option value="95%">95% (Indented)</option>
                        <option value="90%">90%</option>
                    </select>
                </div>
                <div class="control-row">
                    <label class="field-label" for="tableDensitySelect">Row Padding:</label>
                    <select id="tableDensitySelect" class="select-input" onchange="updateTableDensity()">
                        <option value="compact">Compact (2.5px)</option>
                        <option value="standard" selected>Standard (4px)</option>
                        <option value="comfortable">Comfortable (7px)</option>
                    </select>
                </div>
                <div class="control-row">
                    <label class="field-label" for="fontSizeSelect">Font Scale:</label>
                    <select id="fontSizeSelect" class="select-input" onchange="updateFontSize()">
                        <option value="9.5px">Small (9.5px)</option>
                        <option value="10.5px" selected>Standard (10.5px)</option>
                        <option value="11.5px">Large (11.5px)</option>
                    </select>
                </div>
                <div class="control-row">
                    <label class="field-label" for="zoomSelect">Preview Zoom:</label>
                    <select id="zoomSelect" class="select-input" onchange="updateZoom()">
                        <option value="0.75">75%</option>
                        <option value="0.9">90%</option>
                        <option value="1.0" selected>100%</option>
                        <option value="1.15">115%</option>
                    </select>
                </div>
            </div>

            <div class="control-group">
                <div class="group-label">📑 Document Sections</div>
                <label class="checkbox-label"><input type="checkbox" id="chkSec1" checked onchange="toggleSection('sec1', this.checked)"><span>1. Executive Summary &amp; KPIs</span></label>
                <label class="checkbox-label"><input type="checkbox" id="chkSec2" checked onchange="toggleSection('sec2', this.checked)"><span>2. Meteorological Synopsis</span></label>
                <label class="checkbox-label"><input type="checkbox" id="chkSec3" checked onchange="toggleSection('sec3', this.checked)"><span>3. Unified Weather &amp; Nav Matrix</span></label>
                <label class="checkbox-label"><input type="checkbox" id="chkSec4" checked onchange="toggleSection('sec4', this.checked)"><span>4. Performance &amp; Weather Trends</span></label>
                <label class="checkbox-label"><input type="checkbox" id="chkSec5" checked onchange="toggleSection('sec5', this.checked)"><span>5. Daily 0000Z Synoptic Map &amp; Grid</span></label>
                <label class="checkbox-label"><input type="checkbox" id="chkSecDisclaimer" checked onchange="toggleSection('secDisclaimer', this.checked)"><span>IMO Legal Disclaimer</span></label>
            </div>

            <div class="control-group">
                <div class="group-label">🎨 Styling Options</div>
                <label class="checkbox-label"><input type="checkbox" id="chkHeatmap" checked onchange="toggleHeatmaps(this.checked)"><span>Show Wind/Wave Heatmap Badges</span></label>
            </div>
        </div>
        <div class="sidebar-footer">
            <button class="btn-action-primary" onclick="window.print()">🖨️ PRINT / SAVE TO PDF</button>
            <button class="btn-action-secondary" onclick="resetStudioDefaults()">🔄 Reset Defaults</button>
        </div>
    </aside>

    <main class="workspace">
        <article class="paper-sheet" id="paperSheet">
            <header class="report-header">
                <div>
                    <span class="doc-badge">VOYAGE WEATHER ADVISORY</span>
                    <h1 class="doc-title-main">Advanced Passage Weather &amp; Routing Report</h1>
                    <p class="doc-sub">Hydrodynamic Performance, Meteorological Matrix &amp; TinyWorld Synoptic Tracking Map</p>
                </div>
                <div class="doc-meta">
                    <div><strong>Issued:</strong> ${escapeHtml(nowUtc)}</div>
                    <div><strong>Data Source:</strong> ${escapeHtml(dataSourceLabel)}</div>
                    <div><strong>Advisory Ref:</strong> WPLAN-${Date.now().toString().slice(-6)}</div>
                </div>
            </header>

            ${anySimulated ? `<div class="sim-banner"><strong>⚠️ Offline Simulated Weather Notice:</strong> One or more samples fell back to offline synthetic climatology because live weather API data was unavailable. Do NOT use for operational voyage clearance without refreshing online.</div>` : ''}

            <!-- 1. EXECUTIVE SUMMARY -->
            <section class="section-box" id="sec1">
                <div class="section-header">
                    <span>1. Voyage Executive Summary</span>
                    <span class="section-subtag">Operational Particulars &amp; Performance Averages</span>
                </div>
                <div class="exec-grid">
                    <div class="exec-card">
                        <div class="exec-row"><span class="exec-label">Route Name:</span><span class="exec-val">${routeDisplayName}</span></div>
                        <div class="exec-row"><span class="exec-label">Vessel Name:</span><span class="exec-val">${vesselName}</span></div>
                        <div class="exec-row"><span class="exec-label">Vessel Type:</span><span class="exec-val">${vesselType}</span></div>
                        <div class="exec-row"><span class="exec-label">Voyage Number:</span><span class="exec-val font-mono">${voyageNum}</span></div>
                        <div class="exec-row"><span class="exec-label">Commanded Speed (CP):</span><span class="exec-val font-mono">${commandedSpeed.toFixed(1)} kts</span></div>
                    </div>
                    <div class="exec-card">
                        <div class="exec-row">
                            <span class="exec-label">Departure (ETD):</span>
                            <span class="exec-val font-mono" style="font-size:8.8px;">${depPortName}<br><span style="color:#0284c7;">${depLocalStr} (UTC${depOffsetStr} LT)</span><br><span style="color:#64748b; font-weight:600;">${depUtcStr}</span></span>
                        </div>
                        <div class="exec-row"><span class="exec-label">Destination:</span><span class="exec-val">${arrPortName}<br><span class="font-mono" style="font-size:8.5px; color:#475569; font-weight:600;">${formatDegreesMinutes(arrWp.lat, true)}, ${formatDegreesMinutes(arrWp.lon, false)}</span></span></div>
                        <div class="exec-row"><span class="exec-label">Weather-Adjusted ETA:</span><span class="exec-val font-mono" style="color:#0284c7;">${escapeHtml(s.weatherAdjustedEtaUtc)}</span></div>
                        <div class="exec-row">
                            <span class="exec-label">Schedule Variance:</span>
                            <span class="exec-val font-mono" style="color:${weatherDelayHours > 0.05 ? '#dc2626' : '#15803d'};">${weatherDelayHours >= 0 ? '+' : ''}${weatherDelayHours.toFixed(1)} hrs (${delayPct >= 0 ? '+' : ''}${delayPct.toFixed(1)}%)</span>
                        </div>
                    </div>
                </div>
                <div class="kpi-banner">
                    <div class="kpi-box"><div class="kpi-title">Distance to Go</div><div class="kpi-num">${dtgNm.toFixed(1)} <span style="font-size:10px;">nm</span></div><div class="kpi-sub">${analysis.route.stats.waypointCount} WPs / ${analysis.legs.length} Legs</div></div>
                    <div class="kpi-box"><div class="kpi-title">Time to Go</div><div class="kpi-num">${ttgHours.toFixed(1)} <span style="font-size:10px;">hrs</span></div><div class="kpi-sub">${(ttgHours / 24).toFixed(1)} Steaming Days</div></div>
                    <div class="kpi-box"><div class="kpi-title">Avg Realized SOG</div><div class="kpi-num" style="color:#0284c7;">${avgSog.toFixed(2)} <span style="font-size:10px;">kts</span></div><div class="kpi-sub">Speed Factor: ${weatherFactor}</div></div>
                    <div class="kpi-box"><div class="kpi-title">Max Weather Exposure</div><div class="kpi-num" style="color:${s.maxWaveHeightM >= 3.5 ? '#dc2626' : '#d97706'};">${s.maxWaveHeightM.toFixed(1)}m</div><div class="kpi-sub">Max Wind: ${s.maxWindSpeedKnots.toFixed(0)} kt</div></div>
                </div>
            </section>

            <!-- 2. METEOROLOGICAL SYNOPSIS -->
            <section class="section-box" id="sec2">
                <div class="section-header">
                    <span>2. Comprehensive Meteorological Synopsis</span>
                    <span class="section-subtag">${passageClass} &bull; Hydrodynamics &amp; Cyclone Monitor</span>
                </div>
                <div class="text-synopsis">
                    <p class="synopsis-p">
                        <strong>${passageClass} Weather Assessment:</strong> The planned passage from <strong>${depPortName}</strong> to <strong>${arrPortName}</strong> covering <strong>${dtgNm.toFixed(1)} NM</strong> experiences distance-weighted average sustained winds of <strong>${weightedAvgWind.toFixed(1)} knots</strong> and forecast maximum winds reaching <strong>${s.maxWindSpeedKnots.toFixed(0)} knots</strong>. Maximum significant wave height is forecast at <strong>${s.maxWaveHeightM.toFixed(1)} m</strong>${peakLeg ? ` (peak sector: <strong>${escapeHtml(peakLeg.from.name)} → ${escapeHtml(peakLeg.to.name)}</strong>, max ${peakLeg.maxWaveHeightM.toFixed(1)} m / ${peakLeg.maxWindSpeedKnots.toFixed(0)} kt)` : ''}.
                    </p>
                    <p class="synopsis-p">
                        <strong>Hydrodynamic Speed Impact &amp; Schedule:</strong> Against the commanded speed of <strong>${commandedSpeed.toFixed(1)} knots</strong>, realized voyage average SOG is <strong>${avgSog.toFixed(2)} knots</strong> (range ${minSog.toFixed(2)}–${maxSog.toFixed(2)} kt), resulting in ${speedImpactSentence} and a weather-adjusted ETA of <strong>${escapeHtml(s.weatherAdjustedEtaUtc)}</strong>. ${currentImpactSentence}
                    </p>
                    ${cycloneHazards.length > 0 ? `
                    <div style="background:#fef2f2; border:1px solid #f87171; border-left:4px solid #dc2626; border-radius:4px; padding:7px 9px; margin-top:7px;">
                        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:3px;">
                            <strong style="color:#991b1b; font-size:0.92em;">🌀 TROPICAL CYCLONE WARNING &amp; INTERSECTION ADVISORY</strong>
                            <span style="background:#dc2626; color:#fff; font-size:0.72em; font-weight:800; padding:1px 6px; border-radius:3px;">CRITICAL</span>
                        </div>
                        ${cycloneHazards.map(ch => `<div style="font-size:0.86em; color:#7f1d1d;"><strong>${escapeHtml(ch.title)}:</strong> ${escapeHtml(ch.description)} &bull; <em>${escapeHtml(ch.locationDescription)}</em></div>`).join('')}
                    </div>` : `
                    <div style="background:#f0fdf4; border:1px solid #86efac; border-left:4px solid #16a34a; border-radius:4px; padding:5px 9px; margin-top:7px; display:flex; align-items:center; justify-content:space-between; gap:8px;">
                        <div><strong style="color:#15803d; font-size:0.88em;">🌀 Tropical Cyclone Monitoring:</strong> <span style="color:#166534; font-size:0.84em;">Zero active tropical cyclones within 500 NM of the passage corridor.</span></div>
                        <span style="background:#16a34a; color:#fff; font-size:0.72em; font-weight:800; padding:1px 6px; border-radius:3px; flex-shrink:0;">CLEAR</span>
                    </div>`}
                </div>
            </section>

            <!-- 3. UNIFIED WAYPOINT MATRIX -->
            <section class="section-box" id="sec3">
                <div class="section-header">
                    <span>3. Detailed Waypoint Weather &amp; Navigation Matrix</span>
                    <span class="section-subtag">DEP + ${analysis.legs.length} Legs &bull; Forecast Values (— if unavailable)</span>
                </div>
                <div class="table-wrapper">
                    <table class="report-table" id="matrixTable">
                        <thead>
                            <tr>
                                <th style="width:12%; text-align:center;">Leg &amp; UTC</th>
                                <th style="width:16%;">Waypoint &amp; Pos</th>
                                <th style="width:13%;">Nav &amp; SOG</th>
                                <th style="width:6.5%; text-align:center;">Wx/T</th>
                                <th style="width:6.5%; text-align:center;">Rain<br><span style="font-weight:400; font-size:0.8em;">mm/h</span></th>
                                <th style="width:13%;">Wind &amp; Gust</th>
                                <th style="width:16%;">Period &amp; Swell</th>
                                <th style="width:7%; text-align:center;">Hs (m)</th>
                                <th style="width:10%; text-align:right;">Current</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${matrixRows}
                        </tbody>
                    </table>
                </div>
            </section>

            <!-- 4. DUAL STACKED PERFORMANCE & WEATHER DASHBOARD -->
            <section class="section-box" id="sec4">
                <div class="section-header">
                    <span>4. Multi-Layered Performance Visualization</span>
                    <span class="section-subtag">Synchronized Speed, Current, Wind &amp; Wave Progression (UTC)</span>
                </div>
                <div class="perf-dashboard">
                    <div class="perf-chips">
                        <div class="perf-chip"><span>SOG Range</span><strong>${minSog.toFixed(1)}–${maxSog.toFixed(1)} kt</strong></div>
                        <div class="perf-chip"><span>Avg Wind</span><strong>${weightedAvgWind.toFixed(1)} kt</strong></div>
                        <div class="perf-chip"><span>Peak Hs</span><strong>${s.maxWaveHeightM.toFixed(1)} m</strong></div>
                        <div class="perf-chip"><span>Net Current</span><strong style="color:${weightedAvgCurrent >= 0 ? '#15803d' : '#b91c1c'};">${weightedAvgCurrent >= 0 ? '+' : ''}${weightedAvgCurrent.toFixed(2)} kt</strong></div>
                    </div>

                    <div class="chart-panel">
                        <div class="chart-panel-head">
                            <span class="chart-panel-title">A. Vessel Speed Over Ground (SOG) vs. Along-Track Current</span>
                            <div class="chart-inline-legend">
                                <span><i class="leg-dot" style="background:#0284c7;"></i>Realized SOG (kts)</span>
                                <span><i class="leg-dot" style="border-top:2px dashed #475569; height:0;"></i>Cmd ${commandedSpeed.toFixed(1)} kts</span>
                                <span><i class="leg-bar" style="background:rgba(16,185,129,0.65);"></i>+Curr</span>
                                <span><i class="leg-bar" style="background:rgba(220,38,38,0.6);"></i>-Curr</span>
                            </div>
                        </div>
                        <div class="chart-canvas-wrap">
                            <canvas id="speedCurrentChart"></canvas>
                            <img id="speedCurrentChartImg" class="print-chart-img" alt="Speed and Current Trend Chart" />
                        </div>
                    </div>

                    <div class="chart-panel">
                        <div class="chart-panel-head">
                            <span class="chart-panel-title">B. Wind Speed${hasRealGusts ? ', Peak Gusts' : ''} &amp; Significant Wave Height (Hs)</span>
                            <div class="chart-inline-legend">
                                <span><i class="leg-dot" style="background:#059669;"></i>Wind (kts)</span>
                                ${hasRealGusts ? `<span><i class="leg-dot" style="border-top:2px dashed #ea580c; height:0;"></i>Max Gust (kts)</span>` : ''}
                                <span><i class="leg-dot" style="background:#2563eb;"></i>Sig. Wave Hs (m)</span>
                            </div>
                        </div>
                        <div class="chart-canvas-wrap tall">
                            <canvas id="windWaveChart"></canvas>
                            <img id="windWaveChartImg" class="print-chart-img" alt="Wind and Wave Trend Chart" />
                        </div>
                    </div>
                </div>
            </section>

            <!-- 5. SYNOPTIC PROGRESSION & TINYWORLD TRACKING MAP -->
            <section class="section-box" id="sec5">
                <div class="section-header">
                    <span>5. ${escapeHtml(synopticHeadingLabel)}</span>
                    <span class="section-subtag">Web Mercator TinyWorld Vector Coastlines &bull; Collision-Free Layout</span>
                </div>
                <div class="synoptic-map-card">
                    <div class="synoptic-svg-container">
                        ${tinyWorldMapSvg}
                    </div>
                    <div class="day-cards-grid">
                        ${dailyCardsHtml}
                    </div>
                </div>
            </section>

            <footer class="disclaimer-container" id="secDisclaimer">
                <p style="margin:0 0 4px 0;"><strong>IMO / SOLAS Chapter V Regulation 34 Advisory:</strong> This weather routing report is an auxiliary decision-support aid for the Master and Navigating Officers. It does not replace onboard meteorological observations, official NAVAREA/NAVTEX warnings, certified ENC/ECDIS passage planning, or SMS approval. All forecast values carry inherent numerical uncertainty.</p>
                <div style="display:flex; justify-content:space-between; font-size:0.9em; color:#64748b; margin-top:4px;">
                    <div>WeatherPlanShip &bull; Created by <strong>@c.wijaya.t</strong> (GitHub: <strong>@rcwpt</strong>)</div>
                    <div>${escapeHtml(dataSourceLabel)} &bull; Land: tinyworldmap / © OpenStreetMap (ODbL)</div>
                </div>
            </footer>
        </article>
    </main>

    <script>
        let currentOrientation = 'portrait';
        let speedChart = null;
        let weatherChart = null;

        const paperDimensions = {
            A4: { portrait: ['210mm', '297mm'], landscape: ['297mm', '210mm'] },
            A3: { portrait: ['297mm', '420mm'], landscape: ['420mm', '297mm'] },
            Letter: { portrait: ['8.5in', '11in'], landscape: ['11in', '8.5in'] },
            Legal: { portrait: ['8.5in', '14in'], landscape: ['14in', '8.5in'] }
        };
        const marginSizes = { narrow: '6mm 6mm', standard: '10mm 9mm', wide: '16mm 13mm' };
        const densityPaddings = { compact: '2.5px 3.5px', standard: '4px 5px', comfortable: '7px 8px' };

        function syncPrintImages() {
            const pairs = [
                ['speedCurrentChart', 'speedCurrentChartImg', speedChart],
                ['windWaveChart', 'windWaveChartImg', weatherChart]
            ];
            pairs.forEach(([canvasId, imgId, chartObj]) => {
                const cv = document.getElementById(canvasId);
                const img = document.getElementById(imgId);
                if (cv && img && chartObj && typeof cv.toDataURL === 'function') {
                    try {
                        chartObj.update('none');
                        img.src = cv.toDataURL('image/png');
                    } catch (e) {}
                }
            });
        }

        function resizeCharts() {
            setTimeout(() => {
                if (speedChart) speedChart.resize();
                if (weatherChart) weatherChart.resize();
                syncPrintImages();
            }, 90);
        }
        function setOrientation(orient) {
            currentOrientation = orient;
            document.getElementById('btnPortrait').classList.toggle('active', orient === 'portrait');
            document.getElementById('btnLandscape').classList.toggle('active', orient === 'landscape');
            updatePageLayout();
        }
        function updatePageLayout() {
            const size = document.getElementById('paperSizeSelect').value;
            const sheet = document.getElementById('paperSheet');
            const dims = paperDimensions[size][currentOrientation];
            sheet.style.width = dims[0];
            sheet.style.minHeight = dims[1];
            resizeCharts();
        }
        function updateMargins() {
            const val = document.getElementById('marginSelect').value;
            document.getElementById('paperSheet').style.setProperty('--doc-margin', marginSizes[val] || '10mm 9mm');
            updatePageLayout();
        }
        function updateTableWidth() {
            document.getElementById('paperSheet').style.setProperty('--table-width', document.getElementById('tableWidthSelect').value);
        }
        function updateTableDensity() {
            const val = document.getElementById('tableDensitySelect').value;
            document.getElementById('paperSheet').style.setProperty('--table-cell-padding', densityPaddings[val] || '4px 5px');
        }
        function updateFontSize() {
            document.getElementById('paperSheet').style.setProperty('--doc-font-size', document.getElementById('fontSizeSelect').value);
        }
        function updateZoom() {
            const zoom = document.getElementById('zoomSelect').value;
            const sheet = document.getElementById('paperSheet');
            sheet.style.transform = \`scale(\${zoom})\`;
            sheet.style.transformOrigin = 'top center';
        }
        function toggleHeadingBreak(secId, isBreak) {
            const el = document.getElementById(secId);
            if (el) el.classList.toggle('page-break-before', isBreak);
        }
        function applyPageBreakPreset(mode) {
            const b2 = document.getElementById('chkBreakSec2');
            const b3 = document.getElementById('chkBreakSec3');
            const b4 = document.getElementById('chkBreakSec4');
            const b5 = document.getElementById('chkBreakSec5');
            if (mode === 'auto') {
                [b2, b3, b4, b5].forEach(b => b.checked = false);
                ['sec2', 'sec3', 'sec4', 'sec5'].forEach(id => toggleHeadingBreak(id, false));
            } else if (mode === 'break-chart-map') {
                b2.checked = false; b3.checked = false; b4.checked = true; b5.checked = true;
                toggleHeadingBreak('sec2', false); toggleHeadingBreak('sec3', false);
                toggleHeadingBreak('sec4', true); toggleHeadingBreak('sec5', true);
            } else {
                [b2, b3, b4, b5].forEach(b => b.checked = true);
                ['sec2', 'sec3', 'sec4', 'sec5'].forEach(id => toggleHeadingBreak(id, true));
            }
        }
        function toggleSection(secId, isVisible) {
            const el = document.getElementById(secId);
            if (el) el.style.display = isVisible ? '' : 'none';
            if (secId === 'sec4' && isVisible) resizeCharts();
        }
        function toggleHeatmaps(show) {
            document.querySelectorAll('.heatmap-badge').forEach(b => {
                if (!show) {
                    if (!b.getAttribute('data-orig-style')) b.setAttribute('data-orig-style', b.getAttribute('style') || '');
                    b.setAttribute('style', 'background:#f8fafc; color:#0f172a;');
                } else {
                    const orig = b.getAttribute('data-orig-style');
                    if (orig) b.setAttribute('style', orig);
                }
            });
        }
        function resetStudioDefaults() {
            document.getElementById('paperSizeSelect').value = 'A4';
            document.getElementById('marginSelect').value = 'standard';
            document.getElementById('tableWidthSelect').value = '100%';
            document.getElementById('tableDensitySelect').value = 'standard';
            document.getElementById('fontSizeSelect').value = '10.5px';
            document.getElementById('zoomSelect').value = '1.0';
            document.getElementById('pageBreakSelect').value = 'auto';
            applyPageBreakPreset('auto');
            ['chkSec1', 'chkSec2', 'chkSec3', 'chkSec4', 'chkSec5', 'chkSecDisclaimer', 'chkHeatmap'].forEach(id => {
                document.getElementById(id).checked = true;
            });
            ['sec1', 'sec2', 'sec3', 'sec4', 'sec5', 'secDisclaimer'].forEach(id => {
                const el = document.getElementById(id);
                if (el) el.style.display = '';
            });
            setOrientation('portrait');
            updateMargins(); updateTableWidth(); updateTableDensity(); updateFontSize(); updateZoom(); toggleHeatmaps(true);
        }

        function renderVoyageCharts() {
            if (typeof Chart === 'undefined') { setTimeout(renderVoyageCharts, 120); return; }
            const labels = ${JSON.stringify(timeLabels)};
            const sogData = ${JSON.stringify(sogArray)};
            const designData = ${JSON.stringify(designSpeedArray)};
            const currentData = ${JSON.stringify(currentArray)};
            const windData = ${JSON.stringify(windArray)};
            const gustData = ${JSON.stringify(gustArray)};
            const waveData = ${JSON.stringify(waveArray)};
            const hasGust = ${JSON.stringify(hasRealGusts)};

            const baseDpr = Math.max(window.devicePixelRatio || 1, 2.5);
            const commonX = {
                grid: { color: '#e2e8f0', drawTicks: true },
                ticks: {
                    color: '#475569',
                    font: { size: 8.5, family: 'ui-monospace, monospace' },
                    autoSkip: true,
                    maxTicksLimit: 10,
                    maxRotation: 30,
                    minRotation: 0
                }
            };

            const sCanvas = document.getElementById('speedCurrentChart');
            if (sCanvas) {
                const sCtx = sCanvas.getContext('2d');
                const sogGrad = sCtx.createLinearGradient(0, 0, 0, 180);
                sogGrad.addColorStop(0, 'rgba(2, 132, 199, 0.22)');
                sogGrad.addColorStop(1, 'rgba(2, 132, 199, 0.01)');

                const maxCurAbs = Math.max(1.0, ...currentData.map(v => Math.abs(v))) * 1.4;
                const minSogVal = Math.max(0, Math.floor(Math.min(...sogData, ...designData) - 1.5));
                const maxSogVal = Math.ceil(Math.max(...sogData, ...designData) + 1.5);

                speedChart = new Chart(sCtx, {
                    data: {
                        labels,
                        datasets: [
                            {
                                type: 'bar',
                                label: 'Current Effect (kts)',
                                data: currentData,
                                backgroundColor: currentData.map(v => v >= 0 ? 'rgba(16, 185, 129, 0.55)' : 'rgba(220, 38, 38, 0.55)'),
                                borderColor: currentData.map(v => v >= 0 ? '#059669' : '#b91c1c'),
                                borderWidth: 0.8,
                                borderRadius: 2,
                                barPercentage: 0.72,
                                yAxisID: 'yCurr'
                            },
                            {
                                type: 'line',
                                label: 'Commanded Speed (kts)',
                                data: designData,
                                borderColor: '#475569',
                                borderWidth: 1.5,
                                borderDash: [5, 4],
                                pointRadius: 0,
                                fill: false,
                                yAxisID: 'ySpeed'
                            },
                            {
                                type: 'line',
                                label: 'Realized SOG (kts)',
                                data: sogData,
                                borderColor: '#0284c7',
                                backgroundColor: sogGrad,
                                borderWidth: 2.6,
                                pointRadius: 2.5,
                                pointBackgroundColor: '#ffffff',
                                pointBorderColor: '#0284c7',
                                pointBorderWidth: 1.5,
                                tension: 0.28,
                                fill: true,
                                yAxisID: 'ySpeed'
                            }
                        ]
                    },
                    options: {
                        responsive: true,
                        maintainAspectRatio: false,
                        devicePixelRatio: baseDpr,
                        animation: false,
                        layout: { padding: { top: 4, right: 16, bottom: 0, left: 4 } },
                        interaction: { mode: 'index', intersect: false },
                        plugins: { legend: { display: false }, tooltip: { backgroundColor: '#0f172a', padding: 8, cornerRadius: 4 } },
                        scales: {
                            x: { ...commonX, ticks: { ...commonX.ticks, display: false } },
                            ySpeed: {
                                type: 'linear', position: 'left',
                                title: { display: true, text: 'SOG (kts)', color: '#0369a1', font: { size: 9, weight: 'bold' } },
                                min: minSogVal, max: maxSogVal,
                                grid: { color: '#e2e8f0' },
                                ticks: { color: '#0f172a', font: { size: 8.5, family: 'ui-monospace, monospace' } }
                            },
                            yCurr: {
                                type: 'linear', position: 'right',
                                title: { display: true, text: 'Current ±kts', color: '#059669', font: { size: 9, weight: 'bold' } },
                                min: -Number(maxCurAbs.toFixed(1)), max: Number(maxCurAbs.toFixed(1)),
                                grid: { drawOnChartArea: false },
                                ticks: { color: '#047857', font: { size: 8.5, family: 'ui-monospace, monospace' }, padding: 6 }
                            }
                        }
                    }
                });
            }

            const wCanvas = document.getElementById('windWaveChart');
            if (wCanvas) {
                const wCtx = wCanvas.getContext('2d');
                const waveGrad = wCtx.createLinearGradient(0, 0, 0, 195);
                waveGrad.addColorStop(0, 'rgba(37, 99, 235, 0.24)');
                waveGrad.addColorStop(1, 'rgba(37, 99, 235, 0.02)');

                const maxWindVal = Math.max(20, Math.ceil(Math.max(...windData, ...gustData.filter(v => v !== null)) * 1.18 / 5) * 5);
                const maxWaveVal = Math.max(2.5, Math.ceil(Math.max(...waveData) * 1.28 * 2) / 2);

                const datasets = [
                    {
                        label: 'Sig. Wave Hs (m)',
                        data: waveData,
                        borderColor: '#2563eb',
                        backgroundColor: waveGrad,
                        borderWidth: 2.3,
                        pointRadius: 2,
                        pointBackgroundColor: '#2563eb',
                        tension: 0.28,
                        fill: true,
                        yAxisID: 'yWave'
                    },
                    {
                        label: 'Wind Speed (kts)',
                        data: windData,
                        borderColor: '#059669',
                        borderWidth: 2.2,
                        pointRadius: 2.2,
                        pointBackgroundColor: '#ffffff',
                        pointBorderColor: '#059669',
                        pointBorderWidth: 1.4,
                        tension: 0.25,
                        fill: false,
                        yAxisID: 'yWind'
                    }
                ];
                if (hasGust) {
                    datasets.push({
                        label: 'Max Gust (kts)',
                        data: gustData,
                        borderColor: '#ea580c',
                        borderWidth: 1.6,
                        borderDash: [4, 3],
                        pointRadius: 0,
                        tension: 0.25,
                        fill: false,
                        spanGaps: true,
                        yAxisID: 'yWind'
                    });
                }

                weatherChart = new Chart(wCtx, {
                    type: 'line',
                    data: { labels, datasets },
                    options: {
                        responsive: true,
                        maintainAspectRatio: false,
                        devicePixelRatio: baseDpr,
                        animation: false,
                        layout: { padding: { top: 4, right: 16, bottom: 0, left: 4 } },
                        interaction: { mode: 'index', intersect: false },
                        plugins: { legend: { display: false }, tooltip: { backgroundColor: '#0f172a', padding: 8, cornerRadius: 4 } },
                        scales: {
                            x: commonX,
                            yWind: {
                                type: 'linear', position: 'left',
                                title: { display: true, text: 'Wind / Gust (kts)', color: '#047857', font: { size: 9, weight: 'bold' } },
                                min: 0, max: maxWindVal,
                                grid: { color: '#e2e8f0' },
                                ticks: { color: '#047857', font: { size: 8.5, family: 'ui-monospace, monospace' } }
                            },
                            yWave: {
                                type: 'linear', position: 'right',
                                title: { display: true, text: 'Sig. Wave Hs (m)', color: '#1d4ed8', font: { size: 9, weight: 'bold' } },
                                min: 0, max: maxWaveVal,
                                grid: { drawOnChartArea: false },
                                ticks: { color: '#1d4ed8', font: { size: 8.5, family: 'ui-monospace, monospace' }, padding: 6 }
                            }
                        }
                    }
                });
            }
            setTimeout(syncPrintImages, 50);
        }

        window.addEventListener('beforeprint', () => {
            syncPrintImages();
        });
        window.addEventListener('load', renderVoyageCharts);
    </script>
</body>
</html>`;
}
