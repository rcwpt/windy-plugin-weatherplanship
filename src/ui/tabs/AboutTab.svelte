<script lang="ts">
</script>

<div class="tab-content">
    <div class="about-hero-card">
        <div class="app-icon">⚓</div>
        <div class="app-title">WEATHERPLANSHIP</div>
        <div class="app-subtitle">Advanced Marine Passage Planning & Weather Routing Plugin for Windy.com</div>
        <div class="app-tagline">"Built for smarter weather-aware passage planning."</div>
    </div>

    <div class="section-card">
        <div class="card-title">👨‍💻 AUTHOR & DEVELOPER INFORMATION</div>
        
        <div class="author-grid">
            <div class="author-item">
                <span class="label">Created by:</span>
                <strong class="val">@c.wijaya.t</strong>
            </div>
            <div class="author-item">
                <span class="label">Instagram:</span>
                <a href="https://instagram.com/c.wijaya.t" target="_blank" rel="noopener noreferrer" class="link">@c.wijaya.t</a>
            </div>
            <div class="author-item">
                <span class="label">GitHub Repository:</span>
                <a href="https://github.com/rcwpt" target="_blank" rel="noopener noreferrer" class="link">@rcwpt</a>
            </div>
            <div class="author-item">
                <span class="label">Version:</span>
                <span class="val">v1.0.0 (Production)</span>
            </div>
        </div>
    </div>

    <div class="section-card">
        <div class="card-title">🎯 CORE CAPABILITIES</div>
        <ul class="features-list">
            <li><strong>Multi-Format Route Ingestion:</strong> Native parsing for IEC 61174 RTZ, Admiralty Digital Course (ADC), GPX, and Marine CSV.</li>
            <li><strong>Hydrodynamic Weather Loss Model:</strong> Empirical Kwon formulation computing wave resistance, wind drag, and ocean current along-track vector decomposition.</li>
            <li><strong>Sequential Time Propagation:</strong> Dynamically recalculates meteorological parameters at the exact estimated time of arrival across every route subdivision.</li>
            <li><strong>Land-Avoiding A* Optimizer:</strong> Multi-objective search across navigable water ensuring routes never cross land or restricted polygons.</li>
            <li><strong>Tropical Cyclone Intelligence:</strong> Live storm monitoring, closest point of approach (CPA) calculation, and automated hazard perimeter warnings.</li>
            <li><strong>Multi-Format Export:</strong> Professional passage plan PDF reports, RTZ XML, GPX tracks, CSV logs, and JSON data.</li>
        </ul>
    </div>

    <div class="section-card disclaimer-card">
        <div class="card-title text-amber">⚠️ OFFICIAL MARITIME DISCLAIMER</div>
        <p>WeatherPlanShip provides weather-based route analysis and estimated vessel performance for planning assistance only. It does not replace the master's judgment, official nautical publications, certified ECDIS, company safety management systems (SMS), weather warnings, navigational warnings, or other legally mandated sources of navigation safety information.</p>
    </div>
</div>

<style>
    .tab-content { display: flex; flex-direction: column; gap: 14px; }
    .about-hero-card { text-align: center; background: #162032; border: 1px solid #22344d; border-radius: 8px; padding: 20px 14px; }
    .app-icon { font-size: 36px; margin-bottom: 6px; }
    .app-title { font-size: 18px; font-weight: 800; color: #00d2d3; letter-spacing: 1px; }
    .app-subtitle { font-size: 11.5px; color: #cbd5e1; margin-top: 2px; }
    .app-tagline { font-size: 11px; color: #38bdf8; font-style: italic; margin-top: 6px; }
    .section-card { background: #162032; border: 1px solid #22344d; border-radius: 8px; padding: 14px; }
    .card-title { font-size: 13px; font-weight: 700; color: #00d2d3; letter-spacing: 0.5px; margin-bottom: 10px; }
    .author-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; font-size: 11.5px; }
    .author-item { display: flex; flex-direction: column; gap: 2px; }
    .label { color: #64748b; font-size: 10px; text-transform: uppercase; }
    .val { color: #f8fafc; font-weight: 600; }
    .link { color: #38bdf8; text-decoration: none; font-weight: 600; }
    .link:hover { text-decoration: underline; }
    .features-list { font-size: 11px; color: #cbd5e1; margin: 0; padding-left: 18px; line-height: 1.5; }
    .features-list strong { color: #f8fafc; }
    .disclaimer-card { background: #0f172a; border-left: 4px solid #f59e0b; font-size: 10.5px; color: #94a3b8; line-height: 1.4; }
    .text-amber { color: #f59e0b; }
</style>
