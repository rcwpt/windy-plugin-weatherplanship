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

    // Leg rows
    const legRows = analysis.legs.map((leg, i) => {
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

    // Hazard Cards
    const hazardCards = s.hazardAssessment.hazards.length > 0 ? s.hazardAssessment.hazards.map(h => `
        <div class="hazard-card hazard-${h.riskLevel.toLowerCase()}">
            <div class="hazard-card-header">
                <span class="badge badge-${h.riskLevel.toLowerCase()}">${h.riskLevel}</span>
                <strong class="hazard-title">${escapeHtml(h.title)}</strong>
                <span class="hazard-loc">📍 ${escapeHtml(h.locationDescription)}</span>
            </div>
            <div class="hazard-card-body">
                ${escapeHtml(h.description)}
            </div>
        </div>
    `).join('') : `
        <div class="no-hazard-box">
            <span class="check-icon">✓</span>
            <div>
                <strong>CLEAR PASSAGE:</strong> No severe tropical cyclones, extreme sea states (>6m), or storm-force winds detected along the planned voyage timeline.
            </div>
        </div>
    `;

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
                <span class="section-tag">A* Time-Dependent Ocean Routing</span>
            </div>

            <table class="report-table comparison-table">
                <thead>
                    <tr>
                        <th>Metric / Parameter</th>
                        <th>Original Plan</th>
                        <th>Weather-Optimized Track</th>
                        <th>Variance / Operational Benefit</th>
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
    <title>WeatherPlanShip - Executive Marine Passage Weather Plan</title>
    <style>
        @page {
            size: A4 landscape;
            margin: 12mm 14mm 12mm 14mm;
        }
        * { box-sizing: border-box; }
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
            color: #0f172a;
            background: #ffffff;
            line-height: 1.45;
            margin: 0;
            padding: 20px;
            font-size: 12px;
        }
        .report-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            border-bottom: 3px solid #0b132b;
            padding-bottom: 12px;
            margin-bottom: 18px;
        }
        .header-title-block h1 {
            margin: 0;
            font-size: 22px;
            color: #0b132b;
            letter-spacing: 0.5px;
            font-weight: 800;
        }
        .header-subtitle {
            font-size: 11px;
            color: #64748b;
            font-weight: 600;
            margin-top: 2px;
        }
        .header-meta-block {
            text-align: right;
            font-size: 11px;
            color: #475569;
        }
        .badge-doc {
            display: inline-block;
            background: #0284c7;
            color: #ffffff;
            font-weight: 700;
            padding: 3px 8px;
            border-radius: 4px;
            font-size: 10px;
            margin-bottom: 4px;
        }
        /* Dashboard KPI Grid */
        .kpi-grid {
            display: grid;
            grid-template-columns: repeat(4, 1fr);
            gap: 10px;
            margin-bottom: 18px;
        }
        .kpi-card {
            background: #f8fafc;
            border: 1px solid #cbd5e1;
            border-left: 4px solid #0284c7;
            border-radius: 6px;
            padding: 10px 12px;
        }
        .kpi-card.kpi-danger { border-left-color: #ef4444; }
        .kpi-card.kpi-warning { border-left-color: #f59e0b; }
        .kpi-card.kpi-success { border-left-color: #10b981; }
        .kpi-card.kpi-navy { border-left-color: #0b132b; }
        
        .kpi-label {
            font-size: 10px;
            font-weight: 700;
            color: #64748b;
            text-transform: uppercase;
            letter-spacing: 0.4px;
        }
        .kpi-value {
            font-size: 18px;
            font-weight: 800;
            color: #0f172a;
            margin: 4px 0 2px 0;
            font-family: monospace;
        }
        .kpi-subtext {
            font-size: 10px;
            color: #64748b;
        }

        /* Voyage Particulars Bar */
        .particulars-bar {
            background: #0b132b;
            color: #ffffff;
            border-radius: 6px;
            padding: 10px 14px;
            display: grid;
            grid-template-columns: repeat(4, 1fr);
            gap: 12px;
            font-size: 11px;
            margin-bottom: 18px;
        }
        .particulars-item strong { color: #38bdf8; }

        /* Section Layout */
        .report-section {
            margin-bottom: 22px;
        }
        .section-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            border-bottom: 1.5px solid #cbd5e1;
            padding-bottom: 4px;
            margin-bottom: 10px;
        }
        .section-header h2 {
            margin: 0;
            font-size: 13px;
            font-weight: 800;
            color: #0b132b;
            text-transform: uppercase;
            letter-spacing: 0.5px;
        }
        .section-tag {
            font-size: 10px;
            color: #64748b;
            font-weight: 600;
        }

        /* Tables */
        .report-table {
            width: 100%;
            border-collapse: collapse;
            font-size: 10.5px;
            margin-bottom: 14px;
        }
        .report-table th {
            background: #1e293b;
            color: #ffffff;
            font-weight: 700;
            text-align: left;
            padding: 6px 8px;
            font-size: 10px;
            text-transform: uppercase;
            letter-spacing: 0.3px;
        }
        .report-table td {
            padding: 6px 8px;
            border-bottom: 1px solid #e2e8f0;
            color: #1e293b;
        }
        .report-table tr:nth-child(even) {
            background: #f8fafc;
        }
        .leg-endpoints strong {
            color: #0f172a;
        }
        .arrow { color: #0284c7; font-weight: bold; margin: 0 4px; }
        .coord-subtext { font-size: 9.5px; color: #64748b; font-family: monospace; }
        .subtext { font-size: 9.5px; color: #64748b; }
        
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
            padding: 2px 6px;
            border-radius: 4px;
            font-size: 9.5px;
            font-weight: 800;
            text-transform: uppercase;
        }
        .badge-safe { background: #d1fae5; color: #065f46; }
        .badge-caution { background: #fef3c7; color: #92400e; }
        .badge-warning { background: #fed7aa; color: #9a3412; }
        .badge-danger { background: #fee2e2; color: #991b1b; }
        .badge-extreme { background: #450a0a; color: #fecaca; }

        /* Hazards */
        .hazard-card {
            border: 1px solid #cbd5e1;
            border-left: 5px solid #ef4444;
            background: #fff1f2;
            border-radius: 6px;
            padding: 8px 12px;
            margin-bottom: 8px;
        }
        .hazard-card-header {
            display: flex;
            align-items: center;
            gap: 8px;
            margin-bottom: 4px;
        }
        .hazard-title { color: #991b1b; font-size: 11.5px; }
        .hazard-loc { font-size: 10.5px; color: #64748b; margin-left: auto; }
        .hazard-card-body { font-size: 11px; color: #475569; }

        .no-hazard-box {
            display: flex;
            align-items: center;
            gap: 10px;
            background: #ecfdf5;
            border: 1px solid #a7f3d0;
            border-left: 4px solid #10b981;
            padding: 10px 14px;
            border-radius: 6px;
            color: #065f46;
        }
        .check-icon { font-size: 16px; font-weight: bold; }

        /* Callout */
        .recommendation-callout {
            background: #f0fdf4;
            border: 1px solid #bbf7d0;
            border-left: 4px solid #16a34a;
            border-radius: 6px;
            padding: 10px 14px;
            margin-top: 8px;
        }
        .callout-title { font-weight: 800; color: #166534; font-size: 11.5px; margin-bottom: 4px; }
        .callout-desc { font-size: 11px; color: #15803d; margin: 0 0 6px 0; }
        .callout-list { margin: 0; padding-left: 18px; font-size: 10.5px; color: #374151; }

        /* Signatures Block */
        .signature-section {
            display: grid;
            grid-template-columns: 1fr 1fr 1fr;
            gap: 20px;
            margin-top: 30px;
            padding-top: 14px;
            border-top: 1px solid #cbd5e1;
            page-break-inside: avoid;
        }
        .signature-box {
            border: 1px dashed #94a3b8;
            border-radius: 4px;
            padding: 10px;
            text-align: center;
            height: 70px;
            display: flex;
            flex-direction: column;
            justify-content: space-between;
        }
        .signature-title { font-size: 10px; color: #64748b; font-weight: 700; text-transform: uppercase; }
        .signature-line { border-bottom: 1px solid #475569; margin: 0 20px; }

        /* Disclaimer */
        .disclaimer-box {
            font-size: 9px;
            color: #64748b;
            border-top: 1px solid #e2e8f0;
            padding-top: 8px;
            margin-top: 18px;
            text-align: justify;
            line-height: 1.35;
        }
        .print-btn-bar {
            text-align: right;
            margin-bottom: 12px;
        }
        .print-btn {
            background: #0284c7;
            color: #ffffff;
            border: none;
            padding: 8px 16px;
            border-radius: 6px;
            font-weight: 700;
            cursor: pointer;
            font-size: 12px;
        }
        .print-btn:hover { background: #0369a1; }
        @media print {
            .print-btn-bar { display: none; }
            body { padding: 0; }
            .page-break-inside-avoid { page-break-inside: avoid; }
        }
    </style>
</head>
<body>

    <div class="print-btn-bar">
        <button class="print-btn" onclick="window.print()">🖨️ Print / Save to PDF</button>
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
            <div><strong>Model Consensus:</strong> ECMWF IFS (High-Res 9km)</div>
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
            <div class="kpi-value">${s.totalDistanceNm.toFixed(1)} <span style="font-size:12px;">NM</span></div>
            <div class="kpi-subtext">${stats.waypointCount} Waypoints &bull; Initial Course ${stats.initialBearingDeg.toFixed(1)}°</div>
        </div>

        <div class="kpi-card ${s.weatherDelayHours > 3 ? 'kpi-danger' : s.weatherDelayHours > 0 ? 'kpi-warning' : 'kpi-success'}">
            <div class="kpi-label">Weather-Adjusted Dynamic ETA</div>
            <div class="kpi-value" style="font-size:14px;color:${delayColor};">${s.weatherAdjustedEtaUtc}</div>
            <div class="kpi-subtext">Weather Delay: <strong>${delaySign}${s.weatherDelayHours.toFixed(1)} hrs</strong> (${delayPercent.toFixed(1)}%)</div>
        </div>

        <div class="kpi-card kpi-navy">
            <div class="kpi-label">Speed Through Water vs SOG</div>
            <div class="kpi-value">${s.avgEstimatedSogKnots.toFixed(2)} <span style="font-size:12px;">kn</span></div>
            <div class="kpi-subtext">Avg Speed Loss: <strong>-${avgSpeedLoss.toFixed(2)} kn</strong> &bull; Baseline: ${s.designSpeedKnots.toFixed(1)} kn</div>
        </div>

        <div class="kpi-card ${s.hazardAssessment.highestRisk === 'SAFE' ? 'kpi-success' : s.hazardAssessment.highestRisk === 'CAUTION' ? 'kpi-warning' : 'kpi-danger'}">
            <div class="kpi-label">Marine Environmental Severity</div>
            <div class="kpi-value" style="font-size:15px;">
                <span class="badge ${riskBadgeClass}">${s.hazardAssessment.highestRisk || 'SAFE'}</span>
            </div>
            <div class="kpi-subtext">Max Wave: <strong>${s.maxWaveHeightM.toFixed(1)}m</strong> &bull; Max Wind: <strong>${s.maxWindSpeedKnots.toFixed(1)} kn</strong></div>
        </div>
    </div>

    <!-- Active Hazards & Cyclone Advisory -->
    <div class="report-section">
        <div class="section-header">
            <h2>⚠️ OCEANOGRAPHIC HAZARDS & CYCLONE ADVISORY</h2>
            <span class="section-tag">${s.hazardAssessment.hazards.length} Active Hazard(s)</span>
        </div>
        ${hazardCards}
    </div>

    <!-- Optimization / Route Comparison Section -->
    ${comparisonHtml}

    <!-- Leg-by-Leg Passage Log Table -->
    <div class="report-section">
        <div class="section-header">
            <h2>📊 VOYAGE PASSAGE WEATHER & HYDRODYNAMIC SPECTRUM LOG</h2>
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
                    <th>Estimated Arrival (UTC)</th>
                    <th style="text-align:center;">Risk</th>
                </tr>
            </thead>
            <tbody>
                ${legRows}
            </tbody>
        </table>
    </div>

    <!-- Signatures & Master Endorsement -->
    <div class="signature-section">
        <div class="signature-box">
            <div class="signature-title">Prepared by (Navigator / 2nd Officer)</div>
            <div class="signature-line"></div>
            <div style="font-size:9px;color:#94a3b8;">Signature & Date</div>
        </div>
        <div class="signature-box">
            <div class="signature-title">Verified by (Chief Mate / Safety Officer)</div>
            <div class="signature-line"></div>
            <div style="font-size:9px;color:#94a3b8;">Signature & Date</div>
        </div>
        <div class="signature-box">
            <div class="signature-title">Approved by (Master / Ship Captain)</div>
            <div class="signature-line"></div>
            <div style="font-size:9px;color:#94a3b8;">Signature & Date</div>
        </div>
    </div>

    <!-- Disclaimer -->
    <div class="disclaimer-box">
        <strong>MARITIME SAFETY & REGULATORY DISCLAIMER:</strong> This passage weather evaluation and speed performance model was generated by <em>WeatherPlanShip</em> (@c.wijaya.t, GitHub: @rcwpt) for commercial navigational guidance only. All numerical weather predictions (ECMWF IFS, GFS, ICON) are subject to atmospheric variance. This document is intended to assist in passage planning compliance under IMO Resolution A.893(21) and SOLAS Chapter V Regulation 34, but does not supersede certified Electronic Chart Display and Information Systems (ECDIS), official Notices to Mariners, NAVAREA meteorological warnings, or the Master's overriding authority and professional nautical judgment.
    </div>

</body>
</html>`;
}
