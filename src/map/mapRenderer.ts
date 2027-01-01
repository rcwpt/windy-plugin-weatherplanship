import type { NormalizedRoute, Waypoint } from '../types/route';
import type { RouteAnalysis, LegAnalysis } from '../types/analysis';
import type { TropicalCyclone } from '../types/hazards';
import { RISK_LEVEL_CONFIG } from '../hazards/riskScoring';
import { formatDegreesMinutes } from '../utils/units';
import { map as windyMap, whenMapInitialized } from '@windy/map';

export interface WaypointMapCallbacks {
    onClick?: (wp: Waypoint, legIdx: number, legData?: LegAnalysis) => void;
    onHover?: (wp: Waypoint, legIdx: number, legData?: LegAnalysis, clientX?: number) => void;
    onLeave?: () => void;
}

/**
 * Handles Leaflet rendering for WeatherPlanShip on Windy's map and Standalone maps.
 */
export class RouteMapRenderer {
    private map: any = null;
    private originalLayerGroup: any = null;
    private optimizedLayerGroup: any = null;
    private hazardLayerGroup: any = null;
    private highlightLayerGroup: any = null;
    private vesselLayerGroup: any = null;
    
    private markers: any[] = [];
    private currentRoute: NormalizedRoute | null = null;
    private currentAnalysis: RouteAnalysis | null = null;

    private pendingOriginalRoute: { route: NormalizedRoute; analysis?: RouteAnalysis } | null = null;
    private pendingOptimizedRoute: NormalizedRoute | null = null;
    private pendingHazards: TropicalCyclone[] | null = null;

    private callbacks: WaypointMapCallbacks = {};

    constructor(callbacks?: WaypointMapCallbacks | ((wp: Waypoint, legIdx?: number, legData?: LegAnalysis) => void)) {
        if (typeof callbacks === 'function') {
            this.callbacks = { onClick: callbacks };
        } else if (callbacks) {
            this.callbacks = callbacks;
        }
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
                if (!this.highlightLayerGroup) {
                    this.highlightLayerGroup = (typeof L.layerGroup === 'function' ? L.layerGroup() : new L.LayerGroup()).addTo(this.map);
                }
                if (!this.vesselLayerGroup) {
                    this.vesselLayerGroup = (typeof L.layerGroup === 'function' ? L.layerGroup() : new L.LayerGroup()).addTo(this.map);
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
            if (!this.highlightLayerGroup) {
                this.highlightLayerGroup = (typeof L.layerGroup === 'function' ? L.layerGroup() : new L.LayerGroup()).addTo(this.map);
            }
            if (!this.vesselLayerGroup) {
                this.vesselLayerGroup = (typeof L.layerGroup === 'function' ? L.layerGroup() : new L.LayerGroup()).addTo(this.map);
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

        this.currentRoute = route;
        this.currentAnalysis = analysis || null;
        this.originalLayerGroup.clearLayers();
        this.markers = [];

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

        // Render numbered waypoint markers with live hover & click handlers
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
                <div class="custom-wp-pin" data-marker-idx="${idx}" style="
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
                    transition: transform 0.15s ease, box-shadow 0.15s ease;
                ">
                    ${isStart ? 'S' : isDest ? 'D' : wp.index || idx + 1}
                </div>
            `;

            const icon = typeof L.divIcon === 'function'
                ? L.divIcon({ html: markerHtml, className: 'custom-wp-marker-wrapper', iconSize: [24, 24], iconAnchor: [12, 12] })
                : new L.DivIcon({ html: markerHtml, className: 'custom-wp-marker-wrapper', iconSize: [24, 24], iconAnchor: [12, 12] });

            const marker = typeof L.marker === 'function'
                ? L.marker([wp.lat, wp.lon], { icon, zIndexOffset: 1000 })
                : new L.Marker([wp.lat, wp.lon], { icon, zIndexOffset: 1000 });
            marker.addTo(this.originalLayerGroup);
            this.markers.push(marker);

            marker.on('click', () => {
                if (this.callbacks.onClick) {
                    this.callbacks.onClick(wp, idx, legData);
                }
            });

            marker.on('mouseover', (e: any) => {
                if (this.callbacks.onHover) {
                    const clientX = e.originalEvent?.clientX || 0;
                    this.callbacks.onHover(wp, idx, legData, clientX);
                }
            });

            marker.on('mouseout', () => {
                if (this.callbacks.onLeave) {
                    this.callbacks.onLeave();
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

    public highlightWaypoint(idx: number, isLocked = false): void {
        if (!this.ensureMap() || !this.currentRoute || !this.currentRoute.waypoints[idx]) return;
        const L = (window as any).L || (window as any).leaflet;
        if (!L || !this.highlightLayerGroup) return;

        this.highlightLayerGroup.clearLayers();
        const wp = this.currentRoute.waypoints[idx];

        // 1. Radar Pulse Circle
        const pulseColor = isLocked ? '#10b981' : '#00d2d3';
        const pulseCircle = typeof L.circle === 'function'
            ? L.circle([wp.lat, wp.lon], {
                radius: 20000,
                color: pulseColor,
                fillColor: pulseColor,
                fillOpacity: 0.2,
                weight: 2,
                dashArray: '3, 4'
            })
            : new L.Circle([wp.lat, wp.lon], {
                radius: 20000,
                color: pulseColor,
                fillColor: pulseColor,
                fillOpacity: 0.2,
                weight: 2,
                dashArray: '3, 4'
            });
        pulseCircle.addTo(this.highlightLayerGroup);

        // 2. Crosshair Indicator
        const crosshairHtml = `
            <div style="
                position: relative;
                width: 48px;
                height: 48px;
                display: flex;
                align-items: center;
                justify-content: center;
                pointer-events: none;
            ">
                <div style="position: absolute; width: 44px; height: 44px; border: 2px solid ${pulseColor}; border-radius: 50%; box-shadow: 0 0 16px ${pulseColor};"></div>
                <div style="position: absolute; width: 1px; height: 48px; background: ${pulseColor}; opacity: 0.8;"></div>
                <div style="position: absolute; width: 48px; height: 1px; background: ${pulseColor}; opacity: 0.8;"></div>
            </div>
        `;

        const crosshairIcon = typeof L.divIcon === 'function'
            ? L.divIcon({ html: crosshairHtml, className: 'map-crosshair-icon', iconSize: [48, 48], iconAnchor: [24, 24] })
            : new L.DivIcon({ html: crosshairHtml, className: 'map-crosshair-icon', iconSize: [48, 48], iconAnchor: [24, 24] });

        const crosshairMarker = typeof L.marker === 'function'
            ? L.marker([wp.lat, wp.lon], { icon: crosshairIcon, zIndexOffset: 99999 })
            : new L.Marker([wp.lat, wp.lon], { icon: crosshairIcon, zIndexOffset: 99999 });
        crosshairMarker.addTo(this.highlightLayerGroup);

        // 3. Rich On-Map Weather Popup directly at Waypoint
        const leg = this.currentAnalysis?.legs[idx];
        const wpDist = (wp as any).cumulativeDistanceNm || 0;
        const totalDist = this.currentRoute.stats.totalDistanceNm || 1;
        const designSpeed = this.currentAnalysis?.summary.designSpeedKnots || 14.0;

        let popupContent = `
            <div style="
                font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                background: rgba(11, 19, 43, 0.96);
                color: #f1f5f9;
                padding: 12px 14px;
                border-radius: 8px;
                border: 1px solid #00d2d3;
                box-shadow: 0 8px 32px rgba(0,0,0,0.85);
                font-size: 11px;
                min-width: 240px;
                line-height: 1.4;
            ">
                <div style="display: flex; justify-content: space-between; align-items: baseline; border-bottom: 1px solid rgba(255,255,255,0.15); padding-bottom: 6px; margin-bottom: 8px;">
                    <div style="font-weight: 900; font-size: 13px; color: #00d2d3;">
                        ${wp.name || `Waypoint ${wp.index || idx + 1}`}
                    </div>
                    <div style="font-size: 9.5px; color: #94a3b8; font-family: monospace;">
                        ${wpDist.toFixed(1)} / ${totalDist.toFixed(0)} NM
                    </div>
                </div>

                <div style="font-size: 10px; color: #cbd5e1; font-family: monospace; margin-bottom: 6px;">
                    📍 ${wp.lat.toFixed(4)}°, ${wp.lon.toFixed(4)}°
                </div>
        `;

        if (leg) {
            const sog = leg.avgEstimatedSogKnots;
            const sogColor = sog >= (designSpeed - 0.1) ? '#10b981' : '#ef4444';
            const tempVals = (leg.samples || [])
                .map((s) => s.weather?.airTemperatureC)
                .filter((v): v is number => typeof v === 'number' && isFinite(v));
            const tempText = tempVals.length > 0
                ? `${Math.round(tempVals.reduce((a, b) => a + b, 0) / tempVals.length)}°C`
                : '—';
            popupContent += `
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 6px; margin-bottom: 8px; background: rgba(15,23,42,0.6); padding: 6px; border-radius: 4px;">
                    <div>
                        <div style="font-size: 8.5px; color: #64748b; text-transform: uppercase;">ETA (UTC)</div>
                        <div style="font-weight: bold; font-size: 10px; color: #38bdf8; font-family: monospace;">${leg.arrivalTimeUtc}</div>
                    </div>
                    <div>
                        <div style="font-size: 8.5px; color: #64748b; text-transform: uppercase;">Realized SOG</div>
                        <div style="font-weight: 900; font-size: 11px; color: ${sogColor}; font-family: monospace;">${sog.toFixed(1)} kts</div>
                    </div>
                </div>

                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 6px; font-size: 10.5px;">
                    <div>💨 <strong>Wind:</strong> ${leg.avgWindSpeedKnots.toFixed(1)} kn (${leg.dominantWindDirDeg.toFixed(0)}°)</div>
                    <div>🌊 <strong>Sig. Wave (Hs):</strong> ${leg.avgWaveHeightM.toFixed(1)} m</div>
                    <div>🧭 <strong>Current:</strong> ${leg.avgCurrentEffectKnots >= 0 ? '+' : ''}${leg.avgCurrentEffectKnots.toFixed(1)} kn</div>
                    <div>🌡️ <strong>Temp:</strong> ${tempText}</div>
                </div>
            `;
        } else {
            popupContent += `
                <div style="font-size: 10px; color: #94a3b8; font-style: italic;">
                    Click "⚡ Re-Analyze" to calculate ETA & weather
                </div>
            `;
        }

        popupContent += `</div>`;

        const popup = typeof L.popup === 'function'
            ? L.popup({ closeButton: isLocked, autoClose: !isLocked, closeOnClick: !isLocked, offset: [0, -16], className: 'custom-wp-map-popup' })
            : new L.Popup({ closeButton: isLocked, autoClose: !isLocked, closeOnClick: !isLocked, offset: [0, -16], className: 'custom-wp-map-popup' });
        
        popup.setLatLng([wp.lat, wp.lon]).setContent(popupContent);
        popup.openOn(this.map);
    }

    public unhighlightWaypoint(): void {
        if (this.highlightLayerGroup) {
            this.highlightLayerGroup.clearLayers();
        }
        if (this.map && typeof this.map.closePopup === 'function') {
            this.map.closePopup();
        }
    }

    public smoothPanTo(lat: number, lon: number): void {
        if (this.map && typeof this.map.panTo === 'function') {
            this.map.panTo([lat, lon], { animate: true, duration: 0.35 });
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

    public setVesselScrubberPosition(lat: number, lon: number, bearing: number, distanceNm: number, timeUtc: string): void {
        if (!this.ensureMap()) return;
        const L = (window as any).L || (window as any).leaflet;
        if (!L || !this.vesselLayerGroup) return;

        this.vesselLayerGroup.clearLayers();

        // 1. Heading Beam Polyline
        const beamDistNm = 12;
        const rad = bearing * (Math.PI / 180);
        const beamLat = lat + (beamDistNm / 60) * Math.cos(rad);
        const beamLon = lon + (beamDistNm / (60 * Math.cos(lat * (Math.PI / 180)))) * Math.sin(rad);

        const beamLine = typeof L.polyline === 'function'
            ? L.polyline([[lat, lon], [beamLat, beamLon]], { color: '#facc15', weight: 2, dashArray: '3, 4', opacity: 0.85 })
            : new L.Polyline([[lat, lon], [beamLat, beamLon]], { color: '#facc15', weight: 2, dashArray: '3, 4', opacity: 0.85 });
        beamLine.addTo(this.vesselLayerGroup);

        // 2. Rotating Vessel Marker
        const latStr = formatDegreesMinutes(lat, true);
        const lonStr = formatDegreesMinutes(lon, false);
        const shipSvg = `
            <div style="
                position: relative;
                width: 40px;
                height: 40px;
                display: flex;
                align-items: center;
                justify-content: center;
                pointer-events: none;
            ">
                <div style="
                    transform: rotate(${bearing}deg);
                    font-size: 24px;
                    filter: drop-shadow(0 2px 8px rgba(0,0,0,0.9));
                    display: flex;
                    align-items: center;
                    justify-content: center;
                ">
                    🚢
                </div>
                <div style="
                    position: absolute;
                    top: -46px;
                    background: rgba(15, 23, 42, 0.95);
                    border: 1.5px solid #facc15;
                    color: #ffffff;
                    font-size: 9px;
                    font-weight: 700;
                    padding: 3px 8px;
                    border-radius: 4px;
                    white-space: nowrap;
                    box-shadow: 0 3px 10px rgba(0,0,0,0.85);
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    gap: 1px;
                ">
                    <div style="color:#facc15; font-weight:800; font-size:9.5px;">
                        ${timeUtc ? `🕒 ${timeUtc}` : `🚢 ${distanceNm.toFixed(1)} NM`}
                    </div>
                    <div style="color:#94a3b8; font-size:8px; font-family:monospace;">
                        ${latStr}, ${lonStr} &bull; ${bearing.toFixed(0)}°T
                    </div>
                </div>
            </div>
        `;

        const icon = typeof L.divIcon === 'function'
            ? L.divIcon({ html: shipSvg, className: 'vessel-scrubber-marker', iconSize: [36, 36], iconAnchor: [18, 18] })
            : new L.DivIcon({ html: shipSvg, className: 'vessel-scrubber-marker', iconSize: [36, 36], iconAnchor: [18, 18] });

        const marker = typeof L.marker === 'function'
            ? L.marker([lat, lon], { icon, zIndexOffset: 50000 })
            : new L.Marker([lat, lon], { icon, zIndexOffset: 50000 });
        marker.addTo(this.vesselLayerGroup);
    }

    public clearVesselScrubber(): void {
        if (this.vesselLayerGroup) {
            this.vesselLayerGroup.clearLayers();
        }
    }

    public clearAll(): void {
        if (this.originalLayerGroup) this.originalLayerGroup.clearLayers();
        if (this.optimizedLayerGroup) this.optimizedLayerGroup.clearLayers();
        if (this.hazardLayerGroup) this.hazardLayerGroup.clearLayers();
        if (this.highlightLayerGroup) this.highlightLayerGroup.clearLayers();
        if (this.vesselLayerGroup) this.vesselLayerGroup.clearLayers();
    }

    public destroy(): void {
        this.clearAll();
        if (this.map) {
            try {
                if (this.originalLayerGroup) this.map.removeLayer(this.originalLayerGroup);
                if (this.optimizedLayerGroup) this.map.removeLayer(this.optimizedLayerGroup);
                if (this.hazardLayerGroup) this.map.removeLayer(this.hazardLayerGroup);
                if (this.highlightLayerGroup) this.map.removeLayer(this.highlightLayerGroup);
                if (this.vesselLayerGroup) this.map.removeLayer(this.vesselLayerGroup);
            } catch (e) {}
        }
        this.map = null;
    }
}
