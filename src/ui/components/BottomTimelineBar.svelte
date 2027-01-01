<script lang="ts">
    import { createEventDispatcher, onMount } from 'svelte';
    import type { NormalizedRoute, Waypoint } from '../../types/route';
    import type { RouteAnalysis, LegAnalysis } from '../../types/analysis';
    import { interpolatePositionAlongRoute } from '../../utils/geo';
    import { formatDegreesMinutes } from '../../utils/units';

    export let route: NormalizedRoute | null = null;
    export let analysis: RouteAnalysis | null = null;
    export let selectedWaypointIndex: number | null = null;
    export let isLocked: boolean = false;
    export let designSpeedKnots: number = 14.0;
    export let isAnalyzing: boolean = false;

    const dispatch = createEventDispatcher();

    let timelineContainer: HTMLDivElement;
    let isHoveringTimeline = false;
    let scrubberX = 0;
    let scrubberDistanceNm = 0;
    let scrubberTimeUtc = '';
    let scrubberLat = 0;
    let scrubberLon = 0;
    let scrubberBearing = 0;
    let scrubberRatio = 0;

    function getWindColor(knots: number): string {
        if (knots < 10) return '#10b981'; // Green
        if (knots < 18) return '#00d2d3'; // Cyan
        if (knots < 25) return '#f59e0b'; // Amber
        if (knots < 34) return '#f97316'; // Orange
        return '#ef4444'; // Red (Gale+)
    }

    function getWaveColor(m: number): string {
        if (m < 1.5) return 'rgba(2, 132, 199, 0.25)';
        if (m < 2.5) return 'rgba(245, 158, 11, 0.35)';
        if (m < 4.0) return 'rgba(249, 115, 22, 0.45)';
        return 'rgba(239, 68, 68, 0.6)';
    }

    function getWindArrow(deg: number): string {
        const d = (deg % 360 + 360) % 360;
        if (d >= 337.5 || d < 22.5) return '↓';
        if (d < 67.5) return '↙';
        if (d < 112.5) return '←';
        if (d < 157.5) return '↖';
        if (d < 202.5) return '↑';
        if (d < 247.5) return '↗';
        if (d < 292.5) return '→';
        return '↘';
    }

    function formatTimelineTime(utcStr?: string): { date: string; time: string } {
        if (!utcStr) return { date: '', time: '—' };
        const parts = utcStr.trim().split(/\s+/);
        // Expected format from formatUtcDateTime: "02 Jan 2027 14:30 UTC"
        if (parts.length >= 4 && /^\d{2}$/.test(parts[0]) && /^[A-Za-z]{3}$/.test(parts[1]) && /^\d{2}:\d{2}/.test(parts[3])) {
            return { date: `${parts[0]} ${parts[1]}`, time: `${parts[3].slice(0, 5)}Z` };
        }
        // Fallback for ISO-like "2027-01-02 14:30" or "2027-01-02T14:30Z"
        const isoMatch = utcStr.match(/^\d{4}-(\d{2}-\d{2})[T\s](\d{2}:\d{2})/);
        if (isoMatch) {
            return { date: isoMatch[1], time: `${isoMatch[2]}Z` };
        }
        return { date: '', time: utcStr.slice(0, 8) };
    }

    function getLegAvgTemp(leg: LegAnalysis): number | null {
        const vals = (leg.samples || [])
            .map((s) => s.weather?.airTemperatureC)
            .filter((v): v is number => typeof v === 'number' && isFinite(v));
        if (vals.length === 0) return null;
        return vals.reduce((a, b) => a + b, 0) / vals.length;
    }

    function getLegMaxGust(leg: LegAnalysis): number | null {
        const vals = (leg.samples || [])
            .map((s) => s.weather?.windGustKnots)
            .filter((v): v is number => typeof v === 'number' && isFinite(v));
        if (vals.length === 0) return null;
        return Math.max(...vals);
    }

    function getLegMaxPrecip(leg: LegAnalysis): number | null {
        const vals = (leg.samples || [])
            .map((s) => s.weather?.precipitationMm)
            .filter((v): v is number => typeof v === 'number' && isFinite(v));
        if (vals.length === 0) return null;
        return Math.max(...vals);
    }

    function handleMouseMove(e: MouseEvent) {
        if (!timelineContainer || !route || route.waypoints.length < 2) return;
        const rect = timelineContainer.getBoundingClientRect();
        const offsetX = Math.max(0, Math.min(e.clientX - rect.left, rect.width));
        scrubberX = offsetX;
        scrubberRatio = offsetX / rect.width;
        isHoveringTimeline = true;

        const totalDist = route.stats.totalDistanceNm || 1;
        scrubberDistanceNm = scrubberRatio * totalDist;

        // Interpolate Vessel Position along the polyline
        const pos = interpolatePositionAlongRoute(route.waypoints, scrubberDistanceNm);

        if (pos) {
            scrubberLat = pos.lat;
            scrubberLon = pos.lon;
            scrubberBearing = pos.bearing;

            // Estimate time based on design speed or analysis
            const totalHours = analysis ? analysis.summary.totalVoyageDurationHours : (totalDist / designSpeedKnots);
            const passedHours = scrubberRatio * totalHours;
            const depTime = new Date(route.metadata.departureTimeUtc || Date.now()).getTime();
            const currTime = new Date(depTime + passedHours * 3600 * 1000);
            scrubberTimeUtc = currTime.toUTCString().slice(5, 22);

            dispatch('scrubberMove', {
                distanceNm: scrubberDistanceNm,
                progressRatio: scrubberRatio,
                lat: pos.lat,
                lon: pos.lon,
                bearing: pos.bearing,
                timeUtc: scrubberTimeUtc,
                clientX: e.clientX
            });
        }
    }

    function handleMouseLeave() {
        isHoveringTimeline = false;
        dispatch('scrubberLeave');
    }

    function handleWpClick(wp: Waypoint, idx: number, e: MouseEvent) {
        e.stopPropagation();
        const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
        dispatch('waypointClick', { wp, idx, clientX: rect.left + rect.width / 2 });
    }

    function handleWpHover(wp: Waypoint, idx: number, e: MouseEvent) {
        e.stopPropagation();
        const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
        dispatch('waypointHover', { wp, idx, clientX: rect.left + rect.width / 2 });
    }
</script>

{#if route && route.waypoints && route.waypoints.length > 0}
    {@const totalDist = route.stats.totalDistanceNm}
    {@const legs = analysis?.legs || []}
    
    <div class="windy-bottom-bar" role="region" aria-label="Passage Weather Timeline">
        <!-- Left Summary Box -->
        <div class="summary-control-pane">
            <div class="dist-display">
                <span class="dist-num">{totalDist.toFixed(0)}</span>
                <span class="dist-unit">NM</span>
            </div>
            <div class="speed-control-row">
                <span>Speed:</span>
                <input
                    type="number"
                    step="0.5"
                    min="2"
                    max="40"
                    bind:value={designSpeedKnots}
                    on:change={() => dispatch('speedChanged', { speed: designSpeedKnots })}
                    class="speed-input"
                />
                <span>kt</span>
            </div>
            <button
                class="btn-analyze-bottom"
                class:analyzing={isAnalyzing}
                on:click={() => dispatch('analyzeRequested')}
                disabled={isAnalyzing}
            >
                {isAnalyzing ? '⟳ Calculating...' : '⚡ Re-Analyze'}
            </button>
        </div>

        <!-- Center Meteorological Timeline Table & Track -->
        <div
            class="timeline-main-canvas"
            bind:this={timelineContainer}
            on:mousemove={handleMouseMove}
            on:mouseleave={handleMouseLeave}
            role="slider"
            tabindex="0"
            aria-valuenow={scrubberDistanceNm}
            aria-valuemin="0"
            aria-valuemax={totalDist}
            aria-label="Interactive Route Timeline"
        >
            <!-- 1. Top Waypoint Track & Date Header -->
            <div class="timeline-date-track">
                <!-- Day separators / tick labels -->
                <div class="date-strip">
                    <span>DEP: {route.metadata.departurePort || route.waypoints[0].name} ({route.metadata.departureTimeUtc ? route.metadata.departureTimeUtc.replace('T', ' ').slice(0, 16) + 'Z' : 'Immediate'})</span>
                    <span class="center-tag">{analysis ? `🕒 Weather-Adjusted ETA: ${analysis.summary.weatherAdjustedEtaUtc}` : `🧭 ${route.stats.waypointCount} Waypoints &bull; ${totalDist.toFixed(0)} NM`}</span>
                    <span>ARR: {route.metadata.destinationPort || route.waypoints[route.waypoints.length - 1].name}</span>
                </div>

                <!-- Numbered Waypoint Circular Pins -->
                <div class="waypoint-pins-overlay">
                    {#each route.waypoints as wp, idx}
                        {@const wpDist = wp.cumulativeDistanceNm || (idx / (route.waypoints.length - 1)) * totalDist}
                        {@const leftPercent = (wpDist / totalDist) * 100}
                        {@const isStart = idx === 0}
                        {@const isDest = idx === route.waypoints.length - 1}
                        {@const isSelected = selectedWaypointIndex === idx}

                        <button
                            type="button"
                            class="wp-bubble-pin"
                            class:pin-start={isStart}
                            class:pin-dest={isDest}
                            class:is-active={isSelected}
                            class:is-locked={isSelected && isLocked}
                            style="left: {leftPercent}%;"
                            on:mouseenter={(e) => handleWpHover(wp, idx, e)}
                            on:click={(e) => handleWpClick(wp, idx, e)}
                            title="{wp.name || `WP ${wp.index || idx + 1}`}: {wpDist.toFixed(1)} NM"
                        >
                            {isStart ? '1' : isDest ? `${route.waypoints.length}` : (wp.index || idx + 1)}
                        </button>
                    {/each}
                </div>
            </div>

            <!-- 2. Multi-Row Weather Spectrum Grid -->
            {#if analysis && legs.length > 0}
                <div class="weather-table-rows">
                    <!-- Row 0: Timeline Date & Time (UTC) -->
                    <div class="w-row time-row">
                        <span class="row-label">Time UTC</span>
                        <div class="row-cells">
                            {#each legs as leg}
                                {@const tFmt = formatTimelineTime(leg.arrivalTimeUtc)}
                                <div class="cell font-mono time-cell" title="{leg.arrivalTimeUtc}">
                                    <span class="time-d">{tFmt.date}</span>
                                    <span class="time-h">{tFmt.time}</span>
                                </div>
                            {/each}
                        </div>
                    </div>

                    <!-- Row 1: Weather Condition Icon -->
                    <div class="w-row icon-row">
                        <span class="row-label">Weather</span>
                        <div class="row-cells">
                            {#each legs as leg}
                                <div class="cell">
                                    {#if leg.avgWaveHeightM >= 3.5 || leg.avgWindSpeedKnots >= 30}
                                        ⛈️
                                    {:else if leg.avgWaveHeightM >= 2.2 || leg.avgWindSpeedKnots >= 20}
                                        🌧️
                                    {:else if leg.avgWindSpeedKnots >= 14}
                                        🌤️
                                    {:else}
                                        ☀️
                                    {/if}
                                </div>
                            {/each}
                        </div>
                    </div>

                    <!-- Row 2: Temperature (°C) -->
                    <div class="w-row">
                        <span class="row-label">Temp °C</span>
                        <div class="row-cells">
                            {#each legs as leg}
                                {@const avgTemp = getLegAvgTemp(leg)}
                                <div class="cell font-mono">{avgTemp !== null ? `${Math.round(avgTemp)}°` : '—'}</div>
                            {/each}
                        </div>
                    </div>

                    <!-- Row 3: Rain (mm/h) with visual thickness fill bar -->
                    <div class="w-row rain-row">
                        <span class="row-label">Rain mm</span>
                        <div class="row-cells">
                            {#each legs as leg}
                                {@const rainVal = getLegMaxPrecip(leg)}
                                {#if rainVal !== null}
                                    <div class="cell font-mono rain-cell" title="{rainVal.toFixed(1)} mm/h">
                                        <div class="rain-bar-fill" style="width: {rainVal > 0 ? Math.min(100, Math.max(10, rainVal * 18)) : 0}%;"></div>
                                        <span class="rain-text">{rainVal.toFixed(1)}</span>
                                    </div>
                                {:else}
                                    <div class="cell font-mono" style="color: #64748b;">—</div>
                                {/if}
                            {/each}
                        </div>
                    </div>

                    <!-- Row 4: Wind Speed (kt) & Intensity Bar -->
                    <div class="w-row wind-speed-row">
                        <span class="row-label">Wind kt</span>
                        <div class="row-cells">
                            {#each legs as leg}
                                <div class="cell font-mono font-bold" style="background: {getWindColor(leg.avgWindSpeedKnots)}; color: #0b132b;">
                                    {leg.avgWindSpeedKnots.toFixed(0)}
                                </div>
                            {/each}
                        </div>
                    </div>

                    <!-- Row 5: Wind Gusts (kt) -->
                    <div class="w-row">
                        <span class="row-label">Gusts kt</span>
                        <div class="row-cells">
                            {#each legs as leg}
                                {@const maxGust = getLegMaxGust(leg)}
                                <div class="cell font-mono" style="color: {maxGust !== null ? '#fca5a5' : '#64748b'};">
                                    {maxGust !== null ? maxGust.toFixed(0) : '—'}
                                </div>
                            {/each}
                        </div>
                    </div>

                    <!-- Row 6: Wind Direction Arrows -->
                    <div class="w-row arrow-row">
                        <span class="row-label">Wind dir</span>
                        <div class="row-cells">
                            {#each legs as leg}
                                <div class="cell" title="{leg.dominantWindDirDeg.toFixed(0)}°">
                                    {getWindArrow(leg.dominantWindDirDeg)}
                                </div>
                            {/each}
                        </div>
                    </div>

                    <!-- Row 7: Significant Wave Height (m) -->
                    <div class="w-row wave-row">
                        <span class="row-label">Waves m</span>
                        <div class="row-cells">
                            {#each legs as leg}
                                <div class="cell font-mono font-bold" style="background: {getWaveColor(leg.avgWaveHeightM)}; color: #f1f5f9;">
                                    {leg.avgWaveHeightM.toFixed(1)}
                                </div>
                            {/each}
                        </div>
                    </div>
                </div>
            {:else}
                <div class="pre-analysis-timeline-placeholder">
                    <div class="placeholder-text">
                        <span>🧭 Route Loaded: <strong>{totalDist.toFixed(1)} NM</strong> &bull; <strong>{route.waypoints.length} Waypoints</strong></span>
                        <span style="color:#00d2d3;">Click "⚡ Re-Analyze" to populate real-time ECMWF weather matrix</span>
                    </div>
                </div>
            {/if}

            <!-- 3. Vertical Yellow Scrubber Cursor Line & Distance Badge -->
            {#if isHoveringTimeline}
                <div class="scrubber-line" style="left: {scrubberX}px;">
                    <div class="scrubber-badge">
                        <div class="badge-title">📍 {scrubberDistanceNm.toFixed(1)} NM <span class="badge-dtg">(DTG: {Math.max(0, totalDist - scrubberDistanceNm).toFixed(0)} NM)</span></div>
                        {#if scrubberTimeUtc}
                            <div class="badge-time">🕒 {scrubberTimeUtc}</div>
                        {/if}
                        {#if scrubberLat && scrubberLon}
                            <div class="badge-coords">{formatDegreesMinutes(scrubberLat, true)}, {formatDegreesMinutes(scrubberLon, false)} &bull; {scrubberBearing.toFixed(0)}°T</div>
                        {/if}
                    </div>
                </div>
            {/if}
        </div>
    </div>
{/if}

<style>
    .windy-bottom-bar {
        position: absolute;
        bottom: 0;
        left: 0;
        right: 420px; /* Space for right sidebar */
        height: 180px;
        background: rgba(15, 23, 42, 0.96);
        backdrop-filter: blur(16px);
        -webkit-backdrop-filter: blur(16px);
        border-top: 2px solid #00d2d3;
        box-shadow: 0 -6px 28px rgba(0, 0, 0, 0.85);
        display: flex;
        z-index: 1500;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        color: #f1f5f9;
        user-select: none;
        overflow: hidden;
    }

    @media (max-width: 768px) {
        .windy-bottom-bar {
            right: 0;
            bottom: 50vh;
            height: 160px;
        }
    }

    /* Left Controls Pane */
    .summary-control-pane {
        width: 140px;
        background: #0b132b;
        border-right: 1px solid #1e293b;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        padding: 8px 10px;
        flex-shrink: 0;
    }

    .dist-display {
        display: flex;
        align-items: baseline;
        gap: 4px;
    }
    .dist-num {
        font-size: 20px;
        font-weight: 900;
        color: #ffffff;
        font-family: monospace;
    }
    .dist-unit {
        font-size: 11px;
        font-weight: 700;
        color: #00d2d3;
    }

    .speed-control-row {
        display: flex;
        align-items: center;
        gap: 4px;
        font-size: 10.5px;
        color: #94a3b8;
    }

    .speed-input {
        width: 44px;
        background: #1e293b;
        border: 1px solid #334155;
        color: #00d2d3;
        font-weight: bold;
        font-size: 11px;
        border-radius: 4px;
        padding: 2px 4px;
        text-align: center;
    }

    .btn-analyze-bottom {
        background: #0284c7;
        color: #ffffff;
        border: none;
        padding: 6px 8px;
        border-radius: 4px;
        font-weight: 700;
        font-size: 11px;
        cursor: pointer;
        transition: all 0.2s;
    }
    .btn-analyze-bottom:hover { background: #0369a1; }
    .btn-analyze-bottom.analyzing { background: #f59e0b; }

    /* Center Main Canvas */
    .timeline-main-canvas {
        flex: 1;
        display: flex;
        flex-direction: column;
        position: relative;
        overflow: hidden;
        cursor: crosshair;
        background: #060a17;
    }

    /* Date & Waypoint Track Header */
    .timeline-date-track {
        height: 32px;
        background: #0f172a;
        border-bottom: 1px solid #1e293b;
        position: relative;
        display: flex;
        align-items: center;
    }

    .date-strip {
        width: 100%;
        display: flex;
        justify-content: space-between;
        padding: 0 14px;
        font-size: 9.5px;
        font-weight: 700;
        color: #94a3b8;
        pointer-events: none;
    }
    .center-tag { color: #38bdf8; }

    .waypoint-pins-overlay {
        position: absolute;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        pointer-events: none;
    }

    .wp-bubble-pin {
        position: absolute;
        top: 5px;
        transform: translateX(-50%);
        width: 20px;
        height: 20px;
        border-radius: 50%;
        background: #dc2626;
        color: #ffffff;
        font-size: 9.5px;
        font-weight: 800;
        border: 2px solid #ffffff;
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        pointer-events: auto;
        box-shadow: 0 2px 6px rgba(0, 0, 0, 0.7);
        transition: transform 0.15s, background 0.15s;
        z-index: 10;
    }

    .wp-bubble-pin:hover {
        transform: translateX(-50%) scale(1.3);
        background: #00d2d3;
        color: #0b132b;
        z-index: 20;
    }

    .wp-bubble-pin.pin-start { background: #16a34a; }
    .wp-bubble-pin.pin-dest { background: #dc2626; }
    .wp-bubble-pin.is-active {
        background: #00d2d3;
        color: #0b132b;
        transform: translateX(-50%) scale(1.35);
        box-shadow: 0 0 12px #00d2d3;
    }
    .wp-bubble-pin.is-locked {
        background: #10b981;
        box-shadow: 0 0 14px #10b981;
    }

    /* Weather Table Rows */
    .weather-table-rows {
        flex: 1;
        display: flex;
        flex-direction: column;
        justify-content: space-around;
        padding: 2px 0;
    }

    .w-row {
        display: flex;
        align-items: center;
        height: 18px;
        border-bottom: 1px solid rgba(30, 41, 59, 0.4);
    }
    .w-row:last-child { border-bottom: none; }

    .row-label {
        width: 60px;
        font-size: 8.5px;
        font-weight: 700;
        color: #64748b;
        text-transform: uppercase;
        padding-left: 6px;
        flex-shrink: 0;
    }

    .row-cells {
        flex: 1;
        display: flex;
        height: 100%;
    }

    .cell {
        flex: 1;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 9.5px;
        text-align: center;
        border-right: 1px solid rgba(30, 41, 59, 0.3);
    }

    .time-row {
        height: 20px;
        background: rgba(30, 41, 59, 0.4);
    }
    .time-cell {
        display: flex;
        flex-direction: column;
        line-height: 1.1;
        font-size: 8px;
        color: #94a3b8;
    }
    .time-d { color: #cbd5e1; font-weight: 700; }
    .time-h { color: #38bdf8; font-size: 7.5px; }

    .rain-cell {
        position: relative;
        background: rgba(14, 165, 233, 0.08);
        overflow: hidden;
    }
    .rain-bar-fill {
        position: absolute;
        left: 0;
        top: 0;
        bottom: 0;
        background: rgba(56, 189, 248, 0.4);
        border-right: 1px solid #38bdf8;
        pointer-events: none;
    }
    .rain-text {
        position: relative;
        z-index: 2;
        font-weight: bold;
        color: #38bdf8;
        font-size: 9px;
    }

    .icon-row { height: 22px; }
    .arrow-row .cell { font-size: 12px; color: #38bdf8; font-weight: bold; }

    .font-mono { font-family: monospace; }
    .font-bold { font-weight: bold; }

    /* Scrubber Cursor Line */
    .scrubber-line {
        position: absolute;
        top: 0;
        bottom: 0;
        width: 2px;
        background: #facc15; /* Yellow scrubber */
        box-shadow: 0 0 8px #facc15;
        pointer-events: none;
        z-index: 100;
    }

    .scrubber-badge {
        position: absolute;
        top: 2px;
        left: 50%;
        transform: translateX(-50%);
        background: #0f172a;
        border: 1.5px solid #facc15;
        color: #ffffff;
        padding: 3px 8px;
        border-radius: 5px;
        font-size: 9px;
        font-weight: 700;
        white-space: nowrap;
        box-shadow: 0 4px 14px rgba(0, 0, 0, 0.9);
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 1px;
    }
    .badge-title {
        font-weight: 800;
        color: #facc15;
        font-size: 9.5px;
    }
    .badge-dtg {
        color: #94a3b8;
        font-weight: 600;
        font-size: 8px;
    }
    .badge-time {
        font-size: 8.5px;
        font-weight: 800;
        color: #38bdf8;
        font-family: monospace;
    }
    .badge-coords {
        font-size: 8px;
        color: #cbd5e1;
        font-family: monospace;
    }

    .pre-analysis-timeline-placeholder {
        flex: 1;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 20px;
    }
    .placeholder-text {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 6px;
        font-size: 12px;
        color: #94a3b8;
    }
</style>
