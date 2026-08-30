<script lang="ts">
    import { createEventDispatcher } from 'svelte';
    import type { OptimizationMode, OptimizationWeights, OptimizationResult, OptimizationProgress } from '../../types/routing';
    import type { NormalizedRoute } from '../../types/route';
    import { DEFAULT_OPTIMIZATION_WEIGHTS } from '../../routing/costFunction';

    export let route: NormalizedRoute | null = null;
    export let isOptimizing: boolean = false;
    export let progress: OptimizationProgress | null = null;
    export let optimizationResult: OptimizationResult | null = null;

    const dispatch = createEventDispatcher();

    let selectedMode: OptimizationMode = 'BALANCED';
    let weights: OptimizationWeights = { ...DEFAULT_OPTIMIZATION_WEIGHTS.BALANCED };

    function handleModeChange(mode: OptimizationMode) {
        selectedMode = mode;
        weights = { ...DEFAULT_OPTIMIZATION_WEIGHTS[mode] };
    }

    function runOptimizer() {
        if (!route || isOptimizing) return;
        dispatch('optimizeRequested', {
            mode: selectedMode,
            weights
        });
    }
</script>

<div class="tab-content">
    <div class="section-card">
        <div class="card-title">🧭 1. ROUTING OBJECTIVE & OPTIMIZATION MODE</div>
        <p class="card-desc">The routing engine executes time-dependent A* over navigable water, avoiding land and minimizing weather resistance.</p>

        <div class="mode-grid">
            <button class="mode-card" class:active={selectedMode === 'BALANCED'} on:click={() => handleModeChange('BALANCED')}>
                <div class="mode-name">⚖️ BALANCED</div>
                <div class="mode-desc">Equilibrium between voyage ETA, wave safety, and ocean current optimization. (Recommended)</div>
            </button>

            <button class="mode-card" class:active={selectedMode === 'FASTEST'} on:click={() => handleModeChange('FASTEST')}>
                <div class="mode-name">⚡ FASTEST</div>
                <div class="mode-desc">Prioritizes earliest arrival time taking advantage of following currents and reduced wave drag.</div>
            </button>

            <button class="mode-card" class:active={selectedMode === 'WEATHER_SAFER'} on:click={() => handleModeChange('WEATHER_SAFER')}>
                <div class="mode-name">🛡️ WEATHER SAFER</div>
                <div class="mode-desc">Heavy penalty on significant wave height (Hs > 3.5m), gale sectors, and cyclone tracks.</div>
            </button>

            <button class="mode-card" class:active={selectedMode === 'FUEL_EFFICIENCY'} on:click={() => handleModeChange('FUEL_EFFICIENCY')}>
                <div class="mode-name">⛽ FUEL / EFFICIENCY</div>
                <div class="mode-desc">Minimizes hull hydrodynamic resistance and power loss across sea state vectors.</div>
            </button>
        </div>
    </div>

    <div class="section-card">
        <div class="card-title">🎚️ 2. USER-CONFIGURABLE OPTIMIZATION WEIGHTS</div>
        <p class="card-desc">Fine-tune the routing objective parameters to align with vessel Master standing orders.</p>

        <div class="sliders-list">
            <div class="slider-row">
                <div class="s-header">
                    <span>ETA Priority</span>
                    <strong>{weights.etaWeight}%</strong>
                </div>
                <input type="range" min="0" max="100" bind:value={weights.etaWeight} />
            </div>

            <div class="slider-row">
                <div class="s-header">
                    <span>Wave Safety Weight</span>
                    <strong class="text-amber">{weights.waveSafetyWeight}%</strong>
                </div>
                <input type="range" min="0" max="100" bind:value={weights.waveSafetyWeight} />
            </div>

            <div class="slider-row">
                <div class="s-header">
                    <span>Wind Penalty Weight</span>
                    <strong>{weights.windWeight}%</strong>
                </div>
                <input type="range" min="0" max="100" bind:value={weights.windWeight} />
            </div>

            <div class="slider-row">
                <div class="s-header">
                    <span>Ocean Current Assistance</span>
                    <strong class="text-emerald">{weights.currentWeight}%</strong>
                </div>
                <input type="range" min="0" max="100" bind:value={weights.currentWeight} />
            </div>

            <div class="slider-row">
                <div class="s-header">
                    <span>Tropical Cyclone Buffer</span>
                    <strong class="text-rose">{weights.cycloneSafetyWeight}%</strong>
                </div>
                <input type="range" min="0" max="100" bind:value={weights.cycloneSafetyWeight} />
            </div>

            <div class="slider-row">
                <div class="s-header">
                    <span>Distance Penalty</span>
                    <strong>{weights.distanceWeight}%</strong>
                </div>
                <input type="range" min="0" max="100" bind:value={weights.distanceWeight} />
            </div>
        </div>
    </div>

    <div class="action-card">
        <button class="btn btn-action" on:click={runOptimizer} disabled={!route || isOptimizing}>
            {#if isOptimizing}
                ⟳ Searching Weather-Optimal Ocean Routes...
            {:else if !route}
                ⚠️ Import Route First (Start & Destination Required)
            {:else}
                ✨ FIND WEATHER-OPTIMAL ROUTE
            {/if}
        </button>

        {#if isOptimizing && progress}
            <div class="progress-box">
                <div class="progress-bar-bg">
                    <div class="progress-bar-fill" style="width: {progress.percent}%;"></div>
                </div>
                <div class="progress-label">
                    <span>{progress.percent}%</span>
                    <span>{progress.message}</span>
                </div>
            </div>
        {/if}

        {#if optimizationResult}
            <div class="result-box">
                <div class="result-title">✅ Optimal Ocean Route Calculated</div>
                <div class="result-summary">{optimizationResult.summaryMessage}</div>
                <ul class="result-bullets">
                    {#each optimizationResult.explanation as exp}
                        <li>{exp}</li>
                    {/each}
                </ul>
                <div class="result-hint">Navigate to the <strong>COMPARE</strong> tab for side-by-side performance metrics.</div>
            </div>
        {/if}
    </div>
</div>

<style>
    .tab-content { display: flex; flex-direction: column; gap: 14px; }
    .section-card { background: #162032; border: 1px solid #22344d; border-radius: 8px; padding: 14px; }
    .card-title { font-size: 13px; font-weight: 700; color: #00d2d3; letter-spacing: 0.5px; margin-bottom: 4px; }
    .card-desc { font-size: 11px; color: #94a3b8; margin: 0 0 10px 0; }
    .mode-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
    .mode-card { background: #0f172a; border: 1px solid #1e293b; border-radius: 6px; padding: 10px; text-align: left; cursor: pointer; transition: all 0.2s; }
    .mode-card:hover { border-color: #0284c7; }
    .mode-card.active { border-color: #00d2d3; background: #13253b; }
    .mode-name { font-size: 12px; font-weight: 700; color: #f8fafc; margin-bottom: 2px; }
    .mode-desc { font-size: 10.5px; color: #94a3b8; line-height: 1.3; }
    .sliders-list { display: flex; flex-direction: column; gap: 10px; }
    .slider-row { display: flex; flex-direction: column; gap: 3px; font-size: 11px; }
    .s-header { display: flex; justify-content: space-between; color: #cbd5e1; font-weight: 500; }
    input[type="range"] { width: 100%; accent-color: #00d2d3; cursor: pointer; }
    .action-card { background: #162032; border: 1px solid #22344d; border-radius: 8px; padding: 14px; }
    .btn-action { width: 100%; padding: 12px; background: #0284c7; color: #ffffff; font-weight: 700; font-size: 13px; border: none; border-radius: 6px; cursor: pointer; transition: all 0.2s; }
    .btn-action:hover:not(:disabled) { background: #0369a1; }
    .btn-action:disabled { background: #334155; color: #94a3b8; cursor: not-allowed; }
    .progress-box { margin-top: 12px; }
    .progress-bar-bg { width: 100%; height: 8px; background: #0f172a; border-radius: 4px; overflow: hidden; }
    .progress-bar-fill { height: 100%; background: #00d2d3; transition: width 0.3s; }
    .progress-label { display: flex; justify-content: space-between; font-size: 10.5px; color: #94a3b8; margin-top: 4px; }
    .result-box { margin-top: 14px; background: #0c1a2d; border: 1px solid #10b981; border-radius: 6px; padding: 12px; }
    .result-title { font-size: 12.5px; font-weight: 700; color: #10b981; margin-bottom: 4px; }
    .result-summary { font-size: 11.5px; color: #cbd5e1; margin-bottom: 6px; }
    .result-bullets { font-size: 11px; color: #94a3b8; margin: 0; padding-left: 18px; line-height: 1.4; }
    .result-hint { font-size: 10.5px; color: #38bdf8; margin-top: 8px; font-style: italic; }
    .text-amber { color: #fbbf24; }
    .text-emerald { color: #10b981; }
    .text-rose { color: #f43f5e; }
</style>
