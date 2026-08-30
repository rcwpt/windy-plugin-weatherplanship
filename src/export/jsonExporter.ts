import type { RouteAnalysis, RouteComparison } from '../types/analysis';

export function exportAnalysisToJson(analysis: RouteAnalysis, comparison?: RouteComparison): string {
    const payload = {
        app: 'WeatherPlanShip',
        version: '1.0.0',
        creator: {
            author: '@c.wijaya.t',
            instagram: '@c.wijaya.t',
            github: '@rcwpt'
        },
        disclaimer: 'WeatherPlanShip provides weather-based route analysis and estimated vessel performance for planning assistance. It does not replace official ECDIS, navigational warnings, or the master\'s judgment.',
        timestampUtc: new Date().toISOString(),
        analysis,
        comparison: comparison || null
    };

    return JSON.stringify(payload, null, 2);
}
