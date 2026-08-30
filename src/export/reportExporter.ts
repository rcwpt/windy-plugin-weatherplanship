import type { RouteAnalysis, RouteComparison } from '../types/analysis';
import { formatDegreesMinutes, formatSpeed, formatDistance } from '../utils/units';

function escapeHtml(str: string | undefined): string {
    if (!str) return '';
    return str
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

/**
 * Generates an SVG vector map color-coding voyage legs by realized vessel Speed Over Ground (SOG) vs Vessel Design Speed.
 */
function generateSpeedTrackMapSvg(analysis: RouteAnalysis): string {
    const wps = analysis.route.waypoints;
    const legs = analysis.legs;
    const designSpeed = analysis.summary.designSpeedKnots || 14.0;
    if (wps.length < 2 || legs.length === 0) return '';

    let minLat = Infinity, maxLat = -Infinity, minLon = Infinity, maxLon = -Infinity;
    wps.forEach(wp => {
        if (wp.lat < minLat) minLat = wp.lat;
        if (wp.lat > maxLat) maxLat = wp.lat;
        if (wp.lon < minLon) minLon = wp.lon;
        if (wp.lon > maxLon) maxLon = wp.lon;
    });

    const latPadding = Math.max(3, (maxLat - minLat) * 0.2);
    const lonPadding = Math.max(4, (maxLon - minLon) * 0.2);
    minLat -= latPadding;
    maxLat += latPadding;
    minLon -= lonPadding;
    maxLon += lonPadding;

    const width = 860;
    const height = 300;

    const toX = (lon: number) => ((lon - minLon) / (maxLon - minLon || 1)) * (width - 80) + 40;
    const toY = (lat: number) => height - (((lat - minLat) / (maxLat - minLat || 1)) * (height - 60) + 30);

    // Color code each leg strictly against Design Speed:
    // Green (>= Design Speed), Red (< Design Speed)
    const legSegmentsSvg = legs.map((leg) => {
        const x1 = toX(leg.from.lon);
        const y1 = toY(leg.from.lat);
        const x2 = toX(leg.to.lon);
        const y2 = toY(leg.to.lat);

        const sog = leg.avgEstimatedSogKnots;
        const diff = sog - designSpeed;
        const isAboveDesign = diff >= -0.1;
        const color = isAboveDesign ? '#10b981' : '#ef4444'; // Green if >= Design Speed, Red if below
        const sign = diff >= 0 ? '+' : '';

        const midX = (x1 + x2) / 2;
        const midY = (y1 + y2) / 2;

        return `
            <line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${color}" stroke-width="5" stroke-linecap="round" />
            <g transform="translate(${midX.toFixed(1)}, ${(midY - 8).toFixed(1)})">
                <rect x="-32" y="-10" width="64" height="17" rx="4" fill="#0b132b" stroke="${color}" stroke-width="1.5" />
                <text text-anchor="middle" y="2.5" font-size="8.5" font-weight="bold" fill="${color}">${sog.toFixed(1)} kn (${sign}${diff.toFixed(1)})</text>
            </g>
        `;
    }).join('');

    const wpNodesSvg = wps.map((wp, idx) => {
        const x = toX(wp.lon);
        const y = toY(wp.lat);
        const isStart = idx === 0;
        const isDest = idx === wps.length - 1;
        const bg = isStart ? '#10b981' : isDest ? '#ef4444' : '#00d2d3';
        return `
            <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="6" fill="${bg}" stroke="#ffffff" stroke-width="1.5" />
            <text x="${x.toFixed(1)}" y="${(y + 14).toFixed(1)}" text-anchor="middle" font-size="7.5" fill="#cbd5e1" font-weight="bold">${escapeHtml(wp.name || `WP ${wp.index}`)}</text>
        `;
    }).join('');

    return `
    <div class="vector-map-container">
        <svg viewBox="0 0 ${width} ${height}" class="vector-map-svg" xmlns="http://www.w3.org/2000/svg">
            <rect width="100%" height="100%" fill="#060a17" rx="8" />
            
            <!-- Grid Lines -->
            <line x1="40" y1="75" x2="${width - 40}" y2="75" stroke="#1e293b" stroke-dasharray="4,4" />
            <line x1="40" y1="150" x2="${width - 40}" y2="150" stroke="#1e293b" stroke-dasharray="4,4" />
            <line x1="40" y1="225" x2="${width - 40}" y2="225" stroke="#1e293b" stroke-dasharray="4,4" />

            <!-- Colored Leg Segments with SOG vs Design Speed Badges -->
            ${legSegmentsSvg}

            <!-- Waypoint Nodes -->
            ${wpNodesSvg}

            <!-- Header & Legend -->
            <text x="14" y="20" font-size="10" fill="#38bdf8" font-weight="bold">🚢 REALIZED SOG SPEED TRACK MAP (STANDAR ACUAN: DESIGN SPEED ${designSpeed.toFixed(1)} KN)</text>
            <g transform="translate(${width - 340}, 14)">
                <rect x="0" y="0" width="12" height="6" fill="#10b981" rx="2" />
                <text x="16" y="6" font-size="8" fill="#10b981" font-weight="bold">&ge; ${designSpeed.toFixed(1)} kn (Di Atas / Sesuai Desain)</text>
                <rect x="180" y="0" width="12" height="6" fill="#ef4444" rx="2" />
                <text x="196" y="6" font-size="8" fill="#ef4444" font-weight="bold">&lt; ${designSpeed.toFixed(1)} kn (Penurunan Kecepatan)</text>
            </g>
        </svg>
    </div>
    `;
}

/**
 * Generates an SVG Bar chart showing Significant Wave Height ($H_s$) across passage legs with educational explanation.
 */
function generateWaveProfileSvg(analysis: RouteAnalysis): string {
    const legs = analysis.legs;
    if (legs.length === 0) return '';

    const width = 860;
    const height = 170;
    const paddingLeft = 45;
    const paddingRight = 20;
    const paddingTop = 30;
    const paddingBottom = 30;

    const chartWidth = width - paddingLeft - paddingRight;
    const chartHeight = height - paddingTop - paddingBottom;

    const maxWave = Math.max(5.0, ...legs.map(l => Math.max(l.maxWaveHeightM, l.avgWaveHeightM)));
    const barWidth = Math.min(36, (chartWidth / legs.length) * 0.7);
    const stepX = chartWidth / legs.length;

    const barsSvg = legs.map((leg, i) => {
        const x = paddingLeft + i * stepX + (stepX - barWidth) / 2;
        const avgH = (leg.avgWaveHeightM / maxWave) * chartHeight;
        const y = height - paddingBottom - avgH;
        const color = leg.avgWaveHeightM >= 4.0 ? '#ef4444' : leg.avgWaveHeightM >= 2.5 ? '#f59e0b' : '#0284c7';

        return `
            <rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barWidth.toFixed(1)}" height="${avgH.toFixed(1)}" fill="${color}" rx="3" />
            <text x="${(x + barWidth / 2).toFixed(1)}" y="${(y - 4).toFixed(1)}" text-anchor="middle" font-size="8.5" fill="#f1f5f9" font-weight="bold">${leg.avgWaveHeightM.toFixed(1)}m</text>
            <text x="${(x + barWidth / 2).toFixed(1)}" y="${(height - 12).toFixed(1)}" text-anchor="middle" font-size="7.5" fill="#94a3b8">Leg ${leg.legIndex}</text>
        `;
    }).join('');

    // Safe threshold line at 3.0m
    const threshY = height - paddingBottom - (3.0 / maxWave) * chartHeight;

    return `
    <div class="infographic-chart-box">
        <div class="chart-title">🌊 PROFIL TINGGI GELOMBANG LAUT (SIGNIFICANT WAVE HEIGHT / Hs)</div>
        <div class="chart-desc">
            ℹ️ <strong>Penjelasan Istilah:</strong> <em>Significant Wave Height (Hs)</em> adalah nilai rata-rata dari sepertiga (33%) gelombang tertinggi yang diobservasi kapal di laut (standar resmi WMO/IMO). Batas aman pelayaran kapal niaga umumnya berada di bawah 3.0 meter.
        </div>
        <svg viewBox="0 0 ${width} ${height}" class="chart-svg" xmlns="http://www.w3.org/2000/svg">
            <rect width="100%" height="100%" fill="#0b132b" rx="6" />
            
            <!-- Safe Threshold Line (3.0m) -->
            <line x1="${paddingLeft}" y1="${threshY.toFixed(1)}" x2="${width - paddingRight}" y2="${threshY.toFixed(1)}" stroke="#f59e0b" stroke-dasharray="4,4" stroke-width="1.2" />
            <text x="${width - paddingRight}" y="${(threshY - 4).toFixed(1)}" text-anchor="end" font-size="8" fill="#f59e0b" font-weight="bold">Batas Aman Gelombang Laut: 3.0 m</text>

            <!-- Bars -->
            ${barsSvg}

            <!-- Y Axis Labels -->
            <text x="36" y="${paddingTop + 8}" text-anchor="end" font-size="8" fill="#64748b">${maxWave.toFixed(1)}m</text>
            <text x="36" y="${height - paddingBottom}" text-anchor="end" font-size="8" fill="#64748b">0m</text>
        </svg>
    </div>
    `;
}

export function generatePrintableReportHtml(analysis: RouteAnalysis, comparison?: RouteComparison): string {
    const s = analysis.summary;
    const meta = analysis.route.metadata;
    const stats = analysis.route.stats;
    const nowUtc = new Date().toUTCString();

    const delaySign = s.weatherDelayHours >= 0 ? '+' : '';
    const delayColor = s.weatherDelayHours > 3 ? '#ef4444' : s.weatherDelayHours > 0 ? '#f59e0b' : '#10b981';
    const riskBadgeClass = `badge-${(s.hazardAssessment.highestRisk || 'SAFE').toLowerCase()}`;
    const delayPercent = s.totalVoyageDurationHours > 0 ? (s.weatherDelayHours / s.totalVoyageDurationHours) * 100 : 0;
    const avgSpeedLoss = Math.max(0, s.designSpeedKnots - s.avgEstimatedSogKnots);
    const speedEfficiency = ((s.avgEstimatedSogKnots / s.designSpeedKnots) * 100).toFixed(1);

    // Coordinates array for real embedded Leaflet Map
    const routeCoordsJson = JSON.stringify(analysis.route.waypoints.map(wp => ({
        lat: wp.lat,
        lon: wp.lon,
        name: wp.name || `Waypoint #${wp.index}`,
        index: wp.index
    })));

    const speedTrackMapSvg = generateSpeedTrackMapSvg(analysis);
    const waveProfileSvg = generateWaveProfileSvg(analysis);

    // Leg rows
    const legRows = analysis.legs.map((leg) => {
        const currentSign = leg.avgCurrentEffectKnots >= 0 ? '+' : '';
        const currentClass = leg.avgCurrentEffectKnots >= 0 ? 'text-emerald' : 'text-rose';
        const riskClass = `badge-${leg.highestRisk.toLowerCase()}`;
        const sogDiff = leg.avgEstimatedSogKnots - s.designSpeedKnots;
        const sogColor = sogDiff >= -0.1 ? '#10b981' : '#ef4444';
        const sogSign = sogDiff >= 0 ? '+' : '';

        return `
        <tr>
            <td class="text-center font-mono">${leg.legIndex}</td>
            <td>
                <div class="leg-endpoints">
                    <strong>${escapeHtml(leg.from.name)}</strong>
                    <span class="arrow">→</span>
                    <strong>${escapeHtml(leg.to.name)}</strong>
                </div>
                <div class="coord-subtext">
                    ${formatDegreesMinutes(leg.from.lat, true)}, ${formatDegreesMinutes(leg.from.lon, false)}
                </div>
            </td>
            <td class="text-right font-mono">${leg.distanceNm.toFixed(1)} NM</td>
            <td class="text-center font-mono">${leg.bearingDeg.toFixed(1)}°</td>
            <td class="text-right">
                <span class="font-bold">${leg.avgWindSpeedKnots.toFixed(1)} kn</span>
                <span class="subtext">(${leg.dominantWindDirDeg.toFixed(0)}°)</span>
            </td>
            <td class="text-right">
                <span class="font-bold">${leg.avgWaveHeightM.toFixed(1)} m</span>
                <span class="subtext">max ${leg.maxWaveHeightM.toFixed(1)}m</span>
            </td>
            <td class="text-right font-mono ${currentClass}">
                ${currentSign}${leg.avgCurrentEffectKnots.toFixed(1)} kn
            </td>
            <td class="text-right font-mono font-bold" style="color: ${sogColor};">
                ${leg.avgEstimatedSogKnots.toFixed(2)} kn <span style="font-size:9px;">(${sogSign}${sogDiff.toFixed(1)})</span>
            </td>
            <td class="text-center font-mono font-bold">
                ${leg.travelDurationHours.toFixed(1)} hrs
            </td>
            <td class="font-mono" style="font-size:0.85em;">
                ${leg.arrivalTimeUtc}
            </td>
            <td class="text-center">
                <span class="badge ${riskClass}">${leg.highestRisk}</span>
            </td>
        </tr>`;
    }).join('');

    // Comparison Section
    let comparisonHtml = '';
    if (comparison) {
        const timeDiffSign = comparison.deltaVoyageDurationHours <= 0 ? '' : '+';
        const timeDiffColor = comparison.deltaVoyageDurationHours <= 0 ? '#10b981' : '#ef4444';
        const waveDiffSign = comparison.deltaMaxWaveHeightM <= 0 ? '' : '+';
        const waveDiffColor = comparison.deltaMaxWaveHeightM <= 0 ? '#10b981' : '#ef4444';

        comparisonHtml = `
        <div class="report-section page-break-inside-avoid">
            <div class="section-header">
                <h2>⚖️ PASSAGE OPTIMIZATION & ROUTE COMPARISON</h2>
                <span class="section-tag">A* Dynamic Ocean Routing</span>
            </div>

            <table class="report-table comparison-table">
                <thead>
                    <tr>
                        <th>Parameter / Metric</th>
                        <th>Original Passage Plan</th>
                        <th>Weather-Optimized Track</th>
                        <th>Variance & Benefit</th>
                    </tr>
                </thead>
                <tbody>
                    <tr>
                        <td><strong>Total Passage Distance</strong></td>
                        <td>${comparison.original.summary.totalDistanceNm.toFixed(1)} NM</td>
                        <td>${comparison.optimized.summary.totalDistanceNm.toFixed(1)} NM</td>
                        <td><strong>${comparison.deltaDistanceNm >= 0 ? '+' : ''}${comparison.deltaDistanceNm.toFixed(1)} NM</strong></td>
                    </tr>
                    <tr>
                        <td><strong>Estimated Voyage Duration</strong></td>
                        <td>${comparison.original.summary.totalVoyageDurationHours.toFixed(1)} hrs</td>
                        <td>${comparison.optimized.summary.totalVoyageDurationHours.toFixed(1)} hrs</td>
                        <td><strong style="color:${timeDiffColor};">${timeDiffSign}${comparison.deltaVoyageDurationHours.toFixed(1)} hrs</strong></td>
                    </tr>
                    <tr>
                        <td><strong>Weather-Adjusted Dynamic ETA</strong></td>
                        <td>${comparison.original.summary.weatherAdjustedEtaUtc}</td>
                        <td>${comparison.optimized.summary.weatherAdjustedEtaUtc}</td>
                        <td><span class="badge ${comparison.deltaVoyageDurationHours <= 0 ? 'badge-safe' : 'badge-warning'}">${comparison.deltaVoyageDurationHours <= 0 ? 'FASTER' : 'LONGER'}</span></td>
                    </tr>
                    <tr>
                        <td><strong>Peak Significant Wave ($H_s$)</strong></td>
                        <td>${comparison.original.summary.maxWaveHeightM.toFixed(1)} m</td>
                        <td>${comparison.optimized.summary.maxWaveHeightM.toFixed(1)} m</td>
                        <td><strong style="color:${waveDiffColor};">${waveDiffSign}${comparison.deltaMaxWaveHeightM.toFixed(1)} m</strong></td>
                    </tr>
                    <tr>
                        <td><strong>Average Estimated SOG</strong></td>
                        <td>${comparison.original.summary.avgEstimatedSogKnots.toFixed(2)} kn</td>
                        <td>${comparison.optimized.summary.avgEstimatedSogKnots.toFixed(2)} kn</td>
                        <td><strong>${comparison.deltaAverageSogKnots >= 0 ? '+' : ''}${comparison.deltaAverageSogKnots.toFixed(2)} kn</strong></td>
                    </tr>
                </tbody>
            </table>

            <div class="recommendation-callout">
                <div class="callout-title">📋 Operational Recommendation for the Master:</div>
                <p class="callout-desc"><strong>${escapeHtml(comparison.summaryRecommendation)}</strong></p>
                <ul class="callout-list">
                    ${comparison.keyPoints.map(kp => `<li>${escapeHtml(kp)}</li>`).join('')}
                </ul>
            </div>
        </div>`;
    }

    return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>WeatherPlanShip - Marine Passage Weather Report</title>
    
    <!-- Real Leaflet Map CSS & JS for Embedded Real Map -->
    <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
    <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>

    <style>
        @page {
            size: auto;
            margin: 10mm;
        }
        * { box-sizing: border-box; }
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
            color: #0f172a;
            background: #ffffff;
            line-height: 1.45;
            margin: 0;
            padding: 16px;
            font-size: 11.5px;
            width: 100%;
        }

        .report-toolbar {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 14px;
            background: #f8fafc;
            padding: 8px 12px;
            border-radius: 6px;
            border: 1px solid #e2e8f0;
        }
        .print-hint {
            font-size: 11px;
            color: #64748b;
        }
        .btn-tool {
            background: #0284c7;
            color: #ffffff;
            border: none;
            padding: 8px 18px;
            border-radius: 6px;
            font-weight: 700;
            font-size: 12px;
            cursor: pointer;
            transition: all 0.2s;
        }
        .btn-tool:hover { background: #0369a1; }

        .report-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            border-bottom: 3px solid #0b132b;
            padding-bottom: 10px;
            margin-bottom: 16px;
        }
        .header-title-block h1 {
            margin: 0;
            font-size: 20px;
            color: #0b132b;
            font-weight: 800;
            letter-spacing: 0.5px;
        }
        .header-subtitle {
            font-size: 10.5px;
            color: #64748b;
            font-weight: 600;
            margin-top: 2px;
        }
        .header-meta-block {
            text-align: right;
            font-size: 10.5px;
            color: #475569;
        }
        .badge-doc {
            display: inline-block;
            background: #0284c7;
            color: #ffffff;
            font-weight: 700;
            padding: 2px 7px;
            border-radius: 4px;
            font-size: 9.5px;
            margin-bottom: 3px;
        }

        /* Voyage Particulars Bar */
        .particulars-bar {
            background: #0b132b;
            color: #ffffff;
            border-radius: 6px;
            padding: 8px 12px;
            display: grid;
            grid-template-columns: repeat(4, 1fr);
            gap: 10px;
            font-size: 10.5px;
            margin-bottom: 14px;
        }
        .particulars-item strong { color: #38bdf8; }

        /* KPI Dashboard Grid */
        .kpi-grid {
            display: grid;
            grid-template-columns: repeat(4, 1fr);
            gap: 8px;
            margin-bottom: 16px;
        }
        .kpi-card {
            background: #f8fafc;
            border: 1px solid #cbd5e1;
            border-left: 4px solid #0284c7;
            border-radius: 6px;
            padding: 8px 10px;
        }
        .kpi-card.kpi-danger { border-left-color: #ef4444; }
        .kpi-card.kpi-warning { border-left-color: #f59e0b; }
        .kpi-card.kpi-success { border-left-color: #10b981; }
        .kpi-card.kpi-navy { border-left-color: #0b132b; }
        
        .kpi-label {
            font-size: 9.5px;
            font-weight: 700;
            color: #64748b;
            text-transform: uppercase;
            letter-spacing: 0.3px;
        }
        .kpi-value {
            font-size: 16px;
            font-weight: 800;
            color: #0f172a;
            margin: 3px 0 1px 0;
            font-family: monospace;
        }
        .kpi-subtext {
            font-size: 9.5px;
            color: #64748b;
        }

        /* Real Interactive Embedded Leaflet Map */
        .real-map-box {
            margin-bottom: 16px;
            border: 1px solid #cbd5e1;
            border-radius: 8px;
            overflow: hidden;
            background: #060a17;
        }
        #report-real-map {
            width: 100%;
            height: 340px;
            background: #060a17;
        }

        /* Infographics Box */
        .infographics-container {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 12px;
            margin-bottom: 16px;
        }
        .infographic-box {
            background: #f1f5f9;
            border: 1px solid #cbd5e1;
            border-radius: 6px;
            padding: 10px 12px;
        }
        .infographic-title {
            font-size: 10px;
            font-weight: 800;
            color: #0b132b;
            text-transform: uppercase;
            margin-bottom: 6px;
        }
        .waterfall-bar {
            display: flex;
            height: 18px;
            border-radius: 4px;
            overflow: hidden;
            background: #e2e8f0;
            margin: 8px 0;
        }
        .wf-segment {
            display: flex;
            align-items: center;
            justify-content: center;
            color: #ffffff;
            font-weight: bold;
            font-size: 8.5px;
        }
        .wf-sog { background: #0284c7; flex: 6; }
        .wf-wave { background: #ef4444; flex: 2; }
        .wf-wind { background: #f59e0b; flex: 1.5; }
        .wf-curr { background: #10b981; flex: 1; }

        .infographic-chart-box {
            margin-bottom: 16px;
        }
        .chart-title {
            font-size: 10.5px;
            font-weight: 800;
            color: #0b132b;
            text-transform: uppercase;
            margin-bottom: 3px;
        }
        .chart-desc {
            font-size: 9.5px;
            color: #475569;
            margin-bottom: 6px;
            line-height: 1.35;
        }
        .chart-svg {
            width: 100%;
            height: auto;
            border-radius: 6px;
            box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
        }

        /* Vector Maps */
        .vector-map-container {
            margin-bottom: 14px;
        }
        .vector-map-svg {
            width: 100%;
            height: auto;
            border-radius: 6px;
            box-shadow: 0 3px 12px rgba(0,0,0,0.15);
        }

        /* Section Layout */
        .report-section {
            margin-bottom: 18px;
            page-break-inside: avoid;
        }
        .section-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            border-bottom: 1.5px solid #cbd5e1;
            padding-bottom: 3px;
            margin-bottom: 8px;
        }
        .section-header h2 {
            margin: 0;
            font-size: 12px;
            font-weight: 800;
            color: #0b132b;
            text-transform: uppercase;
        }
        .section-tag {
            font-size: 9.5px;
            color: #64748b;
            font-weight: 600;
        }

        /* Tables */
        .report-table {
            width: 100%;
            border-collapse: collapse;
            font-size: 10px;
            margin-bottom: 10px;
        }
        .report-table th {
            background: #1e293b;
            color: #ffffff;
            font-weight: 700;
            text-align: left;
            padding: 5px 6px;
            font-size: 9.5px;
            text-transform: uppercase;
        }
        .report-table td {
            padding: 5px 6px;
            border-bottom: 1px solid #e2e8f0;
            color: #1e293b;
        }
        .report-table tr:nth-child(even) { background: #f8fafc; }
        .arrow { color: #0284c7; font-weight: bold; margin: 0 3px; }
        .coord-subtext { font-size: 8.5px; color: #64748b; font-family: monospace; }
        .subtext { font-size: 8.5px; color: #64748b; }
        
        .font-mono { font-family: monospace; }
        .font-bold { font-weight: bold; }
        .text-center { text-align: center; }
        .text-right { text-align: right; }
        .text-navy { color: #0284c7; }
        .text-emerald { color: #059669; }
        .text-rose { color: #e11d48; }

        /* Badges */
        .badge {
            display: inline-block;
            padding: 1.5px 5px;
            border-radius: 3px;
            font-size: 8.5px;
            font-weight: 800;
            text-transform: uppercase;
        }
        .badge-safe { background: #d1fae5; color: #065f46; }
        .badge-caution { background: #fef3c7; color: #92400e; }
        .badge-warning { background: #fed7aa; color: #9a3412; }
        .badge-danger { background: #fee2e2; color: #991b1b; }
        .badge-extreme { background: #450a0a; color: #fecaca; }

        /* Callout */
        .recommendation-callout {
            background: #f0fdf4;
            border: 1px solid #bbf7d0;
            border-left: 4px solid #16a34a;
            border-radius: 5px;
            padding: 8px 12px;
            margin-top: 6px;
        }
        .callout-title { font-weight: 800; color: #166534; font-size: 10.5px; margin-bottom: 3px; }
        .callout-desc { font-size: 10px; color: #15803d; margin: 0 0 4px 0; }
        .callout-list { margin: 0; padding-left: 16px; font-size: 9.5px; color: #374151; }

        /* Disclaimer */
        .disclaimer-box {
            font-size: 8.5px;
            color: #64748b;
            border-top: 1px solid #e2e8f0;
            padding-top: 6px;
            margin-top: 12px;
            text-align: justify;
            line-height: 1.35;
        }

        @media print {
            .report-toolbar { display: none; }
            body { padding: 0; }
            .page-break-inside-avoid { page-break-inside: avoid; }
        }
    </style>
</head>
<body>

    <!-- Toolbar -->
    <div class="report-toolbar">
        <div class="print-hint">
            💡 <strong>Petunjuk Cetak:</strong> Anda dapat bebas memilih orientasi <em>Portrait</em> atau <em>Landscape</em> langsung di dialog cetak browser Anda.
        </div>
        <button class="btn-tool" onclick="window.print()">🖨️ Print / Save to PDF</button>
    </div>

    <!-- Header -->
    <header class="report-header">
        <div class="header-title-block">
            <h1>⚓ WEATHERPLANSHIP &bull; PASSAGE WEATHER PLAN</h1>
            <div class="header-subtitle">Commercial Ship Passage Weather Routing & ETA Assessment Report</div>
        </div>
        <div class="header-meta-block">
            <span class="badge-doc">IMO SOLAS CHAPTER V COMPLIANT</span>
            <div><strong>Generated:</strong> ${nowUtc}</div>
            <div><strong>Model Consensus:</strong> ECMWF IFS (High-Res 9km) &bull; Global Wave Model</div>
        </div>
    </header>

    <!-- Voyage Particulars Bar -->
    <div class="particulars-bar">
        <div class="particulars-item"><strong>Voyage:</strong> ${escapeHtml(meta.routeName || 'Voyage Passage Plan')}</div>
        <div class="particulars-item"><strong>Departure:</strong> ${escapeHtml(meta.departurePort || analysis.route.waypoints[0].name)}</div>
        <div class="particulars-item"><strong>Destination:</strong> ${escapeHtml(meta.destinationPort || analysis.route.waypoints[analysis.route.waypoints.length - 1].name)}</div>
        <div class="particulars-item"><strong>Vessel Design Speed:</strong> ${s.designSpeedKnots.toFixed(1)} Knots</div>
    </div>

    <!-- KPI Dashboard Cards -->
    <div class="kpi-grid">
        <div class="kpi-card kpi-navy">
            <div class="kpi-label">Total Passage Distance</div>
            <div class="kpi-value">${s.totalDistanceNm.toFixed(1)} <span style="font-size:11px;">NM</span></div>
            <div class="kpi-subtext">${stats.waypointCount} Waypoints &bull; Course ${stats.initialBearingDeg.toFixed(1)}°</div>
        </div>

        <div class="kpi-card ${s.weatherDelayHours > 3 ? 'kpi-danger' : s.weatherDelayHours > 0 ? 'kpi-warning' : 'kpi-success'}">
            <div class="kpi-label">Dynamic Weather ETA</div>
            <div class="kpi-value" style="font-size:13px;color:${delayColor};">${s.weatherAdjustedEtaUtc}</div>
            <div class="kpi-subtext">Weather Delay: <strong>${delaySign}${s.weatherDelayHours.toFixed(1)} hrs</strong> (${delayPercent.toFixed(1)}%)</div>
        </div>

        <div class="kpi-card kpi-navy">
            <div class="kpi-label">Realized Speed Over Ground</div>
            <div class="kpi-value">${s.avgEstimatedSogKnots.toFixed(2)} <span style="font-size:11px;">kn</span></div>
            <div class="kpi-subtext">Efficiency: <strong>${speedEfficiency}%</strong> &bull; Loss: -${avgSpeedLoss.toFixed(2)} kn</div>
        </div>

        <div class="kpi-card ${s.hazardAssessment.highestRisk === 'SAFE' ? 'kpi-success' : s.hazardAssessment.highestRisk === 'CAUTION' ? 'kpi-warning' : 'kpi-danger'}">
            <div class="kpi-label">Environmental Severity</div>
            <div class="kpi-value" style="font-size:14px;">
                <span class="badge ${riskBadgeClass}">${s.hazardAssessment.highestRisk || 'SAFE'}</span>
            </div>
            <div class="kpi-subtext">Max Wave: <strong>${s.maxWaveHeightM.toFixed(1)}m</strong> &bull; Wind: <strong>${s.maxWindSpeedKnots.toFixed(1)} kn</strong></div>
        </div>
    </div>

    <!-- 1. Real Interactive Embedded Leaflet Map -->
    <div class="report-section">
        <div class="section-header">
            <h2>🗺️ GEOGRAPHIC NAUTICAL PASSAGE MAP</h2>
            <span class="section-tag">${analysis.route.waypoints.length} Waypoints Plotted</span>
        </div>
        <div class="real-map-box">
            <div id="report-real-map"></div>
        </div>
    </div>

    <!-- 2. Realized SOG Speed Profile Map (Visualized against Design Speed) -->
    <div class="report-section">
        <div class="section-header">
            <h2>🚢 REALIZED VESSEL SPEED OVER GROUND (SOG) TRACK MAP</h2>
            <span class="section-tag">Acuan Standar: Vessel Design Speed (${s.designSpeedKnots.toFixed(1)} kn)</span>
        </div>
        ${speedTrackMapSvg}
    </div>

    <!-- 3. Significant Wave Spectrum Profile -->
    ${waveProfileSvg}

    <!-- 4. Passage Optimization / Comparison (if applicable) -->
    ${comparisonHtml}

    <!-- 5. Leg-by-Leg Passage Log Table -->
    <div class="report-section">
        <div class="section-header">
            <h2>📋 VOYAGE PASSAGE WEATHER & HYDRODYNAMIC SPECTRUM LOG</h2>
            <span class="section-tag">${analysis.legs.length} Navigation Leg(s)</span>
        </div>

        <table class="report-table">
            <thead>
                <tr>
                    <th style="width:25px;">#</th>
                    <th>Navigation Leg (From → To)</th>
                    <th style="text-align:right;">Dist</th>
                    <th style="text-align:center;">Course</th>
                    <th style="text-align:right;">Wind (Kn/Dir)</th>
                    <th style="text-align:right;">Waves (Hs)</th>
                    <th style="text-align:right;">Current</th>
                    <th style="text-align:right;">Realized SOG</th>
                    <th style="text-align:center;">Duration</th>
                    <th>Arrival (UTC)</th>
                    <th style="text-align:center;">Risk</th>
                </tr>
            </thead>
            <tbody>
                ${legRows}
            </tbody>
        </table>
    </div>

    <!-- Disclaimer -->
    <div class="disclaimer-box">
        <strong>MARITIME SAFETY & REGULATORY DISCLAIMER:</strong> This passage weather evaluation and speed performance model was generated by <em>WeatherPlanShip</em> (@c.wijaya.t, GitHub: @rcwpt) for commercial navigational guidance only. All numerical weather predictions (ECMWF IFS, GFS, ICON) are subject to atmospheric variance. This document is intended to assist in passage planning compliance under IMO Resolution A.893(21) and SOLAS Chapter V Regulation 34, but does not supersede certified Electronic Chart Display and Information Systems (ECDIS), official Notices to Mariners, NAVAREA meteorological warnings, or the Master's overriding authority and professional nautical judgment.
    </div>

    <!-- Real Leaflet Map Render Script -->
    <script>
        document.addEventListener('DOMContentLoaded', function() {
            try {
                const waypoints = ${routeCoordsJson};
                if (!waypoints || waypoints.length === 0) return;

                const mapEl = document.getElementById('report-real-map');
                if (!mapEl) return;

                const latLngs = waypoints.map(w => [w.lat, w.lon]);
                const map = L.map('report-real-map', {
                    zoomControl: true,
                    attributionControl: false
                });

                // Carto Dark Matter / Mapcn Tile Layer
                L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
                    subdomains: 'abcd',
                    maxZoom: 18
                }).addTo(map);

                // Outer Casing
                L.polyline(latLngs, {
                    color: '#060a17',
                    weight: 7,
                    opacity: 0.9
                }).addTo(map);

                // Cyan Core Polyline
                const polyline = L.polyline(latLngs, {
                    color: '#00d2d3',
                    weight: 3.5,
                    opacity: 1.0
                }).addTo(map);

                // Waypoints markers
                waypoints.forEach((wp, idx) => {
                    const isStart = idx === 0;
                    const isDest = idx === waypoints.length - 1;
                    const color = isStart ? '#10b981' : isDest ? '#ef4444' : '#00d2d3';
                    const label = isStart ? 'S' : isDest ? 'D' : wp.index;

                    const iconHtml = '<div style="background:' + color + ';color:#0b132b;font-weight:800;font-size:10px;width:20px;height:20px;border-radius:50%;display:flex;align-items:center;justify-content:center;border:2px solid #ffffff;box-shadow:0 2px 6px rgba(0,0,0,0.8);">' + label + '</div>';
                    const icon = L.divIcon({ html: iconHtml, className: 'report-wp-icon', iconSize: [20, 20], iconAnchor: [10, 10] });

                    L.marker([wp.lat, wp.lon], { icon }).addTo(map).bindPopup('<b>' + wp.name + '</b><br>Lat: ' + wp.lat.toFixed(3) + '°, Lon: ' + wp.lon.toFixed(3) + '°');
                });

                map.fitBounds(polyline.getBounds(), { padding: [40, 40] });
            } catch(e) {
                console.error('Report map error:', e);
            }
        });
    </script>
</body>
</html>`;
}
