<svelte:options accessors={true} />

<script context="module" lang="ts">
    import config from './pluginConfig';
    export const __pluginConfig = config;
    export { config };
    export const name = config.name;
    export const pluginConfig = config;
</script>

<script lang="ts">
    import { onMount, onDestroy } from 'svelte';
    import type { NormalizedRoute, ValidationReport } from './types/route';
    import type { RouteAnalysis, RouteComparison } from './types/analysis';
    import type { OptimizationResult, OptimizationProgress, OptimizationMode, OptimizationWeights } from './types/routing';
    import type { ForecastModelType } from './types/weather';
    import type { TropicalCyclone } from './types/hazards';
    import type { SpeedUnit, DistanceUnit } from './utils/units';

    import PlanTab from './ui/tabs/PlanTab.svelte';
    import WeatherTab from './ui/tabs/WeatherTab.svelte';
    import RoutingTab from './ui/tabs/RoutingTab.svelte';
    import EtaTab from './ui/tabs/EtaTab.svelte';
    import HazardTab from './ui/tabs/HazardTab.svelte';
    import CompareTab from './ui/tabs/CompareTab.svelte';
    import ExportTab from './ui/tabs/ExportTab.svelte';
    import SettingsTab from './ui/tabs/SettingsTab.svelte';
    import AboutTab from './ui/tabs/AboutTab.svelte';

    import { RouteMapRenderer } from './map/mapRenderer';
    import { calculateRouteAnalysis } from './analysis/etaCalculator';
    import { optimizeWeatherRoute } from './routing/routeOptimizer';
    import { compareRoutes } from './analysis/comparisonEngine';
    import { getActiveCyclones } from './hazards/cycloneMonitor';
    import { autoFixWaypoints } from './route/routeValidator';
    import { normalizeRoute } from './route/routeNormalizer';

    type TabId = 'PLAN' | 'WEATHER' | 'ROUTING' | 'ETA' | 'HAZARDS' | 'COMPARE' | 'EXPORT' | 'SETTINGS' | 'ABOUT';

    let activeTab: TabId = 'PLAN';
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
    let departureTimeUtc: string = new Date().toISOString().slice(0, 16);
    let selectedModel: ForecastModelType = 'ecmwf';
    let speedUnit: SpeedUnit = 'KNOTS';
    let distanceUnit: DistanceUnit = 'NM';
    let debugMode: boolean = false;

    let mapRenderer: RouteMapRenderer | null = null;

    let selectedWaypoint: { wp: Waypoint; idx: number; leg?: any } | null = null;

    onMount(async () => {
        mapRenderer = new RouteMapRenderer((wp, idx, leg) => {
            selectedWaypoint = { wp, idx, leg };
            if (debugMode) console.log('Waypoint clicked on map:', wp);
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
    });

    onDestroy(() => {
        if (mapRenderer) {
            mapRenderer.destroy();
            mapRenderer = null;
        }
    });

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
        route = e.detail.route;
        originalRoute = e.detail.route;
        validation = e.detail.validation || null;
        optimizedRoute = null;
        originalAnalysis = null;
        optimizedAnalysis = null;
        comparison = null;
        optimizationResult = null;
        selectedWaypoint = null;

        if (mapRenderer && route) {
            mapRenderer.renderOriginalRoute(route);
        }
        // Do NOT auto-run analysis! User reviews and clicks Analyze manually.
    }

    function handleAutoFix() {
        if (!route) return;
        const fixed = autoFixWaypoints(route.waypoints);
        route = normalizeRoute(fixed, route.metadata);
        originalRoute = route;
        if (mapRenderer) mapRenderer.renderOriginalRoute(route);
    }

    async function runAnalysis() {
        if (!route || isAnalyzing) return;
        isAnalyzing = true;
        try {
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
            runAnalysis();
        }
    }

    function handleDepartureChanged(e: CustomEvent<{ departure: string }>) {
        departureTimeUtc = e.detail.departure;
        if (route) {
            route = normalizeRoute(route.waypoints, {
                ...route.metadata,
                departureTimeUtc: new Date(departureTimeUtc).toISOString()
            });
            runAnalysis();
        }
    }

    function handleSettingsChanged(e: CustomEvent<any>) {
        selectedModel = e.detail.model;
        speedUnit = e.detail.speedUnit;
        distanceUnit = e.detail.distanceUnit;
        debugMode = e.detail.debugMode;
        if (route) runAnalysis();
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
        } catch (e) {
            console.warn('Close plugin error:', e);
        }
    }
</script>

<div class="weatherplanship-root">
    <!-- Header -->
    <header class="plugin-header">
        <div class="header-left">
            <div class="logo">⚓</div>
            <div>
                <div class="plugin-title">WEATHERPLANSHIP</div>
                <div class="plugin-tagline">Commercial Marine Weather Routing & Passage Plan</div>
            </div>
        </div>
        <div class="header-right">
            <span class="status-chip" class:status-ready={route !== null}>
                {route ? `${route.stats.totalDistanceNm.toFixed(0)} NM` : 'No Route'}
            </span>
            <button class="close-btn" on:click={closePlugin} title="Close WeatherPlanShip">
                ✕
            </button>
        </div>
    </header>

    <!-- Navigation Tabs (2-Row Compact Maritime Grid) -->
    <nav class="plugin-nav">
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
                ⚠️ HAZARDS {#if originalAnalysis?.summary.hazardAssessment.highestRisk && originalAnalysis.summary.hazardAssessment.highestRisk !== 'SAFE'}🚨{/if}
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

    <!-- Active Tab Body -->
    <main class="plugin-body">
        {#if activeTab === 'PLAN'}
            <PlanTab
                {route}
                {validation}
                {designSpeedKnots}
                {departureTimeUtc}
                {isAnalyzing}
                on:routeLoaded={handleRouteLoaded}
                on:autoFixRequested={handleAutoFix}
                on:speedChanged={handleSpeedChanged}
                on:departureChanged={handleDepartureChanged}
                on:analyzeRequested={runAnalysis}
            />
        {:else if activeTab === 'WEATHER'}
            <WeatherTab analysis={originalAnalysis} />
        {:else if activeTab === 'ROUTING'}
            <RoutingTab
                {route}
                {isOptimizing}
                progress={optimizationProgress}
                {optimizationResult}
                on:optimizeRequested={handleOptimize}
            />
        {:else if activeTab === 'ETA'}
            <EtaTab analysis={originalAnalysis} />
        {:else if activeTab === 'HAZARDS'}
            <HazardTab hazardAssessment={originalAnalysis?.summary.hazardAssessment || null} />
        {:else if activeTab === 'COMPARE'}
            <CompareTab {comparison} />
        {:else if activeTab === 'EXPORT'}
            <ExportTab analysis={originalAnalysis} {comparison} />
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

    <!-- Live Interactive Waypoint Inspector Card / Drawer -->
    {#if selectedWaypoint}
        {@const wp = selectedWaypoint.wp}
        {@const leg = selectedWaypoint.leg || originalAnalysis?.legs[selectedWaypoint.idx]}
        <div class="live-wp-drawer">
            <div class="drawer-header">
                <div class="drawer-title-group">
                    <span class="wp-badge">{selectedWaypoint.idx === 0 ? 'START' : selectedWaypoint.idx === (route?.waypoints.length || 0) - 1 ? 'DEST' : `WP ${wp.index}`}</span>
                    <strong class="drawer-name">{wp.name || `Waypoint #${wp.index}`}</strong>
                </div>
                <button class="drawer-close-btn" on:click={() => selectedWaypoint = null} title="Close Inspector">✕</button>
            </div>

            <div class="drawer-coords">
                🌐 <b>{wp.lat.toFixed(4)}°, {wp.lon.toFixed(4)}°</b>
                {#if wp.legDistanceNm}
                    &bull; Next: <b>{wp.legDistanceNm.toFixed(1)} NM</b> @ <b>{wp.legBearingDeg?.toFixed(1)}°</b>
                {/if}
            </div>

            {#if leg}
                <div class="drawer-metrics-grid">
                    <div class="drawer-metric-box">
                        <span class="m-lbl">SOG Realized</span>
                        <b class="m-val" style="color: {leg.avgEstimatedSogKnots >= designSpeedKnots - 0.1 ? '#10b981' : '#ef4444'};">
                            {leg.avgEstimatedSogKnots.toFixed(1)} kn
                        </b>
                        <span class="m-sub">({leg.avgEstimatedSogKnots >= designSpeedKnots ? '+' : ''}{(leg.avgEstimatedSogKnots - designSpeedKnots).toFixed(1)} kn)</span>
                    </div>

                    <div class="drawer-metric-box">
                        <span class="m-lbl">Wind System</span>
                        <b class="m-val text-cyan">{leg.avgWindSpeedKnots.toFixed(0)} kn</b>
                        <span class="m-sub">Dir: {leg.dominantWindDirDeg.toFixed(0)}°</span>
                    </div>

                    <div class="drawer-metric-box">
                        <span class="m-lbl">Waves ($H_s$)</span>
                        <b class="m-val text-amber">{leg.avgWaveHeightM.toFixed(1)} m</b>
                        <span class="m-sub">Max: {leg.maxWaveHeightM.toFixed(1)}m</span>
                    </div>

                    <div class="drawer-metric-box">
                        <span class="m-lbl">Ocean Current</span>
                        <b class="m-val" style="color: {leg.avgCurrentEffectKnots >= 0 ? '#10b981' : '#ef4444'};">
                            {leg.avgCurrentEffectKnots >= 0 ? '+' : ''}{leg.avgCurrentEffectKnots.toFixed(1)} kn
                        </b>
                        <span class="m-sub">{leg.avgCurrentEffectKnots >= 0 ? 'Assistance' : 'Resistance'}</span>
                    </div>
                </div>

                <div class="drawer-footer">
                    <span class="drawer-eta">⏱️ Arrival: <b>{leg.arrivalTimeUtc}</b></span>
                    <span class="badge badge-{leg.highestRisk.toLowerCase()}">{leg.highestRisk}</span>
                </div>
            {:else}
                <div class="drawer-empty-hint">
                    💡 Click <strong>"ANALYZE ROUTE WEATHER & ETA"</strong> in the PLAN tab to compute live weather & speed for this waypoint.
                </div>
            {/if}
        </div>
    {/if}

    <!-- Footer -->
    <footer class="plugin-footer">
        <div>WeatherPlanShip &bull; Created by <strong>@c.wijaya.t</strong> (GitHub: <strong>@rcwpt</strong>)</div>
    </footer>
</div>

<style>
    :global(.onwindy-plugin-weatherplanship),
    :global(#plugin-windy-plugin-weatherplanship),
    :global([data-plugin="windy-plugin-weatherplanship"]) {
        background-color: #0b132b !important;
        background: #0b132b !important;
        width: 380px !important;
        max-width: calc(100vw - 90px) !important;
        box-shadow: -4px 0 20px rgba(0, 0, 0, 0.6) !important;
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
        transition: all 0.2s;
    }

    .close-btn:hover {
        background: #ef4444;
        border-color: #ef4444;
        color: #ffffff;
    }

    .weatherplanship-root {
        display: flex;
        flex-direction: column;
        height: 100%;
        min-height: 100vh;
        width: 100%;
        background-color: #0b132b !important;
        background: #0b132b !important;
        color: #f1f5f9;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
        box-sizing: border-box;
        overflow-y: auto;
    }

    .plugin-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 12px 14px;
        background: #1c2541;
        border-bottom: 2px solid #00d2d3;
    }

    .header-left {
        display: flex;
        align-items: center;
        gap: 10px;
    }

    .logo {
        font-size: 24px;
    }

    .plugin-title {
        font-size: 14px;
        font-weight: 800;
        letter-spacing: 0.8px;
        color: #00d2d3;
    }

    .plugin-tagline {
        font-size: 10px;
        color: #94a3b8;
    }

    .status-chip {
        font-size: 10px;
        font-weight: 700;
        padding: 3px 8px;
        border-radius: 12px;
        background: #334155;
        color: #94a3b8;
    }

    .status-ready {
        background: rgba(16, 185, 129, 0.2);
        color: #10b981;
        border: 1px solid #10b981;
    }

    .plugin-nav {
        display: flex;
        flex-direction: column;
        background: #111a2e;
        border-bottom: 1px solid #22344d;
        padding: 4px;
        gap: 3px;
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
    }

    .plugin-footer strong {
        color: #94a3b8;
    }

    /* Live Interactive Waypoint Drawer */
    .live-wp-drawer {
        background: #0f172a;
        border-top: 2px solid #00d2d3;
        padding: 10px 12px;
        box-shadow: 0 -4px 16px rgba(0, 0, 0, 0.6);
        animation: slideUp 0.2s ease-out;
    }

    @keyframes slideUp {
        from { transform: translateY(20px); opacity: 0; }
        to { transform: translateY(0); opacity: 1; }
    }

    .drawer-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 4px;
    }

    .drawer-title-group {
        display: flex;
        align-items: center;
        gap: 6px;
    }

    .wp-badge {
        background: #00d2d3;
        color: #0b132b;
        font-weight: 800;
        font-size: 9px;
        padding: 1px 5px;
        border-radius: 3px;
    }

    .drawer-name {
        font-size: 12px;
        color: #f8fafc;
    }

    .drawer-close-btn {
        background: transparent;
        border: 1px solid #475569;
        color: #94a3b8;
        border-radius: 3px;
        width: 20px;
        height: 20px;
        font-size: 11px;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
    }

    .drawer-close-btn:hover {
        background: #ef4444;
        color: #fff;
        border-color: #ef4444;
    }

    .drawer-coords {
        font-size: 10px;
        color: #94a3b8;
        font-family: monospace;
        margin-bottom: 8px;
    }

    .drawer-metrics-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 6px;
        margin-bottom: 8px;
    }

    .drawer-metric-box {
        background: #1e293b;
        border: 1px solid #334155;
        border-radius: 4px;
        padding: 6px 8px;
        display: flex;
        flex-direction: column;
    }

    .m-lbl {
        font-size: 9px;
        color: #94a3b8;
        font-weight: 700;
        text-transform: uppercase;
    }

    .m-val {
        font-size: 13px;
        margin: 1px 0;
    }

    .m-sub {
        font-size: 8.5px;
        color: #64748b;
    }

    .drawer-footer {
        display: flex;
        justify-content: space-between;
        align-items: center;
        border-top: 1px solid #1e293b;
        padding-top: 6px;
        font-size: 10px;
        color: #cbd5e1;
    }

    .drawer-empty-hint {
        background: rgba(2, 132, 199, 0.1);
        border: 1px dashed #0284c7;
        padding: 8px 10px;
        border-radius: 4px;
        font-size: 10.5px;
        color: #38bdf8;
    }
</style>
