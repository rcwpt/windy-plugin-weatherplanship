<script lang="ts">
    import type { RouteAnalysis } from '../../types/analysis';
    import { RISK_LEVEL_CONFIG } from '../../hazards/riskScoring';

    export let analysis: RouteAnalysis | null = null;
    let selectedLegIndex: number = 0;
</script>

<div class="tab-content">
    {#if !analysis}
        <div class="empty-state">
            <div class="empty-icon">🌊</div>
            <div class="empty-title">No Weather Analysis Available</div>
            <div class="empty-desc">Import a route in the <strong>PLAN</strong> tab and click "ANALYZE ROUTE WEATHER & ETA" to evaluate environmental conditions along the passage.</div>
        </div>
    {:else}
        <div class="summary-cards">
            <div class="card">
                <div class="label">Max Significant Wave</div>
                <div class="val text-amber">{analysis.summary.maxWaveHeightM.toFixed(1)} m</div>
                <div class="sub">Open ocean peak</div>
            </div>
            <div class="card">
                <div class="label">Max True Wind</div>
                <div class="val text-cyan">{analysis.summary.maxWindSpeedKnots.toFixed(1)} kn</div>
                <div class="sub">Gale / synoptic peak</div>
            </div>
            <div class="card">
                <div class="label">Max Ocean Current</div>
                <div class="val text-emerald">{analysis.summary.maxCurrentSpeedKnots.toFixed(1)} kn</div>
                <div class="sub">Along track vector</div>
            </div>
            <div class="card">
                <div class="label">Forecast Model</div>
                <div class="val">{analysis.summary.forecastModelUsed}</div>
                <div class="sub">Confidence: HIGH</div>
            </div>
        </div>

        <div class="section-card">
            <div class="card-title">💨 ENVIRONMENTAL PROFILE BY LEG</div>
            <p class="card-desc">Click on any route leg below to inspect detailed wave spectra, wind classification, and current assistance.</p>
            
            <div class="legs-table-wrapper">
                <table>
                    <thead>
                        <tr>
                            <th>Leg</th>
                            <th>Segment</th>
                            <th>Course</th>
                            <th>Wind Speed</th>
                            <th>Waves (Hs)</th>
                            <th>Current</th>
                            <th>Risk</th>
                        </tr>
                    </thead>
                    <tbody>
                        {#each analysis.legs as leg, i}
                            <tr class:selected={selectedLegIndex === i} on:click={() => selectedLegIndex = i}>
                                <td><strong>{leg.legIndex}</strong></td>
                                <td>{leg.from.name} → {leg.to.name}</td>
                                <td>{leg.bearingDeg.toFixed(0)}°</td>
                                <td>{leg.avgWindSpeedKnots.toFixed(1)} kn / {leg.dominantWindDirDeg.toFixed(0)}°</td>
                                <td><span class="wave-tag">{leg.avgWaveHeightM.toFixed(1)}m</span></td>
                                <td><span class={leg.avgCurrentEffectKnots >= 0 ? 'text-emerald' : 'text-amber'}>{leg.avgCurrentEffectKnots >= 0 ? '+' : ''}{leg.avgCurrentEffectKnots.toFixed(1)} kn</span></td>
                                <td>
                                    <span class="risk-badge" style="background:{RISK_LEVEL_CONFIG[leg.highestRisk].hexColor}22; color:{RISK_LEVEL_CONFIG[leg.highestRisk].hexColor}; border:1px solid {RISK_LEVEL_CONFIG[leg.highestRisk].hexColor};">
                                        {leg.highestRisk}
                                    </span>
                                </td>
                            </tr>
                        {/each}
                    </tbody>
                </table>
            </div>
        </div>

        {#if analysis.legs[selectedLegIndex]}
            {@const leg = analysis.legs[selectedLegIndex]}
            <div class="section-card leg-detail-card">
                <div class="detail-header">
                    <div class="detail-title">📍 LEG {leg.legIndex}: {leg.from.name} → {leg.to.name}</div>
                    <div class="detail-meta">Distance: {leg.distanceNm.toFixed(1)} NM | Course: {leg.bearingDeg.toFixed(1)}°</div>
                </div>

                <div class="weather-breakdown-grid">
                    <div class="breakdown-box">
                        <div class="b-title">💨 Wind System</div>
                        <div class="b-row"><span>Average Wind:</span> <strong>{leg.avgWindSpeedKnots.toFixed(1)} kn</strong></div>
                        <div class="b-row"><span>Peak Gust/Wind:</span> <strong>{leg.maxWindSpeedKnots.toFixed(1)} kn</strong></div>
                        <div class="b-row"><span>Direction (FROM):</span> <strong>{leg.dominantWindDirDeg.toFixed(0)}°</strong></div>
                        <div class="b-row"><span>Estimated Loss:</span> <strong class="text-amber">-{leg.avgWindPenaltyKnots.toFixed(2)} kn</strong></div>
                    </div>

                    <div class="breakdown-box">
                        <div class="b-title">🌊 Sea State & Swell</div>
                        <div class="b-row"><span>Significant Wave:</span> <strong>{leg.avgWaveHeightM.toFixed(2)} m</strong></div>
                        <div class="b-row"><span>Peak Wave:</span> <strong>{leg.maxWaveHeightM.toFixed(2)} m</strong></div>
                        <div class="b-row"><span>Primary Swell:</span> <strong>{leg.avgSwellHeightM.toFixed(2)} m</strong></div>
                        <div class="b-row"><span>Estimated Loss:</span> <strong class="text-amber">-{leg.avgWavePenaltyKnots.toFixed(2)} kn</strong></div>
                    </div>

                    <div class="breakdown-box">
                        <div class="b-title">🧭 Ocean Current</div>
                        <div class="b-row"><span>Current Velocity:</span> <strong>{leg.avgCurrentSpeedKnots.toFixed(2)} kn</strong></div>
                        <div class="b-row"><span>Along-Track Effect:</span> <strong class={leg.avgCurrentEffectKnots >= 0 ? 'text-emerald' : 'text-amber'}>{leg.avgCurrentEffectKnots >= 0 ? '+' : ''}{leg.avgCurrentEffectKnots.toFixed(2)} kn</strong></div>
                        <div class="b-row"><span>Estimated SOG:</span> <strong class="text-cyan">{leg.avgEstimatedSogKnots.toFixed(2)} kn</strong></div>
                        <div class="b-row"><span>Leg Duration:</span> <strong>{leg.travelDurationHours.toFixed(1)} hrs</strong></div>
                    </div>
                </div>
            </div>
        {/if}
    {/if}
</div>

<style>
    .tab-content { display: flex; flex-direction: column; gap: 14px; }
    .empty-state { text-align: center; padding: 40px 20px; background: #162032; border-radius: 8px; border: 1px dashed #334155; }
    .empty-icon { font-size: 36px; margin-bottom: 8px; }
    .empty-title { font-size: 15px; font-weight: 700; color: #f1f5f9; margin-bottom: 6px; }
    .empty-desc { font-size: 12px; color: #94a3b8; max-width: 400px; margin: auto; line-height: 1.4; }
    .summary-cards { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; }
    .card { background: #162032; border: 1px solid #22344d; border-radius: 6px; padding: 10px; text-align: center; }
    .label { font-size: 10px; color: #64748b; text-transform: uppercase; }
    .val { font-size: 15px; font-weight: 800; color: #f8fafc; margin: 2px 0; }
    .sub { font-size: 9.5px; color: #94a3b8; }
    .section-card { background: #162032; border: 1px solid #22344d; border-radius: 8px; padding: 14px; }
    .card-title { font-size: 13px; font-weight: 700; color: #00d2d3; letter-spacing: 0.5px; margin-bottom: 4px; }
    .card-desc { font-size: 11px; color: #94a3b8; margin: 0 0 10px 0; }
    .legs-table-wrapper { font-size: 11px; overflow-x: auto; max-height: 220px; overflow-y: auto; }
    table { width: 100%; border-collapse: collapse; text-align: left; }
    th { color: #64748b; border-bottom: 1px solid #334155; padding: 6px 8px; font-weight: 600; font-size: 10.5px; position: sticky; top: 0; background: #162032; }
    td { color: #cbd5e1; border-bottom: 1px solid #1e293b; padding: 6px 8px; }
    tr:hover { background: #1e293b; cursor: pointer; }
    tr.selected { background: #1e3a5f; }
    .wave-tag { background: #1e293b; padding: 2px 6px; border-radius: 4px; font-weight: 700; color: #38bdf8; }
    .risk-badge { font-size: 9px; font-weight: 800; padding: 2px 6px; border-radius: 4px; text-transform: uppercase; }
    .text-amber { color: #fbbf24; }
    .text-cyan { color: #00d2d3; }
    .text-emerald { color: #10b981; }
    .leg-detail-card { background: #111a28; border-color: #0284c7; }
    .detail-header { border-bottom: 1px solid #1e293b; padding-bottom: 6px; margin-bottom: 10px; }
    .detail-title { font-size: 12.5px; font-weight: 700; color: #f8fafc; }
    .detail-meta { font-size: 11px; color: #94a3b8; margin-top: 2px; }
    .weather-breakdown-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
    .breakdown-box { background: #162032; border: 1px solid #22344d; border-radius: 6px; padding: 8px; font-size: 10px; }
    .b-title { font-weight: 700; color: #38bdf8; margin-bottom: 5px; border-bottom: 1px solid #1e293b; padding-bottom: 3px; font-size: 10.5px; }
    .b-row { display: flex; justify-content: space-between; align-items: baseline; gap: 4px; margin-bottom: 3px; color: #cbd5e1; line-height: 1.25; }
    .b-row strong { white-space: nowrap; font-variant-numeric: tabular-nums; }
</style>
