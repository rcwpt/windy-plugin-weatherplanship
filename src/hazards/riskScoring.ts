import type { RiskLevel } from '../types/hazards';

export const RISK_LEVEL_CONFIG: Record<RiskLevel, { label: string; icon: string; hexColor: string; description: string }> = {
    SAFE: {
        label: 'SAFE',
        icon: '🟢',
        hexColor: '#00F5D4',
        description: 'Conditions well within standard commercial vessel operating limits.'
    },
    CAUTION: {
        label: 'CAUTION',
        icon: '🟡',
        hexColor: '#FFD166',
        description: 'Moderate sea state or adverse currents. Routine navigational vigilance.'
    },
    WARNING: {
        label: 'WARNING',
        icon: '🟠',
        hexColor: '#F77F00',
        description: 'Rough seas (Hs > 3.5m) or gale force winds (BF 8+). Speed reduction and heavy weather precautions.'
    },
    DANGER: {
        label: 'DANGER',
        icon: '🔴',
        hexColor: '#EF476F',
        description: 'Severe weather (Hs > 5.5m), severe gales (BF 9+), or active cyclone approach. Avoidance recommended.'
    },
    EXTREME: {
        label: 'EXTREME',
        icon: '⚫',
        hexColor: '#7209B7',
        description: 'Phenomenal seas (Hs > 8.0m), violent storm/typhoon core. Route diversion mandatory for vessel safety.'
    }
};

export function getRiskNumericScore(risk: RiskLevel): number {
    switch (risk) {
        case 'SAFE': return 0;
        case 'CAUTION': return 1;
        case 'WARNING': return 2;
        case 'DANGER': return 3;
        case 'EXTREME': return 4;
    }
}

export function compareRiskLevels(a: RiskLevel, b: RiskLevel): number {
    return getRiskNumericScore(a) - getRiskNumericScore(b);
}

export function getMaxRiskLevel(risks: RiskLevel[]): RiskLevel {
    if (risks.length === 0) return 'SAFE';
    return risks.reduce((max, r) => compareRiskLevels(r, max) > 0 ? r : max, 'SAFE');
}
