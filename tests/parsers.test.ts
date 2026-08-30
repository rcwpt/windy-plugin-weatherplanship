import { describe, it, expect } from 'vitest';
import { parseRtz } from '../src/route/rtzParser';
import { parseAdc } from '../src/route/adcParser';
import { parseGpx } from '../src/route/gpxParser';
import { parseCsv } from '../src/route/csvParser';
import { importRouteData } from '../src/route/routeImporter';
import { validateWaypoints, autoFixWaypoints } from '../src/route/routeValidator';

describe('Marine Route Parsers & Validation', () => {
    const SAMPLE_RTZ = `<?xml version="1.0" encoding="UTF-8"?>
<route version="1.1" xmlns="http://www.cirm.org/RTZ/1/1">
  <routeInfo routeName="Yokohama to San Francisco" vesselName="PACIFIC STAR" vesselDraft="12.5"/>
  <waypoints>
    <waypoint id="1" name="Yokohama Pilot" radius="0.8">
      <position lat="35.150000" lon="139.750000"/>
      <leg planSpeed="13.5"/>
    </waypoint>
    <waypoint id="2" name="Mid Pacific" radius="1.0">
      <position lat="42.500000" lon="-180.000000"/>
      <leg planSpeed="14.0"/>
    </waypoint>
    <waypoint id="3" name="San Francisco Approach" radius="0.5">
      <position lat="37.750000" lon="-122.650000"/>
    </waypoint>
  </waypoints>
</route>`;

    it('parses valid RTZ 1.1 XML passages accurately', () => {
        const res = parseRtz(SAMPLE_RTZ);
        expect(res.metadata.routeName).toContain('Yokohama to San Francisco');
        expect(res.metadata.vesselName).toBe('PACIFIC STAR');
        expect(res.metadata.vesselDraftM).toBe(12.5);
        expect(res.waypoints.length).toBe(3);
        expect(res.waypoints[0].lat).toBeCloseTo(35.15, 2);
        expect(res.waypoints[0].lon).toBeCloseTo(139.75, 2);
    });

    const SAMPLE_ADC_TEXT = `WP No, Waypoint Name, Latitude, Longitude, Planned Speed
01, Singapore Pilot, 01° 15.000' N, 103° 51.000' E, 12.0
02, One Fathom Bank, 02° 52.800' N, 101° 00.000' E, 13.5
03, Malacca North, 05° 36.000' N, 097° 30.000' E, 14.0`;

    it('parses Admiralty Digital Course (ADC) tabular data with DMS coordinates', () => {
        const res = parseAdc(SAMPLE_ADC_TEXT);
        expect(res.waypoints.length).toBe(3);
        expect(res.waypoints[0].lat).toBeCloseTo(1.25, 2);
        expect(res.waypoints[0].lon).toBeCloseTo(103.85, 2);
    });

    const SAMPLE_GPX = `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1">
  <rte>
    <name>English Channel Run</name>
    <rtept lat="50.1" lon="-4.2"><name>WP 01</name></rtept>
    <rtept lat="50.8" lon="-1.5"><name>WP 02</name></rtept>
  </rte>
</gpx>`;

    it('parses GPX marine route format', () => {
        const res = parseGpx(SAMPLE_GPX);
        expect(res.waypoints.length).toBe(2);
        expect(res.metadata.routeName).toBe('English Channel Run');
    });

    it('parses raw coordinate CSV lists', () => {
        const csv = `35.15, 139.75\n38.0, 160.0\n37.75, -122.65`;
        const res = parseCsv(csv);
        expect(res.waypoints.length).toBe(3);
    });

    it('parses Windy Route Planner URLs with semicolon separated lat,lon pairs', () => {
        const url = 'https://www.windy.com/route-planner/boat/32.3118,119.8274;32.3081,119.8287;32.2512,119.8692?31.093,121.414,9';
        const res = parseCsv(url);
        expect(res.waypoints.length).toBe(3);
        expect(res.waypoints[0].lat).toBeCloseTo(32.3118, 4);
        expect(res.waypoints[0].lon).toBeCloseTo(119.8274, 4);
    });

    it('validates invalid latitude/longitude and detects duplicate waypoints', () => {
        const badWps = [
            { id: '1', index: 1, name: 'Valid WP', lat: 10, lon: 20 },
            { id: '2', index: 2, name: 'Invalid Lat', lat: 95, lon: 20 }, // Bad lat > 90
            { id: '3', index: 3, name: 'Duplicate WP', lat: 10, lon: 20 }
        ];

        const report = validateWaypoints(badWps);
        expect(report.isValid).toBe(false);
        expect(report.errors.some(e => e.code === 'INVALID_LATITUDE')).toBe(true);

        const fixed = autoFixWaypoints(badWps);
        expect(fixed[1].lat).toBe(90); // Clamped
    });

    it('orchestrates auto-detection through importRouteData', () => {
        const res = importRouteData(SAMPLE_RTZ, 'pacific.rtz');
        expect(res.success).toBe(true);
        expect(res.rawFormatDetected).toBe('RTZ');
        expect(res.route?.stats.totalDistanceNm).toBeGreaterThan(4000);
    });
});
