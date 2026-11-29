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

// Shared presentation only: retain each control's existing handler and states.
export const primaryActionStyle = {
    minHeight: 48,
    backgroundColor: primaryActionColors.background,
    borderWidth: 1,
    borderColor: primaryActionColors.border,
} as const;

// Milestone chips are controls; chart/status colours retain their original palette.
export function getMilestoneControlColor(key: 'break_even' | 'peak' | 'final', isDark: boolean): string {
    const colors = isDark
        ? { break_even: Colors.warning, peak: '#60A5FA', final: Colors.brand.emerald }
        : { break_even: '#92400E', peak: '#1D4ED8', final: Colors.brand.emeraldDark };
    return colors[key];
}
