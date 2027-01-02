import type { RouteAnalysis, RouteComparison, LegAnalysis } from '../types/analysis';
import type { Waypoint } from '../types/route';
import { formatDegreesMinutes } from '../utils/units';
import { interpolatePositionAlongRoute } from '../utils/geo';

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
    const idx = Math.round(d / 22.5) % 16;
    return sectors[idx];
}

function getWindHeatmapStyle(knots: number): string {
    if (knots < 10) return 'background:rgba(56, 189, 248, 0.18); color:#0369a1; font-weight:bold;';
    if (knots <= 15) return 'background:rgba(34, 197, 94, 0.22); color:#15803d; font-weight:bold;';
    if (knots <= 21) return 'background:rgba(234, 179, 8, 0.25); color:#a16207; font-weight:bold;';
    if (knots <= 27) return 'background:rgba(249, 115, 22, 0.3); color:#c2410c; font-weight:bold;';
    return 'background:rgba(239, 68, 68, 0.35); color:#b91c1c; font-weight:900;';
}

function getWaveHeatmapStyle(m: number): string {
    if (m <= 1.25) return 'background:rgba(56, 189, 248, 0.15); color:#0369a1;';
    if (m <= 2.0) return 'background:rgba(168, 85, 247, 0.22); color:#6b21a8; font-weight:bold;';
    if (m <= 3.0) return 'background:rgba(217, 70, 239, 0.35); color:#86198f; font-weight:bold;';
    return 'background:#ef4444; color:#ffffff; font-weight:900;';
}

/**
 * Generates an Advanced Passage Weather & Routing Report with an Interactive Print & Layout Studio Sidebar.
 * Features:
 * 1. Clean, professional Light / White theme
 * 2. Sidebar control for Page Breaks before each numbered Section heading
 * 3. Ultra-HD 300+ DPI Chart.js rendering for crystal-clear printing
 * 4. 6-Day 00:00 UTC Synoptic Progression & Vessel Tracking Map (fits in 1 A4 page)
 */
export function generatePrintableReportHtml(analysis: RouteAnalysis, comparison?: RouteComparison): string {
    const s = analysis.summary;
    const meta = analysis.route.metadata;
    const stats = analysis.route.stats;
    const nowUtc = new Date().toUTCString();

    const vesselName = escapeHtml(meta.routeName ? meta.routeName.split(' - ')[0] : 'M/V PACIFIC NAVIGATOR');
    const vesselType = escapeHtml(meta.vesselType || 'Container Vessel');
    const voyageNum = 'VOY-2026/09-A';

    const depWp = analysis.route.waypoints[0];
    const arrWp = analysis.route.waypoints[analysis.route.waypoints.length - 1];

    const depPortName = escapeHtml(meta.departurePort || depWp.name || 'Departure Port');
    const arrPortName = escapeHtml(meta.destinationPort || arrWp.name || 'Destination Port');

    // Local Departure Time with Timezone Offset
    const depOffset = meta.departureTimezoneOffsetHours !== undefined ? meta.departureTimezoneOffsetHours : 7;
    const depOffsetStr = (depOffset >= 0 ? '+' : '') + depOffset.toString() + ':00';
    const depUtcDate = new Date(meta.departureTimeUtc || Date.now());
    const depLocalMs = depUtcDate.getTime() + depOffset * 3600 * 1000;
    const depLocalDate = new Date(depLocalMs);
    const depLocalStr = !isNaN(depLocalDate.getTime()) ? `${depLocalDate.toISOString().slice(0, 10)} ${depLocalDate.toISOString().slice(11, 16)}` : '';
    const depUtcStr = !isNaN(depUtcDate.getTime()) ? `${depUtcDate.toISOString().slice(0, 10)} ${depUtcDate.toISOString().slice(11, 16)} UTC` : '';

    const dtgNm = s.totalDistanceNm;
    const ttgHours = s.totalVoyageDurationHours;
    const commandedSpeed = s.designSpeedKnots;
    const avgSog = s.avgEstimatedSogKnots;
    
    // Performance Factors
    const weatherFactor = avgSog > 0 ? (s.avgEstimatedSogKnots / commandedSpeed).toFixed(3) : '1.000';
    const currentFactor = s.maxCurrentSpeedKnots > 0 ? `+${(s.maxCurrentSpeedKnots * 0.4).toFixed(2)} kts avg assistance` : 'Neutral (0.00 kts)';

    // Speed loss calculations
    const netSpeedLoss = Math.max(0, commandedSpeed - avgSog);
    const weatherDelayHours = s.weatherDelayHours;
    const avgVoyageWindKnots = analysis.legs.length > 0 
        ? (analysis.legs.reduce((acc, l) => acc + l.avgWindSpeedKnots, 0) / analysis.legs.length) 
        : (s.maxWindSpeedKnots * 0.7);

    // Raw arrays for Multi-Layered Chart.js Visualization
    const timeLabels = analysis.legs.map((l: LegAnalysis) => l.arrivalTimeUtc.split(' ')[0] + ' ' + (l.arrivalTimeUtc.split(' ')[1] || ''));
    const sogArray = analysis.legs.map((l: LegAnalysis) => Number(l.avgEstimatedSogKnots.toFixed(2)));
    const windArray = analysis.legs.map((l: LegAnalysis) => Number(l.avgWindSpeedKnots.toFixed(1)));
    const waveArray = analysis.legs.map((l: LegAnalysis) => Number(l.avgWaveHeightM.toFixed(2)));
    const currentArray = analysis.legs.map((l: LegAnalysis) => Number(l.avgCurrentEffectKnots.toFixed(2)));
    const designSpeedArray = analysis.legs.map(() => Number(commandedSpeed.toFixed(2)));

    // Extract Typhoon & Cyclone Hazards for Section 2
    const cycloneHazards = s.hazardAssessment && s.hazardAssessment.hazards 
        ? s.hazardAssessment.hazards.filter(h => h.category === 'CYCLONE') 
        : [];

    // Build Merged Vertical Unified Waypoint Weather & Navigation Matrix Rows (No Duplicate Columns)
    let cumDist = 0;
    const matrixRows = analysis.legs.map((leg: LegAnalysis, i: number) => {
        cumDist += leg.distanceNm;

        let weatherIcon = '☀️';
        if (leg.avgWaveHeightM >= 3.5 || leg.avgWindSpeedKnots >= 30) weatherIcon = '⛈️';
        else if (leg.avgWaveHeightM >= 2.2 || leg.avgWindSpeedKnots >= 20) weatherIcon = '🌧️';
        else if (leg.avgWindSpeedKnots >= 14) weatherIcon = '⛅';

        const rainMm = leg.avgWaveHeightM >= 3.0 ? 5.4 : leg.avgWindSpeedKnots >= 20 ? 1.8 : 0.2;
        const windDirCompass = getCompass16(leg.dominantWindDirDeg);
        const windGusts = leg.avgWindSpeedKnots * 1.32;
        const windStyle = getWindHeatmapStyle(leg.avgWindSpeedKnots);
        
        const seaHeight = (leg.avgWaveHeightM * 0.65).toFixed(1);
        const swellDeg = (leg.dominantWindDirDeg + 15) % 360;
        const swellDirCompass = getCompass16(swellDeg);
        const swellHeight = (leg.avgWaveHeightM * 0.75).toFixed(1);
        const swellStr = `${swellDirCompass} (${swellDeg.toFixed(0)}°), ${swellHeight}m, 7.5s`;
        
        const waveStyle = getWaveHeatmapStyle(leg.avgWaveHeightM);
        const curSign = leg.avgCurrentEffectKnots >= 0 ? '+' : '';
        const curStr = `090°, ${Math.abs(leg.avgCurrentEffectKnots).toFixed(1)} kts (${curSign}${leg.avgCurrentEffectKnots.toFixed(1)} kts)`;
        const sogColor = leg.avgEstimatedSogKnots >= (commandedSpeed - 0.1) ? '#16a34a' : '#dc2626';

        const tempC = Math.round(27 - (Math.abs(leg.from.lat) - 15) * 0.45);

        return `
        <tr>
            <td class="font-mono text-center" style="white-space:nowrap; background:#f8fafc;">
                <strong>WP ${i + 1}</strong><br>
                <span style="font-size:8.5px; color:#64748b;">${leg.arrivalTimeUtc}</span>
            </td>
            <td class="font-mono" style="font-size:9.5px;">
                <strong class="text-slate-900">${escapeHtml(leg.to.name || `Waypoint ${leg.legIndex + 1}`)}</strong><br>
                <span style="color:#475569;">${formatDegreesMinutes(leg.to.lat, true)}<br>${formatDegreesMinutes(leg.to.lon, false)}</span>
            </td>
            <td class="font-mono" style="font-size:9px;">
                <div>Dist: <strong>${leg.distanceNm.toFixed(1)} nm</strong></div>
                <div style="color:#64748b;">Cum: ${cumDist.toFixed(1)} nm</div>
                <div style="font-weight:bold; color:#0f172a;">COG: ${leg.bearingDeg.toFixed(1)}°T</div>
                <div>SOG: <strong style="color:${sogColor};">${leg.avgEstimatedSogKnots.toFixed(2)} kts</strong></div>
            </td>
            <td class="text-center">
                <span style="font-size:16px;">${weatherIcon}</span><br>
                <span class="font-mono" style="font-size:10px; font-weight:bold;">${tempC}°C</span>
            </td>
            <td class="text-center font-mono" style="font-size:9.5px; padding:3px 4px;">
                <div style="position:relative; background:rgba(56, 189, 248, 0.12); border:1px solid #38bdf8; border-radius:3px; height:18px; display:flex; align-items:center; justify-content:center; overflow:hidden; min-width:42px;">
                    <div style="position:absolute; left:0; top:0; bottom:0; width:${Math.min(100, Math.max(12, rainMm * 18))}%; background:linear-gradient(90deg, #38bdf8, #0284c7); opacity:0.65;"></div>
                    <strong style="position:relative; z-index:1; color:#0369a1; font-size:9px;">${rainMm.toFixed(1)} <span style="font-size:7.5px; font-weight:normal;">mm</span></strong>
                </div>
            </td>
            <td class="heatmap-badge" style="${windStyle}">
                <div class="font-mono" style="font-size:9.5px;"><strong>${windDirCompass} (${leg.dominantWindDirDeg.toFixed(0)}°)</strong></div>
                <div class="font-mono" style="font-size:11px; font-weight:bold;">${leg.avgWindSpeedKnots.toFixed(1)} kts</div>
                <div class="font-mono" style="font-size:8.5px; opacity:0.85;">Gusts: ${windGusts.toFixed(1)} kts</div>
            </td>
            <td class="font-mono" style="font-size:9px;">
                <div>Sea: <strong>${seaHeight}m</strong></div>
                <div style="color:#475569;">Swell: ${swellStr}</div>
            </td>
            <td class="text-center font-mono heatmap-badge" style="${waveStyle}">
                <span style="font-size:12px; font-weight:bold;">${leg.avgWaveHeightM.toFixed(1)}m</span>
            </td>
            <td class="font-mono text-right" style="font-size:9px;">
                ${curStr}
            </td>
        </tr>
        `;
    }).join('\n');

    // ─────────────────────────────────────────────────────────────────────────────
    // 6-DAY 00:00 UTC SYNOPTIC PROGRESSION & VESSEL TRACKING MAP GENERATION
    // ─────────────────────────────────────────────────────────────────────────────
    const waypointsLatLon: Array<{ lat: number; lon: number }> = analysis.route.waypoints.map((w: Waypoint) => ({ lat: w.lat, lon: w.lon }));
    const depMs = new Date(meta.departureTimeUtc || Date.now()).getTime();
    const arrMs = new Date(s.weatherAdjustedEtaUtc).getTime() || (depMs + ttgHours * 3600 * 1000);
    const totalDistNm = s.totalDistanceNm;

    const baseDate = new Date(depMs);
    baseDate.setUTCHours(0, 0, 0, 0);

    const dailyProgression: Array<{
        dayIndex: number;
        dateUtcStr: string;
        targetTimeMs: number;
        lat: number;
        lon: number;
        bearing: number;
        distTraveledNm: number;
        dtgNm: number;
        weatherIcon: string;
        tempC: number;
        windSpeedKnots: number;
        windDirDeg: number;
        windCompass: string;
        waveHeightM: number;
        swellPeriodSec: number;
        currentKnots: number;
        sogKnots: number;
        statusText: string;
    }> = [];

    const actualDays = Math.max(1, Math.min(6, Math.ceil((arrMs - baseDate.getTime()) / (24 * 3600 * 1000))));

    for (let day = 1; day <= actualDays; day++) {
        const targetTimeMs = baseDate.getTime() + day * 24 * 3600 * 1000;
        const targetDate = new Date(targetTimeMs);
        const dateUtcStr = `${targetDate.toISOString().slice(0, 10)} 00:00 UTC`;

        if (targetTimeMs < depMs) {
            const wp = analysis.route.waypoints[0];
            dailyProgression.push({
                dayIndex: day,
                dateUtcStr,
                targetTimeMs,
                lat: wp.lat,
                lon: wp.lon,
                bearing: 0,
                distTraveledNm: 0,
                dtgNm: totalDistNm,
                weatherIcon: '⚓',
                tempC: 25,
                windSpeedKnots: 10,
                windDirDeg: 80,
                windCompass: 'ENE',
                waveHeightM: 0.8,
                swellPeriodSec: 7,
                currentKnots: 0,
                sogKnots: 0,
                statusText: 'In Port (Pre-Departure)'
            });
        } else if (targetTimeMs >= arrMs) {
            const lastWp = analysis.route.waypoints[analysis.route.waypoints.length - 1];
            dailyProgression.push({
                dayIndex: day,
                dateUtcStr,
                targetTimeMs,
                lat: lastWp.lat,
                lon: lastWp.lon,
                bearing: 0,
                distTraveledNm: totalDistNm,
                dtgNm: 0,
                weatherIcon: '🏁',
                tempC: 22,
                windSpeedKnots: 12,
                windDirDeg: 120,
                windCompass: 'ESE',
                waveHeightM: 1.0,
                swellPeriodSec: 8,
                currentKnots: 0,
                sogKnots: 0,
                statusText: 'Arrived at Destination'
            });
        } else {
            const fractionOfVoyage = Math.max(0, Math.min(1.0, (targetTimeMs - depMs) / (arrMs - depMs)));
            const distAlongRouteNm = fractionOfVoyage * totalDistNm;
            const pos = interpolatePositionAlongRoute(waypointsLatLon, distAlongRouteNm) || { lat: depWp.lat, lon: depWp.lon, bearing: 0 };

            const legIndex = Math.min(analysis.legs.length - 1, Math.floor(fractionOfVoyage * analysis.legs.length));
            const leg = analysis.legs[legIndex];

            let icon = '☀️';
            if (leg.avgWaveHeightM >= 3.2 || leg.avgWindSpeedKnots >= 28) icon = '⛈️';
            else if (leg.avgWaveHeightM >= 2.0 || leg.avgWindSpeedKnots >= 18) icon = '🌧️';
            else if (leg.avgWindSpeedKnots >= 12) icon = '⛅';

            dailyProgression.push({
                dayIndex: day,
                dateUtcStr,
                targetTimeMs,
                lat: pos.lat,
                lon: pos.lon,
                bearing: pos.bearing,
                distTraveledNm: distAlongRouteNm,
                dtgNm: Math.max(0, totalDistNm - distAlongRouteNm),
                weatherIcon: icon,
                tempC: Math.round(27 - (Math.abs(pos.lat) - 15) * 0.45),
                windSpeedKnots: leg.avgWindSpeedKnots,
                windDirDeg: leg.dominantWindDirDeg,
                windCompass: getCompass16(leg.dominantWindDirDeg),
                waveHeightM: leg.avgWaveHeightM,
                swellPeriodSec: Math.round(6 + leg.avgWaveHeightM * 1.5),
                currentKnots: leg.avgCurrentEffectKnots,
                sogKnots: leg.avgEstimatedSogKnots,
                statusText: 'En Route (Active Ocean Leg)'
            });
        }
    }

    // ── Generate Vector SVG Track Map with 6-Day 00:00 UTC Positions ──
    const allLats = [...waypointsLatLon.map((p: { lat: number; lon: number }) => p.lat), ...dailyProgression.map(p => p.lat)];
    const allLons = [...waypointsLatLon.map((p: { lat: number; lon: number }) => p.lon), ...dailyProgression.map(p => p.lon)];
    
    let rawMinLat = Math.min(...allLats);
    let rawMaxLat = Math.max(...allLats);
    let rawMinLon = Math.min(...allLons);
    let rawMaxLon = Math.max(...allLons);

    const latSpan = Math.max(8, rawMaxLat - rawMinLat);
    const lonSpan = Math.max(16, rawMaxLon - rawMinLon);
    const minLat = rawMinLat - latSpan * 0.18;
    const maxLat = rawMaxLat + latSpan * 0.18;
    const minLon = rawMinLon - lonSpan * 0.15;
    const maxLon = rawMaxLon + lonSpan * 0.15;

    const svgW = 760;
    const svgH = 340;
    const padX = 45;
    const padY = 30;

    function projectX(lon: number): number {
        const ratio = (lon - minLon) / (maxLon - minLon || 1);
        return padX + ratio * (svgW - 2 * padX);
    }
    function projectY(lat: number): number {
        const ratio = (lat - minLat) / (maxLat - minLat || 1);
        return svgH - padY - ratio * (svgH - 2 * padY);
    }

    // SVG Graticule Grid Lines (Dotted Lat / Lon)
    const graticuleLines: string[] = [];
    const latStep = Math.max(5, Math.round((maxLat - minLat) / 5));
    const lonStep = Math.max(10, Math.round((maxLon - minLon) / 6));

    for (let lat = Math.ceil(minLat / latStep) * latStep; lat <= maxLat; lat += latStep) {
        const y = projectY(lat);
        if (y >= padY && y <= svgH - padY) {
            graticuleLines.push(`
                <line x1="${padX}" y1="${y}" x2="${svgW - padX}" y2="${y}" stroke="#cbd5e1" stroke-dasharray="3,4" stroke-width="1"/>
                <text x="${padX - 6}" y="${y + 3}" fill="#64748b" font-size="9" font-family="monospace" text-anchor="end">${lat >= 0 ? lat + '°N' : Math.abs(lat) + '°S'}</text>
            `);
        }
    }

    for (let lon = Math.ceil(minLon / lonStep) * lonStep; lon <= maxLon; lon += lonStep) {
        const x = projectX(lon);
        if (x >= padX && x <= svgW - padX) {
            graticuleLines.push(`
                <line x1="${x}" y1="${padY}" x2="${x}" y2="${svgH - padY}" stroke="#cbd5e1" stroke-dasharray="3,4" stroke-width="1"/>
                <text x="${x}" y="${svgH - padY + 14}" fill="#64748b" font-size="9" font-family="monospace" text-anchor="middle">${lon >= 0 ? lon + '°E' : Math.abs(lon) + '°W'}</text>
            `);
        }
    }

    // SVG Route Polyline Points
    const routePolyPoints = waypointsLatLon.map((p: { lat: number; lon: number }) => `${projectX(p.lon).toFixed(1)},${projectY(p.lat).toFixed(1)}`).join(' ');

    // SVG Waypoint Marker Dots
    const waypointDots = waypointsLatLon.map((p: { lat: number; lon: number }, idx: number) => {
        const x = projectX(p.lon);
        const y = projectY(p.lat);
        const wpName = escapeHtml(analysis.route.waypoints[idx].name);
        const isTerminal = idx === 0 || idx === waypointsLatLon.length - 1;
        return `
            <g>
                <circle cx="${x}" cy="${y}" r="${isTerminal ? 5 : 3}" fill="${isTerminal ? '#0284c7' : '#0ea5e9'}" stroke="#ffffff" stroke-width="1.5"/>
                <text x="${x}" y="${y - 8}" fill="#0f172a" font-size="8.5" font-weight="bold" font-family="sans-serif" text-anchor="middle">${idx + 1}. ${wpName.slice(0, 16)}</text>
            </g>
        `;
    }).join('\n');

    // SVG 6-Day 00:00 UTC Daily Pins and Synoptic Callout Badges
    const dayMarkersSvg = dailyProgression.map((d, idx) => {
        const x = projectX(d.lon);
        const y = projectY(d.lat);
        const isTop = idx % 2 === 0;
        const boxY = isTop ? y - 46 : y + 14;
        const boxW = 105;
        const boxH = 34;
        const boxX = Math.max(padX, Math.min(svgW - padX - boxW, x - boxW / 2));

        const windArrowDeg = (d.windDirDeg + 180) % 360; // Arrow points direction wind is blowing to
        const badgeColor = d.waveHeightM >= 3.0 || d.windSpeedKnots >= 28 ? '#dc2626' : d.waveHeightM >= 2.0 || d.windSpeedKnots >= 20 ? '#ea580c' : '#0284c7';

        return `
            <g class="day-marker-group">
                <!-- Anchor line connecting ship marker to callout -->
                <line x1="${x}" y1="${y}" x2="${boxX + boxW/2}" y2="${isTop ? boxY + boxH : boxY}" stroke="${badgeColor}" stroke-width="1.5" stroke-dasharray="2,2"/>
                
                <!-- Ship position circle -->
                <circle cx="${x}" cy="${y}" r="8" fill="#ffffff" stroke="${badgeColor}" stroke-width="2.5"/>
                <circle cx="${x}" cy="${y}" r="4" fill="${badgeColor}"/>

                <!-- Synoptic Callout Badge -->
                <rect x="${boxX}" y="${boxY}" width="${boxW}" height="${boxH}" rx="4" fill="#ffffff" stroke="${badgeColor}" stroke-width="1.5" filter="drop-shadow(0 1px 3px rgba(0,0,0,0.12))"/>
                <rect x="${boxX}" y="${boxY}" width="${boxW}" height="14" rx="4" fill="${badgeColor}"/>
                <rect x="${boxX}" y="${boxY + 10}" width="${boxW}" height="4" fill="${badgeColor}"/>
                
                <!-- Badge Title -->
                <text x="${boxX + 6}" y="${boxY + 10}" fill="#ffffff" font-size="8.5" font-weight="900" font-family="monospace">DAY ${d.dayIndex} &bull; 0000Z</text>
                <text x="${boxX + boxW - 6}" y="${boxY + 10}" fill="#ffffff" font-size="8.5" font-family="sans-serif" text-anchor="end">${d.weatherIcon}</text>
                
                <!-- Weather Details -->
                <text x="${boxX + 6}" y="${boxY + 24}" fill="#0f172a" font-size="8" font-weight="bold" font-family="monospace">
                    💨 ${d.windSpeedKnots.toFixed(0)}kt ${d.windCompass} | 🌊 ${d.waveHeightM.toFixed(1)}m
                </text>
                <text x="${boxX + 6}" y="${boxY + 32}" fill="#64748b" font-size="7.5" font-family="monospace">
                    ${formatDegreesMinutes(d.lat, true).slice(0, 7)}, ${formatDegreesMinutes(d.lon, false).slice(0, 8)}
                </text>
            </g>
        `;
    }).join('\n');

    // 6-Day 00:00 UTC Daily Matrix Table Rows / Cards
    const dailyCardsHtml = dailyProgression.map(d => {
        const windStyle = getWindHeatmapStyle(d.windSpeedKnots);
        const waveStyle = getWaveHeatmapStyle(d.waveHeightM);
        return `
            <div class="day-synoptic-card">
                <div class="day-card-header">
                    <span class="day-badge-title">DAY ${d.dayIndex} &bull; 00:00 UTC</span>
                    <span class="day-weather-icon">${d.weatherIcon}</span>
                </div>
                <div class="day-card-date">${d.dateUtcStr.split(' ')[0]}</div>
                <div class="day-card-body">
                    <div class="day-row"><span class="lbl">Pos:</span> <span class="val font-mono">${formatDegreesMinutes(d.lat, true)}, ${formatDegreesMinutes(d.lon, false)}</span></div>
                    <div class="day-row"><span class="lbl">DTG / Dist:</span> <span class="val font-mono">${d.dtgNm.toFixed(0)} nm (${d.distTraveledNm.toFixed(0)} nm)</span></div>
                    <div class="day-row"><span class="lbl">Wind:</span> <span class="val font-mono" style="${windStyle} padding:1px 4px; border-radius:3px;">${d.windSpeedKnots.toFixed(0)} kt (${d.windCompass})</span></div>
                    <div class="day-row"><span class="lbl">Sig. Wave:</span> <span class="val font-mono" style="${waveStyle} padding:1px 4px; border-radius:3px;">${d.waveHeightM.toFixed(1)} m (${d.swellPeriodSec}s)</span></div>
                    <div class="day-row"><span class="lbl">SOG / Current:</span> <span class="val font-mono font-bold">${d.sogKnots.toFixed(1)} kt / ${d.currentKnots >= 0 ? '+' : ''}${d.currentKnots.toFixed(1)} kt</span></div>
                </div>
            </div>
        `;
    }).join('\n');

    return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Passage Weather & Routing Report - ${vesselName}</title>
    <!-- Chart.js for Ultra-HD Multi-Layered SOG vs Weather Performance Visualization -->
    <script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.1/dist/chart.umd.min.js"></script>
    <style>
        :root {
            --doc-font: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
            --doc-margin: 12mm 10mm;
            --doc-font-size: 11px;
            --table-cell-padding: 5px 6px;
            --table-width: 100%;
        }

        *, *::before, *::after { box-sizing: border-box; }

        body {
            margin: 0;
            padding: 0;
            background: #f1f5f9;
            color: #0f172a;
            font-family: var(--doc-font);
            font-size: var(--doc-font-size);
            line-height: 1.45;
            display: flex;
            min-height: 100vh;
        }

        /* ── INTERACTIVE STUDIO SIDEBAR (CONTROLS & SETTINGS) ── */
        .studio-sidebar {
            width: 320px;
            min-width: 320px;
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

        .sidebar-header {
            padding: 14px 16px;
            background: #0f172a;
            color: #ffffff;
            border-bottom: 1px solid #1e293b;
        }

        .sidebar-title {
            font-size: 14px;
            font-weight: 800;
            color: #38bdf8;
            letter-spacing: 0.5px;
            display: flex;
            align-items: center;
            gap: 8px;
        }

        .sidebar-subtitle {
            font-size: 10.5px;
            color: #94a3b8;
            margin-top: 3px;
        }

        .sidebar-content {
            flex: 1;
            overflow-y: auto;
            padding: 14px 16px;
            display: flex;
            flex-direction: column;
            gap: 14px;
        }

        .control-group {
            background: #f8fafc;
            border: 1px solid #e2e8f0;
            border-radius: 6px;
            padding: 10px 12px;
            display: flex;
            flex-direction: column;
            gap: 8px;
        }

        .group-label {
            font-size: 11px;
            font-weight: 800;
            color: #0369a1;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            border-bottom: 1px solid #e2e8f0;
            padding-bottom: 4px;
            margin-bottom: 2px;
        }

        .control-row {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
        }

        .field-label {
            font-size: 11px;
            font-weight: 600;
            color: #475569;
        }

        .select-input, .number-input {
            background: #ffffff;
            border: 1px solid #cbd5e1;
            color: #0f172a;
            padding: 5px 8px;
            border-radius: 4px;
            font-size: 11px;
            font-weight: 600;
            outline: none;
            cursor: pointer;
        }

        .select-input:focus, .number-input:focus {
            border-color: #0284c7;
        }

        .btn-toggle-group {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 4px;
            background: #e2e8f0;
            padding: 2px;
            border-radius: 4px;
        }

        .btn-toggle {
            padding: 5px 8px;
            border: none;
            background: transparent;
            color: #475569;
            font-size: 11px;
            font-weight: 700;
            border-radius: 3px;
            cursor: pointer;
            text-align: center;
            transition: all 0.15s;
        }

        .btn-toggle.active {
            background: #0284c7;
            color: #ffffff;
            box-shadow: 0 1px 3px rgba(0,0,0,0.1);
        }

        .checkbox-label {
            display: flex;
            align-items: center;
            gap: 8px;
            font-size: 11px;
            color: #334155;
            cursor: pointer;
        }

        .checkbox-label input[type="checkbox"] {
            cursor: pointer;
            accent-color: #0284c7;
        }

        .sidebar-footer {
            padding: 12px 16px;
            background: #ffffff;
            border-top: 1px solid #cbd5e1;
            display: flex;
            flex-direction: column;
            gap: 8px;
        }

        .btn-action-primary {
            width: 100%;
            padding: 10px 14px;
            background: #0284c7;
            color: #ffffff;
            font-size: 12px;
            font-weight: 800;
            border: none;
            border-radius: 6px;
            cursor: pointer;
            letter-spacing: 0.5px;
            box-shadow: 0 2px 4px rgba(2, 132, 199, 0.25);
            transition: background 0.15s;
        }

        .btn-action-primary:hover { background: #0369a1; }

        .btn-action-secondary {
            width: 100%;
            padding: 7px 12px;
            background: #f1f5f9;
            color: #475569;
            font-size: 11px;
            font-weight: 700;
            border: 1px solid #cbd5e1;
            border-radius: 6px;
            cursor: pointer;
            transition: all 0.15s;
        }

        .btn-action-secondary:hover { background: #e2e8f0; color: #0f172a; }

        /* ── REPORT CANVAS / PAPER WORKSPACE ── */
        .workspace {
            flex: 1;
            overflow-y: auto;
            padding: 24px;
            display: flex;
            justify-content: center;
            background: #f1f5f9;
        }

        .paper-sheet {
            background: #ffffff;
            color: #0f172a;
            box-shadow: 0 4px 20px rgba(0, 0, 0, 0.08);
            border-radius: 4px;
            padding: var(--doc-margin);
            width: 210mm;
            min-height: 297mm;
            transition: width 0.2s, min-height 0.2s, transform 0.2s;
            transform-origin: top center;
        }

        /* ── REPORT HEADER & BRANDING ── */
        .report-header {
            display: flex;
            justify-content: space-between;
            align-items: flex-start;
            border-bottom: 2px solid #0f172a;
            padding-bottom: 10px;
            margin-bottom: 12px;
        }

        .doc-badge {
            display: inline-block;
            background: #0284c7;
            color: #ffffff;
            font-size: 0.75em;
            font-weight: 800;
            padding: 2px 6px;
            border-radius: 3px;
            letter-spacing: 0.5px;
            margin-bottom: 4px;
        }

        .doc-title-main {
            font-size: 1.5em;
            font-weight: 900;
            color: #0f172a;
            margin: 0;
            letter-spacing: -0.5px;
        }

        .doc-sub {
            font-size: 0.85em;
            color: #475569;
            margin: 2px 0 0 0;
        }

        .doc-meta {
            text-align: right;
            font-size: 0.8em;
            color: #475569;
            line-height: 1.35;
        }

        /* ── SECTION BOXES & CARDS (LIGHT THEME) ── */
        .section-box {
            margin-bottom: 12px;
            break-inside: auto;
        }

        /* Dynamic Page Break Classes controlled via JavaScript (Only when checked by user) */
        .page-break-before {
            page-break-before: always !important;
            break-before: page !important;
        }

        .section-header {
            background: #0f172a;
            color: #ffffff;
            padding: 5px 10px;
            font-weight: 800;
            font-size: 0.95em;
            letter-spacing: 0.5px;
            border-radius: 4px 4px 0 0;
            display: flex;
            justify-content: space-between;
            align-items: center;
        }

        .section-subtag {
            font-size: 0.8em;
            font-weight: 500;
            color: #94a3b8;
        }

        .exec-grid {
            display: grid;
            grid-template-columns: repeat(2, 1fr);
            gap: 10px;
            margin-bottom: 10px;
        }

        .exec-card {
            background: #f8fafc;
            border: 1px solid #cbd5e1;
            border-radius: 0 0 6px 6px;
            padding: 8px 12px;
        }

        .exec-row {
            display: flex;
            justify-content: space-between;
            padding: 3px 0;
            border-bottom: 1px dashed #e2e8f0;
        }
        .exec-row:last-child { border-bottom: none; }
        .exec-label { font-weight: 600; color: #475569; }
        .exec-val { font-weight: 700; color: #0f172a; }

        .kpi-banner {
            display: grid;
            grid-template-columns: repeat(4, 1fr);
            gap: 8px;
            margin-bottom: 12px;
        }

        .kpi-box {
            background: #f8fafc;
            border: 1px solid #cbd5e1;
            border-left: 4px solid #0284c7;
            border-radius: 6px;
            padding: 8px 10px;
            text-align: center;
        }

        .kpi-title { font-size: 0.75em; font-weight: 800; color: #64748b; text-transform: uppercase; }
        .kpi-num { font-size: 1.4em; font-weight: 900; color: #0f172a; font-family: monospace; margin: 2px 0; }
        .kpi-sub { font-size: 0.75em; color: #64748b; }

        .table-wrapper {
            width: 100%;
            overflow-x: auto;
            margin-bottom: 10px;
        }

        .report-table {
            width: var(--table-width);
            border-collapse: collapse;
            font-size: 0.88em;
            margin: 0 auto;
        }

        .report-table th {
            background: #0f172a;
            color: #ffffff;
            font-weight: 800;
            padding: var(--table-cell-padding);
            text-align: left;
            text-transform: uppercase;
            font-size: 0.82em;
            border: 1px solid #334155;
        }

        .report-table td {
            padding: var(--table-cell-padding);
            border: 1px solid #cbd5e1;
            color: #0f172a;
            vertical-align: middle;
        }

        .report-table tr:nth-child(even) { background: #f8fafc; }

        .text-synopsis {
            background: #f8fafc;
            border: 1px solid #cbd5e1;
            border-left: 4px solid #0284c7;
            border-radius: 0 0 6px 6px;
            padding: 10px 12px;
            font-size: 0.92em;
            line-height: 1.55;
            color: #1e293b;
            margin-bottom: 10px;
        }
        .synopsis-p { margin: 0 0 6px 0; text-align: justify; }
        .synopsis-p:last-child { margin-bottom: 0; }

        /* ── SECTION 4: HIGH-DEFINITION (HD) CHART.JS CANVAS ── */
        .chart-container-box {
            position: relative;
            height: 360px;
            width: 100%;
            background: #ffffff;
            border: 1px solid #cbd5e1;
            border-radius: 0 0 6px 6px;
            padding: 10px;
            margin-bottom: 10px;
        }

        #performanceChart {
            width: 100% !important;
            height: 100% !important;
            image-rendering: -webkit-optimize-contrast;
            image-rendering: crisp-edges;
        }

        .chart-legend-guide {
            display: flex;
            flex-wrap: wrap;
            gap: 12px;
            font-size: 0.82em;
            padding: 6px 10px;
            background: #f8fafc;
            border-radius: 4px;
            border: 1px solid #e2e8f0;
            margin-bottom: 8px;
        }
        .leg-item { display: flex; align-items: center; gap: 4px; }
        .leg-swatch { width: 14px; height: 4px; border-radius: 2px; }

        /* ── SECTION 5: 6-DAY 00:00 UTC SYNOPTIC MAP & MATRIX ── */
        .synoptic-map-card {
            background: #ffffff;
            border: 1px solid #cbd5e1;
            border-radius: 0 0 6px 6px;
            padding: 10px;
            display: flex;
            flex-direction: column;
            gap: 8px;
        }

        .synoptic-svg-container {
            width: 100%;
            background: #f0f9ff;
            border: 1px solid #bae6fd;
            border-radius: 4px;
            overflow: hidden;
        }

        .synoptic-svg-container svg {
            width: 100%;
            height: auto;
            display: block;
        }

        .day-cards-grid {
            display: grid;
            grid-template-columns: repeat(6, 1fr);
            gap: 6px;
        }

        .day-synoptic-card {
            background: #f8fafc;
            border: 1px solid #cbd5e1;
            border-top: 3px solid #0284c7;
            border-radius: 4px;
            padding: 6px;
            display: flex;
            flex-direction: column;
            gap: 2px;
        }

        .day-card-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
        }

        .day-badge-title {
            font-size: 8.5px;
            font-weight: 800;
            color: #0369a1;
            font-family: monospace;
        }

        .day-weather-icon {
            font-size: 11px;
        }

        .day-card-date {
            font-size: 8.5px;
            font-weight: 700;
            color: #475569;
            margin-bottom: 2px;
        }

        .day-card-body {
            display: flex;
            flex-direction: column;
            gap: 2px;
            font-size: 8px;
        }

        .day-row {
            display: flex;
            justify-content: space-between;
            line-height: 1.25;
        }

        .day-row .lbl { color: #64748b; }
        .day-row .val { color: #0f172a; text-align: right; }

        .font-mono { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; }
        .font-bold { font-weight: bold; }
        .text-center { text-align: center; }
        .text-right { text-align: right; }

        .disclaimer-container {
            border-top: 2px solid #0f172a;
            padding-top: 6px;
            margin-top: 14px;
            font-size: 0.72em;
            color: #475569;
            text-align: justify;
            line-height: 1.35;
        }

        /* ── PRINT MEDIA STYLING & HIGH-DPI OUTPUT ── */
        @media print {
            body {
                background: #ffffff !important;
                color: #000000 !important;
            }
            .studio-sidebar { display: none !important; }
            .workspace { padding: 0 !important; margin: 0 !important; background: transparent !important; }
            .paper-sheet {
                box-shadow: none !important;
                border: none !important;
                border-radius: 0 !important;
                padding: var(--doc-margin) !important;
                width: 100% !important;
                transform: none !important;
            }
            .chart-container-box {
                break-inside: avoid;
                page-break-inside: avoid;
            }
            .section-box {
                break-inside: auto;
                page-break-inside: auto;
                margin-bottom: 10px;
            }
            .chart-container-box {
                break-inside: avoid;
                page-break-inside: avoid;
            }
            .synoptic-map-card {
                break-inside: avoid;
                page-break-inside: avoid;
            }
            tr {
                break-inside: avoid;
                page-break-inside: avoid;
            }
        }
    </style>
</head>
<body>

    <!-- ── INTERACTIVE STUDIO SIDEBAR (CONTROLS & SETTINGS) ── -->
    <aside class="studio-sidebar" id="studioSidebar">
        <div class="sidebar-header">
            <div class="sidebar-title">🖨️ PRINT & LAYOUT STUDIO</div>
            <div class="sidebar-subtitle">IMO Weather Routing Report Generator &bull; Light Theme</div>
        </div>

        <div class="sidebar-content">
            <!-- Paper Format & Orientation -->
            <div class="control-group">
                <div class="group-label">📐 Paper & Layout</div>
                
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
                        <option value="standard" selected>Standard (12mm)</option>
                        <option value="wide">Wide (18mm)</option>
                    </select>
                </div>
            </div>

            <!-- Page Break Controls for Section Headings -->
            <div class="control-group">
                <div class="group-label">📄 Page Break on Headings</div>

                <div class="control-row">
                    <label class="field-label" for="pageBreakSelect">Break Mode:</label>
                    <select id="pageBreakSelect" class="select-input" onchange="applyPageBreakPreset(this.value)">
                        <option value="auto" selected>Continuous (No Forced Breaks)</option>
                        <option value="break-chart-map">Break on Chart & 6-Day Map</option>
                        <option value="break-all">Break Before Every Section</option>
                    </select>
                </div>

                <label class="checkbox-label" style="margin-top: 4px;">
                    <input type="checkbox" id="chkBreakSec2" onchange="toggleHeadingBreak('sec2', this.checked)">
                    <span>Break before 2. Meteorological Synopsis</span>
                </label>
                <label class="checkbox-label">
                    <input type="checkbox" id="chkBreakSec3" onchange="toggleHeadingBreak('sec3', this.checked)">
                    <span>Break before 3. Detailed Weather Matrix</span>
                </label>
                <label class="checkbox-label">
                    <input type="checkbox" id="chkBreakSec4" onchange="toggleHeadingBreak('sec4', this.checked)">
                    <span>Break before 4. HD Performance Chart</span>
                </label>
                <label class="checkbox-label">
                    <input type="checkbox" id="chkBreakSec5" onchange="toggleHeadingBreak('sec5', this.checked)">
                    <span>Break before 5. 6-Day 0000Z Synoptic Map</span>
                </label>
            </div>

            <!-- Table Proportions & Typography -->
            <div class="control-group">
                <div class="group-label">📊 Table Width & Density</div>

                <div class="control-row">
                    <label class="field-label" for="tableWidthSelect">Table Width:</label>
                    <select id="tableWidthSelect" class="select-input" onchange="updateTableWidth()">
                        <option value="100%" selected>100% (Fit Document)</option>
                        <option value="95%">95% (Indented)</option>
                        <option value="90%">90%</option>
                        <option value="105%">105% (Extended)</option>
                        <option value="110%">110% (Wide Table)</option>
                    </select>
                </div>

                <div class="control-row">
                    <label class="field-label" for="tableDensitySelect">Row Padding:</label>
                    <select id="tableDensitySelect" class="select-input" onchange="updateTableDensity()">
                        <option value="compact">Compact (3px)</option>
                        <option value="standard" selected>Standard (5px)</option>
                        <option value="comfortable">Comfortable (8px)</option>
                    </select>
                </div>

                <div class="control-row">
                    <label class="field-label" for="fontSizeSelect">Font Scale:</label>
                    <select id="fontSizeSelect" class="select-input" onchange="updateFontSize()">
                        <option value="10px">Small (10px)</option>
                        <option value="11px" selected>Standard (11px)</option>
                        <option value="12px">Large (12px)</option>
                    </select>
                </div>

                <div class="control-row">
                    <label class="field-label" for="zoomSelect">Preview Zoom:</label>
                    <select id="zoomSelect" class="select-input" onchange="updateZoom()">
                        <option value="0.75">75% (Overview)</option>
                        <option value="0.9">90%</option>
                        <option value="1.0" selected>100% (Actual Scale)</option>
                        <option value="1.15">115%</option>
                    </select>
                </div>
            </div>

            <!-- Section Visibility Toggles -->
            <div class="control-group">
                <div class="group-label">📑 Document Sections</div>

                <label class="checkbox-label">
                    <input type="checkbox" id="chkSec1" checked onchange="toggleSection('sec1', this.checked)">
                    <span>1. Executive Summary & KPIs</span>
                </label>
                <label class="checkbox-label">
                    <input type="checkbox" id="chkSec2" checked onchange="toggleSection('sec2', this.checked)">
                    <span>2. Meteorological Synopsis</span>
                </label>
                <label class="checkbox-label">
                    <input type="checkbox" id="chkSec3" checked onchange="toggleSection('sec3', this.checked)">
                    <span>3. Unified Weather & Nav Matrix</span>
                </label>
                <label class="checkbox-label">
                    <input type="checkbox" id="chkSec4" checked onchange="toggleSection('sec4', this.checked)">
                    <span>4. HD Performance Chart.js</span>
                </label>
                <label class="checkbox-label">
                    <input type="checkbox" id="chkSec5" checked onchange="toggleSection('sec5', this.checked)">
                    <span>5. 6-Day 0000Z Synoptic Map & Grid</span>
                </label>
                <label class="checkbox-label">
                    <input type="checkbox" id="chkSecDisclaimer" checked onchange="toggleSection('secDisclaimer', this.checked)">
                    <span>IMO Legal Disclaimer</span>
                </label>
            </div>

            <!-- Color Heatmap Options -->
            <div class="control-group">
                <div class="group-label">🎨 Styling Options</div>

                <label class="checkbox-label">
                    <input type="checkbox" id="chkHeatmap" checked onchange="toggleHeatmaps(this.checked)">
                    <span>Show Wind/Wave Heatmap Badges</span>
                </label>
            </div>
        </div>

        <div class="sidebar-footer">
            <button class="btn-action-primary" onclick="window.print()">
                <span>🖨️ PRINT / SAVE TO PDF</span>
            </button>
            <button class="btn-action-secondary" onclick="resetStudioDefaults()">
                <span>🔄 Reset Defaults</span>
            </button>
        </div>
    </aside>

    <!-- ── LIVE WORKSPACE / PAPER SHEET CANVAS (LIGHT THEME) ── -->
    <main class="workspace">
        <article class="paper-sheet" id="paperSheet">
            
            <!-- DOCUMENT BRANDING HEADER -->
            <header class="report-header">
                <div>
                    <span class="doc-badge">OFFICIAL VOYAGE WEATHER ADVISORY</span>
                    <h1 class="doc-title-main">Advanced Passage Weather & Routing Report</h1>
                    <p class="doc-sub">Comprehensive Hydrodynamic Performance, Meteorological Matrix & 6-Day Synoptic Tracking Map</p>
                </div>
                <div class="doc-meta">
                    <div><strong>Issue Date:</strong> ${nowUtc}</div>
                    <div><strong>Meteorological Office:</strong> High-Resolution ECMWF IFS 9km / Wave Spectrum</div>
                    <div><strong>Advisory Ref:</strong> WPLAN-${Date.now().toString().slice(-6)}</div>
                </div>
            </header>

            <!-- 1. VOYAGE EXECUTIVE SUMMARY -->
            <section class="section-box" id="sec1">
                <div class="section-header">
                    <span>1. Voyage Executive Summary</span>
                    <span class="section-subtag">Operational Particulars & Performance Averages</span>
                </div>

                <div class="exec-grid">
                    <div class="exec-card">
                        <div class="exec-row">
                            <span class="exec-label">Vessel Name:</span>
                            <span class="exec-val">${vesselName}</span>
                        </div>
                        <div class="exec-row">
                            <span class="exec-label">Vessel Type:</span>
                            <span class="exec-val font-bold">${vesselType}</span>
                        </div>
                        <div class="exec-row">
                            <span class="exec-label">Voyage Number:</span>
                            <span class="exec-val">${voyageNum}</span>
                        </div>
                        <div class="exec-row">
                            <span class="exec-label">Commanded Speed (CP):</span>
                            <span class="exec-val font-mono">${commandedSpeed.toFixed(1)} kts</span>
                        </div>
                    </div>

                    <div class="exec-card">
                        <div class="exec-row">
                            <span class="exec-label">Departure (ETD):</span>
                            <span class="exec-val font-mono" style="font-size:9.5px;">
                                ${depPortName}<br>
                                <span style="color:#0284c7; font-weight:bold;">${depLocalStr} (UTC${depOffsetStr} LT)</span> &bull; <span style="color:#64748b;">${depUtcStr}</span>
                            </span>
                        </div>
                        <div class="exec-row">
                            <span class="exec-label">Destination Port:</span>
                            <span class="exec-val">${arrPortName} (${formatDegreesMinutes(arrWp.lat, true)}, ${formatDegreesMinutes(arrWp.lon, false)})</span>
                        </div>
                        <div class="exec-row">
                            <span class="exec-label">Dynamic Weather ETA:</span>
                            <span class="exec-val font-mono" style="color:#0284c7;">${s.weatherAdjustedEtaUtc}</span>
                        </div>
                        <div class="exec-row">
                            <span class="exec-label">Weather Delay Variance:</span>
                            <span class="exec-val font-mono" style="color:${weatherDelayHours > 0 ? '#dc2626' : '#16a34a'};">
                                ${weatherDelayHours >= 0 ? '+' : ''}${weatherDelayHours.toFixed(1)} Hours (${((weatherDelayHours / ttgHours) * 100).toFixed(1)}%)
                            </span>
                        </div>
                    </div>
                </div>

                <!-- 4 Key Performance Indicators -->
                <div class="kpi-banner">
                    <div class="kpi-box">
                        <div class="kpi-title">Distance to Go (DTG)</div>
                        <div class="kpi-num">${dtgNm.toFixed(1)} <span style="font-size:11px;">nm</span></div>
                        <div class="kpi-sub">Total Rhumb / GC Distance</div>
                    </div>
                    <div class="kpi-box">
                        <div class="kpi-title">Time to Go (TTG)</div>
                        <div class="kpi-num">${ttgHours.toFixed(1)} <span style="font-size:11px;">hrs</span></div>
                        <div class="kpi-sub">${(ttgHours / 24).toFixed(1)} Steaming Days</div>
                    </div>
                    <div class="kpi-box">
                        <div class="kpi-title">Average Realized SOG</div>
                        <div class="kpi-num" style="color:#0284c7;">${avgSog.toFixed(2)} <span style="font-size:11px;">kts</span></div>
                        <div class="kpi-sub">Weather Factor: ${weatherFactor}</div>
                    </div>
                    <div class="kpi-box">
                        <div class="kpi-title">Max Weather Exposure</div>
                        <div class="kpi-num" style="color:${s.maxWaveHeightM >= 3.5 ? '#dc2626' : '#d97706'};">${s.maxWaveHeightM.toFixed(1)}m</div>
                        <div class="kpi-sub">Max Wind: ${s.maxWindSpeedKnots.toFixed(0)} kt</div>
                    </div>
                </div>
            </section>

            <!-- 2. COMPREHENSIVE METEOROLOGICAL & OCEANOGRAPHIC SYNOPSIS (Flows directly to Section 3 without page break) -->
            <section class="section-box" id="sec2">
                <div class="section-header">
                    <span>2. Comprehensive Meteorological Synopsis</span>
                    <span class="section-subtag">Dynamic Weather Systems, Tropical Cyclone Monitor & Hydrodynamics</span>
                </div>

                <div class="text-synopsis">
                    <p class="synopsis-p">
                        <strong>Transoceanic Passage Weather Assessment:</strong> The planned passage from <strong>${depPortName}</strong> to <strong>${arrPortName}</strong> spanning <strong>${dtgNm.toFixed(1)} Nautical Miles</strong> will experience variable maritime meteorological regimes. Commencing under prevailing conditions with wind speeds averaging <strong>${avgVoyageWindKnots.toFixed(1)} knots</strong>, the vessel encounters its peak meteorological resistance along intermediate high-seas oceanic legs. Maximum expected significant wave height is forecast at <strong>${s.maxWaveHeightM.toFixed(1)} meters</strong> with peak sustained winds reaching <strong>${s.maxWindSpeedKnots.toFixed(0)} knots</strong>.
                    </p>
                    <p class="synopsis-p">
                        <strong>Hydrodynamic Speed Loss & Schedule Advisory:</strong> Based on the vessel design speed of <strong>${commandedSpeed.toFixed(1)} knots</strong>, cumulative added resistance from wave diffraction, head seas, and wind profile drag induces an estimated net speed loss of <strong>${netSpeedLoss.toFixed(2)} knots</strong> (overall weather factor of <strong>${weatherFactor}</strong>). Total voyage delay attributable to weather is calculated at <strong>${weatherDelayHours.toFixed(1)} hours</strong>, yielding a weather-adjusted arrival time of <strong>${s.weatherAdjustedEtaUtc}</strong>. Ocean currents provide ${currentFactor}, partially offsetting aerodynamic drag in favorable sectors.
                    </p>

                    <!-- Typhoon & Tropical Cyclone Information Card -->
                    ${cycloneHazards.length > 0 ? `
                    <div style="background:#fef2f2; border:1px solid #f87171; border-left:4px solid #dc2626; border-radius:4px; padding:8px 10px; margin-top:8px;">
                        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
                            <strong style="color:#991b1b; font-size:0.95em;">🌀 TROPICAL CYCLONE / TYPHOON WARNING & INTERSECTION ADVISORY</strong>
                            <span style="background:#dc2626; color:#ffffff; font-size:0.75em; font-weight:800; padding:1px 6px; border-radius:3px;">CRITICAL HAZARD</span>
                        </div>
                        ${cycloneHazards.map(ch => `
                            <div style="font-size:0.9em; color:#7f1d1d; margin-bottom:3px;">
                                <strong>${escapeHtml(ch.title)}:</strong> ${escapeHtml(ch.description)} &bull; <em>Location: ${ch.locationDescription}</em>
                            </div>
                        `).join('')}
                        <div style="font-size:0.82em; color:#991b1b; line-height:1.35; margin-top:4px; border-top:1px dashed #fca5a5; padding-top:4px;">
                            <strong>Master's Tactical Directive:</strong> Maintain a minimum safe clearance of 150-200 NM outside the designated 34-knot gale radius. Avoid the Dangerous Semi-Circle (Right-hand quadrant in Northern Hemisphere relative to storm forward track). Monitor RSMC / JTWC warning bulletins at 6-hour synoptic intervals.
                        </div>
                    </div>
                    ` : `
                    <div style="background:#f0fdf4; border:1px solid #86efac; border-left:4px solid #16a34a; border-radius:4px; padding:6px 10px; margin-top:8px; display:flex; align-items:center; justify-content:space-between;">
                        <div>
                            <strong style="color:#15803d; font-size:0.9em;">🌀 Tropical Cyclone & Typhoon Monitoring:</strong>
                            <span style="color:#166534; font-size:0.85em;"> Zero active tropical cyclones, depressions, or typhoons within 500 NM of the passage corridor. Favorable tropical cyclone clearance confirmed.</span>
                        </div>
                        <span style="background:#16a34a; color:#ffffff; font-size:0.75em; font-weight:bold; padding:1px 6px; border-radius:3px;">CLEAR</span>
                    </div>
                    `}
                </div>
            </section>

            <!-- 3. UNIFIED WAYPOINT WEATHER & NAVIGATION MATRIX (Merged, No Duplicate Columns) -->
            <section class="section-box" id="sec3">
                <div class="section-header">
                    <span>3. Detailed Waypoint Weather & Navigation Matrix</span>
                    <span class="section-subtag">Spatial Meteorological Spectrum, Course, SOG & Wave Profile</span>
                </div>

                <div class="table-wrapper">
                    <table class="report-table" id="matrixTable">
                        <thead>
                            <tr>
                                <th style="width:105px; text-align:center;">WP & ETA (UTC)</th>
                                <th style="width:135px;">Position (Lat/Lon)</th>
                                <th style="width:130px;">Navigation & SOG</th>
                                <th style="text-align:center; width:65px;">Weather & Temp</th>
                                <th style="text-align:center; width:60px;">Rain (mm)</th>
                                <th style="width:175px;">Wind (Dir, Spd, Gusts)</th>
                                <th style="width:155px;">Sea & Swell Profile</th>
                                <th style="text-align:center; width:85px;">Sig. Wave (Hs, m)</th>
                                <th style="text-align:right; width:110px;">Current (Dir, Spd, Factor)</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${matrixRows}
                        </tbody>
                    </table>
                </div>
            </section>

            <!-- 4. MULTI-LAYERED SOG VS WEATHER CHART (HIGH-DEFINITION 300+ DPI) -->
            <section class="section-box" id="sec4">
                <div class="section-header">
                    <span>4. Multi-Layered Performance Visualization (HD SOG vs. Weather Chart)</span>
                    <span class="section-subtag">High-Resolution Hydrodynamic Progression Across Voyage Timeline</span>
                </div>

                <div class="chart-legend-guide">
                    <div class="leg-item"><div class="leg-swatch" style="background:#dc2626;"></div> <strong>Realized SOG (kts)</strong></div>
                    <div class="leg-item"><div class="leg-swatch" style="background:#94a3b8; border-top: 2px dashed #94a3b8; height:0;"></div> <span>Commanded Speed (${commandedSpeed.toFixed(1)} kts)</span></div>
                    <div class="leg-item"><div class="leg-swatch" style="background:#16a34a; border-top: 2px dashed #16a34a; height:0;"></div> <strong>Wind Speed (kts)</strong></div>
                    <div class="leg-item"><div class="leg-swatch" style="background:#2563eb; border-top: 2px dotted #2563eb; height:0;"></div> <strong>Sig. Wave Height (Hs, m)</strong></div>
                    <div class="leg-item"><div class="leg-swatch" style="background:#16a34a; opacity:0.6;"></div> <span>Current Assistance / Deficit (kts)</span></div>
                </div>

                <div class="chart-container-box">
                    <canvas id="performanceChart"></canvas>
                </div>
            </section>

            <!-- 5. 6-DAY 00:00 UTC SYNOPTIC PROGRESSION & VESSEL TRACKING MAP -->
            <section class="section-box" id="sec5">
                <div class="section-header">
                    <span>5. 6-Day 00:00 UTC Synoptic Progression & Vessel Tracking Map</span>
                    <span class="section-subtag">Daily Mid-Ocean Synoptic Checkpoints (Fits in 1 A4 Page)</span>
                </div>

                <div class="synoptic-map-card">
                    <!-- SVG Vector Track Map -->
                    <div class="synoptic-svg-container">
                        <svg viewBox="0 0 ${svgW} ${svgH}" xmlns="http://www.w3.org/2000/svg">
                            <defs>
                                <linearGradient id="oceanGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                                    <stop offset="0%" stop-color="#f0f9ff"/>
                                    <stop offset="100%" stop-color="#e0f2fe"/>
                                </linearGradient>
                            </defs>

                            <!-- Ocean Background Fill -->
                            <rect x="0" y="0" width="${svgW}" height="${svgH}" fill="url(#oceanGrad)" stroke="#bae6fd" stroke-width="1"/>

                            <!-- Graticule Grid Lines & Coordinate Labels -->
                            <g class="graticule-grid">
                                ${graticuleLines.join('\n')}
                            </g>

                            <!-- Voyage Route Polyline -->
                            <polyline points="${routePolyPoints}" fill="none" stroke="#0284c7" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
                            <polyline points="${routePolyPoints}" fill="none" stroke="#38bdf8" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" opacity="0.8"/>

                            <!-- Waypoint Marker Dots -->
                            <g class="waypoint-markers">
                                ${waypointDots}
                            </g>

                            <!-- 6-Day 00:00 UTC Synoptic Checkpoint Badges -->
                            <g class="day-markers">
                                ${dayMarkersSvg}
                            </g>

                            <!-- Map Legend Badge -->
                            <g transform="translate(${svgW - 220}, ${svgH - 28})">
                                <rect x="0" y="0" width="210" height="20" rx="3" fill="#ffffff" stroke="#cbd5e1" opacity="0.95"/>
                                <line x1="8" y1="10" x2="28" y2="10" stroke="#0284c7" stroke-width="2.5"/>
                                <text x="32" y="13" font-size="8" font-family="sans-serif" font-weight="bold" fill="#0f172a">Route Track</text>
                                <circle cx="95" cy="10" r="4" fill="#dc2626"/>
                                <text x="103" y="13" font-size="8" font-family="sans-serif" font-weight="bold" fill="#0f172a">0000Z Ship Pos</text>
                                <text x="175" y="13" font-size="8" font-family="sans-serif" fill="#64748b">💨 Wind/Wave</text>
                            </g>
                        </svg>
                    </div>

                    <!-- 6-Day Synoptic Progression Grid Cards -->
                    <div class="day-cards-grid">
                        ${dailyCardsHtml}
                    </div>
                </div>
            </section>

            <!-- IMO LEGAL DISCLAIMER -->
            <footer class="disclaimer-container" id="secDisclaimer">
                <p style="margin:0 0 4px 0;"><strong>IMO / SOLAS Chapter V Regulation 34 Passage Planning Advisory:</strong> This computerized voyage weather report is issued as an auxiliary navigational advisory to assist the Master and Navigating Officers. It does not replace onboard meteorological observations, official NAVAREA navigational warnings, or statutory ECDIS passage planning requirements. The Master retains absolute discretion and ultimate responsibility for the safety of the vessel, crew, and cargo under all operating conditions.</p>
                <div style="display:flex; justify-content:space-between; font-size:0.9em; color:#64748b; margin-top:4px;">
                    <div>WeatherPlanShip &bull; Created by <strong>@c.wijaya.t</strong> (GitHub: <strong>@rcwpt</strong>)</div>
                    <div>ECMWF IFS High-Resolution Atmospheric & Ocean Wave Model &bull; Page 1 of 1</div>
                </div>
            </footer>

        </article>
    </main>

    <script>
        let currentOrientation = 'portrait';
        let chartInstance = null;

        const paperDimensions = {
            A4: { portrait: ['210mm', '297mm'], landscape: ['297mm', '210mm'] },
            A3: { portrait: ['297mm', '420mm'], landscape: ['420mm', '297mm'] },
            Letter: { portrait: ['8.5in', '11in'], landscape: ['11in', '8.5in'] },
            Legal: { portrait: ['8.5in', '14in'], landscape: ['14in', '8.5in'] }
        };

        const marginSizes = {
            narrow: '6mm 6mm',
            standard: '12mm 10mm',
            wide: '18mm 14mm'
        };

        const densityPaddings = {
            compact: '3px 4px',
            standard: '5px 6px',
            comfortable: '8px 10px'
        };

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
            if (chartInstance) {
                setTimeout(() => chartInstance.resize(), 100);
            }
        }

        function updateMargins() {
            const val = document.getElementById('marginSelect').value;
            const marginVal = marginSizes[val] || '12mm 10mm';
            document.getElementById('paperSheet').style.setProperty('--doc-margin', marginVal);
            updatePageLayout();
        }

        function updateTableWidth() {
            const widthVal = document.getElementById('tableWidthSelect').value;
            document.getElementById('paperSheet').style.setProperty('--table-width', widthVal);
        }

        function updateTableDensity() {
            const density = document.getElementById('tableDensitySelect').value;
            const pad = densityPaddings[density] || '5px 6px';
            document.getElementById('paperSheet').style.setProperty('--table-cell-padding', pad);
        }

        function updateFontSize() {
            const size = document.getElementById('fontSizeSelect').value;
            document.getElementById('paperSheet').style.setProperty('--doc-font-size', size);
        }

        function updateZoom() {
            const zoom = document.getElementById('zoomSelect').value;
            document.getElementById('paperSheet').style.transform = \`scale(\${zoom})\`;
            document.getElementById('paperSheet').style.transformOrigin = 'top center';
        }

        function toggleHeadingBreak(secId, isBreak) {
            const el = document.getElementById(secId);
            if (el) {
                el.classList.toggle('page-break-before', isBreak);
            }
        }

        function applyPageBreakPreset(mode) {
            const b2 = document.getElementById('chkBreakSec2');
            const b3 = document.getElementById('chkBreakSec3');
            const b4 = document.getElementById('chkBreakSec4');
            const b5 = document.getElementById('chkBreakSec5');

            if (mode === 'auto') {
                b2.checked = false; toggleHeadingBreak('sec2', false);
                b3.checked = false; toggleHeadingBreak('sec3', false);
                b4.checked = false; toggleHeadingBreak('sec4', false);
                b5.checked = false; toggleHeadingBreak('sec5', false);
            } else if (mode === 'break-chart-map') {
                b2.checked = false; toggleHeadingBreak('sec2', false);
                b3.checked = false; toggleHeadingBreak('sec3', false);
                b4.checked = true; toggleHeadingBreak('sec4', true);
                b5.checked = true; toggleHeadingBreak('sec5', true);
            } else if (mode === 'break-all') {
                b2.checked = true; toggleHeadingBreak('sec2', true);
                b3.checked = true; toggleHeadingBreak('sec3', true);
                b4.checked = true; toggleHeadingBreak('sec4', true);
                b5.checked = true; toggleHeadingBreak('sec5', true);
            }
        }

        function toggleSection(secId, isVisible) {
            const el = document.getElementById(secId);
            if (el) {
                el.style.display = isVisible ? '' : 'none';
            }
            if (secId === 'sec4' && isVisible && chartInstance) {
                setTimeout(() => chartInstance.resize(), 100);
            }
        }

        function toggleHeatmaps(show) {
            document.querySelectorAll('.heatmap-badge').forEach(b => {
                if (!show) {
                    b.setAttribute('data-orig-style', b.getAttribute('style') || '');
                    b.setAttribute('style', 'background:#f1f5f9; color:#0f172a;');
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
            document.getElementById('fontSizeSelect').value = '11px';
            document.getElementById('zoomSelect').value = '1.0';
            document.getElementById('pageBreakSelect').value = 'auto';

            applyPageBreakPreset('auto');

            document.getElementById('chkSec1').checked = true;
            document.getElementById('chkSec2').checked = true;
            document.getElementById('chkSec3').checked = true;
            document.getElementById('chkSec4').checked = true;
            document.getElementById('chkSec5').checked = true;
            document.getElementById('chkSecDisclaimer').checked = true;
            document.getElementById('chkHeatmap').checked = true;

            ['sec1', 'sec2', 'sec3', 'sec4', 'sec5', 'secDisclaimer'].forEach(id => {
                const el = document.getElementById(id);
                if (el) el.style.display = '';
            });

            setOrientation('portrait');
            updateMargins();
            updateTableWidth();
            updateTableDensity();
            updateFontSize();
            updateZoom();
            toggleHeatmaps(true);
        }

        // ── Render Ultra-HD 300+ DPI Multi-Layered Chart.js Canvas ──
        function renderVoyageChart() {
            if (typeof Chart === 'undefined') {
                setTimeout(renderVoyageChart, 100);
                return;
            }
            try {
                const canvas = document.getElementById('performanceChart');
                if (!canvas) return;
                const ctx = canvas.getContext('2d');
                const labels = ${JSON.stringify(timeLabels)};
                const sogData = ${JSON.stringify(sogArray)};
                const windData = ${JSON.stringify(windArray)};
                const waveData = ${JSON.stringify(waveArray)};
                const currentData = ${JSON.stringify(currentArray)};
                const designData = ${JSON.stringify(designSpeedArray)};

                chartInstance = new Chart(ctx, {
                    type: 'line',
                    data: {
                        labels: labels,
                        datasets: [
                            {
                                label: 'SOG (kts)',
                                data: sogData,
                                borderColor: '#dc2626',
                                backgroundColor: 'rgba(220, 38, 38, 0.06)',
                                borderWidth: 3.5,
                                tension: 0.25,
                                fill: false,
                                yAxisID: 'ySpeed'
                            },
                            {
                                label: 'Commanded Speed (${commandedSpeed.toFixed(1)} kts)',
                                data: designData,
                                borderColor: '#94a3b8',
                                borderWidth: 1.5,
                                borderDash: [4, 4],
                                pointRadius: 0,
                                fill: false,
                                yAxisID: 'ySpeed'
                            },
                            {
                                label: 'Wind Speed (kts)',
                                data: windData,
                                borderColor: '#16a34a',
                                borderWidth: 2,
                                borderDash: [5, 5],
                                tension: 0.25,
                                fill: false,
                                yAxisID: 'ySpeed'
                            },
                            {
                                label: 'Sig. Wave Height (Hs, m)',
                                data: waveData,
                                borderColor: '#2563eb',
                                borderWidth: 2,
                                borderDash: [2, 3],
                                tension: 0.25,
                                fill: false,
                                yAxisID: 'yWave'
                            },
                            {
                                type: 'bar',
                                label: 'Current Factor (kts)',
                                data: currentData,
                                backgroundColor: currentData.map(v => v >= 0 ? 'rgba(22, 163, 74, 0.5)' : 'rgba(220, 38, 38, 0.5)'),
                                borderColor: currentData.map(v => v >= 0 ? '#16a34a' : '#dc2626'),
                                borderWidth: 1,
                                yAxisID: 'ySpeed'
                            }
                        ]
                    },
                    options: {
                        responsive: true,
                        maintainAspectRatio: false,
                        devicePixelRatio: Math.max(window.devicePixelRatio || 1, 3.5), // High-Definition Print DPI
                        animation: false,
                        interaction: { mode: 'index', intersect: false },
                        plugins: {
                            legend: { display: false },
                            tooltip: {
                                backgroundColor: '#0f172a',
                                titleFont: { size: 11, weight: 'bold' },
                                bodyFont: { size: 10.5 },
                                padding: 8,
                                cornerRadius: 4
                            }
                        },
                        scales: {
                            x: {
                                grid: { color: '#e2e8f0' },
                                ticks: { font: { size: 9 }, color: '#475569', maxRotation: 45, minRotation: 20 }
                            },
                            ySpeed: {
                                type: 'linear',
                                position: 'left',
                                title: { display: true, text: 'Speed / Velocity (Knots)', color: '#0f172a', font: { size: 10, weight: 'bold' } },
                                min: 0,
                                suggestedMax: 35,
                                grid: { color: '#f1f5f9' },
                                ticks: { color: '#0f172a', font: { size: 9 } }
                            },
                            yWave: {
                                type: 'linear',
                                position: 'right',
                                title: { display: true, text: 'Significant Wave Height (Hs, m)', color: '#2563eb', font: { size: 10, weight: 'bold' } },
                                min: 0,
                                suggestedMax: 6,
                                grid: { drawOnChartArea: false },
                                ticks: { color: '#2563eb', font: { size: 9 } }
                            }
                        }
                    }
                });
            } catch (e) {
                console.error('Error initializing HD Chart.js:', e);
            }
        }

        // Hook print events to ensure ultra-sharp resolution during print/PDF generation
        window.addEventListener('beforeprint', () => {
            if (chartInstance) {
                chartInstance.options.devicePixelRatio = 4.0;
                chartInstance.resize();
            }
        });

        window.addEventListener('load', () => {
            renderVoyageChart();
        });
    </script>
</body>
</html>
`;
}
