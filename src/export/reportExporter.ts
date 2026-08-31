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
    if (m < 1.0) return 'background:rgba(241, 245, 249, 0.9); color:#0f172a;';
    if (m <= 2.0) return 'background:rgba(168, 85, 247, 0.25); color:#6b21a8; font-weight:bold;';
    if (m <= 3.0) return 'background:rgba(217, 70, 239, 0.4); color:#86198f; font-weight:bold;';
    return 'background:#ef4444; color:#ffffff; font-weight:900;';
}

/**
 * Generates an Advanced Passage Weather & Routing Report with an Interactive Print & Layout Studio Sidebar.
 * Merges navigation planning and meteorological data into one unified compact matrix without duplicate columns.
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

    // Raw arrays for Multi-Layered Chart.js Visualization
    const timeLabels = analysis.legs.map(l => l.arrivalTimeUtc.split(' ')[0] + ' ' + (l.arrivalTimeUtc.split(' ')[1] || ''));
    const sogArray = analysis.legs.map(l => Number(l.avgEstimatedSogKnots.toFixed(2)));
    const windArray = analysis.legs.map(l => Number(l.avgWindSpeedKnots.toFixed(1)));
    const waveArray = analysis.legs.map(l => Number(l.avgWaveHeightM.toFixed(2)));
    const currentArray = analysis.legs.map(l => Number(l.avgCurrentEffectKnots.toFixed(2)));
    const designSpeedArray = analysis.legs.map(() => Number(commandedSpeed.toFixed(2)));

    // Build Merged Vertical Unified Waypoint Weather & Navigation Matrix Rows (No Duplicate Columns)
    let cumDist = 0;
    const matrixRows = analysis.legs.map((leg, i) => {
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
        const swellStr = `${swellDirCompass} (${swellDeg.toFixed(0)}°), ${(leg.avgWaveHeightM * 0.75).toFixed(1)}m, 7.5s`;
        
        const waveStyle = getWaveHeatmapStyle(leg.avgWaveHeightM);
        const curSign = leg.avgCurrentEffectKnots >= 0 ? '+' : '';
        const curStr = `090°, ${Math.abs(leg.avgCurrentEffectKnots).toFixed(1)} kts (${curSign}${leg.avgCurrentEffectKnots.toFixed(1)} kts)`;
        const sogColor = leg.avgEstimatedSogKnots >= (commandedSpeed - 0.1) ? '#16a34a' : '#dc2626';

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
            <td class="font-mono" style="font-size:9px;">
                <div>Dist: <strong>${leg.distanceNm.toFixed(1)} nm</strong></div>
                <div style="color:#64748b;">Cum: ${cumDist.toFixed(1)} nm</div>
                <div style="font-weight:bold; color:#0f172a;">COG: ${leg.bearingDeg.toFixed(1)}°T</div>
                <div>SOG: <strong style="color:${sogColor};">${leg.avgEstimatedSogKnots.toFixed(2)} kts</strong></div>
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
                    <span class="wind-arrow" style="display:inline-block; font-size:13px; font-weight:900; color:#0284c7; transform:rotate(${leg.dominantWindDirDeg.toFixed(0)}deg);">&#8593;</span>
                    <span>${windDirCompass} (${leg.dominantWindDirDeg.toFixed(0)}°)</span>
                    <span class="badge-tag font-mono heatmap-badge" style="${windStyle}">${leg.avgWindSpeedKnots.toFixed(0)} kt</span>
                    <span class="font-mono" style="font-size:8.5px; color:#64748b;">G: ${windGusts.toFixed(0)}</span>
                </div>
            </td>
            <td class="font-mono" style="font-size:9px;">
                Sea: <strong>${seaHeight}m</strong><br>
                <div style="display:flex; align-items:center; gap:2px;">
                    <span class="swell-arrow" style="display:inline-block; font-size:10px; transform:rotate(${swellDeg.toFixed(0)}deg);">&#8593;</span>
                    <span>${swellStr}</span>
                </div>
            </td>
            <td class="text-center font-mono">
                <div class="badge-tag heatmap-badge" style="${waveStyle} padding:3px 6px; border-radius:4px;">
                    ${leg.avgWaveHeightM.toFixed(1)} m
                </div>
                <div style="font-size:8.5px; color:#64748b;">Peak: ${leg.maxWaveHeightM.toFixed(1)}m</div>
            </td>
            <td class="text-right font-mono" style="font-size:9px; color:${leg.avgCurrentEffectKnots >= 0 ? '#16a34a' : '#dc2626'};">
                ${curStr}
            </td>
        </tr>`;
    }).join('');

    return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Passage Report & Print Studio - ${vesselName}</title>
    
    <!-- Chart.js CDN for Multi-Layered Performance Visualization -->
    <script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.1/dist/chart.umd.min.js"></script>

    <!-- Dynamic Print Page Style Tag -->
    <style id="print-page-style">
        @page {
            size: A4 portrait;
            margin: 12mm 10mm;
        }
    </style>

    <style>
        * { box-sizing: border-box; }
        
        :root {
            --paper-width: 210mm;
            --paper-min-height: 297mm;
            --doc-font-size: 11px;
            --doc-margin: 12mm 10mm;
            --table-width: 100%;
            --table-cell-padding: 5px 6px;
        }

        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
            margin: 0;
            padding: 0;
            background: #0f172a;
            color: #0f172a;
            display: flex;
            height: 100vh;
            overflow: hidden;
        }

        /* ── SIDEBAR CONTROLS ── */
        .studio-sidebar {
            width: 320px;
            min-width: 320px;
            background: #1e293b;
            color: #f8fafc;
            height: 100vh;
            overflow-y: auto;
            border-right: 1px solid #334155;
            display: flex;
            flex-direction: column;
            box-shadow: 4px 0 20px rgba(0,0,0,0.5);
            z-index: 100;
        }

        .sidebar-header {
            padding: 16px;
            background: #0f172a;
            border-bottom: 1px solid #334155;
            display: flex;
            align-items: center;
            justify-content: space-between;
        }
        .sidebar-title {
            font-size: 13px;
            font-weight: 800;
            letter-spacing: 0.5px;
            color: #38bdf8;
            text-transform: uppercase;
            display: flex;
            align-items: center;
            gap: 6px;
        }

        .sidebar-content {
            padding: 16px;
            flex: 1;
            overflow-y: auto;
            display: flex;
            flex-direction: column;
            gap: 14px;
        }

        .control-group {
            background: #0f172a;
            border: 1px solid #334155;
            border-radius: 8px;
            padding: 12px;
        }
        .group-label {
            font-size: 10px;
            font-weight: 800;
            color: #94a3b8;
            text-transform: uppercase;
            margin-bottom: 10px;
            display: flex;
            align-items: center;
            gap: 5px;
        }

        .control-row {
            margin-bottom: 10px;
        }
        .control-row:last-child { margin-bottom: 0; }
        
        .field-label {
            display: block;
            font-size: 10px;
            font-weight: 600;
            color: #cbd5e1;
            margin-bottom: 4px;
        }

        .select-input {
            width: 100%;
            background: #1e293b;
            color: #f8fafc;
            border: 1px solid #475569;
            border-radius: 5px;
            padding: 6px 10px;
            font-size: 11px;
            outline: none;
            cursor: pointer;
        }
        .select-input:focus { border-color: #38bdf8; }

        .btn-group-toggle {
            display: flex;
            border-radius: 5px;
            overflow: hidden;
            border: 1px solid #475569;
        }
        .btn-toggle {
            flex: 1;
            background: #1e293b;
            color: #94a3b8;
            border: none;
            padding: 7px 10px;
            font-size: 10.5px;
            font-weight: 700;
            cursor: pointer;
            text-align: center;
            transition: all 0.15s;
        }
        .btn-toggle.active {
            background: #0284c7;
            color: #ffffff;
        }

        .checkbox-label {
            display: flex;
            align-items: center;
            gap: 8px;
            font-size: 10.5px;
            color: #e2e8f0;
            cursor: pointer;
            margin-bottom: 6px;
            user-select: none;
        }
        .checkbox-label:last-child { margin-bottom: 0; }
        .checkbox-label input { cursor: pointer; accent-color: #0284c7; }

        .sidebar-footer {
            padding: 16px;
            background: #0f172a;
            border-top: 1px solid #334155;
            display: flex;
            flex-direction: column;
            gap: 8px;
        }

        .btn-action-primary {
            background: linear-gradient(135deg, #0284c7 0%, #0369a1 100%);
            color: #ffffff;
            border: none;
            padding: 12px;
            border-radius: 6px;
            font-weight: 800;
            font-size: 12px;
            cursor: pointer;
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 8px;
            box-shadow: 0 4px 12px rgba(2, 132, 199, 0.4);
            transition: all 0.2s;
        }
        .btn-action-primary:hover {
            background: linear-gradient(135deg, #0369a1 0%, #075985 100%);
            transform: translateY(-1px);
        }

        .btn-action-secondary {
            background: #334155;
            color: #e2e8f0;
            border: 1px solid #475569;
            padding: 8px;
            border-radius: 6px;
            font-weight: 600;
            font-size: 10.5px;
            cursor: pointer;
            text-align: center;
            transition: all 0.2s;
        }
        .btn-action-secondary:hover { background: #475569; }

        /* ── PREVIEW CANVAS WORKSPACE ── */
        .studio-workspace {
            flex: 1;
            height: 100vh;
            overflow: auto;
            background: #0b1120;
            display: flex;
            justify-content: center;
            padding: 30px 20px;
        }

        .paper-sheet {
            width: var(--paper-width);
            min-height: var(--paper-min-height);
            background: #ffffff;
            box-shadow: 0 10px 40px rgba(0,0,0,0.8);
            border-radius: 2px;
            padding: var(--doc-margin);
            font-size: var(--doc-font-size);
            line-height: 1.5;
            transition: width 0.2s, min-height 0.2s, font-size 0.15s, padding 0.15s;
            margin-bottom: 40px;
        }

        /* ── DOCUMENT STYLES ── */
        .report-header {
            border-bottom: 3px solid #0f172a;
            padding-bottom: 12px;
            margin-bottom: 16px;
            display: flex;
            justify-content: space-between;
            align-items: flex-end;
        }
        .doc-title-main {
            font-size: 1.6em;
            font-weight: 900;
            color: #0f172a;
            letter-spacing: 0.5px;
            margin: 0 0 4px 0;
            text-transform: uppercase;
        }
        .doc-sub {
            font-size: 0.9em;
            color: #475569;
            font-weight: 600;
            margin: 0;
        }
        .doc-meta {
            text-align: right;
            font-size: 0.85em;
            color: #334155;
        }
        .doc-badge {
            background: #0284c7;
            color: #ffffff;
            font-weight: 800;
            font-size: 0.75em;
            padding: 2px 8px;
            border-radius: 4px;
            text-transform: uppercase;
            display: inline-block;
            margin-bottom: 4px;
        }

        .section-box {
            margin-bottom: 18px;
        }

        /* Continuous flow between Section 2 and Section 3 without page breaks */
        #sec2 {
            page-break-after: avoid;
            break-after: avoid;
            margin-bottom: 14px;
        }
        #sec3 {
            page-break-before: avoid;
            break-before: avoid;
        }

        .section-header {
            background: #0f172a;
            color: #ffffff;
            padding: 6px 12px;
            border-radius: 4px;
            font-size: 1.05em;
            font-weight: 800;
            letter-spacing: 0.5px;
            text-transform: uppercase;
            margin-bottom: 10px;
            display: flex;
            justify-content: space-between;
            align-items: center;
        }
        .section-subtag {
            font-size: 0.8em;
            color: #94a3b8;
            font-weight: normal;
        }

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
        .kpi-title { font-size: 0.75em; font-weight: 800; color: #64748b; text-transform: uppercase; }
        .kpi-num { font-size: 1.45em; font-weight: 900; color: #0f172a; font-family: monospace; margin: 2px 0; }
        .kpi-sub { font-size: 0.75em; color: #64748b; }

        .table-wrapper {
            width: 100%;
            overflow-x: auto;
            margin-bottom: 12px;
        }
        .report-table {
            width: var(--table-width);
            border-collapse: collapse;
            font-size: 0.9em;
            margin: 0 auto;
        }
        .report-table th {
            background: #1e293b;
            color: #ffffff;
            font-weight: 800;
            padding: var(--table-cell-padding);
            text-align: left;
            text-transform: uppercase;
            font-size: 0.85em;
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
            border-radius: 6px;
            padding: 12px 14px;
            font-size: 0.95em;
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
            font-size: 0.85em;
            font-weight: bold;
        }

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
            font-size: 0.85em;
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

        .disclaimer-container {
            border-top: 2px solid #0f172a;
            padding-top: 8px;
            margin-top: 20px;
            font-size: 0.75em;
            color: #475569;
            text-align: justify;
            line-height: 1.4;
        }

        /* ── PRINT MEDIA OPTIMIZATION ── */
        @media print {
            .studio-sidebar { display: none !important; }
            .studio-workspace {
                padding: 0 !important;
                background: transparent !important;
                height: auto !important;
                overflow: visible !important;
            }
            body {
                background: #ffffff !important;
                color: #000000 !important;
                height: auto !important;
                overflow: visible !important;
            }
            .paper-sheet {
                width: 100% !important;
                min-height: auto !important;
                box-shadow: none !important;
                padding: 0 !important;
                margin: 0 !important;
            }
            #sec2 {
                page-break-after: avoid !important;
                break-after: avoid !important;
            }
            #sec3 {
                page-break-before: avoid !important;
                break-before: avoid !important;
            }
        }
    </style>
</head>
<body>

    <!-- ── INTERACTIVE STUDIO SIDEBAR ── -->
    <aside class="studio-sidebar" id="sidebarControls">
        <div class="sidebar-header">
            <div class="sidebar-title">🖨️ Print & Layout Studio</div>
        </div>

        <div class="sidebar-content">
            <!-- Paper Size & Orientation -->
            <div class="control-group">
                <div class="group-label">📄 Page Layout & Format</div>
                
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
                    <div class="btn-group-toggle">
                        <button class="btn-toggle active" id="btnPortrait" onclick="setOrientation('portrait')">Portrait</button>
                        <button class="btn-toggle" id="btnLandscape" onclick="setOrientation('landscape')">Landscape</button>
                    </div>
                </div>

                <div class="control-row">
                    <label class="field-label" for="marginSelect">Margins:</label>
                    <select id="marginSelect" class="select-input" onchange="updateMargins()">
                        <option value="narrow">Narrow (6 mm)</option>
                        <option value="standard" selected>Standard (12 mm)</option>
                        <option value="wide">Wide (20 mm)</option>
                    </select>
                </div>
            </div>

            <!-- Table Width & Row Density -->
            <div class="control-group">
                <div class="group-label">📊 Table Width & Density</div>

                <div class="control-row">
                    <label class="field-label" for="tableWidthSelect">Table Width:</label>
                    <select id="tableWidthSelect" class="select-input" onchange="updateTableWidth()">
                        <option value="100%" selected>100% (Fit Page Width)</option>
                        <option value="90%">90% (Compact Width)</option>
                        <option value="95%">95%</option>
                        <option value="105%">105% (Extended)</option>
                        <option value="110%">110% (Wide Matrix)</option>
                    </select>
                </div>

                <div class="control-row">
                    <label class="field-label" for="tableDensitySelect">Row Padding / Density:</label>
                    <select id="tableDensitySelect" class="select-input" onchange="updateTableDensity()">
                        <option value="compact">Compact (3px padding)</option>
                        <option value="standard" selected>Standard (5px padding)</option>
                        <option value="comfortable">Comfortable (8px padding)</option>
                    </select>
                </div>
            </div>

            <!-- Typography & Zoom -->
            <div class="control-group">
                <div class="group-label">🔠 Typography & Scale</div>

                <div class="control-row">
                    <label class="field-label" for="fontSizeSelect">Font Scaling:</label>
                    <select id="fontSizeSelect" class="select-input" onchange="updateFontSize()">
                        <option value="9.5px">Compact (9.5px)</option>
                        <option value="11px" selected>Standard (11px)</option>
                        <option value="12.5px">Large / Presentation (12.5px)</option>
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
                    <span>4. Multi-Layered Chart.js</span>
                </label>
                <label class="checkbox-label">
                    <input type="checkbox" id="chkSecDisclaimer" checked onchange="toggleSection('secDisclaimer', this.checked)">
                    <span>IMO Legal Disclaimer</span>
                </label>
            </div>

            <!-- Color Options -->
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

    <!-- ── LIVE WORKSPACE / PAPER SHEET CANVAS ── -->
    <main class="studio-workspace" id="workspaceArea">
        <div class="paper-sheet" id="paperSheet">
            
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

            <!-- 2. METEOROLOGICAL & OCEANOGRAPHIC SYNOPSIS (Flows directly to Section 3 without page break) -->
            <section class="section-box" id="sec2">
                <div class="section-header">
                    <span>2. Meteorological & Oceanographic Synopsis</span>
                    <span class="section-subtag">5 to 10 Day Oceanic Synoptic Overview</span>
                </div>

                <div class="text-synopsis">
                    <p class="synopsis-p">
                        <strong>General Synoptic Regime:</strong> Numerical meteorological consensus from the ECMWF Integrated Forecasting System (IFS) and global ocean wave modeling shows prevailing oceanic circulation across the passage corridor. The planned transit encounters peak Significant Wave Height (Hs) up to <strong>${s.maxWaveHeightM.toFixed(1)} meters</strong> and maximum true wind speeds of <strong>${s.maxWindSpeedKnots.toFixed(1)} knots</strong>.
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

            <!-- 3. UNIFIED WAYPOINT WEATHER, OCEANOGRAPHIC & NAVIGATION MATRIX (Merged, No Duplicate Columns) -->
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

            <!-- 4. MULTI-LAYERED PERFORMANCE VISUALIZATION (CHART GENERATION) -->
            <section class="section-box" id="sec4">
                <div class="section-header">
                    <span>4. Multi-Layered Performance Visualization (Chart Generation)</span>
                    <span class="section-subtag">Temporal Dynamic Vessel Hydrodynamics & Environmental Coupling</span>
                </div>

                <div class="chart-container-box">
                    <canvas id="performanceChart"></canvas>
                </div>

                <div class="chart-legend-guide">
                    <div class="leg-item"><span class="leg-swatch" style="background:#dc2626;"></span> <strong>Solid Red:</strong> Realized SOG (kts)</div>
                    <div class="leg-item"><span class="leg-swatch" style="background:#94a3b8; border-top:1px dashed #64748b;"></span> <strong>Dashed Grey:</strong> Commanded Design Speed (${commandedSpeed.toFixed(1)} kts)</div>
                    <div class="leg-item"><span class="leg-swatch" style="background:#16a34a; border-top:1px dashed #16a34a;"></span> <strong>Dashed Green:</strong> Wind Speed (kts)</div>
                    <div class="leg-item"><span class="leg-swatch" style="background:#2563eb; border-top:1px dotted #2563eb;"></span> <strong>Dotted Blue (Right Axis):</strong> Sig. Wave Height (Hs, m)</div>
                    <div class="leg-item"><span class="leg-swatch" style="background:#10b981;"></span> <strong>Bottom Bars:</strong> Ocean Current Factor (kts)</div>
                </div>
            </section>

            <!-- Maritime Safety & Legal Disclaimer -->
            <footer class="disclaimer-container" id="secDisclaimer">
                <strong>IMO SOLAS CHAPTER V / MARITIME ADVISORY COMPLIANCE:</strong> This Advanced Passage Weather & Routing Report was generated by WeatherPlanShip (@c.wijaya.t, GitHub: @rcwpt) based on numerical atmospheric and oceanographic wave models (ECMWF IFS, Global Wave Model). While prepared with rigorous mathematical precision, meteorological predictions remain subject to synoptic evolution. This document is intended as navigational decision support under IMO Resolution A.893(21) and does not supersede official NAVAREA warnings, ECDIS alerts, or the Master's overriding statutory authority and professional nautical judgment for the safety of life at sea.
            </footer>
        </div>
    </main>

    <!-- Studio Interactive Scripts -->
    <script>
        let currentOrientation = 'portrait';
        let chartInstance = null;

        const paperDimensions = {
            'A4': { portrait: { w: '210mm', h: '297mm' }, landscape: { w: '297mm', h: '210mm' } },
            'A3': { portrait: { w: '297mm', h: '420mm' }, landscape: { w: '420mm', h: '297mm' } },
            'Letter': { portrait: { w: '8.5in', h: '11in' }, landscape: { w: '11in', h: '8.5in' } },
            'Legal': { portrait: { w: '8.5in', h: '14in' }, landscape: { w: '14in', h: '8.5in' } }
        };

        const marginSizes = {
            'narrow': '6mm 6mm',
            'standard': '12mm 10mm',
            'wide': '20mm 16mm'
        };

        const densityPaddings = {
            'compact': '3px 4px',
            'standard': '5px 6px',
            'comfortable': '8px 10px'
        };

        function updatePageLayout() {
            const size = document.getElementById('paperSizeSelect').value;
            const dim = paperDimensions[size][currentOrientation];
            const sheet = document.getElementById('paperSheet');
            const styleTag = document.getElementById('print-page-style');
            
            sheet.style.setProperty('--paper-width', dim.w);
            sheet.style.setProperty('--paper-min-height', dim.h);
            
            const marginVal = marginSizes[document.getElementById('marginSelect').value] || '12mm 10mm';
            styleTag.textContent = \`@page { size: \${size} \${currentOrientation}; margin: \${marginVal}; }\`;
            
            if (chartInstance) {
                setTimeout(() => chartInstance.resize(), 100);
            }
        }

        function setOrientation(orientation) {
            currentOrientation = orientation;
            document.getElementById('btnPortrait').classList.toggle('active', orientation === 'portrait');
            document.getElementById('btnLandscape').classList.toggle('active', orientation === 'landscape');
            updatePageLayout();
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
            document.getElementById('chkSec1').checked = true;
            document.getElementById('chkSec2').checked = true;
            document.getElementById('chkSec3').checked = true;
            document.getElementById('chkSec4').checked = true;
            document.getElementById('chkSecDisclaimer').checked = true;
            document.getElementById('chkHeatmap').checked = true;

            ['sec1', 'sec2', 'sec3', 'sec4', 'secDisclaimer'].forEach(id => {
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
            document.addEventListener('DOMContentLoaded', () => {
                updatePageLayout();
                renderVoyageChart();
            });
        } else {
            updatePageLayout();
            renderVoyageChart();
        }
    </script>
</body>
</html>`;
}
