# WeatherPlanShip ⚓

![Plugin](https://img.shields.io/badge/Windy_Plugin-v1.0.0-b91c1c?style=flat-square)
![Tests](https://img.shields.io/badge/Tests-33%20passed-16a34a?style=flat-square)
![Author](https://img.shields.io/badge/Author-%40c.wijaya.t-0f172a?style=flat-square)
![GitHub](https://img.shields.io/badge/GitHub-%40rcwpt-334155?style=flat-square)

**Marine Passage Planning, Weather Routing & Dynamic ETA Plugin for [Windy.com](https://www.windy.com)**

- **Author:** [@c.wijaya.t](https://instagram.com/c.wijaya.t)
- **GitHub:** [@rcwpt](https://github.com/rcwpt)
- **Plugin Identifier:** `windy-plugin-weatherplanship`

---

## Key Features

1. **Multi-Format Route Ingestion:**
   - **RTZ** (IEC 61174 XML), **ADC**, **GPX 1.1**, **CSV**, manual coordinate paste, and built-in sample routes (`North Atlantic`, `Transpacific`, `Asia-Europe`).
   - Verified with real ECDIS routes (e.g. `V2611C CNWEF-KRUSN-1.rtz`, 26 waypoints / 685.3 NM).

2. **Windy-Native UI (Light Default + Dark Toggle):**
   - Light sidebar theme (`#ffffff` / `#f8fafc`, red accents) matching the **Windy-style Bottom Timeline Bar**.
   - One-click **Light / Dark** toggle (`🌙` / `☀️`) in the plugin header.

3. **Interactive Bottom Timeline Bar & Live Map Weather Sync:**
   - Portaled cleanly across the bottom of the Windy map (`position: fixed; right: 400px`).
   - Displays `Time UTC`, weather icons, temperature, proportional **rain fill bars**, wind speed heatmap, gusts, wind direction arrows, and significant wave height (`Waves m`).
   - Hovering moves a **crisp white circular dot** along the route on the Windy map **and syncs Windy's live weather layer timestamp** (`W.store.set('timestamp', ts)`) to the vessel's ETA along the passage.

4. **Dynamic ETA & Empirical Hydrodynamic Speed Model:**
   - Resolves ocean current, wind, wave ($H_s^2$), and swell encounter angles into leg-by-leg SOG estimates.
   - Displays Design Speed ETA vs Weather-Adjusted Dynamic ETA and cumulative delay/gain.

5. **Land-Avoiding A\* Ocean Route Optimizer & Bathymetry Support:**
   - Multi-objective modes: `BALANCED`, `FASTEST`, `WEATHER SAFER`, `FUEL / EFFICIENCY`.
   - Coarse `2° × 2°` / `6h` weather grid cache to avoid per-node HTTP storms.
   - Coastal port approach exemption (`25 NM` radius) around start/destination waypoints.
   - Lazy regional **NOAA ETOPO180 bathymetry** helper (`src/routing/bathymetry.ts`) for optional shallow-water avoidance (`window.SIR099_BATHY`).

6. **Marine Hazard & Tropical Cyclone Intelligence:**
   - Tracks wind/wave/swell thresholds and cyclone CPA with 5-level risk scoring (`SAFE`, `CAUTION`, `WARNING`, `DANGER`, `EXTREME`).

7. **In-App Print & Layout Studio + Multi-Format Exports:**
   - Full-screen **Print & Layout Studio** modal inside Windy (`iframe srcdoc`) with customizable paper size, orientation, margins, font scale, Chart.js graph, and dynamic voyage-day synoptic tracking map.
   - Export to **HTML**, **CSV**, **RTZ 1.1**, **GPX 1.1**, and **JSON**.

---

## Development & Local Testing in Windy

### 1. Install Dependencies
```bash
npm install
```

### 2. Run Unit Tests & Build
```bash
npm test
npm run build
```
Generates `dist/plugin.js` (with `window.W` module compatibility and `export const __pluginConfig`), `dist/pluginConfig.json`, and `dist/standalone.js`.

### 3. Serve Locally & Load in Windy Developer Mode
```bash
npm start
```
1. Open [windy.com/developer-mode](https://www.windy.com/developer-mode).
2. Enter `https://localhost:9999/plugin.js` and click **Install & open plugin**.
3. If your browser warns about the local self-signed SSL certificate, visit `https://localhost:9999/plugin.js` once and accept it (or trust `.cert.pem` in your user root store on Windows: `certutil -user -addstore Root .cert.pem`).

---

## Live Preview & Standalone Edition
- **GitHub Pages (Standalone Leaflet Demo):** `https://rcwpt.github.io/windy-plugin-weatherplanship/`
- **Windy Plugin Distribution:** To share with other Windy users, upload via GitHub Actions (`.github/workflows/publish.yml`) with a `WINDY_API_KEY` from [api.windy.com/keys](https://api.windy.com/keys).

---

## Maritime Disclaimer

*WeatherPlanShip provides weather-based route analysis and estimated vessel performance for planning assistance only. It does not replace the master's judgment, official nautical publications, certified ECDIS, company safety management systems (SMS), weather warnings, or navigational warnings.*
