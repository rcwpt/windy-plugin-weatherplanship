<script lang="ts">
    import type { RouteAnalysis } from '../../types/analysis';
    import { formatDelayHours } from '../../utils/time';

    export let analysis: RouteAnalysis | null = null;
</script>

<div class="tab-content">
    {#if !analysis}
        <div class="empty-state">
            <div class="empty-icon">⏱️</div>
            <div class="empty-title">No Dynamic ETA Data</div>
            <div class="empty-desc">Import and analyze a route to compute sequential, time-dependent ETA and speed loss across every voyage segment.</div>
        </div>
    {:else}
        <div class="eta-hero-card">
            <div class="hero-col">
                <div class="hero-label">DESIGN SPEED ETA</div>
                <div class="hero-val">{analysis.summary.originalEtaUtc}</div>
                <div class="hero-sub">Based on constant {analysis.summary.designSpeedKnots.toFixed(2)} kn</div>
            </div>

            <div class="hero-divider">➔</div>

            <div class="hero-col highlight">
                <div class="hero-label">WEATHER-ADJUSTED ETA</div>
                <div class="hero-val text-cyan">{analysis.summary.weatherAdjustedEtaUtc}</div>
                <div class="hero-sub">Time-propagated environmental model</div>
            </div>

            <div class="hero-col">
                <div class="hero-label">ESTIMATED DELAY / GAIN</div>
                <div class="hero-val" class:text-rose={analysis.summary.weatherDelayHours > 0} class:text-emerald={analysis.summary.weatherDelayHours <= 0}>
                    {formatDelayHours(analysis.summary.weatherDelayHours)}
                </div>
                <div class="hero-sub">Avg SOG: {analysis.summary.avgEstimatedSogKnots.toFixed(2)} kn</div>
            </div>
        </div>

        <div class="section-card">
            <div class="card-title">📋 LEG-BY-LEG SPEED & DYNAMIC TIME BREAKDOWN</div>
            <p class="card-desc">Calculated sequentially taking into account dynamic vessel arrival time at each route subdivision.</p>

            <div class="table-wrapper">
                <table>
                    <thead>
                        <tr>
                            <th>Leg</th>
                            <th>Segment</th>
                            <th>Dist</th>
                            <th>Design</th>
                            <th>Current</th>
                            <th>Wind Loss</th>
                            <th>Wave Loss</th>
                            <th>Est. SOG</th>
                            <th>Time</th>
                            <th>Arrival (UTC)</th>
                        </tr>
                    </thead>
                    <tbody>
                        {#each analysis.legs as leg}
                            <tr>
                                <td><strong>{leg.legIndex}</strong></td>
                                <td>{leg.from.name} → {leg.to.name}</td>
                                <td>{leg.distanceNm.toFixed(1)} NM</td>
                                <td>{leg.designSpeedKnots.toFixed(1)} kn</td>
                                <td class={leg.avgCurrentEffectKnots >= 0 ? 'text-emerald' : 'text-amber'}>
                                    {leg.avgCurrentEffectKnots >= 0 ? '+' : ''}{leg.avgCurrentEffectKnots.toFixed(2)} kn
                                </td>
                                <td class="text-amber">-{leg.avgWindPenaltyKnots.toFixed(2)} kn</td>
                                <td class="text-rose">-{leg.avgWavePenaltyKnots.toFixed(2)} kn</td>
                                <td class="text-cyan font-bold">{leg.avgEstimatedSogKnots.toFixed(2)} kn</td>
                                <td>{leg.travelDurationHours.toFixed(1)} hrs</td>
                                <td class="text-mono">{leg.arrivalTimeUtc}</td>
                            </tr>
                        {/each}
                    </tbody>
                </table>
            </div>
        </div>

        <div class="disclaimer-card">
            <strong>ℹ️ MODELING TRANSPARENCY NOTE:</strong> Vessel Speed Over Ground (SOG) is an empirical hydrodynamic approximation based on Kwon environmental loss formulations. Actual vessel performance depends on cargo loading, trim, engine power profile, fouling, and Master discretion.
        </div>
    {/if}
</div>

<style>
    .tab-content { display: flex; flex-direction: column; gap: 14px; }
    .empty-state { text-align: center; padding: 40px 20px; background: #162032; border-radius: 8px; border: 1px dashed #334155; }
    .empty-icon { font-size: 36px; margin-bottom: 8px; }
    .empty-title { font-size: 15px; font-weight: 700; color: #f1f5f9; margin-bottom: 6px; }
    .empty-desc { font-size: 12px; color: #94a3b8; max-width: 400px; margin: auto; line-height: 1.4; }
    .eta-hero-card { display: flex; align-items: center; justify-content: space-between; background: #162032; border: 1px solid #22344d; border-radius: 8px; padding: 14px; }
    .hero-col { text-align: center; flex: 1; }
    .hero-col.highlight { border-left: 1px solid #22344d; border-right: 1px solid #22344d; padding: 0 10px; }
    .hero-label { font-size: 10px; font-weight: 700; color: #64748b; letter-spacing: 0.5px; text-transform: uppercase; }
    .hero-val { font-size: 14px; font-weight: 800; color: #f8fafc; margin: 3px 0; }
    .hero-sub { font-size: 10px; color: #94a3b8; }
    .hero-divider { font-size: 16px; color: #334155; }
    .section-card { background: #162032; border: 1px solid #22344d; border-radius: 8px; padding: 14px; }
    .card-title { font-size: 13px; font-weight: 700; color: #00d2d3; letter-spacing: 0.5px; margin-bottom: 4px; }
    .card-desc { font-size: 11px; color: #94a3b8; margin: 0 0 10px 0; }
    .table-wrapper { font-size: 11px; overflow-x: auto; max-height: 280px; overflow-y: auto; }
    table { width: 100%; border-collapse: collapse; text-align: left; }
    th { color: #64748b; border-bottom: 1px solid #334155; padding: 6px 8px; font-weight: 600; font-size: 10.5px; position: sticky; top: 0; background: #162032; }
    td { color: #cbd5e1; border-bottom: 1px solid #1e293b; padding: 6px 8px; }
    .text-mono { font-family: monospace; font-size: 10px; }
    .font-bold { font-weight: 700; }
    .text-cyan { color: #00d2d3; }
    .text-emerald { color: #10b981; }
    .text-amber { color: #fbbf24; }
    .text-rose { color: #f43f5e; }
    .disclaimer-card { background: #0f172a; border-left: 3px solid #0284c7; border-radius: 4px; padding: 10px 12px; font-size: 10.5px; color: #94a3b8; line-height: 1.4; }
</style>
