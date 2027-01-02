import { describe, it, expect } from 'vitest';
import { exportRouteToRtz } from '../src/export/rtzExporter';
import { exportRouteToGpx } from '../src/export/gpxExporter';
import { exportAnalysisToCsv } from '../src/export/csvExporter';
import { generatePrintableReportHtml } from '../src/export/reportExporter';
import { normalizeRoute } from '../src/route/routeNormalizer';
import { calculateRouteAnalysis } from '../src/analysis/etaCalculator';

describe('Multi-Format Route & Passage Report Exporters', () => {
    const route = normalizeRoute([
        { id: '1', index: 1, name: 'Tokyo Bay', lat: 35.15, lon: 139.75 },
        { id: '2', index: 2, name: 'San Francisco', lat: 37.75, lon: -122.65 }
    ], {
        routeName: 'Transpacific Passage',
        vesselName: 'M/V Ocean Pioneer',
        imoNumber: '9876543'
    });

    it('generates valid RTZ 1.1 XML schema document', () => {
        const rtz = exportRouteToRtz(route);
        expect(rtz).toContain('<?xml version="1.0"');
        expect(rtz).toContain('<route version="1.1"');
        expect(rtz).toContain('routeName="Transpacific Passage"');
        expect(rtz).toContain('vesselName="M/V Ocean Pioneer"');
        expect(rtz).toContain('<position lat="35.150000" lon="139.750000"/>');
    });

    it('generates standard GPX 1.1 route file', () => {
        const gpx = exportRouteToGpx(route);
        expect(gpx).toContain('<gpx version="1.1"');
        expect(gpx).toContain('<rte>');
        expect(gpx).toContain('<rtept lat="35.150000" lon="139.750000">');
    });

    it('exports detailed passage CSV and printable HTML report', async () => {
        const analysis = await calculateRouteAnalysis(route);
        const csv = exportAnalysisToCsv(analysis);

        expect(csv).toContain('Leg,From_Waypoint,To_Waypoint');
        expect(csv).toContain('Tokyo Bay');
        expect(csv).toContain('San Francisco');

        const html = generatePrintableReportHtml(analysis);
        expect(html).toContain('Advanced Passage Weather &amp; Routing Report');
        expect(html).toContain('@c.wijaya.t');
        expect(html).toContain('@rcwpt');
        expect(html).toContain('Voyage Executive Summary');
        expect(html).toContain('Detailed Waypoint Weather &amp; Navigation Matrix');
        expect(html).toContain('Multi-Layered Performance Visualization');
        expect(html).toContain('speedCurrentChart');
        expect(html).toContain('windWaveChart');
        expect(html).toContain('00:00 UTC Synoptic Progression');
        expect(html).toContain('tinyworldmap');
        expect(html).toContain('<path d=');
        expect(html).toContain('DEP');
        expect(html).toContain('Page Break on Headings');
        expect(html).toContain('DAY 1');
        expect(html).toContain('Tropical Cyclone');
        // Regression guards: zero fabricated constants
        expect(html).not.toContain('VOY-2026/09-A');
        expect(html).not.toContain('RTZ Route (');
        expect(html).not.toContain('Chart.js');
    });
});
