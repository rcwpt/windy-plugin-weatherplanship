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

    function getWaveTextColor(m: number): string {
        return m >= 2.5 ? '#ffffff' : '#0f172a';
    }

    function getWpCumDist(wp: Waypoint, idx: number, totalCount: number, totalDist: number): number {
        const val = (wp as Waypoint & { cumulativeDistanceNm?: number }).cumulativeDistanceNm;
        if (typeof val === 'number' && isFinite(val)) return val;
        return (idx / Math.max(1, totalCount - 1)) * totalDist;
    }

    function getVisiblePinIndices(wps: Waypoint[], totalDist: number): Set<number> {
        const keep = new Set<number>();
        if (!wps.length) return keep;
        keep.add(0);
        keep.add(wps.length - 1);
        const denom = totalDist > 0 ? totalDist : 1;
        let lastPct = 0;
        const minGapPct = wps.length > 18 ? 6.5 : 4.2;
        for (let i = 1; i < wps.length - 1; i++) {
            const dist = getWpCumDist(wps[i], i, wps.length, denom);
            const pct = (dist / denom) * 100;
            if (pct - lastPct >= minGapPct && 100 - pct >= minGapPct) {
                keep.add(i);
                lastPct = pct;
            }
        }
        return keep;
    }

    $: visiblePins = route ? getVisiblePinIndices(route.waypoints, route.stats.totalDistanceNm) : new Set<number>();
    $: trackMinWidth = analysis && analysis.legs.length > 0 ? Math.max(0, analysis.legs.length * 48 + 66) : 0;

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
                timestampMs: currTime.getTime(),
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

    // Portal the bottom bar to document.body so it spans across the Windy map
    // instead of being clipped inside Windy's 400px right-hand sidebar pane.
    function portalToBody(node: HTMLElement) {
        document.body.appendChild(node);
        return {
            destroy() {
                if (node.parentNode) {
                    node.parentNode.removeChild(node);
                }
            }
        };
    }
</script>

{#if route && route.waypoints && route.waypoints.length > 0}
    {@const totalDist = route.stats.totalDistanceNm}
    {@const legs = analysis?.legs || []}
    
    <div class="windy-bottom-bar" use:portalToBody role="region" aria-label="Passage Weather Timeline">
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
                    <span class="center-tag">{analysis ? `🕒 ETA: ${analysis.summary.weatherAdjustedEtaUtc}` : `🧭 ${route.stats.waypointCount} WPs • ${totalDist.toFixed(0)} NM`}</span>
                    <span>ARR: {route.metadata.destinationPort || route.waypoints[route.waypoints.length - 1].name}</span>
                </div>

                <!-- Numbered Waypoint Circular Pins (collision-culled) -->
                <div class="waypoint-pins-overlay">
                    {#each route.waypoints as wp, idx}
                        {#if visiblePins.has(idx)}
                            {@const wpDist = getWpCumDist(wp, idx, route.waypoints.length, totalDist)}
                            {@const leftPercent = totalDist > 0 ? (wpDist / totalDist) * 100 : 0}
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
                        {/if}
                    {/each}
                </div>
            </div>

            <!-- 2. Multi-Row Weather Spectrum Grid (Horizontally scrollable when dense) -->
            {#if analysis && legs.length > 0}
                <div class="weather-table-scroll">
                    <div class="weather-table-rows" style="min-width: {trackMinWidth}px;">
                        <!-- Row 0: Timeline Date & Time (UTC) -->
                        <div class="w-row time-row">
                            <span class="row-label">Time UTC</span>
                            <div class="row-cells">
                                {#each legs as leg}
                                    {@const tFmt = formatTimelineTime(leg.arrivalTimeUtc)}
                                    <div class="cell font-mono time-cell" title="{leg.to.name} — {leg.arrivalTimeUtc}">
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

                        <!-- Row 3: Rain (mm/h) -->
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
                                        <div class="cell font-mono" style="color: #94a3b8;">—</div>
                                    {/if}
                                {/each}
                            </div>
                        </div>

                        <!-- Row 4: Wind Speed (kt) -->
                        <div class="w-row wind-speed-row">
                            <span class="row-label">Wind kt</span>
                            <div class="row-cells">
                                {#each legs as leg}
                                    <div class="cell font-mono font-bold" style="background: {getWindColor(leg.avgWindSpeedKnots)}; color: #0f172a;">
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
                                    <div class="cell font-mono" style="color: {maxGust !== null ? '#b91c1c' : '#94a3b8'}; font-weight: {maxGust !== null ? '600' : '400'};">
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
                                    <div class="cell font-mono font-bold" style="background: {getWaveColor(leg.avgWaveHeightM)}; color: {getWaveTextColor(leg.avgWaveHeightM)};">
                                        {leg.avgWaveHeightM.toFixed(1)}
                                    </div>
                                {/each}
                            </div>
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
        position: fixed;
        bottom: 0;
        left: 0;
        right: var(--wps-sidebar-width, 400px);
        height: 222px;
        background: #ffffff;
        border-top: 1px solid #cbd5e1;
        box-shadow: 0 -2px 10px rgba(0, 0, 0, 0.2);
        display: flex;
        z-index: 2500;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        color: #1e293b;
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
        width: 132px;
        background: #f8fafc;
        border-right: 1px solid #e2e8f0;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        padding: 10px 10px 8px;
        flex-shrink: 0;
    }

    .dist-display {
        display: flex;
        align-items: baseline;
        gap: 4px;
    }
    .dist-num {
        font-size: 20px;
        font-weight: 700;
        color: #0f172a;
        font-variant-numeric: tabular-nums;
    }
    .dist-unit {
        font-size: 11px;
        font-weight: 600;
        color: #475569;
    }

    .speed-control-row {
        display: flex;
        align-items: center;
        gap: 4px;
        font-size: 11px;
        color: #475569;
    }

    .speed-input {
        width: 44px;
        background: #ffffff;
        border: 1px solid #cbd5e1;
        color: #0f172a;
        font-weight: 600;
        font-size: 11px;
        border-radius: 3px;
        padding: 2px 4px;
        text-align: center;
    }

    .btn-analyze-bottom {
        background: #d32f2f;
        color: #ffffff;
        border: none;
        padding: 5px 8px;
        border-radius: 3px;
        font-weight: 600;
        font-size: 11px;
        cursor: pointer;
        transition: background 0.15s;
    }
    .btn-analyze-bottom:hover { background: #b71c1c; }
    .btn-analyze-bottom.analyzing { background: #d97706; }

    /* Center Main Canvas */
    .timeline-main-canvas {
        flex: 1;
        display: flex;
        flex-direction: column;
        position: relative;
        overflow: hidden;
        cursor: crosshair;
        background: #ffffff;
    }

    /* Date & Waypoint Track Header (Windy-style grey strip + red waypoint track) */
    .timeline-date-track {
        height: 36px;
        background: #6b7280;
        border-bottom: 2px solid #d32f2f;
        position: relative;
        display: flex;
        align-items: flex-start;
        padding-top: 4px;
        flex-shrink: 0;
    }

    .date-strip {
        width: 100%;
        display: flex;
        justify-content: space-between;
        gap: 8px;
        padding: 0 12px;
        font-size: 9.5px;
        font-weight: 600;
        color: #f8fafc;
        pointer-events: none;
        white-space: nowrap;
        overflow: hidden;
    }
    .date-strip span {
        overflow: hidden;
        text-overflow: ellipsis;
    }
    .center-tag { color: #fef08a; flex-shrink: 0; }

    .waypoint-pins-overlay {
        position: absolute;
        top: 0;
        left: 12px;
        right: 12px;
        bottom: 0;
        pointer-events: none;
    }

    .wp-bubble-pin {
        position: absolute;
        top: 24px;
        transform: translateX(-50%);
        width: 18px;
        height: 18px;
        border-radius: 50%;
        background: #b91c1c;
        color: #ffffff;
        font-size: 9px;
        font-weight: 700;
        border: 1.5px solid #ffffff;
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        pointer-events: auto;
        box-shadow: 0 1px 3px rgba(0, 0, 0, 0.35);
        transition: transform 0.12s, background 0.12s;
        z-index: 10;
    }

    .wp-bubble-pin:hover {
        transform: translateX(-50%) scale(1.2);
        background: #0f172a;
        z-index: 20;
    }

    .wp-bubble-pin.pin-start { background: #15803d; }
    .wp-bubble-pin.pin-dest { background: #b91c1c; }
    .wp-bubble-pin.is-active {
        background: #0f172a;
        transform: translateX(-50%) scale(1.25);
    }
    .wp-bubble-pin.is-locked {
        background: #15803d;
    }

    /* Weather Table Rows */
    .weather-table-scroll {
        flex: 1;
        overflow-x: auto;
        overflow-y: hidden;
        padding-top: 9px;
        padding-bottom: 6px;
    }

    .weather-table-rows {
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        height: 100%;
        width: 100%;
        padding-bottom: 2px;
    }

    .w-row {
        display: flex;
        align-items: center;
        height: 19px;
        border-bottom: 1px solid #f1f5f9;
        flex-shrink: 0;
    }
    .w-row:last-child { border-bottom: none; }

    .row-label {
        width: 66px;
        font-size: 9.5px;
        font-weight: 600;
        color: #475569;
        padding-left: 8px;
        flex-shrink: 0;
        position: sticky;
        left: 0;
        background: #f8fafc;
        z-index: 5;
        height: 100%;
        display: flex;
        align-items: center;
        border-right: 1px solid #e2e8f0;
    }

    .row-cells {
        flex: 1;
        display: flex;
        height: 100%;
    }

    .cell {
        flex: 1;
        min-width: 42px;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 9.5px;
        text-align: center;
        color: #0f172a;
        border-right: 1px dashed #e2e8f0;
        white-space: nowrap;
        padding: 0 2px;
    }

    .time-row {
        height: 24px;
        background: #f1f5f9;
    }
    .time-cell {
        display: flex;
        flex-direction: column;
        justify-content: center;
        line-height: 1.1;
        font-size: 8px;
        color: #334155;
        white-space: nowrap;
    }
    .time-d { color: #0f172a; font-weight: 700; white-space: nowrap; }
    .time-h { color: #475569; font-size: 7.5px; white-space: nowrap; }

    .rain-cell {
        position: relative;
        background: #f8fafc;
        overflow: hidden;
    }
    .rain-bar-fill {
        position: absolute;
        left: 0;
        top: 0;
        bottom: 0;
        background: rgba(56, 189, 248, 0.35);
        border-right: 1px solid #0284c7;
        pointer-events: none;
    }
    .rain-text {
        position: relative;
        z-index: 2;
        font-weight: 600;
        color: #0369a1;
        font-size: 9px;
    }

    .icon-row { height: 22px; }
    .arrow-row .cell { font-size: 12px; color: #334155; font-weight: 700; }

    .font-mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
    .font-bold { font-weight: 700; }

    /* Scrubber Cursor Line (Windy amber line) */
    .scrubber-line {
        position: absolute;
        top: 0;
        bottom: 0;
        width: 2px;
        background: #eab308;
        pointer-events: none;
        z-index: 100;
    }

    .scrubber-badge {
        position: absolute;
        top: 2px;
        left: 50%;
        transform: translateX(-50%);
        background: #eab308;
        color: #0f172a;
        padding: 2px 7px;
        border-radius: 3px;
        font-size: 9px;
        font-weight: 700;
        white-space: nowrap;
        box-shadow: 0 2px 6px rgba(0, 0, 0, 0.25);
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 1px;
    }
    .badge-title {
        font-weight: 700;
        color: #0f172a;
        font-size: 9.5px;
    }
    .badge-dtg {
        color: #334155;
        font-weight: 600;
        font-size: 8px;
    }
    .badge-time {
        font-size: 8.5px;
        font-weight: 700;
        color: #0f172a;
        font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    }
    .badge-coords {
        font-size: 8px;
        color: #1e293b;
        font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
        font-weight: 600;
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
