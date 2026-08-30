const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;

/**
 * Calculates the relative angle between ship heading and a target direction (e.g., wind/wave coming from).
 * Returns angle in degrees [0, 180], where 0 is dead ahead, 180 is dead astern, 90 is beam.
 */
export function calculateRelativeAngleDeg(headingDeg: number, sourceDirectionDeg: number): number {
    let diff = Math.abs(headingDeg - sourceDirectionDeg) % 360;
    if (diff > 180) {
        diff = 360 - diff;
    }
    return diff;
}

/**
 * Decomposes ocean current into along-track (longitudinal) and cross-track (transverse) vectors.
 * 
 * Note on ocean current conventions:
 * - Current direction is Oceanographic: direction TOWARDS which current sets.
 * - Vessel heading/course is direction TOWARDS which vessel moves.
 * 
 * Returns:
 * - alongTrackKnots: positive = Assisting/Following, negative = Opposing/Head current
 * - crossTrackKnots: positive = Starboard drift, negative = Port drift
 */
export function resolveCurrentComponents(
    vesselCourseDeg: number,
    currentSpeedKnots: number,
    currentDirectionTowardsDeg: number
): { alongTrackKnots: number; crossTrackKnots: number; relativeAngleDeg: number } {
    if (currentSpeedKnots <= 0) {
        return { alongTrackKnots: 0, crossTrackKnots: 0, relativeAngleDeg: 0 };
    }

    const angleDiffRad = (currentDirectionTowardsDeg - vesselCourseDeg) * DEG_TO_RAD;
    const alongTrackKnots = currentSpeedKnots * Math.cos(angleDiffRad);
    const crossTrackKnots = currentSpeedKnots * Math.sin(angleDiffRad);
    
    // Relative angle between current flow and ship track (0° = perfectly following, 180° = directly opposing)
    let relAngle = Math.abs(currentDirectionTowardsDeg - vesselCourseDeg) % 360;
    if (relAngle > 180) relAngle = 360 - relAngle;

    return {
        alongTrackKnots: Number(alongTrackKnots.toFixed(4)),
        crossTrackKnots: Number(crossTrackKnots.toFixed(4)),
        relativeAngleDeg: Number(relAngle.toFixed(1))
    };
}

/**
 * Classifies wind relative to vessel course.
 * - Head: 0° to 30°
 * - Bow Quarter: 30° to 60°
 * - Beam: 60° to 120°
 * - Stern Quarter: 120° to 150°
 * - Following: 150° to 180°
 */
export function classifyWindAspect(relativeAngleDeg: number): 'HEAD' | 'BOW_QUARTER' | 'BEAM' | 'STERN_QUARTER' | 'FOLLOWING' {
    if (relativeAngleDeg < 30) return 'HEAD';
    if (relativeAngleDeg < 60) return 'BOW_QUARTER';
    if (relativeAngleDeg < 120) return 'BEAM';
    if (relativeAngleDeg < 150) return 'STERN_QUARTER';
    return 'FOLLOWING';
}

/**
 * Classifies sea/wave relative to vessel course.
 */
export function classifySeaAspect(relativeAngleDeg: number): 'HEAD_SEAS' | 'BOW_QUARTERING' | 'BEAM_SEAS' | 'STERN_QUARTERING' | 'FOLLOWING_SEAS' {
    if (relativeAngleDeg < 30) return 'HEAD_SEAS';
    if (relativeAngleDeg < 60) return 'BOW_QUARTERING';
    if (relativeAngleDeg < 120) return 'BEAM_SEAS';
    if (relativeAngleDeg < 150) return 'STERN_QUARTERING';
    return 'FOLLOWING_SEAS';
}

/**
 * Classifies ocean current assistance.
 */
export function classifyCurrentAspect(alongTrackKnots: number): 'ASSISTING' | 'OPPOSING' | 'BEAM_NEUTRAL' {
    if (alongTrackKnots > 0.2) return 'ASSISTING';
    if (alongTrackKnots < -0.2) return 'OPPOSING';
    return 'BEAM_NEUTRAL';
}

/**
 * Computes apparent wind speed and angle from true wind and vessel speed over ground.
 */
export function calculateApparentWind(
    vesselCourseDeg: number,
    vesselSpeedKnots: number,
    trueWindSpeedKnots: number,
    trueWindFromDirDeg: number
): { apparentSpeedKnots: number; apparentAngleDeg: number } {
    // True wind vector (blowing TO direction)
    const trueWindToRad = ((trueWindFromDirDeg + 180) % 360) * DEG_TO_RAD;
    const wx = trueWindSpeedKnots * Math.sin(trueWindToRad);
    const wy = trueWindSpeedKnots * Math.cos(trueWindToRad);

    // Vessel velocity vector
    const courseRad = vesselCourseDeg * DEG_TO_RAD;
    const vx = vesselSpeedKnots * Math.sin(courseRad);
    const vy = vesselSpeedKnots * Math.cos(courseRad);

    // Relative / Apparent wind vector = W_true - V_ship
    const ax = wx - vx;
    const ay = wy - vy;

    const apparentSpeed = Math.sqrt(ax * ax + ay * ay);
    const apparentToDeg = (Math.atan2(ax, ay) * RAD_TO_DEG + 360) % 360;
    const apparentFromDeg = (apparentToDeg + 180) % 360;
    const apparentAngle = calculateRelativeAngleDeg(vesselCourseDeg, apparentFromDeg);

    return {
        apparentSpeedKnots: Number(apparentSpeed.toFixed(2)),
        apparentAngleDeg: Number(apparentAngle.toFixed(1))
    };
}
