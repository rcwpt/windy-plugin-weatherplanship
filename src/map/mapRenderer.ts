import type { NormalizedRoute, Waypoint } from '../types/route';
import type { RouteAnalysis } from '../types/analysis';
import type { TropicalCyclone } from '../types/hazards';
import { RISK_LEVEL_CONFIG } from '../hazards/riskScoring';
import { map as windyMap, whenMapInitialized } from '@windy/map';

/**
 * Handles Leaflet rendering for WeatherPlanShip on Windy's map.
 */
export class RouteMapRenderer {
    private map: any = null;
    private originalLayerGroup: any = null;
    private optimizedLayerGroup: any = null;
    private hazardLayerGroup: any = null;
    private pendingOriginalRoute: { route: NormalizedRoute; analysis?: RouteAnalysis } | null = null;
    private pendingOptimizedRoute: NormalizedRoute | null = null;
    private pendingHazards: TropicalCyclone[] | null = null;
    private onWaypointClickCallback?: (wp: Waypoint, legIdx?: number) => void;

    constructor(onWaypointClick?: (wp: Waypoint, legIdx?: number) => void) {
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

        // Outer casing line for high contrast against weather layers
        const outerPoly = typeof L.polyline === 'function' 
            ? L.polyline(latLngs, { color: '#0b132b', weight: 8, opacity: 0.85, lineJoin: 'round', lineCap: 'round' })
            : new L.Polyline(latLngs, { color: '#0b132b', weight: 8, opacity: 0.85, lineJoin: 'round', lineCap: 'round' });
        outerPoly.addTo(this.originalLayerGroup);

        // Inner glowing Cyan polyline
        const polyline = typeof L.polyline === 'function'
            ? L.polyline(latLngs, { color: '#00d2d3', weight: 4, opacity: 1.0, lineJoin: 'round', lineCap: 'round' })
            : new L.Polyline(latLngs, { color: '#00d2d3', weight: 4, opacity: 1.0, lineJoin: 'round', lineCap: 'round' });
        polyline.addTo(this.originalLayerGroup);

        // Render numbered waypoint markers
        route.waypoints.forEach((wp, idx) => {
            const isStart = idx === 0;
            const isDest = idx === route.waypoints.length - 1;
            const markerBg = isStart ? '#10b981' : isDest ? '#ef4444' : '#00d2d3';

            const markerHtml = `
                <div style="
                    background: ${markerBg};
                    color: #0b132b;
                    font-weight: 800;
                    font-size: 11px;
                    width: 22px;
                    height: 22px;
                    border-radius: 50%;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    border: 2px solid #ffffff;
                    box-shadow: 0 2px 8px rgba(0,0,0,0.7);
                    cursor: pointer;
                ">
                    ${isStart ? 'S' : isDest ? 'D' : wp.index}
                </div>
            `;

            const icon = typeof L.divIcon === 'function'
                ? L.divIcon({ html: markerHtml, className: 'custom-wp-marker', iconSize: [22, 22], iconAnchor: [11, 11] })
                : new L.DivIcon({ html: markerHtml, className: 'custom-wp-marker', iconSize: [22, 22], iconAnchor: [11, 11] });

            const marker = typeof L.marker === 'function'
                ? L.marker([wp.lat, wp.lon], { icon, zIndexOffset: 1000 })
                : new L.Marker([wp.lat, wp.lon], { icon, zIndexOffset: 1000 });
            marker.addTo(this.originalLayerGroup);
            
            // Popup
            let popupContent = `
                <div style="font-family:sans-serif;font-size:12px;color:#0f172a;padding:4px;min-width:140px;">
                    <div style="font-weight:bold;border-bottom:1px solid #cbd5e1;padding-bottom:4px;margin-bottom:4px;color:#0f172a;">
                        ${wp.name || `Waypoint #${wp.index}`}
                    </div>
                    <div>Lat: <b>${wp.lat.toFixed(4)}°</b></div>
                    <div>Lon: <b>${wp.lon.toFixed(4)}°</b></div>
            `;

            if (wp.legDistanceNm) {
                popupContent += `<div style="margin-top:4px;color:#0284c7;">Next Leg: <b>${wp.legDistanceNm.toFixed(1)} NM</b> @ <b>${wp.legBearingDeg?.toFixed(1)}°</b></div>`;
            }

            popupContent += `</div>`;
            marker.bindPopup(popupContent);

            marker.on('click', () => {
                if (this.onWaypointClickCallback) {
                    this.onWaypointClickCallback(wp, idx);
                }
            });
        });

        // Fit map bounds to route with animation
        try {
            if (this.map && typeof this.map.fitBounds === 'function') {
                this.map.fitBounds(polyline.getBounds(), { padding: [60, 60], maxZoom: 8 });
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
