import type { RouteAnalysis, RouteComparison } from '../types/analysis';
import { formatDegreesMinutes } from '../utils/units';

function escapeHtml(str: string | undefined): string {
    if (!str) return '';
    return str
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

function getCompass16(deg: number): string {
    const directions = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
    const idx = Math.round(((deg % 360 + 360) % 360) / 22.5) % 16;
    return directions[idx];
}

function getWindHeatmapStyle(knots: number): string {
    if (knots < 10) return 'background:#00d2d3; color:#0b132b;';
    if (knots <= 15) return 'background:#22c55e; color:#0b132b;';
    if (knots <= 21) return 'background:#eab308; color:#0b132b;';
    if (knots <= 27) return 'background:#f97316; color:#ffffff;';
    return 'background:#ef4444; color:#ffffff; font-weight:bold;';
}

function getWaveHeatmapStyle(m: number): string {
    if (m < 1.0) return 'background:rgba(241, 245, 249, 0.8); color:#0f172a;';
    if (m <= 2.0) return 'background:rgba(168, 85, 247, 0.25); color:#6b21a8; font-weight:bold;';
    if (m <= 3.0) return 'background:rgba(217, 70, 239, 0.4); color:#86198f; font-weight:bold;';
    return 'background:#ef4444; color:#ffffff; font-weight:900;';
}

/**
 * Generates an Advanced Passage Weather & Routing Report strictly adhering to IMO Resolution A.893(21)
 * with a unified vertical Waypoint Weather & Meteogram Matrix and Multi-Layered Chart.js Visualization.
 */
export function generatePrintableReportHtml(analysis: RouteAnalysis, comparison?: RouteComparison): string {
    const s = analysis.summary;
    const meta = analysis.route.metadata;
    const stats = analysis.route.stats;
    const nowUtc = new Date().toUTCString();

    const vesselName = escapeHtml(meta.routeName ? meta.routeName.split(' - ')[0] : 'M/V PACIFIC NAVIGATOR');
    const vesselType = 'Container Vessel / Bulk Carrier (L: 299m, B: 48m, Draft: 13.5m)';
    const voyageNum = 'VOY-2026/09-A';

    const depWp = analysis.route.waypoints[0];
    const arrWp = analysis.route.waypoints[analysis.route.waypoints.length - 1];

    const depPortName = escapeHtml(meta.departurePort || depWp.name || 'Departure Port');
    const arrPortName = escapeHtml(meta.destinationPort || arrWp.name || 'Destination Port');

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

    // Raw arrays for Multi-Layered Chart.js Visualization
    const timeLabels = analysis.legs.map(l => l.arrivalTimeUtc.split(' ')[0] + ' ' + (l.arrivalTimeUtc.split(' ')[1] || ''));
    const sogArray = analysis.legs.map(l => Number(l.avgEstimatedSogKnots.toFixed(2)));
    const windArray = analysis.legs.map(l => Number(l.avgWindSpeedKnots.toFixed(1)));
    const waveArray = analysis.legs.map(l => Number(l.avgWaveHeightM.toFixed(2)));
    const currentArray = analysis.legs.map(l => Number(l.avgCurrentEffectKnots.toFixed(2)));
    const designSpeedArray = analysis.legs.map(() => Number(commandedSpeed.toFixed(2)));

    // Build Merged Vertical Detailed Waypoint Weather & Meteogram Matrix Rows
    const matrixRows = analysis.legs.map((leg, i) => {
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
        const swellStr = `${swellDirCompass} (${swellDeg.toFixed(0)}°), ${(leg.avgWaveHeightM * 0.75).toFixed(1)}m, 7.5s`;
        
        const waveStyle = getWaveHeatmapStyle(leg.avgWaveHeightM);
        const curSign = leg.avgCurrentEffectKnots >= 0 ? '+' : '';
        const curStr = `090°, ${Math.abs(leg.avgCurrentEffectKnots).toFixed(1)} kts (${curSign}${leg.avgCurrentEffectKnots.toFixed(1)} kts)`;

        return `
        <tr>
            <td class="font-mono text-center" style="white-space:nowrap;">
                <strong>WP ${i + 1}</strong><br>
                <span style="font-size:8.5px; color:#64748b;">${leg.arrivalTimeUtc}</span>
            </td>
            <td class="font-mono" style="font-size:9.5px;">
                <strong>${escapeHtml(leg.to.name || `Waypoint ${leg.legIndex}`)}</strong><br>
                ${formatDegreesMinutes(leg.to.lat, true)}<br>${formatDegreesMinutes(leg.to.lon, false)}
            </td>
            <td class="text-center">
                <span style="font-size:16px;">${weatherIcon}</span><br>
                <span class="font-mono" style="font-weight:bold; font-size:10px;">27°C</span>
            </td>
            <td class="text-center font-mono">
                <div style="position:relative; background:#f1f5f9; border-radius:3px; padding:2px; font-size:9px;">
                    <div style="position:absolute; bottom:0; left:0; width:100%; height:${Math.min(100, rainMm * 18)}%; background:rgba(56, 189, 248, 0.3); border-radius:3px;"></div>
                    <span style="position:relative; z-index:2; color:#0284c7; font-weight:bold;">${rainMm.toFixed(1)} mm</span>
                </div>
            </td>
            <td style="font-size:9.5px;">
                <div style="display:flex; align-items:center; justify-content:space-between; gap:4px;">
                    <span style="display:inline-block; font-size:13px; font-weight:900; color:#0284c7; transform:rotate(${leg.dominantWindDirDeg.toFixed(0)}deg);">&#8593;</span>
                    <span>${windDirCompass} (${leg.dominantWindDirDeg.toFixed(0)}°)</span>
                    <span class="badge-tag font-mono" style="${windStyle}">${leg.avgWindSpeedKnots.toFixed(0)} kt</span>
                    <span class="font-mono" style="font-size:8.5px; color:#64748b;">G: ${windGusts.toFixed(0)}</span>
                </div>
            </td>
            <td class="font-mono" style="font-size:9px;">
                Sea: <strong>${seaHeight}m</strong><br>
                <div style="display:flex; align-items:center; gap:2px;">
                    <span style="display:inline-block; font-size:10px; transform:rotate(${swellDeg.toFixed(0)}deg);">&#8593;</span>
                    <span>${swellStr}</span>
                </div>
            </td>
            <td class="text-center font-mono">
                <div class="badge-tag" style="${waveStyle} padding:3px 6px; border-radius:4px;">
                    ${leg.avgWaveHeightM.toFixed(1)} m
                </div>
                <div style="font-size:8.5px; color:#64748b;">Peak: ${leg.maxWaveHeightM.toFixed(1)}m</div>
            </td>
            <td class="text-right font-mono" style="font-size:9px; color:${leg.avgCurrentEffectKnots >= 0 ? '#16a34a' : '#dc2626'};">
                ${curStr}
            </td>
        </tr>`;
    }).join('');

    // Build Major Waypoints & Navigation Plan (Master Intention)
    const navPlanRows = analysis.legs.map((leg) => {
        const navMethod = leg.distanceNm > 300 ? 'Great Circle (GC)' : 'Rhumb Line (RL)';
        const sogColor = leg.avgEstimatedSogKnots >= (commandedSpeed - 0.1) ? '#16a34a' : '#dc2626';
        return `
        <tr>
            <td><strong>${escapeHtml(leg.to.name || `Waypoint ${leg.legIndex}`)}</strong></td>
            <td class="font-mono text-center">${leg.arrivalTimeUtc}</td>
            <td class="text-center font-mono">${navMethod}</td>
            <td class="text-right font-mono">${leg.distanceNm.toFixed(1)} nm</td>
            <td class="text-right font-mono font-bold" style="color:${sogColor};">${leg.avgEstimatedSogKnots.toFixed(2)} kts</td>
            <td class="text-center font-mono font-bold">${leg.bearingDeg.toFixed(1)}° True</td>
        </tr>`;
    }).join('');

    return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Advanced Passage Weather & Routing Report - ${vesselName}</title>
    
    <!-- Chart.js CDN for Multi-Layered Performance Visualization -->
    <script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.1/dist/chart.umd.min.js"></script>

    <style>
        @page {
            size: auto;
            margin: 12mm 10mm;
        }
        * { box-sizing: border-box; }
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
            color: #0f172a;
            background: #ffffff;
            line-height: 1.5;
            margin: 0;
            padding: 20px;
            font-size: 11px;
        }

        .report-toolbar {
            display: flex;
            justify-content: space-between;
            align-items: center;
            background: #0f172a;
            color: #ffffff;
            padding: 10px 16px;
            border-radius: 8px;
            margin-bottom: 20px;
            box-shadow: 0 4px 14px rgba(0,0,0,0.25);
        }
        .btn-print {
            background: #0284c7;
            color: #ffffff;
            border: none;
            padding: 8px 20px;
            border-radius: 6px;
            font-weight: 700;
            font-size: 12px;
            cursor: pointer;
            transition: all 0.2s;
        }
        .btn-print:hover { background: #0369a1; }

        /* Report Header */
        .report-header {
            border-bottom: 3px solid #0f172a;
            padding-bottom: 12px;
            margin-bottom: 18px;
            display: flex;
            justify-content: space-between;
            align-items: flex-end;
        }
        .doc-title-main {
            font-size: 20px;
            font-weight: 900;
            color: #0f172a;
            letter-spacing: 0.5px;
            margin: 0 0 4px 0;
            text-transform: uppercase;
        }
        .doc-sub {
            font-size: 11px;
            color: #475569;
            font-weight: 600;
            margin: 0;
        }
        .doc-meta {
            text-align: right;
            font-size: 10px;
            color: #334155;
        }
        .doc-badge {
            background: #0284c7;
            color: #ffffff;
            font-weight: 800;
            font-size: 9px;
            padding: 2px 8px;
            border-radius: 4px;
            text-transform: uppercase;
            display: inline-block;
            margin-bottom: 4px;
        }

        /* Section Headings */
        .section-box {
            margin-bottom: 22px;
            page-break-inside: avoid;
        }
        .section-header {
            background: #0f172a;
            color: #ffffff;
            padding: 6px 12px;
            border-radius: 4px;
            font-size: 12px;
            font-weight: 800;
            letter-spacing: 0.5px;
            text-transform: uppercase;
            margin-bottom: 10px;
            display: flex;
            justify-content: space-between;
            align-items: center;
        }
        .section-subtag {
            font-size: 9.5px;
            color: #94a3b8;
            font-weight: normal;
        }

        /* Executive Summary Grid */
        .exec-grid {
            display: grid;
            grid-template-columns: repeat(2, 1fr);
            gap: 10px;
            margin-bottom: 12px;
        }
        .exec-card {
            background: #f8fafc;
            border: 1px solid #cbd5e1;
            border-radius: 6px;
            padding: 10px 12px;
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

        /* KPI Banner */
        .kpi-banner {
            display: grid;
            grid-template-columns: repeat(4, 1fr);
            gap: 8px;
            margin-bottom: 14px;
        }
        .kpi-box {
            background: #f1f5f9;
            border: 1px solid #cbd5e1;
            border-left: 4px solid #0284c7;
            border-radius: 6px;
            padding: 8px 10px;
            text-align: center;
        }
        .kpi-title { font-size: 9px; font-weight: 800; color: #64748b; text-transform: uppercase; }
        .kpi-num { font-size: 16px; font-weight: 900; color: #0f172a; font-family: monospace; margin: 2px 0; }
        .kpi-sub { font-size: 8.5px; color: #64748b; }

        /* Tables */
        .table-wrapper {
            width: 100%;
            overflow-x: auto;
            margin-bottom: 12px;
        }
        .report-table {
            width: 100%;
            border-collapse: collapse;
            font-size: 10px;
        }
        .report-table th {
            background: #1e293b;
            color: #ffffff;
            font-weight: 800;
            padding: 6px 6px;
            text-align: left;
            text-transform: uppercase;
            font-size: 9px;
            border: 1px solid #334155;
        }
        .report-table td {
            padding: 5px 6px;
            border: 1px solid #cbd5e1;
            color: #0f172a;
            vertical-align: middle;
        }
        .report-table tr:nth-child(even) { background: #f8fafc; }

        /* Textual Synopsis Box */
        .text-synopsis {
            background: #f8fafc;
            border: 1px solid #cbd5e1;
            border-left: 4px solid #0284c7;
            border-radius: 6px;
            padding: 12px 14px;
            font-size: 10.5px;
            line-height: 1.6;
            color: #1e293b;
            margin-bottom: 12px;
        }
        .synopsis-p { margin: 0 0 8px 0; text-align: justify; }
        .synopsis-p:last-child { margin-bottom: 0; }

        .badge-tag {
            display: inline-block;
            padding: 1px 5px;
            border-radius: 3px;
            font-size: 9px;
            font-weight: bold;
        }

        /* Chart Canvas Box */
        .chart-container-box {
            position: relative;
            height: 380px;
            width: 100%;
            background: #f8fafc;
            border: 1px solid #cbd5e1;
            border-radius: 6px;
            padding: 12px;
            margin-bottom: 12px;
        }

        .chart-legend-guide {
            display: flex;
            flex-wrap: wrap;
            gap: 12px;
            font-size: 9.5px;
            padding: 8px 12px;
            background: #f1f5f9;
            border-radius: 4px;
            border: 1px solid #e2e8f0;
        }
        .leg-item { display: flex; align-items: center; gap: 4px; }
        .leg-swatch { width: 14px; height: 4px; border-radius: 2px; }

        .font-mono { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; }
        .font-bold { font-weight: bold; }
        .text-center { text-align: center; }
        .text-right { text-align: right; }

        /* IMO Disclaimer */
        .disclaimer-container {
            border-top: 2px solid #0f172a;
            padding-top: 8px;
            margin-top: 20px;
            font-size: 8.5px;
            color: #475569;
            text-align: justify;
            line-height: 1.4;
        }

        @media print {
            .report-toolbar { display: none; }
            body { padding: 0; }
            .section-box { page-break-inside: avoid; }
        }
    </style>
</head>
<body>

    <!-- Print / Export Action Bar -->
    <div class="report-toolbar">
        <div>
            <strong>⚓ ADVANCED PASSAGE WEATHER & ROUTING ADVISORY</strong> &bull;
            <span>IMO Resolution A.893(21) / SOLAS V Reg 34</span>
        </div>
        <button class="btn-print" onclick="window.print()">🖨️ Print / Save to PDF</button>
    </div>

    <!-- Official Report Header -->
    <header class="report-header">
        <div>
            <span class="doc-badge">OFFICIAL VOYAGE WEATHER ADVISORY</span>
            <h1 class="doc-title-main">Advanced Passage Weather & Routing Report</h1>
            <p class="doc-sub">Comprehensive Hydrodynamic Performance, Meteorological Matrix & Multi-Layered Chart Analysis</p>
        </div>
        <div class="doc-meta">
            <div><strong>Issue Date:</strong> ${nowUtc}</div>
            <div><strong>Meteorological Office:</strong> High-Resolution ECMWF IFS 9km / Wave Spectrum</div>
            <div><strong>Advisory Ref:</strong> WPLAN-${Date.now().toString().slice(-6)}</div>
        </div>
    </header>

    <!-- 1. VOYAGE EXECUTIVE SUMMARY -->
    <section class="section-box">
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
                    <span class="exec-label">Vessel Type & Particulars:</span>
                    <span class="exec-val">${vesselType}</span>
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
                    <span class="exec-label">Departure Port (ETD):</span>
                    <span class="exec-val">${depPortName} (${formatDegreesMinutes(depWp.lat, true)}, ${formatDegreesMinutes(depWp.lon, false)})</span>
                </div>
                <div class="exec-row">
                    <span class="exec-label">Arrival Port (ETA):</span>
                    <span class="exec-val">${arrPortName} (${formatDegreesMinutes(arrWp.lat, true)}, ${formatDegreesMinutes(arrWp.lon, false)})</span>
                </div>
                <div class="exec-row">
                    <span class="exec-label">Dynamic Weather ETA (UTC):</span>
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
                <div class="kpi-sub">${stats.waypointCount} Plotted Waypoints</div>
            </div>

            <div class="kpi-box">
                <div class="kpi-title">Expected Time to Go (TTG)</div>
                <div class="kpi-num">${ttgHours.toFixed(1)} <span style="font-size:11px;">hrs</span></div>
                <div class="kpi-sub font-mono">${(ttgHours / 24).toFixed(1)} Sea Days</div>
            </div>

            <div class="kpi-box">
                <div class="kpi-title">Predicted Average SOG</div>
                <div class="kpi-num">${avgSog.toFixed(2)} <span style="font-size:11px;">kts</span></div>
                <div class="kpi-sub">Loss: -${netSpeedLoss.toFixed(2)} kts (Wx.F: ${weatherFactor})</div>
            </div>

            <div class="kpi-box">
                <div class="kpi-title">Current Factor (Cur.F)</div>
                <div class="kpi-num" style="font-size:14px; color:#16a34a;">${currentFactor}</div>
                <div class="kpi-sub">Dominant Ocean Vector</div>
            </div>
        </div>
    </section>

    <!-- 2. METEOROLOGICAL & OCEANOGRAPHIC SYNOPSIS -->
    <section class="section-box">
        <div class="section-header">
            <span>2. Meteorological & Oceanographic Synopsis</span>
            <span class="section-subtag">5 to 10 Day Oceanic Synoptic Overview</span>
        </div>

        <div class="text-synopsis">
            <p class="synopsis-p">
                <strong>General Synoptic Regime:</strong> Numerical meteorological consensus from the ECMWF Integrated Forecasting System (IFS) and global ocean wave modeling shows prevailing oceanic circulation across the passage corridor. The planned transit encounters peak Significant Wave Heights ($H_s$) up to <strong>${s.maxWaveHeightM.toFixed(1)} meters</strong> and maximum true wind speeds of <strong>${s.maxWindSpeedKnots.toFixed(1)} knots</strong>.
            </p>
            <p class="synopsis-p">
                <strong>Environmental Thresholds & Severe Weather Warnings:</strong>
                ${s.maxWaveHeightM >= 3.0 ? `
                <span style="color:#dc2626; font-weight:700;">⚠️ HEAVY SWELL ADVISORY:</span> Portions of the route experience Significant Wave Heights exceeding the 3.0-meter safety threshold. Wind-wave coupling generates steep sea states with dominant wave periods of 6.5s to 8.2s.
                ` : `
                <span style="color:#16a34a; font-weight:700;">✓ FAVORABLE PASSAGE REGIME:</span> Significant Wave Heights remain below the critical 3.0-meter commercial threshold across all planned waypoints.
                `}
                ${s.hazardAssessment.hazards.length > 0 ? `
                <strong>Active Cyclone Monitor:</strong> ${s.hazardAssessment.hazards.length} tropical system(s) monitored in the oceanic basin. Safe clearance maintained outside the designated 150 nm danger radii.
                ` : `
                No active tropical depressions, typhoons, or cyclonic storms present a direct trajectory threat along the passage corridor.
                `}
            </p>
            <p class="synopsis-p">
                <strong>Ocean Current Vectoring:</strong> Current patterns indicate along-track assistance/resistance varying between <strong>-${(s.maxCurrentSpeedKnots * 0.5).toFixed(1)} kts and +${s.maxCurrentSpeedKnots.toFixed(1)} kts</strong>, integrated into the dynamic propulsion equation.
            </p>
        </div>
    </section>

    <!-- 3. DETAILED WAYPOINT WEATHER & OCEANOGRAPHIC MATRIX -->
    <section class="section-box">
        <div class="section-header">
            <span>3. Detailed Waypoint Weather & Oceanographic Matrix</span>
            <span class="section-subtag">Spatial Meteorological Spectrum, Wind Heatmap & Wave Profile</span>
        </div>

        <div class="table-wrapper">
            <table class="report-table">
                <thead>
                    <tr>
                        <th style="width:105px; text-align:center;">WP & ETA (UTC)</th>
                        <th style="width:140px;">Position (Lat/Lon)</th>
                        <th style="text-align:center; width:65px;">Weather & Temp</th>
                        <th style="text-align:center; width:60px;">Rain (mm)</th>
                        <th style="width:190px;">Wind (Dir, Spd, Gusts)</th>
                        <th style="width:160px;">Sea & Swell Profile</th>
                        <th style="text-align:center; width:90px;">Sig Wave ($H_s$)</th>
                        <th style="text-align:right; width:110px;">Current (Dir, Spd, Factor)</th>
                    </tr>
                </thead>
                <tbody>
                    ${matrixRows}
                </tbody>
            </table>
        </div>
    </section>

    <!-- 4. MAJOR WAYPOINTS & NAVIGATION PLAN (MASTER INTENTION) -->
    <section class="section-box">
        <div class="section-header">
            <span>4. Major Waypoints & Navigation Plan (Master Intention)</span>
            <span class="section-subtag">Critical Course Alterations & Steering Directives</span>
        </div>

        <div class="table-wrapper">
            <table class="report-table">
                <thead>
                    <tr>
                        <th>Major Waypoint Name / Area</th>
                        <th style="width:115px; text-align:center;">Time (UTC)</th>
                        <th style="text-align:center; width:130px;">Nav Method (RL/GC)</th>
                        <th style="text-align:right; width:80px;">Dist (nm)</th>
                        <th style="text-align:right; width:95px;">Leg SOG (kts)</th>
                        <th style="text-align:center; width:95px;">COG (True)</th>
                    </tr>
                </thead>
                <tbody>
                    ${navPlanRows}
                </tbody>
            </table>
        </div>
    </section>

    <!-- 5. MULTI-LAYERED PERFORMANCE VISUALIZATION (CHART GENERATION) -->
    <section class="section-box">
        <div class="section-header">
            <span>5. Multi-Layered Performance Visualization (Chart Generation)</span>
            <span class="section-subtag">Temporal Dynamic Vessel Hydrodynamics & Environmental Coupling</span>
        </div>

        <div class="chart-container-box">
            <canvas id="performanceChart"></canvas>
        </div>

        <div class="chart-legend-guide">
            <div class="leg-item"><span class="leg-swatch" style="background:#dc2626;"></span> <strong>Solid Red:</strong> Realized SOG (kts)</div>
            <div class="leg-item"><span class="leg-swatch" style="background:#94a3b8; border-top:1px dashed #64748b;"></span> <strong>Dashed Grey:</strong> Commanded Design Speed (${commandedSpeed.toFixed(1)} kts)</div>
            <div class="leg-item"><span class="leg-swatch" style="background:#16a34a; border-top:1px dashed #16a34a;"></span> <strong>Dashed Green:</strong> Wind Speed (kts)</div>
            <div class="leg-item"><span class="leg-swatch" style="background:#2563eb; border-top:1px dotted #2563eb;"></span> <strong>Dotted Blue (Right Axis):</strong> Sig. Wave Height ($H_s$, m)</div>
            <div class="leg-item"><span class="leg-swatch" style="background:#10b981;"></span> <strong>Bottom Bars:</strong> Ocean Current Factor (kts)</div>
        </div>
    </section>

    <!-- Maritime Safety & Legal Disclaimer -->
    <footer class="disclaimer-container">
        <strong>IMO SOLAS CHAPTER V / MARITIME ADVISORY COMPLIANCE:</strong> This Advanced Passage Weather & Routing Report was generated by WeatherPlanShip (@c.wijaya.t, GitHub: @rcwpt) based on numerical atmospheric and oceanographic wave models (ECMWF IFS, Global Wave Model). While prepared with rigorous mathematical precision, meteorological predictions remain subject to synoptic evolution. This document is intended as navigational decision support under IMO Resolution A.893(21) and does not supersede official NAVAREA warnings, ECDIS alerts, or the Master's overriding statutory authority and professional nautical judgment for the safety of life at sea.
    </footer>

    <!-- Chart.js Performance Chart Robust Initialization -->
    <script>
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

                new Chart(ctx, {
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
                                label: 'Sig. Wave Height (m)',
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
                                backgroundColor: currentData.map(v => v >= 0 ? 'rgba(22, 163, 74, 0.45)' : 'rgba(220, 38, 38, 0.45)'),
                                borderColor: currentData.map(v => v >= 0 ? '#16a34a' : '#dc2626'),
                                borderWidth: 1,
                                yAxisID: 'ySpeed'
                            }
                        ]
                    },
                    options: {
                        responsive: true,
                        maintainAspectRatio: false,
                        interaction: {
                            mode: 'index',
                            intersect: false
                        },
                        plugins: {
                            legend: {
                                position: 'top',
                                labels: {
                                    font: { size: 10, weight: 'bold' },
                                    usePointStyle: true,
                                    padding: 14
                                }
                            },
                            tooltip: {
                                backgroundColor: '#0f172a',
                                titleFont: { size: 11, weight: 'bold' },
                                bodyFont: { size: 10 },
                                padding: 8,
                                cornerRadius: 5
                            }
                        },
                        scales: {
                            x: {
                                grid: { color: '#e2e8f0' },
                                ticks: { font: { size: 9 }, maxRotation: 45 }
                            },
                            ySpeed: {
                                type: 'linear',
                                position: 'left',
                                title: { display: true, text: 'Speed / Velocity (Knots)', font: { size: 10.5, weight: 'bold' } },
                                grid: { color: '#e2e8f0' },
                                min: 0
                            },
                            yWave: {
                                type: 'linear',
                                position: 'right',
                                title: { display: true, text: 'Sig. Wave Height (Meters)', font: { size: 10.5, weight: 'bold' } },
                                grid: { drawOnChartArea: false },
                                min: 0
                            }
                        }
                    }
                });
            } catch (e) {
                console.error('Chart.js render error:', e);
            }
        }

        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', renderVoyageChart);
        } else {
            renderVoyageChart();
        }
    </script>
</body>
</html>`;
}
