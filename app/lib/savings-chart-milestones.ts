export type SavingsMilestoneKey = 'break_even' | 'peak' | 'final';

export interface SavingsMilestone {
    key: SavingsMilestoneKey;
    label: string;
    month: number;
    value: number;
    explanation: string;
}

export function buildSavingsMilestones(
    data: { month: number; cumulativeSavings: number }[],
    breakEvenMonth: number | null | undefined,
    processingFee: number,
): SavingsMilestone[] {
    if (data.length < 2) return [];

    const peak = data.reduce((best, point) =>
        point.cumulativeSavings > best.cumulativeSavings ? point : best,
    );
    const final = data[data.length - 1];

    const crossing = data.find(point => point.month === breakEvenMonth);
    return [
        ...(processingFee > 0 && crossing ? [{
            key: 'break_even' as const,
            label: 'Break-even',
            month: crossing.month,
            value: crossing.cumulativeSavings,
            explanation: 'From here, cumulative savings stay at or above zero.',
        }] : []),
        {
            key: 'peak' as const,
            label: 'Best position',
            month: peak.month,
            value: peak.cumulativeSavings,
            explanation: 'This is your highest cumulative position across both schedules.',
        },
        {
            key: 'final' as const,
            label: final.cumulativeSavings < 0 ? 'Net loss' : 'Net savings',
            month: final.month,
            value: final.cumulativeSavings,
            explanation: 'Difference after both schedules end, including the upfront fee. Negative means switching costs more.',
        },
    ];
}
