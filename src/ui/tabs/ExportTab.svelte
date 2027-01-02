<script lang="ts">
    import type { RouteAnalysis, RouteComparison } from '../../types/analysis';
    import { exportAnalysisToCsv } from '../../export/csvExporter';
    import { exportAnalysisToJson } from '../../export/jsonExporter';
    import { exportRouteToGpx } from '../../export/gpxExporter';
    import { exportRouteToRtz } from '../../export/rtzExporter';
    import { generatePrintableReportHtml } from '../../export/reportExporter';

    export let analysis: RouteAnalysis | null = null;
    export let comparison: RouteComparison | null = null;

    function downloadFile(content: string, filename: string, mimeType: string) {
        const blob = new Blob([content], { type: mimeType });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    function exportCsv() {
        if (!analysis) return;
        const csv = exportAnalysisToCsv(analysis);
        downloadFile(csv, `${analysis.route.metadata.routeName}_weather_plan.csv`, 'text/csv;charset=utf-8;');
    }

    function exportJson() {
        if (!analysis) return;
        const json = exportAnalysisToJson(analysis, comparison || undefined);
        downloadFile(json, `${analysis.route.metadata.routeName}_analysis.json`, 'application/json');
    }

    function exportGpx() {
        if (!analysis) return;
        const gpx = exportRouteToGpx(analysis.route);
        downloadFile(gpx, `${analysis.route.metadata.routeName}.gpx`, 'application/gpx+xml');
    }

    function exportRtz() {
        if (!analysis) return;
        const rtz = exportRouteToRtz(analysis.route);
        downloadFile(rtz, `${analysis.route.metadata.routeName}.rtz`, 'application/xml');
    }

    let showPreviewModal: boolean = false;
    let previewReportHtml: string = '';

    function openReportPreview() {
        if (!analysis) return;
        previewReportHtml = generatePrintableReportHtml(analysis, comparison || undefined);
        showPreviewModal = true;
    }

    function portalToBody(node: HTMLElement) {
        document.body.appendChild(node);
        return {
            destroy() {
                if (node.parentNode) node.parentNode.removeChild(node);
            }
        };
    }

    function handleKeydown(e: KeyboardEvent) {
        if (e.key === 'Escape' && showPreviewModal) {
            showPreviewModal = false;
        }
    }

    function printReport() {
        if (!analysis) return;
        const html = generatePrintableReportHtml(analysis, comparison || undefined);
        const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const win = window.open(url, '_blank');
        if (win) {
            win.focus();
        } else {
            // Fallback to in-app preview modal if popup/blob tabs are blocked
            previewReportHtml = html;
            showPreviewModal = true;
        }
    }

    function downloadReportHtml() {
        if (!analysis) return;
        const html = generatePrintableReportHtml(analysis, comparison || undefined);
        downloadFile(html, `${analysis.route.metadata.routeName || 'Passage'}_Weather_Report.html`, 'text/html;charset=utf-8;');
    }
</script>

<div class="tab-content">
    {#if !analysis}
        <div class="empty-state">
            <div class="empty-icon">📁</div>
            <div class="empty-title">Export Unavailable</div>
            <div class="empty-desc">Import and analyze a passage plan to generate CSV, RTZ, GPX, JSON, and printable weather routing reports.</div>
        </div>
    {:else}
        <div class="section-card">
            <div class="card-title">📄 1. EXECUTIVE PASSAGE REPORT & PRINT STUDIO</div>
            <p class="card-desc">Interactive Print & Layout Studio with customizable paper sizes (A4, A3, Letter, Legal), orientation (Portrait/Landscape), margin controls, font scaling, and multi-layered Chart.js visualization.</p>

            <div class="btn-group">
                <button class="btn btn-action" on:click={openReportPreview}>
                    🖨️ OPEN PRINT & LAYOUT STUDIO (WITH CUSTOM SIDEBAR)
                </button>
                <button class="btn btn-secondary" on:click={printReport} style="margin-top:6px;width:100%;">
                    ↗ Open Studio in New Browser Tab
                </button>
                <button class="btn btn-secondary" on:click={downloadReportHtml} style="margin-top:6px;width:100%;">
                    💾 Download Standalone HTML Report File
                </button>
            </div>
        </div>

        <div class="section-card">
            <div class="card-title">💾 2. DIGITAL ROUTE & DATA EXPORTS</div>
            <p class="card-desc">Export normalized voyage data compatible with ECDIS, navigation software, and analysis spreadsheets.</p>

            <div class="export-grid">
                <div class="export-box">
                    <div class="exp-icon">📊</div>
                    <div class="exp-title">CSV Log Table</div>
                    <div class="exp-desc">Leg-by-leg speed loss, weather parameters, and dynamic ETA timeline.</div>
                    <button class="btn btn-sm btn-primary" on:click={exportCsv}>Download CSV</button>
                </div>

                <div class="export-box">
                    <div class="exp-icon">🧭</div>
                    <div class="exp-title">RTZ 1.1 Route</div>
                    <div class="exp-desc">Official IEC 61174 standard XML format for commercial ECDIS units.</div>
                    <button class="btn btn-sm btn-secondary" on:click={exportRtz}>Download RTZ</button>
                </div>

                <div class="export-box">
                    <div class="exp-icon">📍</div>
                    <div class="exp-title">GPX 1.1 File</div>
                    <div class="exp-desc">Standard GPS exchange format for chartplotters and navigation tools.</div>
                    <button class="btn btn-sm btn-secondary" on:click={exportGpx}>Download GPX</button>
                </div>

                <div class="export-box">
                    <div class="exp-icon">📦</div>
                    <div class="exp-title">Full JSON Data</div>
                    <div class="exp-desc">Complete internal voyage analysis object, cyclone data, and comparison.</div>
                    <button class="btn btn-sm btn-secondary" on:click={exportJson}>Download JSON</button>
                </div>
            </div>
        </div>
    {/if}
</div>

<svelte:window on:keydown={handleKeydown} />

{#if showPreviewModal}
    <div class="report-modal-backdrop" use:portalToBody role="dialog" aria-modal="true" aria-label="Print and Layout Studio">
        <div class="report-modal-header">
            <span class="report-modal-title">🖨️ Passage Report — Print & Layout Studio</span>
            <div class="report-modal-actions">
                <button class="btn-modal-download" on:click={downloadReportHtml}>💾 Download HTML</button>
                <button class="btn-modal-close" on:click={() => (showPreviewModal = false)} title="Close (Esc)">✕ Close</button>
            </div>
        </div>
        <iframe
            class="report-modal-iframe"
            title="Passage Report Preview"
            srcdoc={previewReportHtml}
        ></iframe>
    </div>
{/if}

<style>
    .tab-content { display: flex; flex-direction: column; gap: 14px; }
    .empty-state { text-align: center; padding: 40px 20px; background: #162032; border-radius: 8px; border: 1px dashed #334155; }
    .empty-icon { font-size: 36px; margin-bottom: 8px; }
    .empty-title { font-size: 15px; font-weight: 700; color: #f1f5f9; margin-bottom: 6px; }
    .empty-desc { font-size: 12px; color: #94a3b8; max-width: 400px; margin: auto; line-height: 1.4; }
    .section-card { background: #162032; border: 1px solid #22344d; border-radius: 8px; padding: 14px; }
    .card-title { font-size: 13px; font-weight: 700; color: #00d2d3; letter-spacing: 0.5px; margin-bottom: 4px; }
    .card-desc { font-size: 11px; color: #94a3b8; margin: 0 0 12px 0; }
    .btn { padding: 8px 14px; font-size: 12px; font-weight: 600; border-radius: 6px; border: none; cursor: pointer; transition: all 0.2s; }
    .btn-action { width: 100%; padding: 12px; background: #10b981; color: #ffffff; font-weight: 700; font-size: 13px; }
    .btn-action:hover { background: #059669; }
    .btn-primary { background: #0284c7; color: #ffffff; }
    .btn-primary:hover { background: #0369a1; }
    .btn-secondary { background: #1e293b; border: 1px solid #334155; color: #cbd5e1; }
    .btn-secondary:hover { background: #0f172a; border-color: #0284c7; color: #ffffff; }
    .btn-sm { padding: 6px 12px; font-size: 11px; width: 100%; }
    .export-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
    .export-box { background: #0f172a; border: 1px solid #1e293b; border-radius: 6px; padding: 12px; display: flex; flex-direction: column; }
    .exp-icon { font-size: 20px; margin-bottom: 4px; }
    .exp-title { font-size: 12px; font-weight: 700; color: #f8fafc; }
    .exp-desc { font-size: 10.5px; color: #94a3b8; line-height: 1.3; margin: 4px 0 10px 0; flex: 1; }

    .report-modal-backdrop {
        position: fixed;
        inset: 0;
        z-index: 99999;
        background: #0f172a;
        display: flex;
        flex-direction: column;
    }
    .report-modal-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 8px 16px;
        background: #1e293b;
        border-bottom: 1px solid #334155;
        color: #f8fafc;
        flex-shrink: 0;
    }
    .report-modal-title {
        font-size: 13px;
        font-weight: 700;
    }
    .report-modal-actions {
        display: flex;
        gap: 8px;
    }
    .btn-modal-download {
        background: #0284c7;
        color: #ffffff;
        border: none;
        border-radius: 4px;
        padding: 5px 12px;
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
    }
    .btn-modal-close {
        background: #dc2626;
        color: #ffffff;
        border: none;
        border-radius: 4px;
        padding: 5px 12px;
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
    }
    .report-modal-iframe {
        flex: 1;
        width: 100%;
        border: none;
        background: #ffffff;
    }
</style>
