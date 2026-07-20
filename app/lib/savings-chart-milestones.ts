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

    return [
        ...(processingFee > 0 && breakEvenMonth != null ? [{
            key: 'break_even' as const,
            label: 'Break-even',
            month: breakEvenMonth,
            value: 0,
            explanation: 'Your monthly savings have now recovered the processing fee.',
        }] : []),
        {
            key: 'peak' as const,
            label: 'Peak savings',
            month: peak.month,
            value: peak.cumulativeSavings,
            explanation: 'Your cumulative saving is highest here, before your original debts would have finished.',
        },
        {
            key: 'final' as const,
            label: 'Final savings',
            month: final.month,
            value: final.cumulativeSavings,
            explanation: 'Your estimated net saving at the end of the new finance tenure.',
        },
    ];
}
