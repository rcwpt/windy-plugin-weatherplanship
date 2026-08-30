# WeatherPlanShip ⚓
### Advanced Marine Passage Planning & Weather Routing Plugin for Windy.com

**Created by:** [@c.wijaya.t](https://instagram.com/c.wijaya.t)  
**GitHub:** [@rcwpt](https://github.com/rcwpt)  
**Plugin Identifier:** `windy-plugin-weatherplanship`

---

## Overview

**WeatherPlanShip** is a commercial-grade marine passage planning, weather routing, dynamic ETA estimation, and oceanographic hazard intelligence plugin built specifically for commercial navigators, ship masters, passage planning specialists, and voyage operators on [Windy.com](https://www.windy.com).

The plugin integrates directly with Windy's map canvas (Leaflet) and numerical weather prediction datasets to perform multi-factor environmental ship performance modeling along voyages.

---

## Key Features

1. **Multi-Format Marine Route Ingestion:**
   - **RTZ (IEC 61174 Edition 4 standard XML)**
   - **Admiralty Digital Course (ADC) XML & Tables**
   - **GPX 1.1 Routes & Tracks**
   - **Marine CSV & Delimited coordinate tables**
   - **Manual coordinate paste & built-in commercial route presets**

2. **Route Diagnostics & Validation:**
   - Automated detection of malformed coordinates, duplicate waypoints, abnormal leg lengths, and topological errors.
   - Interactive **Fix / Ignore / Cancel** diagnostic workflow.

3. **Empirical Hydrodynamic Vessel Speed Model:**
   - Real-time resolution of ocean current into along-track (assistance / resistance) and cross-track vectors:
     $$\text{SOG} \approx \text{Design Speed} + \Delta V_{\text{current}} - \Delta V_{\text{wind}} - \Delta V_{\text{wave}} - \Delta V_{\text{swell}}$$
   - Non-linear quadratic wave resistance loss ($\propto H_s^2$) modulated by encounter angles (head seas, beam seas, following seas).
   - Wind aspect classification (Head, Bow Quarter, Beam, Stern Quarter, Following).

4. **Sequential Time-Dependent Dynamic ETA Engine:**
   - Leg-by-leg equidistant subdivision (10–25 NM intervals).
   - Sequentially steps through voyage timeline, sampling weather at each point's estimated time of arrival.
   - Computes Design Speed ETA vs Weather-Adjusted Dynamic ETA vs Weather Delay.

5. **Land-Avoiding A* Ocean Route Optimizer:**
   - Multi-objective optimization: **BALANCED**, **FASTEST**, **WEATHER SAFER**, **FUEL / EFFICIENCY**.
   - Strict geometric land avoidance (continents and islands are impassable barriers; international straits such as Gibraltar, Malacca, Singapore, Suez, and English Channel are navigable corridors).
   - Ocean-safe path simplification and route smoothing.

6. **Tropical Cyclone & Marine Hazard Intelligence:**
   - Active cyclone tracking with Closest Point of Approach (CPA), time at CPA, and dangerous semi-circle warnings.
   - 5-level risk index: 🟢 SAFE, 🟡 CAUTION, 🟠 WARNING, 🔴 DANGER, ⚫ EXTREME.

7. **Multi-Format Export Suite:**
   - Professional Printable Passage Weather Plan Report (HTML/PDF ready).
   - IEC 61174 RTZ 1.1 XML route export.
   - GPX 1.1 route file.
   - Comprehensive CSV log table with leg-by-leg metrics.
   - Complete JSON analysis object.

---

## Project Structure

```
windy-plugin-weatherplanship/
├── src/
│   ├── plugin.svelte              # Main Windy plugin entry component
│   ├── pluginConfig.ts            # ExternalPluginConfig configuration
│   ├── types/                     # TypeScript interfaces (route, weather, vessel, hazards, routing)
│   ├── utils/                     # Geodesy (Haversine/Vincenty), vectors, units, time, validation
│   ├── route/                     # RTZ, ADC, GPX, CSV parsers, normalizer, validator, editor
│   ├── weather/                   # Weather provider, LRU forecast cache, wind/wave/swell/current analyzers
│   ├── vessel/                    # Empirical Kwon speed loss & vessel profiles (Container, Tanker, Bulk, etc.)
│   ├── hazards/                   # Cyclone tracking, CPA calculation, 5-level risk scoring
│   ├── routing/                   # Land mask, marine search mesh, cost function, time-dependent A*
│   ├── analysis/                  # Route sampler, ETA calculator, confidence scoring, explanation engine
│   ├── export/                    # CSV, JSON, GPX, RTZ & Printable Report generators
│   ├── map/                       # Leaflet map rendering & interactive overlays
│   └── ui/                        # Maritime dark-navy Svelte component suite (9 navigation tabs)
├── tests/                         # Vitest unit test suite (28 tests across 9 suites)
├── examples/                      # Sample RTZ, GPX, and CSV route files
├── rollup.config.js               # Rollup build config for Windy Plugin SDK
├── vitest.config.ts               # Test configuration
└── package.json
```

---

## Getting Started & Development

### 1. Install Dependencies
```bash
npm install
```

### 2. Run Automated Test Suite
```bash
npm test
```

### 3. Build Plugin Bundle
```bash
npm run build
```
Generates `dist/plugin.js`, `dist/plugin.css`, and `dist/pluginConfig.json`.

### 4. Test in Windy Developer Mode
1. Run local dev server:
   ```bash
   npm start
   ```
2. Open [windy.com/developer-mode](https://www.windy.com/developer-mode) in your browser.
3. Load `https://localhost:9999/plugin.js`.

---

## Maritime Disclaimer

*WeatherPlanShip provides weather-based route analysis and estimated vessel performance for planning assistance only. It does not replace the master's judgment, official nautical publications, certified ECDIS, company safety management systems (SMS), weather warnings, or navigational warnings.*
