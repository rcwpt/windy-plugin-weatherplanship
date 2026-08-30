<script lang="ts">
    import { createEventDispatcher, onMount, afterUpdate } from 'svelte';
    import type { NormalizedRoute } from '../../types/route';
    import type { RouteAnalysis } from '../../types/analysis';

    export let route: NormalizedRoute | null = null;
    export let analysis: RouteAnalysis | null = null;
    export let selectedWaypointIndex: number | null = null;
    export let isLocked: boolean = false;
    export let designSpeedKnots: number = 14.0;

    const dispatch = createEventDispatcher();

    let scrollContainer: HTMLDivElement;
    let hoverDebounceTimer: any = null;

    function handleMouseEnter(wp: any, idx: number, event: MouseEvent) {
        if (hoverDebounceTimer) clearTimeout(hoverDebounceTimer);
        hoverDebounceTimer = setTimeout(() => {
            const target = event.currentTarget as HTMLElement;
            const rect = target.getBoundingClientRect();
            const clientX = rect.left + rect.width / 2;
            dispatch('waypointHover', { wp, idx, clientX, target });
        }, 80); // 80ms fast & responsive debounce
    }

    function handleMouseLeave() {
        if (hoverDebounceTimer) clearTimeout(hoverDebounceTimer);
        hoverDebounceTimer = setTimeout(() => {
            if (!isLocked) {
                dispatch('waypointLeave');
            }
        }, 180);
    }

    function handleClick(wp: any, idx: number, event: MouseEvent) {
        const target = event.currentTarget as HTMLElement;
        const rect = target.getBoundingClientRect();
        const clientX = rect.left + rect.width / 2;
        dispatch('waypointClick', { wp, idx, clientX });
    }

    // Auto-scroll when selectedWaypointIndex changes from map interactions
    export function scrollToWaypoint(idx: number) {
        if (!scrollContainer) return;
        const pill = scrollContainer.querySelector(`[data-wp-index="${idx}"]`) as HTMLElement;
        if (pill) {
            pill.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
        }
    }

    $: if (selectedWaypointIndex !== null) {
        scrollToWaypoint(selectedWaypointIndex);
    }
</script>

{#if route && route.waypoints && route.waypoints.length > 0}
    <div class="bottom-timeline-bar">
        <!-- Route Summary Pill on the left -->
        <div class="timeline-summary-pill">
            <div class="summary-top">
                <span class="icon">⚓</span>
                <strong class="route-name">{route.metadata.routeName || 'Voyage Passage Plan'}</strong>
            </div>
            <div class="summary-meta">
                <span>{route.stats.totalDistanceNm.toFixed(0)} NM</span>
                <span>&bull;</span>
                <span>{route.stats.waypointCount} WPs</span>
                {#if analysis}
                    <span>&bull;</span>
                    <span class="text-emerald">ETA {analysis.summary.weatherAdjustedEtaUtc.split(' ')[1] || ''} UTC</span>
                {/if}
            </div>
        </div>

        <!-- Waypoint Horizontal Scroll Track -->
        <div class="timeline-track" role="region" aria-label="Waypoint Navigation Track" bind:this={scrollContainer} on:mouseleave={handleMouseLeave}>
            {#each route.waypoints as wp, idx}
                {@const leg = analysis?.legs[idx]}
                {@const isStart = idx === 0}
                {@const isDest = idx === route.waypoints.length - 1}
                {@const isSelected = selectedWaypointIndex === idx}
                {@const sog = leg?.avgEstimatedSogKnots || designSpeedKnots}
                {@const isFaster = sog >= (designSpeedKnots - 0.1)}

                <button
                    type="button"
                    class="wp-pill"
                    class:is-active={isSelected}
                    class:is-locked={isSelected && isLocked}
                    data-wp-index={idx}
                    on:mouseenter={(e) => handleMouseEnter(wp, idx, e)}
                    on:click={(e) => handleClick(wp, idx, e)}
                >
                    <!-- Node Circle -->
                    <span
                        class="wp-node"
                        class:node-start={isStart}
                        class:node-dest={isDest}
                        style="{leg && !isStart && !isDest ? `background: ${isFaster ? '#10b981' : '#ef4444'};` : ''}"
                    >
                        {isStart ? 'S' : isDest ? 'D' : wp.index || idx + 1}
                    </span>

                    <!-- Label & Info -->
                    <div class="wp-label-group">
                        <span class="wp-lbl-name">{wp.name || `WP ${wp.index || idx + 1}`}</span>
                        {#if leg}
                            <span class="wp-lbl-sub" style="color: {isFaster ? '#10b981' : '#ef4444'};">
                                {sog.toFixed(1)} kn &bull; {leg.avgWaveHeightM.toFixed(1)}m
                            </span>
                        {:else if wp.legDistanceNm}
                            <span class="wp-lbl-sub">{wp.legDistanceNm.toFixed(0)} NM</span>
                        {/if}
                    </div>

                    <!-- Active Glow Bar -->
                    {#if isSelected}
                        <div class="active-indicator"></div>
                    {/if}
                </button>
            {/each}
        </div>
    </div>
{/if}

<style>
    .bottom-timeline-bar {
        position: absolute;
        bottom: 0;
        left: 0;
        right: 420px; /* Leave space for sidebar */
        height: 62px;
        background: rgba(11, 19, 43, 0.92);
        backdrop-filter: blur(14px);
        -webkit-backdrop-filter: blur(14px);
        border-top: 1px solid #1e293b;
        box-shadow: 0 -4px 20px rgba(0, 0, 0, 0.6);
        display: flex;
        align-items: center;
        z-index: 1500;
        padding: 0 12px;
        gap: 12px;
        user-select: none;
        overflow: hidden;
    }

    @media (max-width: 768px) {
        .bottom-timeline-bar {
            right: 0;
            bottom: 50vh;
        }
    }

    .timeline-summary-pill {
        display: flex;
        flex-direction: column;
        justify-content: center;
        background: #162032;
        border: 1px solid #22344d;
        border-radius: 6px;
        padding: 4px 10px;
        min-width: 140px;
        max-width: 160px;
        flex-shrink: 0;
    }

    .summary-top {
        display: flex;
        align-items: center;
        gap: 5px;
    }

    .icon {
        font-size: 12px;
    }

    .route-name {
        font-size: 11px;
        color: #00d2d3;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
    }

    .summary-meta {
        font-size: 9.5px;
        color: #94a3b8;
        display: flex;
        gap: 4px;
        margin-top: 1px;
    }

    .text-emerald {
        color: #10b981 !important;
        font-weight: bold;
    }

    /* Scrollable Waypoint Track */
    .timeline-track {
        display: flex;
        align-items: center;
        gap: 6px;
        overflow-x: auto;
        overflow-y: hidden;
        height: 100%;
        flex: 1;
        padding: 4px 2px;
        scrollbar-width: thin;
        scrollbar-color: #334155 transparent;
    }

    .timeline-track::-webkit-scrollbar {
        height: 4px;
    }
    .timeline-track::-webkit-scrollbar-thumb {
        background: #334155;
        border-radius: 2px;
    }

    /* Waypoint Button Pill */
    .wp-pill {
        display: flex;
        align-items: center;
        gap: 6px;
        background: rgba(30, 41, 59, 0.7);
        border: 1px solid #334155;
        border-radius: 6px;
        padding: 4px 8px;
        cursor: pointer;
        transition: all 0.15s cubic-bezier(0.16, 1, 0.3, 1);
        flex-shrink: 0;
        position: relative;
        color: #f1f5f9;
        text-align: left;
    }

    .wp-pill:hover {
        background: #1e293b;
        border-color: #00d2d3;
        transform: translateY(-2px);
        box-shadow: 0 4px 12px rgba(0, 210, 211, 0.25);
    }

    .wp-pill.is-active {
        background: #0f172a;
        border-color: #00d2d3;
        box-shadow: 0 0 14px rgba(0, 210, 211, 0.4);
    }

    .wp-pill.is-locked {
        border-color: #10b981;
        box-shadow: 0 0 14px rgba(16, 185, 129, 0.5);
    }

    .wp-node {
        width: 20px;
        height: 20px;
        border-radius: 50%;
        background: #00d2d3;
        color: #0b132b;
        font-size: 10px;
        font-weight: 800;
        display: flex;
        align-items: center;
        justify-content: center;
        border: 1.5px solid #ffffff;
        flex-shrink: 0;
    }

    .node-start { background: #10b981 !important; color: #fff !important; }
    .node-dest { background: #ef4444 !important; color: #fff !important; }

    .wp-label-group {
        display: flex;
        flex-direction: column;
        min-width: 55px;
    }

    .wp-lbl-name {
        font-size: 10.5px;
        font-weight: 700;
        color: #f1f5f9;
        white-space: nowrap;
    }

    .wp-lbl-sub {
        font-size: 8.5px;
        color: #94a3b8;
        white-space: nowrap;
        font-family: monospace;
    }

    .active-indicator {
        position: absolute;
        bottom: 0;
        left: 4px;
        right: 4px;
        height: 2px;
        background: #00d2d3;
        border-radius: 2px;
    }

    .is-locked .active-indicator {
        background: #10b981;
    }
</style>
