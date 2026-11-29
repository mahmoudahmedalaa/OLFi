import { Colors } from './constants';
import type { HealthScore } from './refinance-calculator';

const healthColors: Record<'dark' | 'light', Record<HealthScore['score'], string>> = {
    dark: {
        excellent: Colors.brand.emeraldLight,
        good: '#60A5FA',
        fair: '#FBBF24',
        poor: '#F87171',
    },
    light: {
        excellent: Colors.brand.emeraldDark,
        good: '#1D4ED8',
        fair: '#92400E',
        poor: '#B91C1C',
    },
};

// The calculator's colours are legacy data, not theme-aware display colours.
export function getHealthPresentationColor(healthScore: HealthScore, isDark: boolean): string {
    return healthColors[isDark ? 'dark' : 'light'][healthScore.score];
}

export const primaryActionColors = {
    background: Colors.brand.emerald,
    foreground: Colors.dark.primary,
    border: Colors.brand.emeraldDark,
} as const;
