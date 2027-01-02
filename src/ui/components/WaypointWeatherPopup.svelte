<script lang="ts">
    import { createEventDispatcher } from 'svelte';
    import type { Waypoint } from '../../types/route';
    import type { LegAnalysis } from '../../types/analysis';
    import { formatDegreesMinutes } from '../../utils/units';

    export let waypoint: Waypoint;
    export let leg: LegAnalysis | null = null;
    export let index: number = 0;
    export let totalWaypoints: number = 1;
    export let designSpeedKnots: number = 14.0;
    export let isLocked: boolean = false;
    export let positionX: number = 0; // pixel position for dynamic bottom bar alignment

    const dispatch = createEventDispatcher();

    function avgSampleField(legItem: LegAnalysis | null, getter: (w: any) => number | undefined): number | null {
        if (!legItem?.samples?.length) return null;
        const vals = legItem.samples
            .map((s) => getter(s.weather))
            .filter((v): v is number => typeof v === 'number' && isFinite(v));
        return vals.length > 0 ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
    }

    function formatSwellPeriod(legItem: LegAnalysis): string {
        const p = avgSampleField(legItem, (w) => w?.swellPeriodSec);
        return p !== null && p > 0 ? `@ ${p.toFixed(1)}s` : '';
    }

    function formatAtmoSummary(legItem: LegAnalysis): string {
        const temp = avgSampleField(legItem, (w) => w?.airTemperatureC);
        const rain = avgSampleField(legItem, (w) => w?.precipitationMm);
        const press = avgSampleField(legItem, (w) => w?.airPressureHpa);
        const parts = [
            temp !== null ? `${temp.toFixed(1)}°C` : null,
            rain !== null ? `☔ ${rain.toFixed(1)} mm/h` : null,
            press !== null ? `${Math.round(press)} hPa` : null
        ].filter(Boolean);
        return parts.length > 0 ? parts.join(' • ') : '—';
    }

    function getBeaufortName(knots: number): string {
        if (knots < 1) return 'Calm';
        if (knots <= 3) return 'Light Air (Bft 1)';
        if (knots <= 6) return 'Light Breeze (Bft 2)';
        if (knots <= 10) return 'Gentle Breeze (Bft 3)';
        if (knots <= 16) return 'Moderate Breeze (Bft 4)';
        if (knots <= 21) return 'Fresh Breeze (Bft 5)';
        if (knots <= 27) return 'Strong Breeze (Bft 6)';
        if (knots <= 33) return 'Near Gale (Bft 7)';
        if (knots <= 40) return 'Gale (Bft 8)';
        if (knots <= 47) return 'Strong Gale (Bft 9)';
        if (knots <= 55) return 'Storm (Bft 10)';
        return 'Violent Storm / Hurricane (Bft 11-12)';
    }

    function getDirectionArrow(deg: number): string {
        const d = (deg % 360 + 360) % 360;
        if (d >= 337.5 || d < 22.5) return '↓ N';
        if (d < 67.5) return '↙ NE';
        if (d < 112.5) return '← E';
        if (d < 157.5) return '↖ SE';
        if (d < 202.5) return '↑ S';
        if (d < 247.5) return '↗ SW';
        if (d < 292.5) return '→ W';
        return '↘ NW';
    }
</script>

<div class="waypoint-weather-popup" class:is-locked={isLocked} style="--pos-x: {positionX}px;">
    <!-- Pointer Arrow -->
    <div class="popup-arrow"></div>

    <!-- Header -->
    <div class="popup-header">
        <div class="header-left">
            <span class="wp-badge" class:badge-start={index === 0} class:badge-dest={index === totalWaypoints - 1}>
                {index === 0 ? 'START' : index === totalWaypoints - 1 ? 'DEST' : `WP ${waypoint.index || index + 1}`}
            </span>
            <div class="wp-name-block">
                <strong class="wp-name">{waypoint.name || `Waypoint #${waypoint.index || index + 1}`}</strong>
                <span class="wp-coords">
                    {formatDegreesMinutes(waypoint.lat, true)} &bull; {formatDegreesMinutes(waypoint.lon, false)}
                </span>
            </div>
        </div>

        <div class="header-right">
            {#if waypoint.legDistanceNm}
                <span class="dist-badge">{waypoint.legDistanceNm.toFixed(1)} NM</span>
            {/if}
            <button class="close-btn" on:click={() => dispatch('close')} title="Close popup">✕</button>
        </div>
    </div>

    <!-- ETA Sub-Header -->
    {#if leg}
        <div class="eta-banner">
            <span class="eta-time">⏱️ <strong>ETA:</strong> {leg.arrivalTimeUtc}</span>
            <span class="risk-pill badge-{leg.highestRisk.toLowerCase()}">{leg.highestRisk}</span>
        </div>
    {/if}

    <!-- Meteorological & Oceanographic Data Grid -->
    {#if leg}
        {@const sogDiff = leg.avgEstimatedSogKnots - designSpeedKnots}
        {@const sogColor = sogDiff >= -0.1 ? '#10b981' : '#ef4444'}
        {@const currentSign = leg.avgCurrentEffectKnots >= 0 ? '+' : ''}
        
        <div class="data-section">
            <!-- Row 1: Wind System -->
            <div class="data-row">
                <div class="data-item">
                    <span class="d-label">🌬️ True Wind</span>
                    <strong class="d-val text-cyan">{leg.avgWindSpeedKnots.toFixed(1)} kn <span class="d-sub">{getDirectionArrow(leg.dominantWindDirDeg)} ({leg.dominantWindDirDeg.toFixed(0)}°)</span></strong>
                </div>
                <div class="data-item">
                    <span class="d-label">💨 Beaufort Scale</span>
                    <strong class="d-val">{getBeaufortName(leg.avgWindSpeedKnots)}</strong>
                </div>
            </div>

            <!-- Row 2: Sea State & Waves -->
            <div class="data-row">
                <div class="data-item">
                    <span class="d-label">🌊 Significant Waves (Hs)</span>
                    <strong class="d-val text-amber">{leg.avgWaveHeightM.toFixed(1)} m <span class="d-sub">(Max: {leg.maxWaveHeightM.toFixed(1)}m)</span></strong>
                </div>
                <div class="data-item">
                    <span class="d-label">🌊 Swell &amp; Period</span>
                    <strong class="d-val">{leg.avgSwellHeightM > 0 ? `${leg.avgSwellHeightM.toFixed(1)}m` : '—'} <span class="d-sub">{formatSwellPeriod(leg)}</span></strong>
                </div>
            </div>

            <!-- Row 3: Currents & Atmosphere -->
            <div class="data-row">
                <div class="data-item">
                    <span class="d-label">➜ Ocean Current Vector</span>
                    <strong class="d-val" style="color: {leg.avgCurrentEffectKnots >= 0 ? '#10b981' : '#ef4444'};">
                        {currentSign}{leg.avgCurrentEffectKnots.toFixed(1)} kn <span class="d-sub">({leg.avgCurrentEffectKnots >= 0 ? 'Assistance' : 'Resistance'})</span>
                    </strong>
                </div>
                <div class="data-item">
                    <span class="d-label">🌡️ Atmosphere</span>
                    <strong class="d-val">{formatAtmoSummary(leg)}</strong>
                </div>
            </div>
        </div>

        <!-- Navigation Footer Stats -->
        <div class="nav-footer">
            <div class="nav-stat">
                <span class="nav-lbl">Course (COG)</span>
                <strong class="nav-val">{leg.bearingDeg.toFixed(0)}°</strong>
            </div>
            <div class="nav-stat">
                <span class="nav-lbl">Realized SOG</span>
                <strong class="nav-val" style="color: {sogColor};">{leg.avgEstimatedSogKnots.toFixed(1)} kn</strong>
            </div>
            <div class="nav-stat">
                <span class="nav-lbl">Speed Loss</span>
                <strong class="nav-val" style="color: {sogColor};">{(sogDiff).toFixed(1)} kn</strong>
            </div>
            <div class="nav-stat">
                <span class="nav-lbl">Leg Duration</span>
                <strong class="nav-val">{leg.travelDurationHours.toFixed(1)} hrs</strong>
            </div>
        </div>
    {:else}
        <div class="pre-analysis-notice">
            <div style="color: #38bdf8; font-weight: 700; margin-bottom: 3px;">📍 Waypoint Parameters Loaded</div>
            <div>Bearing: <b>{waypoint.legBearingDeg?.toFixed(1) || '—'}°</b> &bull; Distance: <b>{waypoint.legDistanceNm?.toFixed(1) || '—'} NM</b></div>
            <div style="font-size: 10px; color: #94a3b8; margin-top: 5px;">
                👉 Click <strong>"⚡ ANALYZE ROUTE WEATHER & ETA"</strong> in the sidebar to compute dynamic time-synchronized weather forecast for this waypoint.
            </div>
        </div>
    {/if}

    {#if isLocked}
        <div class="lock-tag">🔒 WAYPOINT LOCKED &bull; Click anywhere on map or press ESC to unlock</div>
    {/if}
</div>

<style>
    .waypoint-weather-popup {
        position: absolute;
        bottom: 74px;
        left: clamp(20px, var(--pos-x, 50%), calc(100vw - 380px));
        transform: translateX(-50%);
        width: 360px;
        max-width: calc(100vw - 40px);
        background: rgba(11, 19, 43, 0.94);
        backdrop-filter: blur(16px);
        -webkit-backdrop-filter: blur(16px);
        border: 1px solid #00d2d3;
        border-radius: 10px;
        box-shadow: 0 8px 32px rgba(0, 0, 0, 0.8), 0 0 16px rgba(0, 210, 211, 0.25);
        color: #f1f5f9;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        font-size: 11.5px;
        z-index: 2000;
        pointer-events: auto;
        animation: popupFadeIn 0.2s cubic-bezier(0.16, 1, 0.3, 1);
        overflow: hidden;
    }

    .waypoint-weather-popup.is-locked {
        border-color: #10b981;
        box-shadow: 0 8px 32px rgba(0, 0, 0, 0.9), 0 0 20px rgba(16, 185, 129, 0.35);
    }

    @keyframes popupFadeIn {
        from { opacity: 0; transform: translate(-50%, 10px) scale(0.96); }
        to { opacity: 1; transform: translate(-50%, 0) scale(1); }
    }

    .popup-arrow {
        position: absolute;
        bottom: -6px;
        left: 50%;
        transform: translateX(-50%) rotate(45deg);
        width: 12px;
        height: 12px;
        background: #0b132b;
        border-right: 1px solid #00d2d3;
        border-bottom: 1px solid #00d2d3;
    }

    .is-locked .popup-arrow {
        border-color: #10b981;
    }

    .popup-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 8px 12px;
        background: rgba(15, 23, 42, 0.9);
        border-bottom: 1px solid #1e293b;
    }

    .header-left {
        display: flex;
        align-items: center;
        gap: 8px;
    }

    .wp-badge {
        background: #00d2d3;
        color: #0b132b;
        font-weight: 800;
        font-size: 10px;
        padding: 2px 6px;
        border-radius: 4px;
    }
    .badge-start { background: #10b981; color: #ffffff; }
    .badge-dest { background: #ef4444; color: #ffffff; }

    .wp-name-block {
        display: flex;
        flex-direction: column;
    }

    .wp-name {
        font-size: 12.5px;
        color: #ffffff;
        font-weight: 700;
    }

    .wp-coords {
        font-size: 9.5px;
        color: #94a3b8;
        font-family: monospace;
    }

    .header-right {
        display: flex;
        align-items: center;
        gap: 6px;
    }

    .dist-badge {
        background: #1e293b;
        color: #38bdf8;
        font-weight: 700;
        font-size: 10px;
        padding: 2px 6px;
        border-radius: 4px;
    }

    .close-btn {
        background: transparent;
        border: none;
        color: #94a3b8;
        cursor: pointer;
        font-size: 12px;
        width: 20px;
        height: 20px;
        display: flex;
        align-items: center;
        justify-content: center;
        border-radius: 4px;
    }
    .close-btn:hover { background: rgba(255, 255, 255, 0.1); color: #fff; }

    .eta-banner {
        display: flex;
        justify-content: space-between;
        align-items: center;
        background: rgba(2, 132, 199, 0.15);
        border-bottom: 1px solid rgba(2, 132, 199, 0.3);
        padding: 5px 12px;
        font-size: 10.5px;
    }

    .eta-time { color: #e2e8f0; }

    .risk-pill {
        font-size: 9px;
        font-weight: 800;
        padding: 1px 6px;
        border-radius: 3px;
        text-transform: uppercase;
    }
    .badge-safe { background: #10b981; color: #0b132b; }
    .badge-caution { background: #f59e0b; color: #0b132b; }
    .badge-warning { background: #f97316; color: #ffffff; }
    .badge-danger { background: #ef4444; color: #ffffff; }

    .data-section {
        padding: 8px 12px;
        display: flex;
        flex-direction: column;
        gap: 6px;
    }

    .data-row {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 8px;
        background: rgba(30, 41, 59, 0.6);
        border-radius: 6px;
        padding: 5px 8px;
        border: 1px solid rgba(51, 65, 85, 0.5);
    }

    .data-item {
        display: flex;
        flex-direction: column;
    }

    .d-label {
        font-size: 9px;
        color: #94a3b8;
        font-weight: 700;
        text-transform: uppercase;
        margin-bottom: 1px;
    }

    .d-val {
        font-size: 11.5px;
        color: #ffffff;
    }

    .d-sub {
        font-size: 9.5px;
        font-weight: normal;
        color: #94a3b8;
    }

    .text-cyan { color: #00d2d3 !important; }
    .text-amber { color: #f59e0b !important; }

    .nav-footer {
        display: grid;
        grid-template-columns: repeat(4, 1fr);
        gap: 4px;
        padding: 6px 12px;
        background: #060a17;
        border-top: 1px solid #1e293b;
        text-align: center;
    }

    .nav-stat {
        display: flex;
        flex-direction: column;
    }

    .nav-lbl {
        font-size: 8.5px;
        color: #64748b;
        text-transform: uppercase;
        font-weight: 700;
    }

    .nav-val {
        font-size: 11px;
        color: #f1f5f9;
        font-family: monospace;
    }

    .pre-analysis-notice {
        padding: 12px;
        font-size: 11px;
        color: #cbd5e1;
        line-height: 1.4;
    }

    .lock-tag {
        background: #10b981;
        color: #0b132b;
        font-weight: 800;
        font-size: 9px;
        text-align: center;
        padding: 2px 0;
        letter-spacing: 0.3px;
    }
</style>
