import type { NormalizedRoute, Waypoint } from '../types/route';
import type { RouteAnalysis, LegAnalysis } from '../types/analysis';
import type { TropicalCyclone } from '../types/hazards';
import { RISK_LEVEL_CONFIG } from '../hazards/riskScoring';
import { map as windyMap, whenMapInitialized } from '@windy/map';

/**
 * Handles Leaflet rendering for WeatherPlanShip on Windy's map and Standalone maps.
 */
export class RouteMapRenderer {
    private map: any = null;
    private originalLayerGroup: any = null;
    private optimizedLayerGroup: any = null;
    private hazardLayerGroup: any = null;
    private pendingOriginalRoute: { route: NormalizedRoute; analysis?: RouteAnalysis } | null = null;
    private pendingOptimizedRoute: NormalizedRoute | null = null;
    private pendingHazards: TropicalCyclone[] | null = null;
    private onWaypointClickCallback?: (wp: Waypoint, legIdx?: number, legData?: LegAnalysis) => void;

    constructor(onWaypointClick?: (wp: Waypoint, legIdx?: number, legData?: LegAnalysis) => void) {
        this.onWaypointClickCallback = onWaypointClick;
        this.initMap();
    }

    private initMap(): void {
        const setup = (m: any) => {
            if (!m) return;
            this.map = m;
            const L = (window as any).L || (window as any).leaflet;
            if (!L) return;

            try {
                if (!this.originalLayerGroup) {
                    this.originalLayerGroup = (typeof L.layerGroup === 'function' ? L.layerGroup() : new L.LayerGroup()).addTo(this.map);
                }
                if (!this.optimizedLayerGroup) {
                    this.optimizedLayerGroup = (typeof L.layerGroup === 'function' ? L.layerGroup() : new L.LayerGroup()).addTo(this.map);
                }
                if (!this.hazardLayerGroup) {
                    this.hazardLayerGroup = (typeof L.layerGroup === 'function' ? L.layerGroup() : new L.LayerGroup()).addTo(this.map);
                }

                if (this.pendingOriginalRoute) {
                    this.renderOriginalRoute(this.pendingOriginalRoute.route, this.pendingOriginalRoute.analysis);
                    this.pendingOriginalRoute = null;
                }
                if (this.pendingOptimizedRoute) {
                    this.renderOptimizedRoute(this.pendingOptimizedRoute);
                    this.pendingOptimizedRoute = null;
                }
                if (this.pendingHazards) {
                    this.renderHazards(this.pendingHazards);
                    this.pendingHazards = null;
                }
            } catch (e) {
                console.warn('WeatherPlanShip map setup error:', e);
            }
        };

        if (typeof whenMapInitialized === 'function') {
            whenMapInitialized((m: any) => {
                setup(m || windyMap);
            });
        } else {
            setup(windyMap || (window as any).W?.map || (window as any).leafletMap);
        }
    }

    private ensureMap(): boolean {
        if (this.map && this.originalLayerGroup) return true;
        const L = (window as any).L || (window as any).leaflet;
        if (!L) return false;

        const m = this.map || windyMap || (window as any).W?.map || (window as any).leafletMap || (window as any).map;
        if (m && typeof m.addLayer === 'function') {
            this.map = m;
            if (!this.originalLayerGroup) {
                this.originalLayerGroup = (typeof L.layerGroup === 'function' ? L.layerGroup() : new L.LayerGroup()).addTo(this.map);
            }
            if (!this.optimizedLayerGroup) {
                this.optimizedLayerGroup = (typeof L.layerGroup === 'function' ? L.layerGroup() : new L.LayerGroup()).addTo(this.map);
            }
            if (!this.hazardLayerGroup) {
                this.hazardLayerGroup = (typeof L.layerGroup === 'function' ? L.layerGroup() : new L.LayerGroup()).addTo(this.map);
            }
            return true;
        }
        return false;
    }

    public renderOriginalRoute(route: NormalizedRoute, analysis?: RouteAnalysis): void {
        if (!this.ensureMap()) {
            this.pendingOriginalRoute = { route, analysis };
            return;
        }
        const L = (window as any).L || (window as any).leaflet;
        if (!this.originalLayerGroup) return;

        this.originalLayerGroup.clearLayers();
        const latLngs = route.waypoints.map(wp => [wp.lat, wp.lon]);

        if (latLngs.length === 0) return;

        const designSpeed = analysis?.summary.designSpeedKnots || (route.stats as any)?.designSpeedKnots || route.metadata?.designSpeedKnots || 14.0;

        // If analysis is present, draw multi-colored legs according to SOG vs Design Speed
        if (analysis && analysis.legs && analysis.legs.length > 0) {
            analysis.legs.forEach((leg, i) => {
                const segLatLngs = [
                    [leg.from.lat, leg.from.lon],
                    [leg.to.lat, leg.to.lon]
                ];

                const isFasterOrEqual = leg.avgEstimatedSogKnots >= (designSpeed - 0.1);
                const segColor = isFasterOrEqual ? '#10b981' : '#ef4444'; // Green if >= Design Speed, Red if below

                // Outer casing for contrast
                const casing = typeof L.polyline === 'function'
                    ? L.polyline(segLatLngs, { color: '#060a17', weight: 8, opacity: 0.85, lineJoin: 'round', lineCap: 'round' })
                    : new L.Polyline(segLatLngs, { color: '#060a17', weight: 8, opacity: 0.85, lineJoin: 'round', lineCap: 'round' });
                casing.addTo(this.originalLayerGroup);

                // Core Colored Segment
                const segLine = typeof L.polyline === 'function'
                    ? L.polyline(segLatLngs, { color: segColor, weight: 4.5, opacity: 1.0, lineJoin: 'round', lineCap: 'round' })
                    : new L.Polyline(segLatLngs, { color: segColor, weight: 4.5, opacity: 1.0, lineJoin: 'round', lineCap: 'round' });
                segLine.addTo(this.originalLayerGroup);
            });
        } else {
            // Default High-Contrast Cyan Track before analysis
            const outerPoly = typeof L.polyline === 'function' 
                ? L.polyline(latLngs, { color: '#0b132b', weight: 8, opacity: 0.85, lineJoin: 'round', lineCap: 'round' })
                : new L.Polyline(latLngs, { color: '#0b132b', weight: 8, opacity: 0.85, lineJoin: 'round', lineCap: 'round' });
            outerPoly.addTo(this.originalLayerGroup);

            const polyline = typeof L.polyline === 'function'
                ? L.polyline(latLngs, { color: '#00d2d3', weight: 4, opacity: 1.0, lineJoin: 'round', lineCap: 'round' })
                : new L.Polyline(latLngs, { color: '#00d2d3', weight: 4, opacity: 1.0, lineJoin: 'round', lineCap: 'round' });
            polyline.addTo(this.originalLayerGroup);
        }

        // Render numbered waypoint markers with live hover tooltips & click handlers
        route.waypoints.forEach((wp, idx) => {
            const isStart = idx === 0;
            const isDest = idx === route.waypoints.length - 1;
            const legData = analysis?.legs[idx];

            let markerBg = isStart ? '#10b981' : isDest ? '#ef4444' : '#00d2d3';
            if (legData) {
                if (legData.highestRisk === 'DANGER') markerBg = '#ef4444';
                else if (legData.highestRisk === 'WARNING') markerBg = '#f97316';
                else if (legData.highestRisk === 'CAUTION') markerBg = '#f59e0b';
                else markerBg = '#10b981';
            }

            const markerHtml = `
                <div class="custom-wp-pin" style="
                    background: ${markerBg};
                    color: #0b132b;
                    font-weight: 800;
                    font-size: 11px;
                    width: 24px;
                    height: 24px;
                    border-radius: 50%;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    border: 2px solid #ffffff;
                    box-shadow: 0 3px 10px rgba(0,0,0,0.8);
                    cursor: pointer;
                    transition: transform 0.15s ease;
                ">
                    ${isStart ? 'S' : isDest ? 'D' : wp.index}
                </div>
            `;

            const icon = typeof L.divIcon === 'function'
                ? L.divIcon({ html: markerHtml, className: 'custom-wp-marker-wrapper', iconSize: [24, 24], iconAnchor: [12, 12] })
                : new L.DivIcon({ html: markerHtml, className: 'custom-wp-marker-wrapper', iconSize: [24, 24], iconAnchor: [12, 12] });

            const marker = typeof L.marker === 'function'
                ? L.marker([wp.lat, wp.lon], { icon, zIndexOffset: 1000 })
                : new L.Marker([wp.lat, wp.lon], { icon, zIndexOffset: 1000 });
            marker.addTo(this.originalLayerGroup);

            // Detailed Interactive Tooltip on Hover
            let tooltipContent = `
                <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 11px; color: #f1f5f9; min-width: 190px;">
                    <div style="font-weight: 800; font-size: 12px; color: #00d2d3; border-bottom: 1px solid #334155; padding-bottom: 3px; margin-bottom: 4px; display: flex; justify-content: space-between;">
                        <span>${wp.name || `Waypoint #${wp.index}`}</span>
                        <span style="color: ${markerBg}; font-size: 10px;">${isStart ? 'START' : isDest ? 'DEST' : `WP ${wp.index}`}</span>
                    </div>
                    <div>🌐 Pos: <b>${wp.lat.toFixed(3)}°, ${wp.lon.toFixed(3)}°</b></div>
            `;

            if (legData) {
                const sogDiff = legData.avgEstimatedSogKnots - designSpeed;
                const sogSign = sogDiff >= 0 ? '+' : '';
                const sogColor = sogDiff >= 0 ? '#10b981' : '#ef4444';
                const currentSign = legData.avgCurrentEffectKnots >= 0 ? '+' : '';

                tooltipContent += `
                    <div style="margin-top: 4px; padding: 4px; background: rgba(0,0,0,0.3); border-radius: 4px;">
                        <div>🚢 SOG: <b style="color:${sogColor}; font-size: 12px;">${legData.avgEstimatedSogKnots.toFixed(1)} kn</b> <span style="font-size: 10px; color:${sogColor};">(${sogSign}${sogDiff.toFixed(1)} kn vs design)</span></div>
                        <div>💨 Wind: <b>${legData.avgWindSpeedKnots.toFixed(0)} kn</b> @ <b>${legData.dominantWindDirDeg.toFixed(0)}°</b></div>
                        <div>🌊 Waves: <b>${legData.avgWaveHeightM.toFixed(1)} m</b> (Max: ${legData.maxWaveHeightM.toFixed(1)}m)</div>
                        <div>🌊 Current: <b>${currentSign}${legData.avgCurrentEffectKnots.toFixed(1)} kn</b></div>
                        <div>⏱️ ETA: <b>${legData.arrivalTimeUtc}</b></div>
                    </div>
                    <div style="margin-top: 4px; text-align: right;">
                        <span style="background:${markerBg}; color:#0b132b; font-weight:bold; font-size:9px; padding:2px 6px; border-radius:3px;">
                            ${legData.highestRisk}
                        </span>
                    </div>
                `;
            } else if (wp.legDistanceNm) {
                tooltipContent += `
                    <div style="margin-top: 3px; color: #38bdf8;">
                        Next: <b>${wp.legDistanceNm.toFixed(1)} NM</b> @ <b>${wp.legBearingDeg?.toFixed(1)}°</b>
                    </div>
                    <div style="font-size: 9.5px; color: #94a3b8; margin-top: 3px; font-style: italic;">
                        Click 'Analyze' in sidebar for live weather
                    </div>
                `;
            }

            tooltipContent += `</div>`;

            marker.bindTooltip(tooltipContent, {
                direction: 'top',
                offset: [0, -14],
                className: 'custom-leaflet-tooltip',
                opacity: 0.95
            });

            marker.on('click', () => {
                if (this.onWaypointClickCallback) {
                    this.onWaypointClickCallback(wp, idx, legData);
                }
            });
        });

        // Fit map bounds to route with animation
        try {
            if (this.map && typeof this.map.fitBounds === 'function') {
                const b = typeof L.latLngBounds === 'function' 
                    ? L.latLngBounds(latLngs) 
                    : new L.LatLngBounds(latLngs);
                this.map.fitBounds(b, { padding: [60, 60], maxZoom: 8 });
            }
        } catch (e) {
            // Map not ready
        }
    }

    public renderOptimizedRoute(optimizedRoute: NormalizedRoute): void {
        if (!this.ensureMap()) {
            this.pendingOptimizedRoute = optimizedRoute;
            return;
        }
        const L = (window as any).L || (window as any).leaflet;
        if (!this.optimizedLayerGroup) return;

        this.optimizedLayerGroup.clearLayers();
        const latLngs = optimizedRoute.waypoints.map(wp => [wp.lat, wp.lon]);

        if (latLngs.length === 0) return;

        // Emerald dashed line for alternative weather-optimal track
        const optPoly = typeof L.polyline === 'function'
            ? L.polyline(latLngs, { color: '#10b981', weight: 4, opacity: 0.95, dashArray: '6, 6' })
            : new L.Polyline(latLngs, { color: '#10b981', weight: 4, opacity: 0.95, dashArray: '6, 6' });
        optPoly.addTo(this.optimizedLayerGroup);

        optimizedRoute.waypoints.forEach((wp, idx) => {
            const isStart = idx === 0;
            const isDest = idx === optimizedRoute.waypoints.length - 1;
            if (isStart || isDest) return; // Don't duplicate start/end markers

            const markerHtml = `
                <div style="
                    background: #10b981;
                    color: #ffffff;
                    font-weight: 700;
                    font-size: 10px;
                    width: 18px;
                    height: 18px;
                    border-radius: 50%;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    border: 1.5px solid #ffffff;
                    box-shadow: 0 2px 6px rgba(0,0,0,0.5);
                    cursor: pointer;
                ">
                    ${wp.index}
                </div>
            `;

            const icon = typeof L.divIcon === 'function'
                ? L.divIcon({ html: markerHtml, className: 'custom-opt-marker', iconSize: [18, 18], iconAnchor: [9, 9] })
                : new L.DivIcon({ html: markerHtml, className: 'custom-opt-marker', iconSize: [18, 18], iconAnchor: [9, 9] });

            const marker = typeof L.marker === 'function'
                ? L.marker([wp.lat, wp.lon], { icon, zIndexOffset: 900 })
                : new L.Marker([wp.lat, wp.lon], { icon, zIndexOffset: 900 });
            marker.addTo(this.optimizedLayerGroup);

            marker.bindPopup(`
                <div style="font-family:sans-serif;font-size:12px;color:#0f172a;padding:4px;">
                    <div style="font-weight:bold;color:#10b981;">Optimized WP #${wp.index}</div>
                    <div>Lat: ${wp.lat.toFixed(4)}°, Lon: ${wp.lon.toFixed(4)}°</div>
                </div>
            `);
        });
    }

    public renderHazards(cyclones: TropicalCyclone[]): void {
        if (!this.ensureMap()) {
            this.pendingHazards = cyclones;
            return;
        }
        const L = (window as any).L || (window as any).leaflet;
        if (!this.hazardLayerGroup) return;

        this.hazardLayerGroup.clearLayers();

        cyclones.forEach(tc => {
            const lat = tc.currentPosition?.lat;
            const lon = tc.currentPosition?.lon;
            if (lat === undefined || lon === undefined) return;

            const radiusMeters = (tc.dangerRadiusNm || 150) * 1852;

            // Hazard danger circle overlay
            const circle = typeof L.circle === 'function'
                ? L.circle([lat, lon], { radius: radiusMeters, color: '#ef4444', fillColor: '#ef4444', fillOpacity: 0.15, weight: 2, dashArray: '4, 4' })
                : new L.Circle([lat, lon], { radius: radiusMeters, color: '#ef4444', fillColor: '#ef4444', fillOpacity: 0.15, weight: 2, dashArray: '4, 4' });
            circle.addTo(this.hazardLayerGroup);

            // Cyclone Center Marker
            const markerHtml = `
                <div style="
                    font-size: 20px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    cursor: pointer;
                    filter: drop-shadow(0 2px 4px rgba(0,0,0,0.8));
                ">
                    🌀
                </div>
            `;

            const icon = typeof L.divIcon === 'function'
                ? L.divIcon({ html: markerHtml, className: 'cyclone-marker', iconSize: [24, 24], iconAnchor: [12, 12] })
                : new L.DivIcon({ html: markerHtml, className: 'cyclone-marker', iconSize: [24, 24], iconAnchor: [12, 12] });

            const marker = typeof L.marker === 'function'
                ? L.marker([lat, lon], { icon, zIndexOffset: 2000 })
                : new L.Marker([lat, lon], { icon, zIndexOffset: 2000 });
            marker.addTo(this.hazardLayerGroup);

            marker.bindPopup(`
                <div style="font-family:sans-serif;font-size:12px;color:#0f172a;padding:4px;">
                    <div style="font-weight:bold;color:#ef4444;">🌀 ${tc.name}</div>
                    <div>Basin: <b>${tc.basin || 'Global'}</b></div>
                    <div>Max Wind: <b>${tc.maxWindKnots || '—'} kn</b></div>
                    <div>Movement: <b>${tc.movementSpeedKnots || 0} kn @ ${tc.movementDirectionDeg || 0}°</b></div>
                    <div>Danger Radius: <b>${tc.dangerRadiusNm || 150} NM</b></div>
                </div>
            `);
        });
    }

    public focusWaypoint(lat: number, lon: number, zoom = 7): void {
        if (this.map && typeof this.map.setView === 'function') {
            this.map.setView([lat, lon], zoom, { animate: true });
        }
    }

    public clearAll(): void {
        if (this.originalLayerGroup) this.originalLayerGroup.clearLayers();
        if (this.optimizedLayerGroup) this.optimizedLayerGroup.clearLayers();
        if (this.hazardLayerGroup) this.hazardLayerGroup.clearLayers();
    }

    public destroy(): void {
        this.clearAll();
        if (this.map) {
            try {
                if (this.originalLayerGroup) this.map.removeLayer(this.originalLayerGroup);
                if (this.optimizedLayerGroup) this.map.removeLayer(this.optimizedLayerGroup);
                if (this.hazardLayerGroup) this.map.removeLayer(this.hazardLayerGroup);
            } catch (e) {}
        }
        this.map = null;
    }
}
