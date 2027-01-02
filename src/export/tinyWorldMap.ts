import tinyWorldRaw from './tinyWorldData.json';
import type { Waypoint } from '../types/route';
import { formatDegreesMinutes } from '../utils/units';

type BBoxPath = [string, number, number, number, number];
type LabelItem = [number, number, string, number];

interface TinyWorldDataset {
    source: string;
    scale: number;
    land: BBoxPath[];
    lakes: BBoxPath[];
    cities: LabelItem[];
    countries: LabelItem[];
}

const TINY_WORLD = tinyWorldRaw as unknown as TinyWorldDataset;
const WORLD_SCALE = TINY_WORLD.scale || 800;
const MAX_MERC_LAT = 82;

export interface SynopticMapCheckpoint {
    dayIndex: number;
    labelTitle: string;
    dateUtcStr: string;
    lat: number;
    lon: number;
    weatherIcon: string;
    windSpeedKnots: number;
    windCompass: string;
    waveHeightM: number;
    isEndpoint?: boolean;
}

export interface TrackingMapLegColor {
    fromLat: number;
    fromLon: number;
    toLat: number;
    toLon: number;
    color: string;
}

export interface TrackingMapOptions {
    waypoints: Waypoint[];
    checkpoints: SynopticMapCheckpoint[];
    legSegments?: TrackingMapLegColor[];
    depPortName: string;
    arrPortName: string;
    width?: number;
    height?: number;
}

function escapeXml(str: string): string {
    return (str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

function clampLat(lat: number): number {
    return Math.max(-MAX_MERC_LAT, Math.min(MAX_MERC_LAT, lat));
}

function lonToMercX01(lon: number): number {
    return (lon + 180) / 360;
}

function latToMercY01(lat: number): number {
    const r = clampLat(lat) * Math.PI / 180;
    return (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2;
}

function mercY01ToLat(y01: number): number {
    const n = Math.PI - 2 * Math.PI * y01;
    return (180 / Math.PI) * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n)));
}

function unwrapLongitudes(lons: number[]): number[] {
    if (lons.length === 0) return [];
    const out = [lons[0]];
    for (let i = 1; i < lons.length; i++) {
        let cur = lons[i];
        const prev = out[i - 1];
        while (cur - prev > 180) cur -= 360;
        while (cur - prev < -180) cur += 360;
        out.push(cur);
    }
    return out;
}

interface Rect {
    x: number;
    y: number;
    w: number;
    h: number;
}

function rectsOverlap(a: Rect, b: Rect, pad = 2): boolean {
    return !(
        a.x + a.w + pad <= b.x ||
        b.x + b.w + pad <= a.x ||
        a.y + a.h + pad <= b.y ||
        b.y + b.h + pad <= a.y
    );
}

function niceStep(spanDeg: number, targetLines: number): number {
    const raw = spanDeg / Math.max(2, targetLines);
    const candidates = [1, 2, 2.5, 5, 10, 15, 20, 30, 45, 60];
    for (const c of candidates) {
        if (c >= raw) return c;
    }
    return 60;
}

function formatAxisLat(lat: number): string {
    const abs = Math.abs(lat);
    const val = Number.isInteger(abs) ? String(abs) : abs.toFixed(1);
    return `${val}°${lat >= 0 ? 'N' : 'S'}`;
}

function formatAxisLon(lon: number): string {
    let norm = ((lon + 180) % 360 + 360) % 360 - 180;
    if (Math.abs(norm - -180) < 1e-6) norm = 180;
    const abs = Math.abs(norm);
    const val = Number.isInteger(abs) ? String(abs) : abs.toFixed(1);
    if (abs < 1e-6) return '0°';
    if (Math.abs(abs - 180) < 1e-6) return '180°';
    return `${val}°${norm >= 0 ? 'E' : 'W'}`;
}

/**
 * Generates an offline, self-contained Web Mercator SVG vessel tracking chart
 * backed by TinyWorldMap vector coastlines, lakes, country & city labels.
 */
export function renderTinyWorldTrackingMapSvg(opts: TrackingMapOptions): string {
    const svgW = opts.width || 760;
    const svgH = opts.height || 390;
    const padLeft = 40;
    const padRight = 14;
    const padTop = 14;
    const padBottom = 24;
    const mapW = svgW - padLeft - padRight;
    const mapH = svgH - padTop - padBottom;

    const rawWps = opts.waypoints;
    if (!rawWps || rawWps.length === 0) {
        return `<svg viewBox="0 0 ${svgW} ${svgH}" xmlns="http://www.w3.org/2000/svg"><rect width="${svgW}" height="${svgH}" fill="#dbeafe"/></svg>`;
    }

    // Unwrap longitudes across the antimeridian for seamless transpacific maps
    const wpUnwrappedLons = unwrapLongitudes(rawWps.map(w => w.lon));
    const midLon = (Math.min(...wpUnwrappedLons) + Math.max(...wpUnwrappedLons)) / 2;

    const alignLon = (lon: number): number => {
        let v = lon;
        while (v - midLon > 180) v -= 360;
        while (v - midLon < -180) v += 360;
        return v;
    };

    const allPointsMerc = [
        ...rawWps.map((w, i) => ({ x: lonToMercX01(wpUnwrappedLons[i]), y: latToMercY01(w.lat) })),
        ...opts.checkpoints.map(c => ({ x: lonToMercX01(alignLon(c.lon)), y: latToMercY01(c.lat) }))
    ];

    let minX = Math.min(...allPointsMerc.map(p => p.x));
    let maxX = Math.max(...allPointsMerc.map(p => p.x));
    let minY = Math.min(...allPointsMerc.map(p => p.y));
    let maxY = Math.max(...allPointsMerc.map(p => p.y));

    // Ensure minimum comfortable geographic margin (~4° lon, ~3° lat in Mercator space)
    const minSpanX = 6 / 360;
    const minSpanY = 4 / 360;
    let spanX = Math.max(minSpanX, (maxX - minX) * 1.48);
    let spanY = Math.max(minSpanY, (maxY - minY) * 1.48);
    const centerX = (minX + maxX) / 2;
    const centerY = (minY + maxY) / 2;

    // Preserve exact Web Mercator aspect ratio to avoid distorting coastlines
    const frameAspect = mapW / mapH;
    if (spanX / spanY < frameAspect) {
        spanX = spanY * frameAspect;
    } else {
        spanY = spanX / frameAspect;
    }

    // Keep Y inside Mercator bounds
    if (spanY > 0.85) spanY = 0.85;
    minX = centerX - spanX / 2;
    maxX = centerX + spanX / 2;
    minY = Math.max(0.03, Math.min(0.92 - spanY, centerY - spanY / 2));
    maxY = minY + spanY;

    const projX = (x01: number): number => padLeft + ((x01 - minX) / (maxX - minX)) * mapW;
    const projY = (y01: number): number => padTop + ((y01 - minY) / (maxY - minY)) * mapH;
    const scaleFactorX = mapW / ((maxX - minX) * WORLD_SCALE);
    const scaleFactorY = mapH / ((maxY - minY) * WORLD_SCALE);
    // Keep stroke thickness visually constant (~0.8px) regardless of zoom level
    const landStrokeWidth = Math.max(0.04, 0.85 / Math.max(scaleFactorX, 0.1));

    // Determine world-wrap shifts (-1, 0, +1) overlapping [minX, maxX]
    const wrapShifts: number[] = [];
    for (let s = -1; s <= 1; s++) {
        if (s + 1 >= minX && s <= maxX) wrapShifts.push(s);
    }

    // Filter TinyWorld land & lake polygons to viewport (emits only ~10-40 KB for regional voyages!)
    const landGroups: string[] = [];
    const lakeGroups: string[] = [];
    for (const shift of wrapShifts) {
        const sMinX = minX - shift;
        const sMaxX = maxX - shift;
        const tx = padLeft + (shift - minX) / (maxX - minX) * mapW;
        const ty = padTop + (-minY) / (maxY - minY) * mapH;

        const matchingLand = TINY_WORLD.land.filter(
            p => p[3] >= sMinX && p[1] <= sMaxX && p[4] >= minY && p[2] <= maxY
        );
        if (matchingLand.length > 0) {
            const paths = matchingLand.map(p => `<path d="${p[0]}"/>`).join('');
            landGroups.push(
                `<g transform="translate(${tx.toFixed(2)},${ty.toFixed(2)}) scale(${scaleFactorX.toFixed(4)},${scaleFactorY.toFixed(4)})" fill="#ebe7dc" stroke="#64748b" stroke-width="${landStrokeWidth.toFixed(3)}" stroke-linejoin="round">${paths}</g>`
            );
        }

        const matchingLakes = TINY_WORLD.lakes.filter(
            p => p[3] >= sMinX && p[1] <= sMaxX && p[4] >= minY && p[2] <= maxY
        );
        if (matchingLakes.length > 0) {
            const paths = matchingLakes.map(p => `<path d="${p[0]}"/>`).join('');
            lakeGroups.push(
                `<g transform="translate(${tx.toFixed(2)},${ty.toFixed(2)}) scale(${scaleFactorX.toFixed(4)},${scaleFactorY.toFixed(4)})" fill="#cfe6fc" stroke="#7da2c2" stroke-width="${(landStrokeWidth * 0.6).toFixed(3)}">${paths}</g>`
            );
        }
    }

    // Graticule gridlines & crisp axis labels
    const minLatDeg = mercY01ToLat(maxY);
    const maxLatDeg = mercY01ToLat(minY);
    const minLonDeg = minX * 360 - 180;
    const maxLonDeg = maxX * 360 - 180;
    const latStep = niceStep(maxLatDeg - minLatDeg, 5);
    const lonStep = niceStep(maxLonDeg - minLonDeg, 6);

    const graticuleSvg: string[] = [];
    const startLat = Math.ceil(minLatDeg / latStep) * latStep;
    for (let lat = startLat; lat <= maxLatDeg; lat += latStep) {
        const y = projY(latToMercY01(lat));
        if (y >= padTop + 2 && y <= padTop + mapH - 2) {
            graticuleSvg.push(`<line x1="${padLeft}" y1="${y.toFixed(1)}" x2="${padLeft + mapW}" y2="${y.toFixed(1)}" stroke="#93c5fd" stroke-dasharray="3,4" stroke-width="0.7" opacity="0.65"/>`);
            graticuleSvg.push(`<text x="${padLeft - 5}" y="${(y + 3).toFixed(1)}" fill="#475569" font-size="8.5" font-family="ui-monospace,monospace" text-anchor="end">${formatAxisLat(lat)}</text>`);
        }
    }
    const startLon = Math.ceil(minLonDeg / lonStep) * lonStep;
    for (let lon = startLon; lon <= maxLonDeg; lon += lonStep) {
        const x = projX(lonToMercX01(lon));
        if (x >= padLeft + 8 && x <= padLeft + mapW - 8) {
            graticuleSvg.push(`<line x1="${x.toFixed(1)}" y1="${padTop}" x2="${x.toFixed(1)}" y2="${padTop + mapH}" stroke="#93c5fd" stroke-dasharray="3,4" stroke-width="0.7" opacity="0.65"/>`);
            graticuleSvg.push(`<text x="${x.toFixed(1)}" y="${padTop + mapH + 13}" fill="#475569" font-size="8.5" font-family="ui-monospace,monospace" text-anchor="middle">${formatAxisLon(lon)}</text>`);
        }
    }

    // Occupied bounding boxes (for collision-free labels & callout cards)
    const occupied: Rect[] = [];
    // Reserve legend panel (bottom-right) and compass badge (top-right)
    const legendW = 298;
    const legendH = 22;
    const legendX = padLeft + mapW - legendW - 6;
    const legendY = padTop + mapH - legendH - 6;
    occupied.push({ x: legendX, y: legendY, w: legendW, h: legendH });
    occupied.push({ x: padLeft + mapW - 44, y: padTop + 6, w: 38, h: 42 });

    // Reserve DEP / ARR pill positions first so nothing hides endpoints
    const wpScreen = rawWps.map((w, i) => ({
        x: projX(lonToMercX01(wpUnwrappedLons[i])),
        y: projY(latToMercY01(w.lat)),
        wp: w,
        idx: i
    }));

    // Track segments (per-leg SOG/risk coloring when supplied, otherwise clean nautical blue)
    const routePtsStr = wpScreen.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
    const trackSvgParts: string[] = [
        `<polyline points="${routePtsStr}" fill="none" stroke="#0f172a" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round" opacity="0.55"/>`
    ];
    if (opts.legSegments && opts.legSegments.length > 0) {
        for (const seg of opts.legSegments) {
            const x1 = projX(lonToMercX01(alignLon(seg.fromLon)));
            const y1 = projY(latToMercY01(seg.fromLat));
            const x2 = projX(lonToMercX01(alignLon(seg.toLon)));
            const y2 = projY(latToMercY01(seg.toLat));
            if (Math.abs(x2 - x1) < mapW * 0.9) {
                trackSvgParts.push(`<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${seg.color}" stroke-width="2.6" stroke-linecap="round"/>`);
            }
        }
    } else {
        trackSvgParts.push(`<polyline points="${routePtsStr}" fill="none" stroke="#0284c7" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`);
    }

    // Reserve small zones around route vertices so callout boxes avoid covering the track
    const trackHitBoxes: Rect[] = [];
    for (let i = 0; i < wpScreen.length; i += Math.max(1, Math.floor(wpScreen.length / 20))) {
        trackHitBoxes.push({ x: wpScreen[i].x - 5, y: wpScreen[i].y - 5, w: 10, h: 10 });
    }
    const lastScreen = wpScreen[wpScreen.length - 1];
    const firstScreen = wpScreen[0];

    // Endpoint DEP / ARR pill placement (smart side placement away from track direction)
    const depLabel = `DEP: ${opts.depPortName.slice(0, 16)}`;
    const arrLabel = `ARR: ${opts.arrPortName.slice(0, 16)}`;

    const makeEndpointBadge = (pt: { x: number; y: number }, otherPt: { x: number; y: number }, text: string, color: string): string => {
        const w = Math.max(60, text.length * 5.2 + 12);
        const h = 16;
        const preferLeft = pt.x <= otherPt.x;
        const candidates: Array<{ x: number; y: number }> = [
            { x: preferLeft ? pt.x - w - 9 : pt.x + 9, y: pt.y - h / 2 },
            { x: pt.x - w / 2, y: pt.y - h - 10 },
            { x: pt.x - w / 2, y: pt.y + 10 },
            { x: preferLeft ? pt.x + 9 : pt.x - w - 9, y: pt.y - h / 2 }
        ];
        let best = candidates[0];
        let bestScore = Infinity;
        for (const c of candidates) {
            const clampedX = Math.max(padLeft + 3, Math.min(padLeft + mapW - w - 3, c.x));
            const clampedY = Math.max(padTop + 3, Math.min(padTop + mapH - h - 3, c.y));
            const r: Rect = { x: clampedX, y: clampedY, w, h };
            let score = 0;
            for (const o of occupied) if (rectsOverlap(r, o, 2)) score += 1000;
            for (const t of trackHitBoxes) if (rectsOverlap(r, t, 1)) score += 120;
            if (score < bestScore) {
                bestScore = score;
                best = { x: clampedX, y: clampedY };
            }
        }
        occupied.push({ x: best.x, y: best.y, w, h });
        return `
            <line x1="${pt.x.toFixed(1)}" y1="${pt.y.toFixed(1)}" x2="${(best.x + w / 2).toFixed(1)}" y2="${(best.y + h / 2).toFixed(1)}" stroke="${color}" stroke-width="1" opacity="0.8"/>
            <rect x="${best.x.toFixed(1)}" y="${best.y.toFixed(1)}" width="${w.toFixed(1)}" height="${h}" rx="3" fill="${color}" stroke="#ffffff" stroke-width="1"/>
            <text x="${(best.x + w / 2).toFixed(1)}" y="${(best.y + 11).toFixed(1)}" fill="#ffffff" font-size="8" font-weight="800" font-family="sans-serif" text-anchor="middle">${escapeXml(text)}</text>
            <circle cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="5" fill="${color}" stroke="#ffffff" stroke-width="1.8"/>
        `;
    };

    const depBadgeSvg = makeEndpointBadge(firstScreen, lastScreen, depLabel, '#15803d');
    const arrBadgeSvg = makeEndpointBadge(lastScreen, firstScreen, arrLabel, '#b91c1c');

    // Day N • 0000Z synoptic checkpoints — placed using 8-direction collision-avoidance solver
    const dayMarkersSvg: string[] = [];
    const boxW = 126;
    const boxH = 38;
    const offsets = [
        [0, -boxH - 22], [0, 22],
        [-boxW - 18, -boxH / 2], [18, -boxH / 2],
        [-boxW - 12, -boxH - 14], [12, -boxH - 14],
        [-boxW - 12, 16], [12, 16],
        [-boxW / 2, -boxH - 42], [-boxW / 2, 42]
    ];

    opts.checkpoints.forEach((cp, idx) => {
        const x = projX(lonToMercX01(alignLon(cp.lon)));
        const y = projY(latToMercY01(cp.lat));
        const badgeColor = cp.waveHeightM >= 3.0 || cp.windSpeedKnots >= 28
            ? '#dc2626'
            : cp.waveHeightM >= 2.0 || cp.windSpeedKnots >= 20
                ? '#d97706'
                : '#0369a1';

        let bestRect: Rect = { x: padLeft + 6, y: padTop + 6, w: boxW, h: boxH };
        let bestScore = Infinity;

        for (let k = 0; k < offsets.length; k++) {
            const [ox, oy] = offsets[(k + idx) % offsets.length];
            const bx = Math.max(padLeft + 4, Math.min(padLeft + mapW - boxW - 4, x + ox - (ox === 0 ? boxW / 2 : 0)));
            const by = Math.max(padTop + 4, Math.min(padTop + mapH - boxH - 4, y + oy));
            const cand: Rect = { x: bx, y: by, w: boxW, h: boxH };
            let score = k * 3; // slight preference for closer positions
            for (const o of occupied) if (rectsOverlap(cand, o, 4)) score += 2000;
            for (const t of trackHitBoxes) if (rectsOverlap(cand, t, 3)) score += 220;
            // Discourage boxes covering the marker itself
            if (rectsOverlap(cand, { x: x - 9, y: y - 9, w: 18, h: 18 }, 2)) score += 1500;
            if (score < bestScore) {
                bestScore = score;
                bestRect = cand;
            }
        }
        occupied.push(bestRect);

        const anchorX = Math.max(bestRect.x, Math.min(bestRect.x + boxW, x));
        const anchorY = Math.max(bestRect.y, Math.min(bestRect.y + boxH, y));

        dayMarkersSvg.push(`
            <g class="day-marker-group">
                <line x1="${x.toFixed(1)}" y1="${y.toFixed(1)}" x2="${anchorX.toFixed(1)}" y2="${anchorY.toFixed(1)}" stroke="${badgeColor}" stroke-width="1.3" stroke-dasharray="2.5,2"/>
                <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="6.5" fill="#ffffff" stroke="${badgeColor}" stroke-width="2.2"/>
                <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.8" fill="${badgeColor}"/>
                <rect x="${bestRect.x.toFixed(1)}" y="${bestRect.y.toFixed(1)}" width="${boxW}" height="${boxH}" rx="4" fill="#ffffff" fill-opacity="0.97" stroke="${badgeColor}" stroke-width="1.3"/>
                <path d="M ${bestRect.x + 4} ${bestRect.y} H ${bestRect.x + boxW - 4} Q ${bestRect.x + boxW} ${bestRect.y} ${bestRect.x + boxW} ${bestRect.y + 4} V ${bestRect.y + 14} H ${bestRect.x} V ${bestRect.y + 4} Q ${bestRect.x} ${bestRect.y} ${bestRect.x + 4} ${bestRect.y} Z" fill="${badgeColor}"/>
                <text x="${(bestRect.x + 6).toFixed(1)}" y="${(bestRect.y + 10.2).toFixed(1)}" fill="#ffffff" font-size="8" font-weight="800" font-family="ui-monospace,monospace">${escapeXml(cp.labelTitle)}</text>
                <text x="${(bestRect.x + boxW - 5).toFixed(1)}" y="${(bestRect.y + 10.2).toFixed(1)}" fill="#ffffff" font-size="8.5" text-anchor="end">${cp.weatherIcon}</text>
                <text x="${(bestRect.x + 6).toFixed(1)}" y="${(bestRect.y + 24.5).toFixed(1)}" fill="#0f172a" font-size="7.8" font-weight="700" font-family="ui-monospace,monospace">${cp.windSpeedKnots.toFixed(0)} kt ${cp.windCompass} · Hs ${cp.waveHeightM.toFixed(1)}m</text>
                <text x="${(bestRect.x + 6).toFixed(1)}" y="${(bestRect.y + 34).toFixed(1)}" fill="#475569" font-size="7.1" font-family="ui-monospace,monospace">${formatDegreesMinutes(cp.lat, true)}, ${formatDegreesMinutes(cp.lon, false)}</text>
            </g>
        `);
    });

    // Collision-culled intermediate waypoint dots (always clean, never overlapping labels!)
    const wpDotsSvg: string[] = [];
    const shownDotCoords: Array<{ x: number; y: number }> = [firstScreen, lastScreen];
    wpScreen.forEach((p, idx) => {
        if (idx === 0 || idx === wpScreen.length - 1) return;
        const tooCloseToShown = shownDotCoords.some(q => Math.hypot(p.x - q.x, p.y - q.y) < 16);
        wpDotsSvg.push(`<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${tooCloseToShown ? 2.0 : 3.0}" fill="#ffffff" stroke="#0284c7" stroke-width="1.2"/>`);
        if (!tooCloseToShown) {
            shownDotCoords.push({ x: p.x, y: p.y });
            const lbl = `${idx + 1}`;
            const lw = lbl.length * 4.8 + 4;
            const rect: Rect = { x: p.x - lw / 2, y: p.y - 14, w: lw, h: 10 };
            if (!occupied.some(o => rectsOverlap(rect, o, 2)) && p.x > padLeft + 8 && p.x < padLeft + mapW - 8 && p.y > padTop + 14) {
                occupied.push(rect);
                wpDotsSvg.push(`<text x="${p.x.toFixed(1)}" y="${(p.y - 5.5).toFixed(1)}" fill="#0f172a" font-size="7.2" font-weight="700" font-family="ui-monospace,monospace" text-anchor="middle" stroke="#ffffff" stroke-width="2" paint-order="stroke">${lbl}</text>`);
            }
        }
    });

    // Country & major port city labels from TinyWorldMap (drawn under route/markers, collision-culled)
    const mapLabelsSvg: string[] = [];
    const labelOccupied: Rect[] = [...occupied];
    const emitLabels = (items: LabelItem[], fontSize: number, color: string, weight: string, maxCount: number, isUpper = false) => {
        let added = 0;
        for (const shift of wrapShifts) {
            const sMinX = minX - shift;
            const sMaxX = maxX - shift;
            const candidates = items
                .filter(c => c[0] >= sMinX && c[0] <= sMaxX && c[1] >= minY && c[1] <= maxY)
                .sort((a, b) => a[3] - b[3]);
            for (const c of candidates) {
                if (added >= maxCount) break;
                const lx = projX(c[0] + shift);
                const ly = projY(c[1]);
                const text = isUpper ? c[2].toUpperCase() : c[2];
                const lw = text.length * fontSize * 0.56 + 6;
                const lh = fontSize + 3;
                const rect: Rect = { x: lx - lw / 2, y: ly - lh / 2, w: lw, h: lh };
                if (rect.x < padLeft + 4 || rect.x + rect.w > padLeft + mapW - 4 || rect.y < padTop + 4 || rect.y + rect.h > padTop + mapH - 4) continue;
                if (labelOccupied.some(o => rectsOverlap(rect, o, 3))) continue;
                labelOccupied.push(rect);
                added++;
                if (!isUpper) {
                    mapLabelsSvg.push(`<circle cx="${lx.toFixed(1)}" cy="${ly.toFixed(1)}" r="1.4" fill="#64748b" opacity="0.75"/>`);
                    mapLabelsSvg.push(`<text x="${(lx + 3.2).toFixed(1)}" y="${(ly + 2.4).toFixed(1)}" fill="${color}" font-size="${fontSize}" font-weight="${weight}" font-family="sans-serif" stroke="#ebe7dc" stroke-width="1.8" paint-order="stroke">${escapeXml(text)}</text>`);
                } else {
                    mapLabelsSvg.push(`<text x="${lx.toFixed(1)}" y="${(ly + 2.5).toFixed(1)}" fill="${color}" font-size="${fontSize}" font-weight="${weight}" font-family="sans-serif" letter-spacing="1.2" text-anchor="middle" opacity="0.78" stroke="#ebe7dc" stroke-width="1.8" paint-order="stroke">${escapeXml(text)}</text>`);
                }
            }
        }
    };
    emitLabels(TINY_WORLD.countries, 9.5, '#475569', '700', 8, true);
    emitLabels(TINY_WORLD.cities, 7.2, '#334155', '600', 14, false);

    return `<svg viewBox="0 0 ${svgW} ${svgH}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Vessel Tracking Map with TinyWorld coastlines">
    <defs>
        <linearGradient id="wpsOceanGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#dbeafe"/>
            <stop offset="100%" stop-color="#bfdbfe"/>
        </linearGradient>
        <clipPath id="wpsMapClip">
            <rect x="${padLeft}" y="${padTop}" width="${mapW}" height="${mapH}"/>
        </clipPath>
    </defs>

    <!-- Outer chart frame -->
    <rect x="0" y="0" width="${svgW}" height="${svgH}" fill="#f8fafc"/>
    <rect x="${padLeft}" y="${padTop}" width="${mapW}" height="${mapH}" fill="url(#wpsOceanGrad)" stroke="#64748b" stroke-width="1"/>

    <!-- Graticule Grid & TinyWorld Vector Land -->
    <g clip-path="url(#wpsMapClip)">
        ${graticuleSvg.filter(s => s.startsWith('<line')).join('\n        ')}
        ${landGroups.join('\n        ')}
        ${lakeGroups.join('\n        ')}
        ${mapLabelsSvg.join('\n        ')}
        ${trackSvgParts.join('\n        ')}
        ${wpDotsSvg.join('\n        ')}
        ${depBadgeSvg}
        ${arrBadgeSvg}
        ${dayMarkersSvg.join('\n        ')}
    </g>

    <!-- Chart border crisp top stroke + coordinate labels outside frame -->
    <rect x="${padLeft}" y="${padTop}" width="${mapW}" height="${mapH}" fill="none" stroke="#334155" stroke-width="1"/>
    ${graticuleSvg.filter(s => s.startsWith('<text')).join('\n    ')}

    <!-- North Arrow Badge (Top-Right) -->
    <g transform="translate(${padLeft + mapW - 40}, ${padTop + 8})">
        <rect x="0" y="0" width="32" height="38" rx="4" fill="#ffffff" fill-opacity="0.9" stroke="#94a3b8" stroke-width="0.9"/>
        <text x="16" y="12" fill="#0f172a" font-size="8.5" font-weight="900" font-family="sans-serif" text-anchor="middle">N</text>
        <polygon points="16,14 21,31 16,27" fill="#0f172a"/>
        <polygon points="16,14 11,31 16,27" fill="#cbd5e1" stroke="#0f172a" stroke-width="0.5"/>
    </g>

    <!-- Attribution (Bottom-Left inside chart) -->
    <g transform="translate(${padLeft + 6}, ${padTop + mapH - 6})">
        <rect x="-2" y="-10" width="176" height="12" rx="2" fill="#ffffff" fill-opacity="0.82"/>
        <text x="1" y="-1" fill="#475569" font-size="6.8" font-family="sans-serif">Land: tinyworldmap / © OpenStreetMap (ODbL)</text>
    </g>

    <!-- Unclipped Map Legend (Bottom-Right) -->
    <g transform="translate(${legendX}, ${legendY})">
        <rect x="0" y="0" width="${legendW}" height="${legendH}" rx="4" fill="#ffffff" fill-opacity="0.95" stroke="#94a3b8" stroke-width="0.9"/>
        <line x1="9" y1="11" x2="27" y2="11" stroke="#10b981" stroke-width="2.8" stroke-linecap="round"/>
        <line x1="28" y1="11" x2="40" y2="11" stroke="#dc2626" stroke-width="2.8" stroke-linecap="round"/>
        <text x="45" y="14" font-size="7.6" font-family="sans-serif" font-weight="700" fill="#0f172a">SOG Track</text>
        <circle cx="96" cy="11" r="4" fill="#15803d" stroke="#fff" stroke-width="1"/>
        <text x="103" y="14" font-size="7.6" font-family="sans-serif" font-weight="700" fill="#0f172a">DEP</text>
        <circle cx="129" cy="11" r="4" fill="#b91c1c" stroke="#fff" stroke-width="1"/>
        <text x="136" y="14" font-size="7.6" font-family="sans-serif" font-weight="700" fill="#0f172a">ARR</text>
        <circle cx="164" cy="11" r="4.5" fill="#fff" stroke="#0369a1" stroke-width="1.8"/>
        <circle cx="164" cy="11" r="1.8" fill="#0369a1"/>
        <text x="172" y="14" font-size="7.6" font-family="sans-serif" font-weight="700" fill="#0f172a">0000Z Pos</text>
        <circle cx="222" cy="11" r="3.2" fill="#dc2626"/>
        <text x="228" y="14" font-size="7.4" font-family="sans-serif" fill="#475569">Hs≥3m / ≥28kt</text>
    </g>
</svg>`;
}
