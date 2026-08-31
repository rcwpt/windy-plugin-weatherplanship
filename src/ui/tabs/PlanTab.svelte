<script lang="ts">
    import { createEventDispatcher } from 'svelte';
    import type { NormalizedRoute, ValidationReport } from '../../types/route';
    import { importRouteData } from '../../route/routeImporter';
    import { formatDistance, formatDegreesMinutes } from '../../utils/units';

    export let route: NormalizedRoute | null = null;
    export let validation: ValidationReport | null = null;
    export let designSpeedKnots: number = 13.5;
    export let vesselType: string = 'Container Vessel';
    export let departureTimeUtc: string = new Date().toISOString().slice(0, 16);
    export let departureTimezoneOffsetHours: number = 7; // Default UTC+7 (WIB / Jakarta)
    export let isAnalyzing: boolean = false;

    const dispatch = createEventDispatcher();

    let fileInput: HTMLInputElement;
    let importError: string = '';
    let manualInputText: string = '';
    let showManualModal: boolean = false;

    // Local Departure Time string (YYYY-MM-DDTHH:mm) computed from UTC and offset
    let localDepartureTime: string = computeLocalTimeStr(departureTimeUtc, departureTimezoneOffsetHours);

    function computeLocalTimeStr(utcIso: string, offsetHours: number): string {
        try {
            const d = new Date(utcIso.includes('Z') ? utcIso : `${utcIso}Z`);
            const localMs = d.getTime() + offsetHours * 3600 * 1000;
            const localDate = new Date(localMs);
            return localDate.toISOString().slice(0, 16);
        } catch {
            return new Date().toISOString().slice(0, 16);
        }
    }

    function computeUtcFromLocal(localStr: string, offsetHours: number): string {
        try {
            const [datePart, timePart] = localStr.split('T');
            const [year, month, day] = datePart.split('-').map(Number);
            const [hours, minutes] = timePart.split(':').map(Number);
            const localUtcMs = Date.UTC(year, month - 1, day, hours, minutes);
            const trueUtcMs = localUtcMs - offsetHours * 3600 * 1000;
            return new Date(trueUtcMs).toISOString();
        } catch {
            return new Date().toISOString();
        }
    }

    $: calculatedUtcDisplay = (() => {
        try {
            const iso = computeUtcFromLocal(localDepartureTime, departureTimezoneOffsetHours);
            const d = new Date(iso);
            return `${d.toISOString().slice(0, 10)} ${d.toISOString().slice(11, 16)} UTC`;
        } catch {
            return '—';
        }
    })();

    // Built-in commercial route presets for quick evaluation
    const PRESET_ROUTES = [
        {
            name: 'North Atlantic: New York (US) → English Channel (UK)',
            data: `WP Name, Latitude, Longitude, Planned Speed
Ambrose Light, 40.4600, -73.8300, 14.0
Nantucket Shoals, 40.5000, -69.3000, 14.5
Grand Banks South, 42.0000, -50.0000, 14.5
Mid Atlantic North, 48.0000, -30.0000, 14.0
Fastnet Approach, 50.5000, -11.0000, 13.5
Bishop Rock (Channel Entrance), 49.8500, -6.4500, 13.0`
        },
        {
            name: 'Transpacific: Yokohama (JP) → San Francisco (US)',
            data: `WP Name, Latitude, Longitude, Planned Speed
Tokyo Bay Pilot, 35.1500, 139.7500, 13.0
Nojima Zaki, 34.8500, 140.0000, 14.0
North Pacific Great Circle 1, 38.0000, 160.0000, 14.5
Mid Pacific WP, 42.5000, -180.0000, 14.5
Aleutian South WP, 44.0000, -155.0000, 14.0
California Current WP, 39.5000, -130.0000, 13.5
San Francisco Bar Pilot, 37.7500, -122.6500, 12.5`
        },
        {
            name: 'Asia-Europe: Singapore → Suez Canal (via Malacca & Bab-el-Mandeb)',
            data: `WP Name, Latitude, Longitude, Planned Speed
Singapore Pilot, 1.2500, 103.8500, 12.0
One Fathom Bank, 2.8800, 101.0000, 13.0
Malacca North Exit, 5.6000, 97.5000, 14.0
Sri Lanka South, 5.8000, 80.5000, 14.5
Arabian Sea Crossing, 10.0000, 60.0000, 14.0
Bab-el-Mandeb Approach, 12.6000, 43.4000, 13.0
Red Sea Center, 20.0000, 38.5000, 14.0
Suez Canal South Entrance, 27.8000, 33.7000, 12.0`
        }
    ];

    function handleFileUpload(e: Event) {
        const target = e.target as HTMLInputElement;
        const file = target.files?.[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (event) => {
            const content = event.target?.result as string;
            processImport(content, file.name);
        };
        reader.readAsText(file);
    }

    function loadPreset(index: number) {
        const preset = PRESET_ROUTES[index];
        processImport(preset.data, `${preset.name}.csv`);
    }

    function processImport(content: string, fileName: string = 'imported_route') {
        importError = '';
        const utcIso = computeUtcFromLocal(localDepartureTime, departureTimezoneOffsetHours);
        const res = importRouteData(content, fileName, {
            designSpeedKnots,
            departureTimeUtc: utcIso,
            autoFix: false
        });

        if (res.success && res.route) {
            res.route.metadata.vesselType = vesselType;
            res.route.metadata.departureTimezoneOffsetHours = departureTimezoneOffsetHours;
            dispatch('routeLoaded', { route: res.route, validation: res.validation });
        } else {
            importError = res.error || 'Failed to import route.';
            if (res.validation) {
                dispatch('validationFailed', { validation: res.validation, rawContent: content, fileName });
            }
        }
    }

    function handleAutoFix() {
        if (route) {
            dispatch('autoFixRequested');
        }
    }

    function handleSpeedChange() {
        dispatch('speedChanged', { speed: Number(designSpeedKnots) });
    }

    function handleVesselTypeChange() {
        dispatch('vesselTypeChanged', { vesselType });
    }

    function handleDepartureChange() {
        const utcIso = computeUtcFromLocal(localDepartureTime, departureTimezoneOffsetHours);
        departureTimeUtc = utcIso;
        dispatch('departureChanged', { departure: departureTimeUtc, offset: Number(departureTimezoneOffsetHours) });
    }
</script>

<div class="tab-content">
    <div class="section-card">
        <div class="card-title">🚢 1. ROUTE IMPORT & PASSAGE DATA</div>
        <p class="card-desc">Support for RTZ (IEC 61174), Admiralty Digital Course (ADC), GPX, CSV, and Coordinate tables.</p>
        
        <div class="btn-group">
            <button class="btn btn-primary" on:click={() => fileInput.click()}>
                📂 Choose Route File (.rtz, .adc, .gpx, .csv)
            </button>
            <input type="file" bind:this={fileInput} on:change={handleFileUpload} accept=".rtz,.xml,.gpx,.csv,.txt" style="display:none;" />
            
            <button class="btn btn-secondary" on:click={() => showManualModal = !showManualModal}>
                ✏️ Paste Coordinates
            </button>
        </div>

        {#if showManualModal}
            <div class="manual-input-area">
                <label for="manual-paste-input">Paste Waypoints (Name, Lat, Lon or Lat, Lon):</label>
                <textarea id="manual-paste-input" bind:value={manualInputText} rows="5" placeholder="WP01, 35.15, 139.75&#10;WP02, 38.00, 160.00"></textarea>
                <div class="modal-actions">
                    <button class="btn btn-sm btn-primary" on:click={() => { processImport(manualInputText, 'manual_input.csv'); showManualModal = false; }}>Import Text</button>
                    <button class="btn btn-sm btn-outline" on:click={() => showManualModal = false}>Cancel</button>
                </div>
            </div>
        {/if}

        <div class="preset-section">
            <div class="preset-label">Sample Commercial Routes:</div>
            <div class="preset-buttons">
                {#each PRESET_ROUTES as preset, i}
                    <button class="preset-chip" on:click={() => loadPreset(i)}>
                        {preset.name.split(':')[0]}
                    </button>
                {/each}
            </div>
        </div>

        {#if importError}
            <div class="alert alert-error">
                <strong>⚠️ Import Notice:</strong> {importError}
            </div>
        {/if}

        {#if validation && (validation.warnings.length > 0 || validation.errors.length > 0)}
            <div class="alert alert-warning">
                <div class="alert-header">
                    <strong>⚠️ Waypoint Diagnostic Notice ({validation.warnings.length + validation.errors.length}):</strong>
                    {#if validation.warnings.some(w => w.canAutoFix)}
                        <button class="btn btn-xs btn-primary" on:click={handleAutoFix}>Auto-Fix</button>
                    {/if}
                </div>
                <ul class="validation-list">
                    {#each validation.errors as err}
                        <li class="text-rose">{err.message}</li>
                    {/each}
                    {#each validation.warnings as warn}
                        <li>{warn.message}</li>
                    {/each}
                </ul>
            </div>
        {/if}
    </div>

    {#if route}
        <div class="section-card">
            <div class="card-title">⚙️ 2. VESSEL CONFIGURATION & DEPARTURE SCHEDULE</div>
            
            <div class="form-row" style="margin-bottom: 10px;">
                <div class="form-group">
                    <label for="vessel-type-select">Vessel Type:</label>
                    <select id="vessel-type-select" bind:value={vesselType} on:change={handleVesselTypeChange}>
                        <option value="Container Vessel">Container Vessel</option>
                        <option value="Bulk Carrier">Bulk Carrier</option>
                        <option value="Oil / Chemical Tanker">Oil / Chemical Tanker</option>
                        <option value="LNG / LPG Gas Carrier">LNG / LPG Gas Carrier</option>
                        <option value="General Cargo Ship">General Cargo Ship</option>
                        <option value="Ro-Ro / Vehicle Carrier">Ro-Ro / Vehicle Carrier</option>
                        <option value="Tug / Offshore Supply Vessel">Tug / Offshore Supply Vessel</option>
                        <option value="Passenger / Cruise Ship">Passenger / Cruise Ship</option>
                        <option value="Yacht / Sailing Vessel">Yacht / Sailing Vessel</option>
                        <option value="Naval / Patrol Vessel">Naval / Patrol Vessel</option>
                    </select>
                </div>

                <div class="form-group">
                    <label for="speed-input">Design Speed (Knots):</label>
                    <div class="input-with-unit">
                        <input id="speed-input" type="number" step="0.25" min="1" max="40" bind:value={designSpeedKnots} on:input={handleSpeedChange} on:change={handleSpeedChange} />
                        <span class="unit-badge">kn</span>
                    </div>
                </div>
            </div>

            <div class="form-row">
                <div class="form-group">
                    <label for="departure-input">Local Departure Time (LT):</label>
                    <input id="departure-input" type="datetime-local" bind:value={localDepartureTime} on:change={handleDepartureChange} />
                </div>

                <div class="form-group">
                    <label for="tz-select">Departure Timezone Offset:</label>
                    <select id="tz-select" bind:value={departureTimezoneOffsetHours} on:change={handleDepartureChange}>
                        <option value={7}>UTC +07:00 (WIB / Jakarta / Bangkok)</option>
                        <option value={8}>UTC +08:00 (WITA / Singapore / Shanghai / Manila)</option>
                        <option value={9}>UTC +09:00 (WIT / Tokyo / Seoul)</option>
                        <option value={0}>UTC +00:00 (GMT / London / Zulu)</option>
                        <option value={1}>UTC +01:00 (CET / Rotterdam / Hamburg)</option>
                        <option value={2}>UTC +02:00 (EET / Suez / Athens)</option>
                        <option value={3}>UTC +03:00 (MSK / Jeddah / Red Sea)</option>
                        <option value={4}>UTC +04:00 (GST / Dubai / Oman)</option>
                        <option value={5.5}>UTC +05:30 (IST / Mumbai / Colombo)</option>
                        <option value={-5}>UTC -05:00 (EST / New York / Panama)</option>
                        <option value={-6}>UTC -06:00 (CST / Houston / Gulf of Mexico)</option>
                        <option value={-8}>UTC -08:00 (PST / Los Angeles / San Francisco)</option>
                        <option value={-4}>UTC -04:00 (AST / Caribbean)</option>
                        <option value={-3}>UTC -03:00 (BRT / Santos / Buenos Aires)</option>
                        <option value={10}>UTC +10:00 (AEST / Sydney / Melbourne)</option>
                        <option value={12}>UTC +12:00 (NZST / Auckland)</option>
                    </select>
                </div>
            </div>

            <div class="schedule-summary-badge">
                <div>🕒 <strong>Field Local Time:</strong> {localDepartureTime.replace('T', ' ')} (UTC{departureTimezoneOffsetHours >= 0 ? '+' : ''}{departureTimezoneOffsetHours}:00)</div>
                <div>🌐 <strong>Calculated UTC:</strong> {calculatedUtcDisplay}</div>
            </div>
        </div>

        <div class="section-card">
            <div class="card-title">📊 3. PASSAGE OVERVIEW</div>
            
            <div class="stats-grid">
                <div class="stat-box">
                    <div class="stat-label">Total Distance</div>
                    <div class="stat-value text-cyan">{route.stats.totalDistanceNm.toFixed(1)} NM</div>
                </div>
                <div class="stat-box">
                    <div class="stat-label">Waypoints</div>
                    <div class="stat-value">{route.stats.waypointCount} WPs</div>
                </div>
                <div class="stat-box">
                    <div class="stat-label">Initial Course</div>
                    <div class="stat-value">{route.stats.initialBearingDeg.toFixed(1)}°</div>
                </div>
                <div class="stat-box">
                    <div class="stat-label">Format</div>
                    <div class="stat-value text-emerald">{route.metadata.format}</div>
                </div>
            </div>

            <div class="route-header-info">
                <div><strong>Route:</strong> {route.metadata.routeName}</div>
                <div><strong>Vessel Type:</strong> {vesselType} &bull; <strong>Design Speed:</strong> {designSpeedKnots} kn</div>
                <div><strong>From:</strong> {route.metadata.departurePort || route.waypoints[0].name}</div>
                <div><strong>To:</strong> {route.metadata.destinationPort || route.waypoints[route.waypoints.length - 1].name}</div>
            </div>

            <div class="waypoint-preview-table">
                <table>
                    <thead>
                        <tr>
                            <th>#</th>
                            <th>Waypoint</th>
                            <th>Latitude</th>
                            <th>Longitude</th>
                            <th>Leg Dist</th>
                            <th>Bearing</th>
                        </tr>
                    </thead>
                    <tbody>
                        {#each route.waypoints.slice(0, 8) as wp}
                            <tr>
                                <td>{wp.index}</td>
                                <td><strong>{wp.name}</strong></td>
                                <td>{formatDegreesMinutes(wp.lat, true)}</td>
                                <td>{formatDegreesMinutes(wp.lon, false)}</td>
                                <td>{wp.legDistanceNm ? `${wp.legDistanceNm.toFixed(1)} NM` : '—'}</td>
                                <td>{wp.legBearingDeg ? `${wp.legBearingDeg.toFixed(1)}°` : '—'}</td>
                            </tr>
                        {/each}
                    </tbody>
                </table>
                {#if route.waypoints.length > 8}
                    <div class="table-footer">+ {route.waypoints.length - 8} more waypoints...</div>
                {/if}
            </div>

            <div class="action-bar">
                <button class="btn btn-action btn-pulse" on:click={() => dispatch('analyzeRequested')} disabled={isAnalyzing}>
                    {isAnalyzing ? '⟳ Calculating Weather & Speed...' : '⚡ ANALYZE ROUTE WEATHER & ETA'}
                </button>
            </div>
        </div>
    {/if}
</div>

<style>
    .tab-content { display: flex; flex-direction: column; gap: 14px; }
    .section-card { background: #162032; border: 1px solid #22344d; border-radius: 8px; padding: 14px; }
    .card-title { font-size: 13px; font-weight: 700; color: #00d2d3; letter-spacing: 0.5px; margin-bottom: 4px; }
    .card-desc { font-size: 11px; color: #94a3b8; margin: 0 0 10px 0; }
    .btn-group { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 10px; }
    .btn { padding: 8px 14px; font-size: 12px; font-weight: 600; border-radius: 6px; border: none; cursor: pointer; transition: all 0.2s; }
    .btn-primary { background: #0284c7; color: #ffffff; }
    .btn-primary:hover { background: #0369a1; }
    .btn-secondary { background: #334155; color: #f1f5f9; }
    .btn-outline { background: transparent; border: 1px solid #475569; color: #cbd5e1; }
    .btn-sm { padding: 4px 10px; font-size: 11px; }
    .btn-action { width: 100%; padding: 12px; background: #10b981; color: #ffffff; font-size: 13px; letter-spacing: 0.5px; }
    .btn-action:hover { background: #059669; }
    .btn-pulse { animation: pulse 2s infinite; }
    @keyframes pulse { 0% { box-shadow: 0 0 0 0 rgba(16, 185, 129, 0.4); } 70% { box-shadow: 0 0 0 10px rgba(16, 185, 129, 0); } 100% { box-shadow: 0 0 0 0 rgba(16, 185, 129, 0); } }
    .preset-section { margin-top: 8px; }
    .preset-label { font-size: 11px; color: #64748b; margin-bottom: 4px; }
    .preset-buttons { display: flex; gap: 6px; flex-wrap: wrap; }
    .preset-chip { background: #1e293b; border: 1px solid #334155; color: #38bdf8; font-size: 10.5px; padding: 4px 8px; border-radius: 4px; cursor: pointer; }
    .preset-chip:hover { background: #0f172a; border-color: #38bdf8; }
    .manual-input-area { margin-top: 10px; display: flex; flex-direction: column; gap: 6px; font-size: 11px; }
    .manual-input-area textarea { background: #0f172a; border: 1px solid #334155; color: #f8fafc; border-radius: 4px; padding: 6px; font-family: monospace; font-size: 11px; }
    .modal-actions { display: flex; gap: 6px; justify-content: flex-end; }
    .alert { padding: 8px 12px; border-radius: 6px; font-size: 11px; margin-top: 10px; }
    .alert-error { background: rgba(239, 68, 68, 0.15); border: 1px solid #ef4444; color: #fca5a5; }
    .alert-warning { background: rgba(245, 158, 11, 0.15); border: 1px solid #f59e0b; color: #fcd34d; }
    .alert-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px; }
    .validation-list { margin: 0; padding-left: 18px; line-height: 1.4; }
    .btn-xs { padding: 2px 6px; font-size: 10px; }
    .text-rose { color: #f43f5e; }
    .form-row { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
    .form-group { display: flex; flex-direction: column; gap: 4px; }
    .form-group label { font-size: 11px; color: #94a3b8; font-weight: 600; }
    .form-group input, .form-group select { background: #0f172a; border: 1px solid #334155; color: #ffffff; padding: 6px 10px; border-radius: 4px; font-size: 12px; outline: none; }
    .form-group select:focus, .form-group input:focus { border-color: #38bdf8; }
    .input-with-unit { position: relative; display: flex; align-items: center; }
    .input-with-unit input { width: 100%; }
    .unit-badge { position: absolute; right: 10px; font-size: 11px; color: #64748b; font-weight: 700; }
    .schedule-summary-badge { margin-top: 10px; background: #0f172a; border: 1px solid #1e293b; border-left: 3px solid #38bdf8; border-radius: 4px; padding: 8px 10px; font-size: 11px; color: #cbd5e1; display: flex; flex-direction: column; gap: 3px; font-family: monospace; }
    .stats-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-bottom: 12px; }
    .stat-box { background: #0f172a; border: 1px solid #1e293b; border-radius: 6px; padding: 8px; text-align: center; }
    .stat-label { font-size: 10px; color: #64748b; text-transform: uppercase; }
    .stat-value { font-size: 13px; font-weight: 700; color: #f8fafc; margin-top: 2px; }
    .text-cyan { color: #00d2d3; }
    .text-emerald { color: #10b981; }
    .route-header-info { font-size: 11.5px; color: #cbd5e1; display: flex; flex-direction: column; gap: 2px; margin-bottom: 10px; }
    .waypoint-preview-table { font-size: 11px; overflow-x: auto; margin-bottom: 14px; }
    table { width: 100%; border-collapse: collapse; text-align: left; }
    th { color: #64748b; border-bottom: 1px solid #334155; padding: 4px 6px; font-weight: 600; font-size: 10.5px; }
    td { color: #cbd5e1; border-bottom: 1px solid #1e293b; padding: 4px 6px; }
    .table-footer { font-size: 10.5px; color: #64748b; text-align: center; padding: 4px; font-style: italic; }
    .action-bar { margin-top: 6px; }
</style>
