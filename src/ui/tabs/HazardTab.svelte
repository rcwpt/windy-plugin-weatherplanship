<script lang="ts">
    import type { OverallHazardAssessment } from '../../types/hazards';
    import { RISK_LEVEL_CONFIG } from '../../hazards/riskScoring';

    export let hazardAssessment: OverallHazardAssessment | null = null;
</script>

<div class="tab-content">
    {#if !hazardAssessment}
        <div class="empty-state">
            <div class="empty-icon">🛡️</div>
            <div class="empty-title">Hazard Engine Standby</div>
            <div class="empty-desc">Analyze a passage plan to monitor tropical cyclone proximity and evaluate wave, wind, and swell risk thresholds.</div>
        </div>
    {:else}
        <div class="overall-risk-card" style="border-color: {RISK_LEVEL_CONFIG[hazardAssessment.highestRisk].hexColor};">
            <div class="risk-icon">{RISK_LEVEL_CONFIG[hazardAssessment.highestRisk].icon}</div>
            <div class="risk-info">
                <div class="risk-level-tag" style="color: {RISK_LEVEL_CONFIG[hazardAssessment.highestRisk].hexColor};">
                    OVERALL PASSAGE RISK: {hazardAssessment.highestRisk}
                </div>
                <div class="risk-summary">{hazardAssessment.safetySummary}</div>
            </div>
        </div>

        {#if hazardAssessment.cycloneRisks.length > 0}
            <div class="section-card cyclone-section">
                <div class="card-title text-rose">🌀 TROPICAL CYCLONE / TYPHOON MONITOR</div>
                <p class="card-desc">Closest Point of Approach (CPA) calculated against cyclone forecast trajectories.</p>

                <div class="cyclone-list">
                    {#each hazardAssessment.cycloneRisks as cr}
                        <div class="cyclone-card">
                            <div class="cy-header">
                                <div class="cy-name">{cr.cyclone.name} ({cr.cyclone.basin})</div>
                                <div class="cy-badge" style="background: {RISK_LEVEL_CONFIG[cr.riskLevel].hexColor}22; color: {RISK_LEVEL_CONFIG[cr.riskLevel].hexColor}; border: 1px solid {RISK_LEVEL_CONFIG[cr.riskLevel].hexColor};">
                                    {cr.riskLevel}
                                </div>
                            </div>
                            <div class="cy-grid">
                                <div><span>Closest Approach (CPA):</span> <strong>{cr.closestPointOfApproachNm} NM</strong></div>
                                <div><span>Time at CPA:</span> <strong>{cr.timeAtCpaUtc}</strong></div>
                                <div><span>Max Sustained Wind:</span> <strong>{cr.cyclone.maxWindKnots} knots</strong></div>
                                <div><span>Danger Radius:</span> <strong>{cr.cyclone.dangerRadiusNm} NM</strong></div>
                            </div>
                            <div class="cy-action">
                                <strong>Action:</strong> {cr.recommendedAction}
                            </div>
                        </div>
                    {/each}
                </div>
            </div>
        {/if}

        <div class="section-card">
            <div class="card-title">⚠️ IDENTIFIED MARINE HAZARDS ({hazardAssessment.hazardCount})</div>
            
            {#if hazardAssessment.hazards.length === 0}
                <div class="safe-notice">
                    ✅ All passage legs are operating within normal commercial safety limits.
                </div>
            {:else}
                <div class="hazards-list">
                    {#each hazardAssessment.hazards as hazard}
                        <div class="hazard-item hazard-{hazard.riskLevel.toLowerCase()}">
                            <div class="h-header">
                                <span class="h-title"><strong>{hazard.riskLevel}</strong>: {hazard.title}</span>
                                <span class="h-val">{hazard.valueFormatted}</span>
                            </div>
                            <div class="h-desc">{hazard.description}</div>
                            <div class="h-loc">{hazard.locationDescription} &bull; <em>{hazard.thresholdFormatted}</em></div>
                        </div>
                    {/each}
                </div>
            {/if}
        </div>
    {/if}
</div>

<style>
    .tab-content { display: flex; flex-direction: column; gap: 14px; }
    .empty-state { text-align: center; padding: 40px 20px; background: #162032; border-radius: 8px; border: 1px dashed #334155; }
    .empty-icon { font-size: 36px; margin-bottom: 8px; }
    .empty-title { font-size: 15px; font-weight: 700; color: #f1f5f9; margin-bottom: 6px; }
    .empty-desc { font-size: 12px; color: #94a3b8; max-width: 400px; margin: auto; line-height: 1.4; }
    .overall-risk-card { display: flex; align-items: center; gap: 12px; background: #162032; border: 2px solid; border-radius: 8px; padding: 14px; }
    .risk-icon { font-size: 28px; }
    .risk-level-tag { font-size: 13px; font-weight: 800; letter-spacing: 0.5px; margin-bottom: 2px; }
    .risk-summary { font-size: 11.5px; color: #cbd5e1; line-height: 1.4; }
    .section-card { background: #162032; border: 1px solid #22344d; border-radius: 8px; padding: 14px; }
    .card-title { font-size: 13px; font-weight: 700; color: #00d2d3; letter-spacing: 0.5px; margin-bottom: 4px; }
    .card-desc { font-size: 11px; color: #94a3b8; margin: 0 0 10px 0; }
    .cyclone-list { display: flex; flex-direction: column; gap: 10px; }
    .cyclone-card { background: #0f172a; border: 1px solid #334155; border-radius: 6px; padding: 12px; font-size: 11.5px; }
    .cy-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; border-bottom: 1px solid #1e293b; padding-bottom: 6px; }
    .cy-name { font-weight: 700; color: #f8fafc; font-size: 13px; }
    .cy-badge { font-size: 9.5px; font-weight: 800; padding: 2px 6px; border-radius: 4px; }
    .cy-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; margin-bottom: 8px; color: #94a3b8; font-size: 11px; }
    .cy-grid strong { color: #f1f5f9; }
    .cy-action { background: #1a1e2e; border-left: 3px solid #f43f5e; padding: 6px 10px; border-radius: 4px; color: #cbd5e1; font-size: 11px; }
    .safe-notice { color: #10b981; font-size: 12px; font-weight: 600; padding: 10px; background: rgba(16, 185, 129, 0.1); border-radius: 6px; }
    .hazards-list { display: flex; flex-direction: column; gap: 8px; max-height: 240px; overflow-y: auto; }
    .hazard-item { border-left: 4px solid; background: #0f172a; border-radius: 4px; padding: 8px 10px; font-size: 11px; }
    .hazard-caution { border-color: #fbbf24; }
    .hazard-warning { border-color: #f97316; }
    .hazard-danger { border-color: #ef4444; }
    .hazard-extreme { border-color: #a855f7; }
    .h-header { display: flex; justify-content: space-between; margin-bottom: 2px; }
    .h-title { color: #f1f5f9; }
    .h-val { font-weight: 700; color: #38bdf8; }
    .h-desc { color: #94a3b8; margin-bottom: 2px; }
    .h-loc { font-size: 10px; color: #64748b; }
    .text-rose { color: #f43f5e; }
</style>
