/**
 * Marine Time & UTC formatting utilities.
 */

export function formatUtcDateTime(dateOrTimestamp: Date | number | string): string {
    const d = new Date(dateOrTimestamp);
    if (isNaN(d.getTime())) return 'Invalid Date';

    const pad = (n: number) => n.toString().padStart(2, '0');
    const day = pad(d.getUTCDate());
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const mon = months[d.getUTCMonth()];
    const year = d.getUTCFullYear();
    const hours = pad(d.getUTCHours());
    const mins = pad(d.getUTCMinutes());

    return `${day} ${mon} ${year} ${hours}:${mins} UTC`;
}

export function formatUtcTimeOnly(dateOrTimestamp: Date | number | string): string {
    const d = new Date(dateOrTimestamp);
    if (isNaN(d.getTime())) return '--:--';
    const pad = (n: number) => n.toString().padStart(2, '0');
    return `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())} UTC`;
}

export function formatIsoUtc(date: Date): string {
    return date.toISOString();
}

export function formatDurationHours(hours: number): string {
    if (hours < 0) hours = 0;
    const totalMinutes = Math.round(hours * 60);
    const days = Math.floor(totalMinutes / (24 * 60));
    const remMins = totalMinutes % (24 * 60);
    const hrs = Math.floor(remMins / 60);
    const mins = remMins % 60;

    const parts: string[] = [];
    if (days > 0) parts.push(`${days}d`);
    parts.push(`${hrs.toString().padStart(2, '0')}h`);
    parts.push(`${mins.toString().padStart(2, '0')}m`);
    return parts.join(' ');
}

export function formatDelayHours(diffHours: number): string {
    const sign = diffHours >= 0 ? '+' : '-';
    const absHours = Math.abs(diffHours);
    const totalMinutes = Math.round(absHours * 60);
    const hrs = Math.floor(totalMinutes / 60);
    const mins = totalMinutes % 60;

    return `${sign}${hrs.toString().padStart(2, '0')}h ${mins.toString().padStart(2, '0')}m`;
}

export function addHoursToDate(date: Date, hours: number): Date {
    return new Date(date.getTime() + hours * 3600 * 1000);
}
