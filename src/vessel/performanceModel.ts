import type { VesselProfile, VesselType } from '../types/vessel';

export const VESSEL_PROFILES: Record<VesselType, VesselProfile> = {
    CONTAINER: {
        type: 'CONTAINER',
        designSpeedKnots: 19.5,
        lengthOverallM: 366,
        beamM: 51.2,
        draftM: 14.5,
        deadweightTons: 140000,
        blockCoefficient: 0.65,
        transverseWindageAreaM2: 1200,
        lateralWindageAreaM2: 4800,
        maxSafeWaveHeightM: 7.5,
        maxSafeWindKnots: 50.0
    },
    BULK_CARRIER: {
        type: 'BULK_CARRIER',
        designSpeedKnots: 12.5,
        lengthOverallM: 229,
        beamM: 32.26,
        draftM: 14.4,
        deadweightTons: 82000,
        blockCoefficient: 0.84,
        transverseWindageAreaM2: 550,
        lateralWindageAreaM2: 1800,
        maxSafeWaveHeightM: 5.5,
        maxSafeWindKnots: 40.0
    },
    TANKER: {
        type: 'TANKER',
        designSpeedKnots: 13.5,
        lengthOverallM: 274,
        beamM: 48.0,
        draftM: 16.0,
        deadweightTons: 158000,
        blockCoefficient: 0.82,
        transverseWindageAreaM2: 600,
        lateralWindageAreaM2: 2100,
        maxSafeWaveHeightM: 6.0,
        maxSafeWindKnots: 45.0
    },
    LNG_CARRIER: {
        type: 'LNG_CARRIER',
        designSpeedKnots: 17.0,
        lengthOverallM: 299,
        beamM: 46.4,
        draftM: 12.0,
        deadweightTons: 95000,
        blockCoefficient: 0.72,
        transverseWindageAreaM2: 950,
        lateralWindageAreaM2: 3600,
        maxSafeWaveHeightM: 6.5,
        maxSafeWindKnots: 45.0
    },
    GENERAL_CARGO: {
        type: 'GENERAL_CARGO',
        designSpeedKnots: 12.0,
        lengthOverallM: 140,
        beamM: 21.0,
        draftM: 8.0,
        deadweightTons: 12000,
        blockCoefficient: 0.76,
        transverseWindageAreaM2: 380,
        lateralWindageAreaM2: 1200,
        maxSafeWaveHeightM: 4.5,
        maxSafeWindKnots: 35.0
    },
    TUG_OFFSHORE: {
        type: 'TUG_OFFSHORE',
        designSpeedKnots: 11.0,
        lengthOverallM: 75,
        beamM: 18.0,
        draftM: 6.5,
        deadweightTons: 3500,
        blockCoefficient: 0.60,
        transverseWindageAreaM2: 300,
        lateralWindageAreaM2: 800,
        maxSafeWaveHeightM: 4.0,
        maxSafeWindKnots: 35.0
    },
    CRUISE: {
        type: 'CRUISE',
        designSpeedKnots: 21.0,
        lengthOverallM: 320,
        beamM: 38.0,
        draftM: 8.6,
        deadweightTons: 12000,
        blockCoefficient: 0.62,
        transverseWindageAreaM2: 1500,
        lateralWindageAreaM2: 6000,
        maxSafeWaveHeightM: 5.5,
        maxSafeWindKnots: 40.0
    },
    GENERIC_COMMERCIAL: {
        type: 'GENERIC_COMMERCIAL',
        designSpeedKnots: 13.5,
        lengthOverallM: 220,
        beamM: 32.2,
        draftM: 11.5,
        deadweightTons: 50000,
        blockCoefficient: 0.78,
        transverseWindageAreaM2: 650,
        lateralWindageAreaM2: 2400,
        maxSafeWaveHeightM: 6.0,
        maxSafeWindKnots: 45.0
    }
};

export function getVesselProfile(type: VesselType = 'GENERIC_COMMERCIAL'): VesselProfile {
    return { ...(VESSEL_PROFILES[type] || VESSEL_PROFILES.GENERIC_COMMERCIAL) };
}
