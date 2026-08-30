<script lang="ts">
    import type { RouteComparison } from '../../types/analysis';

    export let comparison: RouteComparison | null = null;
</script>

<div class="tab-content">
    {#if !comparison}
        <div class="empty-state">
            <div class="empty-icon">⚖️</div>
            <div class="empty-title">No Route Comparison Active</div>
            <div class="empty-desc">Generate an alternative route in the <strong>ROUTING</strong> tab to compare voyage metrics and understand the algorithmic routing decisions.</div>
        </div>
    {:else}
        <div class="section-card">
            <div class="card-title">📊 SIDE-BY-SIDE ROUTE PERFORMANCE COMPARISON</div>
            
            <div class="compare-table-wrapper">
                <table class="compare-table">
                    <thead>
                        <tr>
                            <th>Voyage Parameter</th>
                            <th>Original Route</th>
                            <th>Optimized Route</th>
                            <th>Variance / Difference</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Total Passage Distance</td>
                            <td>{comparison.original.summary.totalDistanceNm.toFixed(1)} NM</td>
                            <td>{comparison.optimized.summary.totalDistanceNm.toFixed(1)} NM</td>
                            <td>
                                <strong class={comparison.deltaDistanceNm > 0 ? 'text-amber' : 'text-emerald'}>
                                    {comparison.deltaDistanceNm >= 0 ? '+' : ''}{comparison.deltaDistanceNm.toFixed(1)} NM
                                </strong>
                            </td>
                        </tr>
                        <tr>
                            <td>Estimated Voyage Duration</td>
                            <td>{comparison.original.summary.totalVoyageDurationHours.toFixed(1)} hrs</td>
                            <td>{comparison.optimized.summary.totalVoyageDurationHours.toFixed(1)} hrs</td>
                            <td>
                                <strong class={comparison.deltaVoyageDurationHours < 0 ? 'text-emerald' : 'text-rose'}>
                                    {comparison.deltaVoyageDurationHours >= 0 ? '+' : ''}{comparison.deltaVoyageDurationHours.toFixed(1)} hrs
                                </strong>
                            </td>
                        </tr>
                        <tr>
                            <td>Estimated Weather ETA</td>
                            <td>{comparison.original.summary.weatherAdjustedEtaUtc}</td>
                            <td class="text-cyan font-bold">{comparison.optimized.summary.weatherAdjustedEtaUtc}</td>
                            <td>&mdash;</td>
                        </tr>
                        <tr>
                            <td>Peak Significant Wave</td>
                            <td>{comparison.original.summary.maxWaveHeightM.toFixed(1)} m</td>
                            <td>{comparison.optimized.summary.maxWaveHeightM.toFixed(1)} m</td>
                            <td>
                                <strong class={comparison.deltaMaxWaveHeightM < 0 ? 'text-emerald' : 'text-rose'}>
                                    {comparison.deltaMaxWaveHeightM >= 0 ? '+' : ''}{comparison.deltaMaxWaveHeightM.toFixed(1)} m
                                </strong>
                            </td>
                        </tr>
                        <tr>
                            <td>Peak Sustained Wind</td>
                            <td>{comparison.original.summary.maxWindSpeedKnots.toFixed(1)} kn</td>
                            <td>{comparison.optimized.summary.maxWindSpeedKnots.toFixed(1)} kn</td>
                            <td>
                                <strong>{comparison.deltaMaxWindKnots >= 0 ? '+' : ''}{comparison.deltaMaxWindKnots.toFixed(1)} kn</strong>
                            </td>
                        </tr>
                        <tr>
                            <td>Average Estimated SOG</td>
                            <td>{comparison.original.summary.avgEstimatedSogKnots.toFixed(2)} kn</td>
                            <td class="text-cyan font-bold">{comparison.optimized.summary.avgEstimatedSogKnots.toFixed(2)} kn</td>
                            <td>
                                <strong class={comparison.deltaAverageSogKnots >= 0 ? 'text-emerald' : 'text-amber'}>
                                    {comparison.deltaAverageSogKnots >= 0 ? '+' : ''}{comparison.deltaAverageSogKnots.toFixed(2)} kn
                                </strong>
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </div>

        <div class="section-card explanation-card">
            <div class="card-title text-emerald">💡 NAUTICAL EXPLANATION ENGINE</div>
            <div class="recommendation-text">{comparison.summaryRecommendation}</div>
            
            <div class="reasons-list">
                <div class="reasons-title">Key Decision Factors:</div>
                <ul>
                    {#each comparison.keyPoints as point}
                        <li>{point}</li>
                    {/each}
                </ul>
            </div>
        </div>
    {/if}
</div>

<style>
    .tab-content { display: flex; flex-direction: column; gap: 14px; }
    .empty-state { text-align: center; padding: 40px 20px; background: #162032; border-radius: 8px; border: 1px dashed #334155; }
    .empty-icon { font-size: 36px; margin-bottom: 8px; }
    .empty-title { font-size: 15px; font-weight: 700; color: #f1f5f9; margin-bottom: 6px; }
    .empty-desc { font-size: 12px; color: #94a3b8; max-width: 400px; margin: auto; line-height: 1.4; }
    .section-card { background: #162032; border: 1px solid #22344d; border-radius: 8px; padding: 14px; }
    .card-title { font-size: 13px; font-weight: 700; color: #00d2d3; letter-spacing: 0.5px; margin-bottom: 8px; }
    .compare-table-wrapper { font-size: 11.5px; overflow-x: auto; }
    .compare-table { width: 100%; border-collapse: collapse; text-align: left; }
    .compare-table th { color: #64748b; border-bottom: 1px solid #334155; padding: 8px; font-weight: 600; font-size: 11px; }
    .compare-table td { color: #cbd5e1; border-bottom: 1px solid #1e293b; padding: 8px; }
    .font-bold { font-weight: 700; }
    .text-cyan { color: #00d2d3; }
    .text-emerald { color: #10b981; }
    .text-amber { color: #fbbf24; }
    .text-rose { color: #f43f5e; }
    .explanation-card { background: #111e2e; border-color: #10b981; }
    .recommendation-text { font-size: 12.5px; font-weight: 700; color: #f8fafc; margin-bottom: 10px; line-height: 1.4; }
    .reasons-list { font-size: 11.5px; color: #cbd5e1; }
    .reasons-title { font-weight: 600; color: #38bdf8; margin-bottom: 4px; }
    .reasons-list ul { margin: 0; padding-left: 18px; line-height: 1.5; }
</style>
