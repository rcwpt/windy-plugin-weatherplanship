export type SpeedUnit = 'KNOTS' | 'MS' | 'KMH';
export type DistanceUnit = 'NM' | 'KM';

export function knotsToMs(knots: number): number {
    return knots * 0.514444;
}

export function msToKnots(ms: number): number {
    return ms / 0.514444;
}

export function knotsToKmh(knots: number): number {
    return knots * 1.852;
}

export function kmhToKnots(kmh: number): number {
    return kmh / 1.852;
}

export function parseSpeedToKnots(val: number | string, unit: SpeedUnit = 'KNOTS'): number {
    const num = typeof val === 'string' ? parseFloat(val.trim()) : val;
    if (isNaN(num) || num < 0) return 0;
    
    switch (unit) {
        case 'MS': return msToKnots(num);
        case 'KMH': return kmhToKnots(num);
        case 'KNOTS':
        default:
            return num;
    }
}

export function formatSpeed(knots: number, unit: SpeedUnit = 'KNOTS', decimals: number = 2): string {
    let val = knots;
    let suffix = 'kn';
    if (unit === 'MS') {
        val = knotsToMs(knots);
        suffix = 'm/s';
    } else if (unit === 'KMH') {
        val = knotsToKmh(knots);
        suffix = 'km/h';
    }
    return `${val.toFixed(decimals)} ${suffix}`;
}

export function formatDistance(nm: number, unit: DistanceUnit = 'NM', decimals: number = 1): string {
    if (unit === 'KM') {
        return `${(nm * 1.852).toFixed(decimals)} km`;
    }
    return `${nm.toFixed(decimals)} NM`;
}

export function formatBearing(deg: number): string {
    const normalized = (deg % 360 + 360) % 360;
    return `${normalized.toFixed(1).padStart(5, '0')}°`;
}

export function formatDegreesMinutes(latOrLon: number, isLatitude: boolean): string {
    const dir = isLatitude ? (latOrLon >= 0 ? 'N' : 'S') : (latOrLon >= 0 ? 'E' : 'W');
    const absVal = Math.abs(latOrLon);
    const degrees = Math.floor(absVal);
    const minutes = (absVal - degrees) * 60;
    const degStr = isLatitude ? degrees.toString().padStart(2, '0') : degrees.toString().padStart(3, '0');
    return `${degStr}° ${minutes.toFixed(3).padStart(6, '0')}' ${dir}`;
}

export function getBeaufortScale(windSpeedKnots: number): { scale: number; description: string } {
    if (windSpeedKnots < 1) return { scale: 0, description: 'Calm' };
    if (windSpeedKnots < 4) return { scale: 1, description: 'Light air' };
    if (windSpeedKnots < 7) return { scale: 2, description: 'Light breeze' };
    if (windSpeedKnots < 11) return { scale: 3, description: 'Gentle breeze' };
    if (windSpeedKnots < 17) return { scale: 4, description: 'Moderate breeze' };
    if (windSpeedKnots < 22) return { scale: 5, description: 'Fresh breeze' };
    if (windSpeedKnots < 28) return { scale: 6, description: 'Strong breeze' };
    if (windSpeedKnots < 34) return { scale: 7, description: 'Near gale' };
    if (windSpeedKnots < 41) return { scale: 8, description: 'Gale' };
    if (windSpeedKnots < 48) return { scale: 9, description: 'Strong gale' };
    if (windSpeedKnots < 56) return { scale: 10, description: 'Storm' };
    if (windSpeedKnots < 64) return { scale: 11, description: 'Violent storm' };
    return { scale: 12, description: 'Hurricane force' };
}
