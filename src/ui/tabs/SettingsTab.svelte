<script lang="ts">
    import { createEventDispatcher } from 'svelte';
    import type { ForecastModelType } from '../../types/weather';
    import type { SpeedUnit, DistanceUnit } from '../../utils/units';
    import { SUPPORTED_MODELS } from '../../weather/modelSelector';

    export let selectedModel: ForecastModelType = 'ecmwf';
    export let speedUnit: SpeedUnit = 'KNOTS';
    export let distanceUnit: DistanceUnit = 'NM';
    export let debugMode: boolean = false;

    const dispatch = createEventDispatcher();

    function updateSettings() {
        dispatch('settingsChanged', {
            model: selectedModel,
            speedUnit,
            distanceUnit,
            debugMode
        });
    }
</script>

<div class="tab-content">
    <div class="section-card">
        <div class="card-title">🌐 1. FORECAST MODEL SELECTION</div>
        <p class="card-desc">Select the primary numerical weather prediction (NWP) model for marine forecast querying.</p>

        <div class="model-select-list">
            {#each Object.values(SUPPORTED_MODELS) as cap}
                <label class="model-option" class:selected={selectedModel === cap.model}>
                    <input type="radio" name="model" value={cap.model} bind:group={selectedModel} on:change={updateSettings} />
                    <div class="model-info">
                        <div class="model-name">{cap.name}</div>
                        <div class="model-desc">{cap.description}</div>
                        <div class="model-caps">
                            <span class="tag">Waves: {cap.supportsWaves ? '✅' : '❌'}</span>
                            <span class="tag">Currents: {cap.supportsCurrents ? '✅' : '❌'}</span>
                            <span class="tag">Range: {cap.forecastRangeDays}d</span>
                        </div>
                    </div>
                </label>
            {/each}
        </div>
    </div>

    <div class="section-card">
        <div class="card-title">📏 2. UNIT SYSTEM PREFERENCES</div>
        
        <div class="unit-grid">
            <div class="unit-group">
                <label for="speed-unit-select">Vessel & Wind Speed:</label>
                <select id="speed-unit-select" bind:value={speedUnit} on:change={updateSettings}>
                    <option value="KNOTS">Knots (kn) - Nautical Standard</option>
                    <option value="MS">Meters per second (m/s)</option>
                    <option value="KMH">Kilometers per hour (km/h)</option>
                </select>
            </div>

            <div class="unit-group">
                <label for="distance-unit-select">Passage Distance:</label>
                <select id="distance-unit-select" bind:value={distanceUnit} on:change={updateSettings}>
                    <option value="NM">Nautical Miles (NM)</option>
                    <option value="KM">Kilometers (km)</option>
                </select>
            </div>
        </div>
    </div>

    <div class="section-card">
        <div class="card-title">🛠️ 3. DIAGNOSTICS & DEBUGGING</div>
        <label class="checkbox-row">
            <input type="checkbox" bind:checked={debugMode} on:change={updateSettings} />
            <span>Enable Developer Telemetry & Cache Logging in Console</span>
        </label>
    </div>
</div>

<style>
    .tab-content { display: flex; flex-direction: column; gap: 14px; }
    .section-card { background: #162032; border: 1px solid #22344d; border-radius: 8px; padding: 14px; }
    .card-title { font-size: 13px; font-weight: 700; color: #00d2d3; letter-spacing: 0.5px; margin-bottom: 4px; }
    .card-desc { font-size: 11px; color: #94a3b8; margin: 0 0 10px 0; }
    .model-select-list { display: flex; flex-direction: column; gap: 8px; }
    .model-option { display: flex; align-items: flex-start; gap: 10px; background: #0f172a; border: 1px solid #1e293b; border-radius: 6px; padding: 10px; cursor: pointer; transition: all 0.2s; }
    .model-option.selected { border-color: #00d2d3; background: #13253b; }
    .model-info { flex: 1; font-size: 11.5px; }
    .model-name { font-weight: 700; color: #f8fafc; }
    .model-desc { color: #94a3b8; font-size: 10.5px; margin: 2px 0 4px 0; }
    .model-caps { display: flex; gap: 6px; }
    .tag { font-size: 9.5px; background: #1e293b; padding: 2px 6px; border-radius: 4px; color: #cbd5e1; }
    .unit-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
    .unit-group { display: flex; flex-direction: column; gap: 4px; font-size: 11px; }
    .unit-group label { color: #94a3b8; font-weight: 600; }
    select { background: #0f172a; border: 1px solid #334155; color: #ffffff; padding: 6px 10px; border-radius: 4px; font-size: 11.5px; }
    .checkbox-row { display: flex; align-items: center; gap: 8px; font-size: 11.5px; color: #cbd5e1; cursor: pointer; }
</style>
