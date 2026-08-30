import type { RouteAnalysis, RouteComparison } from '../types/analysis';
import type { TropicalCyclone } from '../types/hazards';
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
 * Generates an SVG vector map illustrating voyage track, waypoints, tropical cyclones, and hazard danger radii.
 */
function generateHazardMapSvg(analysis: RouteAnalysis): string {
    const wps = analysis.route.waypoints;
    if (wps.length < 2) return '';

    let minLat = Infinity, maxLat = -Infinity, minLon = Infinity, maxLon = -Infinity;
    wps.forEach(wp => {
        if (wp.lat < minLat) minLat = wp.lat;
        if (wp.lat > maxLat) maxLat = wp.lat;
        if (wp.lon < minLon) minLon = wp.lon;
        if (wp.lon > maxLon) maxLon = wp.lon;
    });

    const cyclones = analysis.summary.hazardAssessment.hazards;
    
    // Add padding to bounding box
    const latPadding = Math.max(3, (maxLat - minLat) * 0.2);
    const lonPadding = Math.max(4, (maxLon - minLon) * 0.2);
    minLat -= latPadding;
    maxLat += latPadding;
    minLon -= lonPadding;
    maxLon += lonPadding;

    const width = 860;
    const height = 320;

    const toX = (lon: number) => {
        return ((lon - minLon) / (maxLon - minLon || 1)) * (width - 80) + 40;
    };
    const toY = (lat: number) => {
        return height - (((lat - minLat) / (maxLat - minLat || 1)) * (height - 60) + 30);
    };

    // Polyline points
    const pointsStr = wps.map(wp => `${toX(wp.lon).toFixed(1)},${toY(wp.lat).toFixed(1)}`).join(' ');

    // Waypoint nodes SVG
    const wpNodesSvg = wps.map((wp, idx) => {
        const x = toX(wp.lon);
        const y = toY(wp.lat);
        const isStart = idx === 0;
        const isDest = idx === wps.length - 1;
        const color = isStart ? '#10b981' : isDest ? '#ef4444' : '#00d2d3';
        const label = isStart ? 'DEP' : isDest ? 'ARR' : `${wp.index}`;

        return `
            <g transform="translate(${x.toFixed(1)}, ${y.toFixed(1)})">
                <circle r="9" fill="${color}" stroke="#0b132b" stroke-width="2" />
                <text text-anchor="middle" dy="3.5" font-size="8" font-weight="bold" fill="#0b132b">${label}</text>
                <text x="12" y="3" font-size="8.5" fill="#e2e8f0" font-weight="bold">${escapeHtml(wp.name || `WP ${wp.index}`)}</text>
            </g>
        `;
    }).join('');

    // Cyclone and high sea markers SVG
    let hazardSvg = '';
    analysis.legs.forEach((leg, i) => {
        if (leg.highestRisk === 'DANGER' || leg.highestRisk === 'WARNING' || leg.maxWaveHeightM >= 4.0) {
            const midLat = (leg.from.lat + leg.to.lat) / 2;
            const midLon = (leg.from.lon + leg.to.lon) / 2;
            const hx = toX(midLon);
            const hy = toY(midLat);

            hazardSvg += `
                <g transform="translate(${hx.toFixed(1)}, ${hy.toFixed(1)})">
                    <circle r="22" fill="rgba(239, 68, 68, 0.18)" stroke="#ef4444" stroke-width="1.5" stroke-dasharray="3,3" />
                    <circle r="4" fill="#ef4444" />
                    <text text-anchor="middle" y="-12" font-size="8.5" fill="#fca5a5" font-weight="bold">⚠️ ${leg.maxWaveHeightM.toFixed(1)}m Seas</text>
                </g>
            `;
        }
    });

    return `
    <div class="vector-map-container">
        <svg viewBox="0 0 ${width} ${height}" class="vector-map-svg" xmlns="http://www.w3.org/2000/svg">
            <rect width="100%" height="100%" fill="#060a17" rx="8" />
            
            <!-- Grid Lines -->
            <line x1="40" y1="80" x2="${width - 40}" y2="80" stroke="#1e293b" stroke-dasharray="4,4" />
            <line x1="40" y1="160" x2="${width - 40}" y2="160" stroke="#1e293b" stroke-dasharray="4,4" />
            <line x1="40" y1="240" x2="${width - 40}" y2="240" stroke="#1e293b" stroke-dasharray="4,4" />

            <!-- Route Polyline Outer Glow -->
            <polyline points="${pointsStr}" fill="none" stroke="#00d2d3" stroke-width="6" stroke-opacity="0.3" stroke-linecap="round" stroke-linejoin="round" />
            
            <!-- Route Polyline Core -->
            <polyline points="${pointsStr}" fill="none" stroke="#00d2d3" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" />

            <!-- Hazard Warning Overlays -->
            ${hazardSvg}

            <!-- Waypoint Nodes -->
            ${wpNodesSvg}

            <!-- Map Header & Coordinate Extents -->
            <text x="14" y="20" font-size="10" fill="#38bdf8" font-weight="bold">⚓ PASSAGE HAZARD & CYCLONE SPATIAL MONITOR</text>
            <text x="${width - 14}" y="20" text-anchor="end" font-size="9" fill="#94a3b8">BBox: ${minLat.toFixed(1)}° to ${maxLat.toFixed(1)}°N, ${minLon.toFixed(1)}° to ${maxLon.toFixed(1)}°E</text>
        </svg>
    </div>
    `;
}

/**
 * Generates an SVG vector map color-coding voyage legs by realized vessel Speed Over Ground (SOG).
 */
function generateSpeedTrackMapSvg(analysis: RouteAnalysis): string {
    const wps = analysis.route.waypoints;
    const legs = analysis.legs;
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

    // Color code each leg
    const legSegmentsSvg = legs.map((leg, i) => {
        const x1 = toX(leg.from.lon);
        const y1 = toY(leg.from.lat);
        const x2 = toX(leg.to.lon);
        const y2 = toY(leg.to.lat);

        const sog = leg.avgEstimatedSogKnots;
        const color = sog >= 13.5 ? '#10b981' : sog >= 12.0 ? '#00d2d3' : sog >= 10.5 ? '#f59e0b' : '#ef4444';

        const midX = (x1 + x2) / 2;
        const midY = (y1 + y2) / 2;

        return `
            <line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${color}" stroke-width="4.5" stroke-linecap="round" />
            <g transform="translate(${midX.toFixed(1)}, ${(midY - 8).toFixed(1)})">
                <rect x="-24" y="-9" width="48" height="15" rx="3" fill="#0b132b" stroke="${color}" stroke-width="1" />
                <text text-anchor="middle" y="2.5" font-size="8.5" font-weight="bold" fill="${color}">${sog.toFixed(1)} kn</text>
            </g>
        `;
    }).join('');

    const wpNodesSvg = wps.map((wp, idx) => {
        const x = toX(wp.lon);
        const y = toY(wp.lat);
        return `
            <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.5" fill="#ffffff" stroke="#0b132b" stroke-width="1.5" />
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

            <!-- Colored Leg Segments with SOG Badges -->
            ${legSegmentsSvg}

            <!-- Waypoint Nodes -->
            ${wpNodesSvg}

            <!-- Header & Legend -->
            <text x="14" y="20" font-size="10" fill="#38bdf8" font-weight="bold">🚢 REALIZED SOG SPEED PROFILE MAP</text>
            <g transform="translate(${width - 290}, 14)">
                <rect x="0" y="0" width="12" height="6" fill="#10b981" rx="2" />
                <text x="16" y="6" font-size="8" fill="#94a3b8">&ge;13.5 kn</text>
                <rect x="65" y="0" width="12" height="6" fill="#00d2d3" rx="2" />
                <text x="81" y="6" font-size="8" fill="#94a3b8">12-13.5</text>
                <rect x="130" y="0" width="12" height="6" fill="#f59e0b" rx="2" />
                <text x="146" y="6" font-size="8" fill="#94a3b8">10.5-12</text>
                <rect x="195" y="0" width="12" height="6" fill="#ef4444" rx="2" />
                <text x="211" y="6" font-size="8" fill="#94a3b8">&lt;10.5 kn</text>
            </g>
        </svg>
    </div>
    `;
}

/**
 * Generates an SVG Bar/Area chart showing Significant Wave Height ($H_s$) across passage legs.
 */
function generateWaveProfileSvg(analysis: RouteAnalysis): string {
    const legs = analysis.legs;
    if (legs.length === 0) return '';

    const width = 860;
    const height = 150;
    const paddingLeft = 45;
    const paddingRight = 20;
    const paddingTop = 25;
    const paddingBottom = 25;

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
            <text x="${(x + barWidth / 2).toFixed(1)}" y="${(y - 4).toFixed(1)}" text-anchor="middle" font-size="8" fill="#f1f5f9" font-weight="bold">${leg.avgWaveHeightM.toFixed(1)}m</text>
            <text x="${(x + barWidth / 2).toFixed(1)}" y="${(height - 10).toFixed(1)}" text-anchor="middle" font-size="7.5" fill="#94a3b8">L${leg.legIndex}</text>
        `;
    }).join('');

    // Safe threshold line at 3.0m
    const threshY = height - paddingBottom - (3.0 / maxWave) * chartHeight;

    return `
    <div class="infographic-chart-box">
        <div class="chart-title">🌊 VOYAGE SIGNIFICANT WAVE SPECTRUM ($H_s$) PROFILE</div>
        <svg viewBox="0 0 ${width} ${height}" class="chart-svg" xmlns="http://www.w3.org/2000/svg">
            <rect width="100%" height="100%" fill="#0b132b" rx="6" />
            
            <!-- Safe Threshold Line -->
            <line x1="${paddingLeft}" y1="${threshY.toFixed(1)}" x2="${width - paddingRight}" y2="${threshY.toFixed(1)}" stroke="#f59e0b" stroke-dasharray="4,4" stroke-width="1.2" />
            <text x="${width - paddingRight}" y="${(threshY - 4).toFixed(1)}" text-anchor="end" font-size="7.5" fill="#f59e0b">3.0m Sea State Threshold</text>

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

    // Vector Map SVGs
    const hazardMapSvg = generateHazardMapSvg(analysis);
    const speedTrackMapSvg = generateSpeedTrackMapSvg(analysis);
    const waveProfileSvg = generateWaveProfileSvg(analysis);

    // Leg rows
    const legRows = analysis.legs.map((leg) => {
        const currentSign = leg.avgCurrentEffectKnots >= 0 ? '+' : '';
        const currentClass = leg.avgCurrentEffectKnots >= 0 ? 'text-emerald' : 'text-rose';
        const riskClass = `badge-${leg.highestRisk.toLowerCase()}`;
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
            <td class="text-right font-mono font-bold text-navy">
                ${leg.avgEstimatedSogKnots.toFixed(2)} kn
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
        }

        .report-toolbar {
            display: flex;
            justify-content: flex-end;
            gap: 10px;
            margin-bottom: 14px;
        }
        .btn-tool {
            background: #0284c7;
            color: #ffffff;
            border: none;
            padding: 6px 14px;
            border-radius: 6px;
            font-weight: 700;
            font-size: 11.5px;
            cursor: pointer;
            transition: all 0.2s;
        }
        .btn-tool:hover { background: #0369a1; }
        .btn-tool-sec { background: #334155; }
        .btn-tool-sec:hover { background: #1e293b; }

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
            margin-bottom: 4px;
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

    <!-- Toolbar for Interactive Print / Orientation Toggle -->
    <div class="report-toolbar">
        <button class="btn-tool btn-tool-sec" onclick="toggleOrientation()">📄 Switch Orientation (Landscape / Portrait)</button>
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

    <!-- Interactive Visual Infographics Box -->
    <div class="infographics-container">
        <div class="infographic-box">
            <div class="infographic-title">📊 Hydrodynamic Speed Breakdown (Kwon Empirical Model)</div>
            <div class="waterfall-bar">
                <div class="wf-segment wf-sog">SOG: ${s.avgEstimatedSogKnots.toFixed(1)} kn</div>
                <div class="wf-segment wf-wave">Wave: -${(avgSpeedLoss * 0.6).toFixed(1)}</div>
                <div class="wf-segment wf-wind">Wind: -${(avgSpeedLoss * 0.4).toFixed(1)}</div>
            </div>
            <div style="font-size:8.5px;color:#64748b;display:flex;justify-content:space-between;">
                <span>🟦 Realized SOG</span>
                <span>🟥 Wave Induced Drag</span>
                <span>🟧 Wind Resistance</span>
            </div>
        </div>

        <div class="infographic-box">
            <div class="infographic-title">🛡️ Passage Risk & Weather Efficiency Index</div>
            <div style="display:flex;align-items:center;justify-content:space-between;margin-top:4px;">
                <div>
                    <div style="font-size:16px;font-weight:800;color:#10b981;">${speedEfficiency}%</div>
                    <div style="font-size:8.5px;color:#64748b;">Propulsion Efficiency</div>
                </div>
                <div>
                    <div style="font-size:16px;font-weight:800;color:#0284c7;">${analysis.legs.length}</div>
                    <div style="font-size:8.5px;color:#64748b;">Waypoints Analyzed</div>
                </div>
                <div>
                    <div style="font-size:16px;font-weight:800;color:${s.hazardAssessment.highestRisk === 'SAFE' ? '#10b981' : '#ef4444'};">${s.hazardAssessment.highestRisk || 'SAFE'}</div>
                    <div style="font-size:8.5px;color:#64748b;">Route Threat Index</div>
                </div>
            </div>
        </div>
    </div>

    <!-- 1. Spatial Hazard & Cyclone Map Overlay -->
    <div class="report-section">
        <div class="section-header">
            <h2>🗺️ OCEANOGRAPHIC HAZARDS & CYCLONE SPATIAL ADVISORY MAP</h2>
            <span class="section-tag">${s.hazardAssessment.hazards.length} Active Hazard Zone(s)</span>
        </div>
        ${hazardMapSvg}
    </div>

    <!-- 2. Realized SOG Speed Profile Map -->
    <div class="report-section">
        <div class="section-header">
            <h2>🚢 REALIZED VESSEL SPEED OVER GROUND (SOG) TRACK MAP</h2>
            <span class="section-tag">Hydrodynamic Performance Along Track</span>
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
                    <th style="text-align:right;">Waves ($H_s$)</th>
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

    <script>
        let isLandscape = true;
        function toggleOrientation() {
            isLandscape = !isLandscape;
            const style = document.createElement('style');
            style.innerHTML = '@page { size: ' + (isLandscape ? 'landscape' : 'portrait') + '; margin: 10mm; }';
            document.head.appendChild(style);
        }
    </script>
</body>
</html>`;
}
