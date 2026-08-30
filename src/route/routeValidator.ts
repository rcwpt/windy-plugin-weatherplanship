import type { Waypoint, ValidationReport, RouteValidationError } from '../types/route';
import { isValidLatitude, isValidLongitude } from '../utils/validation';
import { calculateDistanceNm } from '../utils/geo';

export function validateWaypoints(waypoints: Waypoint[]): ValidationReport {
    const errors: RouteValidationError[] = [];
    const warnings: RouteValidationError[] = [];

    if (!waypoints || waypoints.length === 0) {
        errors.push({
            type: 'ERROR',
            code: 'NO_WAYPOINTS',
            message: 'Route has no waypoints.',
            canAutoFix: false
        });
        return { isValid: false, errors, warnings };
    }

    if (waypoints.length < 2) {
        errors.push({
            type: 'ERROR',
            code: 'INSUFFICIENT_WAYPOINTS',
            message: 'Route must contain at least two waypoints (Departure and Destination).',
            canAutoFix: false
        });
    }

    // Check each waypoint
    waypoints.forEach((wp, idx) => {
        const wpLabel = wp.name ? `Waypoint #${idx + 1} (${wp.name})` : `Waypoint #${idx + 1}`;

        if (!isValidLatitude(wp.lat)) {
            errors.push({
                type: 'ERROR',
                code: 'INVALID_LATITUDE',
                message: `${wpLabel} contains invalid latitude: ${wp.lat}. (Must be between -90° and +90°)`,
                waypointIndex: idx,
                waypointId: wp.id,
                suggestedFix: `Clamp latitude to valid range [-90, 90]`,
                canAutoFix: true
            });
        }

        if (!isValidLongitude(wp.lon)) {
            errors.push({
                type: 'ERROR',
                code: 'INVALID_LONGITUDE',
                message: `${wpLabel} contains invalid longitude: ${wp.lon}. (Must be between -180° and +180°)`,
                waypointIndex: idx,
                waypointId: wp.id,
                suggestedFix: `Normalize longitude to [-180, 180]`,
                canAutoFix: true
            });
        }

        // Duplicate consecutive coordinates
        if (idx > 0) {
            const prev = waypoints[idx - 1];
            const dist = calculateDistanceNm(prev, wp);
            
            if (dist < 0.01) {
                warnings.push({
                    type: 'WARNING',
                    code: 'DUPLICATE_WAYPOINT',
                    message: `${wpLabel} is identical to or within 0.01 NM of previous waypoint #${idx}.`,
                    waypointIndex: idx,
                    waypointId: wp.id,
                    suggestedFix: 'Remove duplicate waypoint',
                    canAutoFix: true
                });
            } else if (dist > 3500) {
                warnings.push({
                    type: 'WARNING',
                    code: 'ABNORMAL_LEG_DISTANCE',
                    message: `Leg #${idx} to #${idx + 1} has extreme length (${dist.toFixed(1)} NM). Verify passage topology.`,
                    waypointIndex: idx,
                    waypointId: wp.id,
                    canAutoFix: false
                });
            }
        }
    });

    return {
        isValid: errors.length === 0,
        errors,
        warnings
    };
}

/**
 * Automatically applies fixes to recoverable validation issues.
 */
export function autoFixWaypoints(waypoints: Waypoint[]): Waypoint[] {
    const fixed: Waypoint[] = [];
    
    for (let i = 0; i < waypoints.length; i++) {
        const wp = { ...waypoints[i] };
        
        // Clamp latitude
        if (wp.lat > 90) wp.lat = 90;
        if (wp.lat < -90) wp.lat = -90;

        // Normalize longitude
        let l = wp.lon % 360;
        if (l > 180) l -= 360;
        if (l < -180) l += 360;
        wp.lon = l;

        // Skip consecutive duplicates (< 0.01 NM)
        if (fixed.length > 0) {
            const last = fixed[fixed.length - 1];
            const d = calculateDistanceNm(last, wp);
            if (d < 0.01) {
                continue; // Skip duplicate
            }
        }

        fixed.push(wp);
    }

    return fixed;
}
