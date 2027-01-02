<script lang="ts">
    import { onMount, onDestroy } from 'svelte';
    import { getPointForecastData } from '@windy/fetch';
    import { registerWindyFetcher } from './weather/weatherProvider';
    import type {
        NormalizedRoute,
        ValidationReport,
        SpeedUnit,
        DistanceUnit,
        ForecastModelType,
        OptimizationMode,
        OptimizationWeights,
        Waypoint
    } from './types';
    import type {
        RouteAnalysis,
        RouteComparison,
        OptimizationResult,
        OptimizationProgress,
        LegAnalysis
    } from './types';
    import type { TropicalCyclone } from './types/hazards';

    import PlanTab from './ui/tabs/PlanTab.svelte';
    import WeatherTab from './ui/tabs/WeatherTab.svelte';
    import RoutingTab from './ui/tabs/RoutingTab.svelte';
    import EtaTab from './ui/tabs/EtaTab.svelte';
    import HazardTab from './ui/tabs/HazardTab.svelte';
    import CompareTab from './ui/tabs/CompareTab.svelte';
    import ExportTab from './ui/tabs/ExportTab.svelte';
    import SettingsTab from './ui/tabs/SettingsTab.svelte';
    import AboutTab from './ui/tabs/AboutTab.svelte';

    import BottomTimelineBar from './ui/components/BottomTimelineBar.svelte';

    import { autoFixWaypoints } from './route/routeValidator';
    import { normalizeRoute } from './route/routeNormalizer';
    import { calculateRouteAnalysis } from './analysis/etaCalculator';
    import { optimizeWeatherRoute } from './routing/routeOptimizer';
    import { compareRoutes } from './analysis/comparisonEngine';
    import { getActiveCyclones } from './hazards/cycloneMonitor';
    import { RouteMapRenderer } from './map/mapRenderer';

    type TabType = 'PLAN' | 'WEATHER' | 'ROUTING' | 'ETA' | 'HAZARDS' | 'COMPARE' | 'EXPORT' | 'SETTINGS' | 'ABOUT';
    let activeTab: TabType = 'PLAN';

    let route: NormalizedRoute | null = null;
    let originalRoute: NormalizedRoute | null = null;
    let optimizedRoute: NormalizedRoute | null = null;
    let validation: ValidationReport | null = null;

    let originalAnalysis: RouteAnalysis | null = null;
    let optimizedAnalysis: RouteAnalysis | null = null;
    let comparison: RouteComparison | null = null;

    let activeCyclones: TropicalCyclone[] = [];
    let isAnalyzing: boolean = false;
    let isOptimizing: boolean = false;
    let optimizationProgress: OptimizationProgress | null = null;
    let optimizationResult: OptimizationResult | null = null;

    let designSpeedKnots: number = 13.5;
    let vesselType: string = 'Container Vessel';
    let departureTimezoneOffsetHours: number = 7;
    let departureTimeUtc: string = new Date().toISOString().slice(0, 16);
    let selectedModel: ForecastModelType = 'ecmwf';
    let speedUnit: SpeedUnit = 'KNOTS';
    let distanceUnit: DistanceUnit = 'NM';
    let debugMode: boolean = false;
    let sidebarTheme: 'light' | 'dark' = 'light';

    let mapRenderer: RouteMapRenderer | null = null;

    // Interactive Waypoint Sync State
    let hoveredWaypoint: { wp: Waypoint; idx: number; leg?: LegAnalysis; clientX?: number } | null = null;
    let lockedWaypoint: { wp: Waypoint; idx: number; leg?: LegAnalysis; clientX?: number } | null = null;

    $: activePopupWaypoint = lockedWaypoint || hoveredWaypoint;
    $: selectedWaypointIndex = activePopupWaypoint ? activePopupWaypoint.idx : null;

    onMount(async () => {
        try {
            if (typeof getPointForecastData === 'function') {
                registerWindyFetcher(getPointForecastData);
            }
        } catch {
            // Standalone / non-Windy runtime
        }
        mapRenderer = new RouteMapRenderer({
            onClick: (wp, idx, leg) => {
                handleWaypointClick({ detail: { wp, idx, leg, clientX: window.innerWidth / 2 } });
            },
            onHover: (wp, idx, leg, clientX) => {
                handleWaypointHover({ detail: { wp, idx, leg, clientX } });
            },
            onLeave: () => {
                handleWaypointLeave();
            }
        });

        try {
            activeCyclones = await getActiveCyclones();
            if (mapRenderer) mapRenderer.renderHazards(activeCyclones);
        } catch (e) {
            console.error('Cyclone fetch error:', e);
        }

        if (route) {
            mapRenderer.renderOriginalRoute(route, originalAnalysis || undefined);
        }

        window.addEventListener('keydown', handleGlobalKeydown);
    });

    onDestroy(() => {
        window.removeEventListener('keydown', handleGlobalKeydown);
        if (mapRenderer) {
            mapRenderer.destroy();
            mapRenderer = null;
        }
    });

    function handleGlobalKeydown(e: KeyboardEvent) {
        if (e.key === 'Escape') {
            lockedWaypoint = null;
            hoveredWaypoint = null;
            if (mapRenderer) mapRenderer.unhighlightWaypoint();
        }
    }

    export let onopen: ((params?: any) => void) | undefined = (params?: any) => {
        if (debugMode) console.log('WeatherPlanShip opened with params:', params);
        if (mapRenderer && route) {
            mapRenderer.renderOriginalRoute(route, originalAnalysis || undefined);
        }
    };

    export let onclose: (() => void) | undefined = () => {
        if (debugMode) console.log('WeatherPlanShip closed');
    };

    function handleRouteLoaded(e: CustomEvent<{ route: NormalizedRoute; validation?: ValidationReport }>) {
        const loadedRoute = e.detail.route;
        if (loadedRoute.metadata.designSpeedKnots && loadedRoute.metadata.designSpeedKnots > 0) {
            designSpeedKnots = loadedRoute.metadata.designSpeedKnots;
        }
        if (loadedRoute.metadata.vesselType) {
            vesselType = loadedRoute.metadata.vesselType;
        }
        if (loadedRoute.metadata.departureTimezoneOffsetHours !== undefined) {
            departureTimezoneOffsetHours = loadedRoute.metadata.departureTimezoneOffsetHours;
        }
        route = normalizeRoute(loadedRoute.waypoints, {
            ...loadedRoute.metadata,
            designSpeedKnots,
            vesselType,
            departureTimezoneOffsetHours
        });
        originalRoute = route;
        validation = e.detail.validation || null;
        optimizedRoute = null;
        originalAnalysis = null;
        optimizedAnalysis = null;
        comparison = null;
        optimizationResult = null;
        hoveredWaypoint = null;
        lockedWaypoint = null;

        if (mapRenderer && route) {
            mapRenderer.renderOriginalRoute(route);
        }
        // NO auto analysis on load! User clicks Analyze manually.
    }

    function handleAutoFix() {
        if (!route) return;
        const fixed = autoFixWaypoints(route.waypoints);
        route = normalizeRoute(fixed, { ...route.metadata, designSpeedKnots, vesselType, departureTimezoneOffsetHours });
        originalRoute = route;
        if (mapRenderer) mapRenderer.renderOriginalRoute(route);
    }

    async function runAnalysis() {
        if (!route || isAnalyzing) return;
        isAnalyzing = true;
        try {
            // Strictly enforce active designSpeedKnots, vesselType, departureTimezoneOffsetHours
            route = normalizeRoute(route.waypoints, {
                ...route.metadata,
                designSpeedKnots: Number(designSpeedKnots),
                vesselType,
                departureTimeUtc: route.metadata.departureTimeUtc || new Date().toISOString(),
                departureTimezoneOffsetHours
            });
            originalAnalysis = await calculateRouteAnalysis(route, {
                model: selectedModel,
                cyclones: activeCyclones
            });

            if (mapRenderer) {
                mapRenderer.renderOriginalRoute(route, originalAnalysis);
            }
        } catch (err) {
            console.error('Weather analysis error:', err);
        } finally {
            isAnalyzing = false;
        }
    }

    async function handleOptimize(e: CustomEvent<{ mode: OptimizationMode; weights: OptimizationWeights }>) {
        if (!route || isOptimizing) return;
        isOptimizing = true;
        optimizationProgress = null;

        try {
            const res = await optimizeWeatherRoute(route, {
                mode: e.detail.mode,
                customWeights: e.detail.weights,
                cyclones: activeCyclones,
                onProgress: (p) => { optimizationProgress = p; }
            });

            optimizationResult = res;
            optimizedRoute = res.optimizedRoute;

            if (mapRenderer && optimizedRoute) {
                mapRenderer.renderOptimizedRoute(optimizedRoute);
            }

            // Calculate weather analysis for optimized route
            if (optimizedRoute) {
                optimizedAnalysis = await calculateRouteAnalysis(optimizedRoute, {
                    model: selectedModel,
                    cyclones: activeCyclones
                });

                if (originalAnalysis && optimizedAnalysis) {
                    comparison = compareRoutes(originalAnalysis, optimizedAnalysis);
                }
            }
        } catch (err) {
            console.error('Route optimization error:', err);
        } finally {
            isOptimizing = false;
        }
    }

    function handleSpeedChanged(e: CustomEvent<{ speed: number }>) {
        designSpeedKnots = e.detail.speed;
        if (route) {
            route = normalizeRoute(route.waypoints, { ...route.metadata, designSpeedKnots });
            if (originalAnalysis) {
                runAnalysis();
            } else if (mapRenderer) {
                mapRenderer.renderOriginalRoute(route);
            }
        }
    }

    function handleVesselTypeChanged(e: CustomEvent<{ vesselType: string }>) {
        vesselType = e.detail.vesselType;
        if (route) {
            route = normalizeRoute(route.waypoints, { ...route.metadata, vesselType });
            if (originalAnalysis) {
                runAnalysis();
            }
        }
    }

    function handleDepartureChanged(e: CustomEvent<{ departure: string; offset: number }>) {
        departureTimeUtc = e.detail.departure;
        departureTimezoneOffsetHours = e.detail.offset !== undefined ? e.detail.offset : departureTimezoneOffsetHours;
        if (route) {
            route = normalizeRoute(route.waypoints, {
                ...route.metadata,
                departureTimeUtc,
                departureTimezoneOffsetHours
            });
            if (originalAnalysis) {
                runAnalysis();
            }
        }
    }

    function handleSettingsChanged(e: CustomEvent<any>) {
        selectedModel = e.detail.model;
        speedUnit = e.detail.speedUnit;
        distanceUnit = e.detail.distanceUnit;
        debugMode = e.detail.debugMode;
        if (route && originalAnalysis) runAnalysis();
    }

    function handleWaypointHover(e: { detail: { wp: Waypoint; idx: number; leg?: LegAnalysis; clientX?: number } }) {
        hoveredWaypoint = e.detail;
        if (!lockedWaypoint && mapRenderer) {
            mapRenderer.highlightWaypoint(e.detail.idx, false);
        }
    }

    function handleWaypointLeave() {
        hoveredWaypoint = null;
        if (!lockedWaypoint && mapRenderer) {
            mapRenderer.unhighlightWaypoint();
        }
    }

    function handleWaypointClick(e: { detail: { wp: Waypoint; idx: number; leg?: LegAnalysis; clientX?: number } }) {
        if (lockedWaypoint && lockedWaypoint.idx === e.detail.idx) {
            lockedWaypoint = null;
            if (mapRenderer) mapRenderer.unhighlightWaypoint();
        } else {
            lockedWaypoint = e.detail;
            if (mapRenderer) mapRenderer.highlightWaypoint(e.detail.idx, true);
        }
    }

    let lastWindyTimestampUpdate = 0;

    function handleScrubberMove(e: CustomEvent<{ distanceNm: number; lat: number; lon: number; bearing: number; timeUtc: string; timestampMs?: number }>) {
        if (mapRenderer) {
            mapRenderer.setVesselScrubberPosition(
                e.detail.lat,
                e.detail.lon,
                e.detail.bearing,
                e.detail.distanceNm,
                e.detail.timeUtc
            );
        }

        // Sync Windy's live map weather layer timestamp with the scrubber ETA (like Windy Route Planner)
        const ts = e.detail.timestampMs;
        if (ts && typeof ts === 'number' && !Number.isNaN(ts)) {
            const now = Date.now();
            if (now - lastWindyTimestampUpdate > 120) {
                lastWindyTimestampUpdate = now;
                try {
                    const wStore = (window as any).W?.store;
                    if (wStore && typeof wStore.set === 'function') {
                        wStore.set('timestamp', ts);
                    }
                } catch {
                    // Ignore in standalone / non-Windy mode
                }
            }
        }
    }

    function handleScrubberLeave() {
        if (mapRenderer) {
            mapRenderer.clearVesselScrubber();
        }
    }

    function closePlugin() {
        try {
            const bcast = (window as any).W?.broadcast || (window as any).bcast;
            if (bcast && typeof bcast.fire === 'function') {
                bcast.fire('rqstClose', 'windy-plugin-weatherplanship');
            } else if (bcast && typeof bcast.emit === 'function') {
                bcast.emit('rqstClose', 'windy-plugin-weatherplanship');
            }
            if ((window as any).W?.plugins?.['windy-plugin-weatherplanship']?.close) {
                (window as any).W.plugins['windy-plugin-weatherplanship'].close();
            }
        } catch (err) {
            console.log('Close request handled');
        }
    }
</script>

<div class="weatherplanship-container" class:theme-light={sidebarTheme === 'light'}>
    <!-- Top Header -->
    <header class="plugin-header">
        <div class="header-brand">
            <span class="brand-icon">⚓</span>
            <div class="brand-text">
                <span class="brand-title">WeatherPlanShip</span>
                <span class="brand-sub">IMO Passage Planning • @c.wijaya.t</span>
            </div>
        </div>
        <div class="header-actions">
            {#if isAnalyzing}
                <span class="status-badge pulse">⟳ Weather API...</span>
            {:else if isOptimizing}
                <span class="status-badge pulse">⟳ Optimizing A*...</span>
            {:else if originalAnalysis}
                <span class="status-badge badge-ready">✓ Analyzed</span>
            {/if}
            <button
                class="theme-btn"
                on:click={() => (sidebarTheme = sidebarTheme === 'light' ? 'dark' : 'light')}
                title={sidebarTheme === 'light' ? 'Switch to Dark theme' : 'Switch to Light theme'}
            >
                {sidebarTheme === 'light' ? '🌙' : '☀️'}
            </button>
            <button class="close-btn" on:click={closePlugin} title="Close WeatherPlanShip">✕</button>
        </div>
    </header>

    <!-- Compact 2-Row Maritime Navigation Grid -->
    <nav class="plugin-nav-grid">
        <div class="nav-row">
            <button class="nav-btn" class:active={activeTab === 'PLAN'} on:click={() => activeTab = 'PLAN'}>
                📍 PLAN
            </button>
            <button class="nav-btn" class:active={activeTab === 'WEATHER'} on:click={() => activeTab = 'WEATHER'}>
                🌤️ WEATHER
            </button>
            <button class="nav-btn" class:active={activeTab === 'ROUTING'} on:click={() => activeTab = 'ROUTING'}>
                🚢 ROUTING
            </button>
            <button class="nav-btn" class:active={activeTab === 'ETA'} on:click={() => activeTab = 'ETA'}>
                ⏱️ ETA
            </button>
        </div>

        <div class="nav-row">
            <button class="nav-btn" class:active={activeTab === 'HAZARDS'} on:click={() => activeTab = 'HAZARDS'}>
                ⚠️ HAZARDS
            </button>
            <button class="nav-btn" class:active={activeTab === 'COMPARE'} on:click={() => activeTab = 'COMPARE'}>
                ⚖️ COMPARE
            </button>
            <button class="nav-btn" class:active={activeTab === 'EXPORT'} on:click={() => activeTab = 'EXPORT'}>
                💾 EXPORT
            </button>
            <button class="nav-btn" class:active={activeTab === 'SETTINGS'} on:click={() => activeTab = 'SETTINGS'}>
                ⚙️ SETTINGS
            </button>
            <button class="nav-btn" class:active={activeTab === 'ABOUT'} on:click={() => activeTab = 'ABOUT'}>
                ℹ️ ABOUT
            </button>
        </div>
    </nav>

    <!-- Main Tab Viewport -->
    <main class="plugin-body">
        {#if activeTab === 'PLAN'}
            <PlanTab
                {route}
                {validation}
                {designSpeedKnots}
                {vesselType}
                {departureTimeUtc}
                {departureTimezoneOffsetHours}
                {isAnalyzing}
                on:routeLoaded={handleRouteLoaded}
                on:autoFixRequested={handleAutoFix}
                on:analyzeRequested={runAnalysis}
                on:speedChanged={handleSpeedChanged}
                on:vesselTypeChanged={handleVesselTypeChanged}
                on:departureChanged={handleDepartureChanged}
            />
        {:else if activeTab === 'WEATHER'}
            <WeatherTab analysis={originalAnalysis} />
        {:else if activeTab === 'ROUTING'}
            <RoutingTab
                {route}
                {isOptimizing}
                {optimizationProgress}
                {optimizationResult}
                on:optimizeRequested={handleOptimize}
            />
        {:else if activeTab === 'ETA'}
            <EtaTab analysis={originalAnalysis} />
        {:else if activeTab === 'HAZARDS'}
            <HazardTab
                cyclones={activeCyclones}
                hazardAssessment={originalAnalysis ? originalAnalysis.summary.hazardAssessment : null}
            />
        {:else if activeTab === 'COMPARE'}
            <CompareTab {comparison} />
        {:else if activeTab === 'EXPORT'}
            <ExportTab
                analysis={originalAnalysis}
                {comparison}
                {optimizedRoute}
            />
        {:else if activeTab === 'SETTINGS'}
            <SettingsTab
                {selectedModel}
                {speedUnit}
                {distanceUnit}
                {debugMode}
                on:settingsChanged={handleSettingsChanged}
            />
        {:else if activeTab === 'ABOUT'}
            <AboutTab />
        {/if}
    </main>

    <!-- Footer -->
    <footer class="plugin-footer">
        <div>WeatherPlanShip &bull; Created by <strong>@c.wijaya.t</strong> (GitHub: <strong>@rcwpt</strong>)</div>
    </footer>
</div>

<!-- Interactive Bottom Timeline / Waypoint Bar (Overlaid on Bottom of Screen) -->
{#if route}
    <BottomTimelineBar
        {route}
        analysis={originalAnalysis}
        {selectedWaypointIndex}
        isLocked={!!lockedWaypoint}
        {designSpeedKnots}
        {isAnalyzing}
        on:waypointHover={handleWaypointHover}
        on:waypointLeave={handleWaypointLeave}
        on:waypointClick={handleWaypointClick}
        on:scrubberMove={handleScrubberMove}
        on:scrubberLeave={handleScrubberLeave}
        on:speedChanged={handleSpeedChanged}
        on:analyzeRequested={runAnalysis}
    />
{/if}

<style>
    :global(.onwindy-plugin-weatherplanship),
    :global(#plugin-windy-plugin-weatherplanship),
    :global([data-plugin="windy-plugin-weatherplanship"]) {
        background-color: #0b132b !important;
        background: #0b132b !important;
        width: 400px !important;
        max-width: calc(100vw - 80px) !important;
        box-shadow: -4px 0 24px rgba(0, 0, 0, 0.7) !important;
    }

    .close-btn {
        background: rgba(255, 255, 255, 0.05);
        border: 1px solid #475569;
        color: #94a3b8;
        border-radius: 4px;
        width: 24px;
        height: 24px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        font-size: 12px;
        font-weight: 700;
        margin-left: 6px;
    }

    .close-btn:hover {
        background: #ef4444;
        color: #ffffff;
        border-color: #ef4444;
    }

    .weatherplanship-container {
        display: flex;
        flex-direction: column;
        height: 100%;
        width: 100%;
        background-color: #0b132b;
        color: #f1f5f9;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
        box-sizing: border-box;
        overflow: hidden;
    }

    .plugin-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 10px 14px;
        background: #0f172a;
        border-bottom: 1px solid #1e293b;
    }

    .header-brand {
        display: flex;
        align-items: center;
        gap: 8px;
    }

    .brand-icon {
        font-size: 20px;
    }

    .brand-text {
        display: flex;
        flex-direction: column;
    }

    .brand-title {
        font-size: 14px;
        font-weight: 800;
        color: #00d2d3;
        letter-spacing: 0.5px;
    }

    .brand-sub {
        font-size: 9.5px;
        color: #94a3b8;
    }

    .header-actions {
        display: flex;
        align-items: center;
        gap: 6px;
    }

    .status-badge {
        font-size: 10px;
        padding: 2px 8px;
        border-radius: 12px;
        background: #1e293b;
        color: #38bdf8;
        font-weight: 600;
    }

    .badge-ready {
        background: rgba(16, 185, 129, 0.15);
        color: #10b981;
        border: 1px solid rgba(16, 185, 129, 0.3);
    }

    .pulse {
        animation: pulseAnimation 1.5s infinite;
    }

    @keyframes pulseAnimation {
        0% { opacity: 0.6; }
        50% { opacity: 1; }
        100% { opacity: 0.6; }
    }

    /* 2-Row Compact Maritime Navigation Grid */
    .plugin-nav-grid {
        display: flex;
        flex-direction: column;
        gap: 3px;
        background: #0f172a;
        padding: 4px 6px;
        border-bottom: 1px solid #1e293b;
        flex-shrink: 0;
    }

    .nav-row {
        display: flex;
        gap: 3px;
        width: 100%;
    }

    .nav-btn {
        flex: 1;
        padding: 6px 4px;
        font-size: 10.5px;
        font-weight: 700;
        color: #94a3b8;
        background: rgba(255, 255, 255, 0.03);
        border: 1px solid #1e293b;
        border-radius: 4px;
        cursor: pointer;
        transition: all 0.15s;
        white-space: nowrap;
        text-align: center;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 2px;
    }

    .nav-btn:hover {
        color: #f1f5f9;
        background: rgba(255, 255, 255, 0.08);
        border-color: #334155;
    }

    .nav-btn.active {
        color: #00d2d3;
        background: #162032;
        border-color: #00d2d3;
        box-shadow: 0 0 8px rgba(0, 210, 211, 0.2);
    }

    .plugin-body {
        flex: 1;
        overflow-y: auto;
        padding: 12px;
    }

    .plugin-footer {
        padding: 8px 12px;
        background: #0f172a;
        border-top: 1px solid #1e293b;
        font-size: 10px;
        color: #64748b;
        text-align: center;
        flex-shrink: 0;
    }

    .plugin-footer strong {
        color: #94a3b8;
    }

    .theme-btn {
        background: rgba(255, 255, 255, 0.08);
        border: 1px solid #475569;
        color: #f1f5f9;
        border-radius: 4px;
        width: 24px;
        height: 24px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        font-size: 12px;
    }

    /* ── LIGHT THEME (DEFAULT, MATCHES WINDY BOTTOM BAR) ── */
    .weatherplanship-container.theme-light {
        background-color: #f8fafc;
        color: #0f172a;
    }
    .weatherplanship-container.theme-light .plugin-header {
        background: #ffffff;
        border-bottom: 1px solid #cbd5e1;
    }
    .weatherplanship-container.theme-light .brand-title {
        color: #b91c1c;
    }
    .weatherplanship-container.theme-light .brand-sub {
        color: #475569;
    }
    .weatherplanship-container.theme-light .theme-btn,
    .weatherplanship-container.theme-light .close-btn {
        background: #f1f5f9;
        border-color: #cbd5e1;
        color: #0f172a;
    }
    .weatherplanship-container.theme-light .close-btn:hover {
        background: #dc2626;
        border-color: #dc2626;
        color: #ffffff;
    }
    .weatherplanship-container.theme-light .plugin-nav-grid {
        background: #f1f5f9;
        border-bottom: 1px solid #cbd5e1;
    }
    .weatherplanship-container.theme-light .nav-btn {
        background: #ffffff;
        border-color: #cbd5e1;
        color: #334155;
    }
    .weatherplanship-container.theme-light .nav-btn:hover {
        background: #e2e8f0;
        color: #0f172a;
    }
    .weatherplanship-container.theme-light .nav-btn.active {
        background: #b91c1c;
        border-color: #b91c1c;
        color: #ffffff;
        box-shadow: none;
    }
    .weatherplanship-container.theme-light .plugin-body {
        background: #f8fafc;
        color: #0f172a;
    }
    .weatherplanship-container.theme-light .plugin-footer {
        background: #ffffff;
        border-top: 1px solid #cbd5e1;
        color: #64748b;
    }
    .weatherplanship-container.theme-light .plugin-footer strong {
        color: #0f172a;
    }
    /* Override dark card surfaces inside tabs when light theme is active */
    .weatherplanship-container.theme-light :global(.section-card),
    .weatherplanship-container.theme-light :global(.action-card),
    .weatherplanship-container.theme-light :global(.empty-state),
    .weatherplanship-container.theme-light :global(.overall-risk-card),
    .weatherplanship-container.theme-light :global(.export-box),
    .weatherplanship-container.theme-light :global(.stat-card),
    .weatherplanship-container.theme-light :global(.summary-card),
    .weatherplanship-container.theme-light :global(.card),
    .weatherplanship-container.theme-light :global(.eta-hero-card),
    .weatherplanship-container.theme-light :global(.about-hero-card),
    .weatherplanship-container.theme-light :global(.leg-detail-card),
    .weatherplanship-container.theme-light :global(.explanation-card),
    .weatherplanship-container.theme-light :global(.breakdown-box),
    .weatherplanship-container.theme-light :global(.model-option),
    .weatherplanship-container.theme-light :global(.disclaimer-card),
    .weatherplanship-container.theme-light :global(.schedule-summary-badge),
    .weatherplanship-container.theme-light :global(.result-box),
    .weatherplanship-container.theme-light :global(.cy-action),
    .weatherplanship-container.theme-light :global(.progress-bar-bg) {
        background: #ffffff !important;
        border-color: #cbd5e1 !important;
        color: #0f172a !important;
    }
    .weatherplanship-container.theme-light :global(.disclaimer-card) {
        background: #f1f5f9 !important;
        border-left-color: #0284c7 !important;
        color: #334155 !important;
    }
    .weatherplanship-container.theme-light :global(.schedule-summary-badge) {
        background: #eff6ff !important;
        border-color: #bfdbfe !important;
        border-left-color: #0284c7 !important;
        color: #0f172a !important;
    }
    .weatherplanship-container.theme-light :global(.leg-detail-card) {
        background: #f8fafc !important;
        border-color: #0284c7 !important;
    }
    .weatherplanship-container.theme-light :global(.explanation-card),
    .weatherplanship-container.theme-light :global(.result-box) {
        background: #f0fdf4 !important;
        border-color: #16a34a !important;
    }
    .weatherplanship-container.theme-light :global(.model-option.selected) {
        background: #fef2f2 !important;
        border-color: #b91c1c !important;
    }
    .weatherplanship-container.theme-light :global(.breakdown-box) {
        background: #ffffff !important;
        border-color: #cbd5e1 !important;
    }
    .weatherplanship-container.theme-light :global(.card-title) {
        color: #b91c1c !important;
    }
    .weatherplanship-container.theme-light :global(.card-desc),
    .weatherplanship-container.theme-light :global(.empty-desc),
    .weatherplanship-container.theme-light :global(.exp-desc),
    .weatherplanship-container.theme-light :global(.mode-desc),
    .weatherplanship-container.theme-light :global(.model-desc),
    .weatherplanship-container.theme-light :global(.detail-meta),
    .weatherplanship-container.theme-light :global(.hero-label),
    .weatherplanship-container.theme-light :global(.hero-sub),
    .weatherplanship-container.theme-light :global(.label),
    .weatherplanship-container.theme-light :global(.sub),
    .weatherplanship-container.theme-light :global(.preset-label),
    .weatherplanship-container.theme-light :global(.table-footer),
    .weatherplanship-container.theme-light :global(.result-bullets),
    .weatherplanship-container.theme-light :global(.progress-label) {
        color: #475569 !important;
    }
    .weatherplanship-container.theme-light :global(.empty-title),
    .weatherplanship-container.theme-light :global(.exp-title),
    .weatherplanship-container.theme-light :global(.h-title),
    .weatherplanship-container.theme-light :global(.mode-name),
    .weatherplanship-container.theme-light :global(.model-name),
    .weatherplanship-container.theme-light :global(.detail-title),
    .weatherplanship-container.theme-light :global(.s-header),
    .weatherplanship-container.theme-light :global(.val),
    .weatherplanship-container.theme-light :global(.hero-val),
    .weatherplanship-container.theme-light :global(.b-row),
    .weatherplanship-container.theme-light :global(.route-header-info),
    .weatherplanship-container.theme-light :global(.about-subtitle),
    .weatherplanship-container.theme-light :global(.features-list),
    .weatherplanship-container.theme-light :global(.features-list strong),
    .weatherplanship-container.theme-light :global(.recommendation-text),
    .weatherplanship-container.theme-light :global(.reasons-list),
    .weatherplanship-container.theme-light :global(.result-summary),
    .weatherplanship-container.theme-light :global(.checkbox-row),
    .weatherplanship-container.theme-light :global(.cy-name),
    .weatherplanship-container.theme-light :global(.cy-grid strong) {
        color: #0f172a !important;
    }
    .weatherplanship-container.theme-light :global(.app-title) {
        color: #b91c1c !important;
    }
    .weatherplanship-container.theme-light :global(.app-tagline),
    .weatherplanship-container.theme-light :global(.b-title),
    .weatherplanship-container.theme-light :global(.reasons-title),
    .weatherplanship-container.theme-light :global(.result-hint),
    .weatherplanship-container.theme-light :global(.link) {
        color: #0369a1 !important;
    }
    .weatherplanship-container.theme-light :global(.text-cyan) {
        color: #0369a1 !important;
    }
    .weatherplanship-container.theme-light :global(.text-amber) {
        color: #b45309 !important;
    }
    .weatherplanship-container.theme-light :global(.text-emerald) {
        color: #047857 !important;
    }
    .weatherplanship-container.theme-light :global(.text-rose) {
        color: #be123c !important;
    }
    .weatherplanship-container.theme-light :global(.hazard-item),
    .weatherplanship-container.theme-light :global(.cyclone-card) {
        background: #f8fafc !important;
        border-color: #cbd5e1 !important;
        color: #0f172a !important;
    }
    .weatherplanship-container.theme-light :global(.cy-header),
    .weatherplanship-container.theme-light :global(.detail-header),
    .weatherplanship-container.theme-light :global(.b-title) {
        border-bottom-color: #cbd5e1 !important;
    }
    .weatherplanship-container.theme-light :global(.cy-grid) {
        color: #475569 !important;
    }
    .weatherplanship-container.theme-light :global(.alert-warning) {
        background: #fffbeb !important;
        border-color: #f59e0b !important;
        color: #92400e !important;
    }
    .weatherplanship-container.theme-light :global(.alert-error) {
        background: #fef2f2 !important;
        border-color: #dc2626 !important;
        color: #991b1b !important;
    }
    .weatherplanship-container.theme-light :global(.preset-chip),
    .weatherplanship-container.theme-light :global(.wave-tag),
    .weatherplanship-container.theme-light :global(.tag) {
        background: #e0f2fe !important;
        border-color: #7dd3fc !important;
        color: #0369a1 !important;
    }
    .weatherplanship-container.theme-light :global(.preset-chip:hover) {
        background: #bae6fd !important;
        border-color: #0284c7 !important;
        color: #0c4a6e !important;
    }
    .weatherplanship-container.theme-light :global(.btn-outline) {
        border-color: #94a3b8 !important;
        color: #334155 !important;
    }
    .weatherplanship-container.theme-light :global(.eta-hero-card .hero-col.highlight) {
        border-left-color: #cbd5e1 !important;
        border-right-color: #cbd5e1 !important;
    }
    .weatherplanship-container.theme-light :global(.hero-divider) {
        color: #64748b !important;
    }
    .weatherplanship-container.theme-light :global(.progress-bar-fill) {
        background: #0284c7 !important;
    }
    .weatherplanship-container.theme-light :global(input),
    .weatherplanship-container.theme-light :global(select),
    .weatherplanship-container.theme-light :global(textarea) {
        background: #ffffff !important;
        border-color: #cbd5e1 !important;
        color: #0f172a !important;
    }

    /* Fix remaining dark navy buttons/cards/banners across all 9 tabs in Light mode */
    .weatherplanship-container.theme-light :global(.btn-secondary),
    .weatherplanship-container.theme-light :global(.sample-btn),
    .weatherplanship-container.theme-light :global(.mode-card),
    .weatherplanship-container.theme-light :global(.model-card),
    .weatherplanship-container.theme-light :global(.stat-box),
    .weatherplanship-container.theme-light :global(.detail-card),
    .weatherplanship-container.theme-light :global(.eta-banner),
    .weatherplanship-container.theme-light :global(.eta-summary-card),
    .weatherplanship-container.theme-light :global(.local-time-banner),
    .weatherplanship-container.theme-light :global(.note-box),
    .weatherplanship-container.theme-light :global(.hero-banner),
    .weatherplanship-container.theme-light :global(.author-card),
    .weatherplanship-container.theme-light :global(.info-card) {
        background: #ffffff !important;
        border-color: #cbd5e1 !important;
        color: #0f172a !important;
    }
    .weatherplanship-container.theme-light :global(.btn-secondary:hover),
    .weatherplanship-container.theme-light :global(.sample-btn:hover),
    .weatherplanship-container.theme-light :global(.mode-card:hover),
    .weatherplanship-container.theme-light :global(.model-card:hover) {
        background: #f1f5f9 !important;
        color: #0f172a !important;
    }
    .weatherplanship-container.theme-light :global(.mode-card.active),
    .weatherplanship-container.theme-light :global(.model-card.active) {
        background: #fef2f2 !important;
        border-color: #b91c1c !important;
        color: #0f172a !important;
    }

    /* Fix dark table headers & low-contrast body rows in Light mode */
    .weatherplanship-container.theme-light :global(table thead th),
    .weatherplanship-container.theme-light :global(table th) {
        background: #e2e8f0 !important;
        color: #0f172a !important;
        border-color: #cbd5e1 !important;
    }
    .weatherplanship-container.theme-light :global(table tbody td),
    .weatherplanship-container.theme-light :global(table td) {
        color: #1e293b !important;
        border-color: #e2e8f0 !important;
    }
    .weatherplanship-container.theme-light :global(table tbody tr:hover) {
        background: #f1f5f9 !important;
    }
    .weatherplanship-container.theme-light :global(table tbody tr.active),
    .weatherplanship-container.theme-light :global(table tbody tr.selected) {
        background: #fee2e2 !important;
        color: #0f172a !important;
    }

    /* Fix white-on-white / faint grey text in WEATHER, ROUTING, HAZARDS, SETTINGS, ABOUT */
    .weatherplanship-container.theme-light :global(label),
    .weatherplanship-container.theme-light :global(strong),
    .weatherplanship-container.theme-light :global(h2),
    .weatherplanship-container.theme-light :global(h3),
    .weatherplanship-container.theme-light :global(h4),
    .weatherplanship-container.theme-light :global(.leg-detail-title),
    .weatherplanship-container.theme-light :global(.risk-summary),
    .weatherplanship-container.theme-light :global(.h-desc),
    .weatherplanship-container.theme-light :global(.h-loc),
    .weatherplanship-container.theme-light :global(.stat-value),
    .weatherplanship-container.theme-light :global(.info-value),
    .weatherplanship-container.theme-light :global(.cap-title),
    .weatherplanship-container.theme-light :global(.checkbox-label) {
        color: #0f172a !important;
    }
    .weatherplanship-container.theme-light :global(.stat-label),
    .weatherplanship-container.theme-light :global(.info-label),
    .weatherplanship-container.theme-light :global(.cap-desc),
    .weatherplanship-container.theme-light :global(.meta-text),
    .weatherplanship-container.theme-light :global(.slider-label) {
        color: #334155 !important;
    }
</style>
