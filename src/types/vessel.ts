export type VesselType = 'CONTAINER' | 'BULK_CARRIER' | 'TANKER' | 'LNG_CARRIER' | 'GENERAL_CARGO' | 'TUG_OFFSHORE' | 'CRUISE' | 'GENERIC_COMMERCIAL';

export interface VesselProfile {
    type: VesselType;
    designSpeedKnots: number;
    lengthOverallM: number;
    beamM: number;
    draftM: number;
    deadweightTons: number;
    blockCoefficient: number; // typically 0.60 to 0.85
    transverseWindageAreaM2: number;
    lateralWindageAreaM2: number;
    maxSafeWaveHeightM: number;
    maxSafeWindKnots: number;
}

export interface SpeedAnalysisResult {
    designSpeedKnots: number;
    
    // Environmental Components
    currentAlongTrackKnots: number; // positive = following/assistance, negative = opposing
    currentCrossTrackKnots: number;
    windPenaltyKnots: number; // always non-negative speed loss
    wavePenaltyKnots: number; // always non-negative speed loss
    swellPenaltyKnots: number; // always non-negative speed loss
    
    // Resulting Speeds
    speedThroughWaterKnots: number; // Design speed - environmental penalties
    estimatedSogKnots: number; // STW + currentAlongTrack
    
    // Angles relative to ship head (0 = Head, 180 = Following, 90 = Starboard beam, 270 = Port beam)
    relativeWindAngleDeg: number;
    relativeWaveAngleDeg: number;
    relativeCurrentAngleDeg: number;
    
    // Classification strings
    windAspect: 'HEAD' | 'BOW_QUARTER' | 'BEAM' | 'STERN_QUARTER' | 'FOLLOWING';
    seaAspect: 'HEAD_SEAS' | 'BOW_QUARTERING' | 'BEAM_SEAS' | 'STERN_QUARTERING' | 'FOLLOWING_SEAS';
    currentAspect: 'ASSISTING' | 'OPPOSING' | 'BEAM_NEUTRAL';
}
