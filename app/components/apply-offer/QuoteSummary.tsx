import React from 'react';
import { Text, View } from 'react-native';
import { useTheme } from '@/lib/theme-context';
import { formatMoneyAED as money } from '@/lib/presentation';
import type { quoteProduct } from '@/lib/quotes';

export type Quote = ReturnType<typeof quoteProduct>;

export function QuoteSummary({ quote }: { quote: Quote }) {
    const { theme: { colors } } = useTheme();
    const settlement = quote.timeline[0].newPayment - quote.processingFee;
    const rows = [
        ['Estimated payoff', money(quote.payoff)],
        ['First payment', money(quote.monthlyPayment)],
        [quote.monthlySavings < 0 ? 'First-month increase' : 'First-month relief', money(quote.monthlySavings)],
        ['Keep current debts', money(quote.totalOld)],
        ['Upfront processing fee', money(quote.processingFee)],
        ...(settlement > 0 || !quote.warnings.some(w => /unknown settlement fees/i.test(w))
            ? [['Known upfront settlement fees', money(settlement)]] : []),
        ['Switch, including fees', money(quote.totalNew)],
        [quote.netSavings < 0 ? 'Net loss' : 'Net savings', money(quote.netSavings)],
    ];
    return (
        <View style={{ backgroundColor: colors.card, borderRadius: 16, padding: 16, gap: 12, marginVertical: 12 }}>
            <Text style={{ color: colors.textPrimary, fontWeight: '700' }}>
                {quote.debtIds.length} {quote.debtIds.length === 1 ? 'debt' : 'debts'} · {quote.months} months · {quote.annualRate}% per year
            </Text>
            {rows.map(([label, value]) => (
                <View key={label} style={{ flexDirection: 'row', gap: 8 }}>
                    <Text style={{ flex: 1, color: colors.textSecondary }}>{label}</Text>
                    <Text style={{ color: colors.textPrimary, fontWeight: '600' }}>{value}</Text>
                </View>
            ))}
            <Text style={{ color: colors.textSecondary, lineHeight: 20 }}>
                Estimate on {quote.valuationDate}. Assumes a fixed reducing rate at the advertised rate or range midpoint. Negative amounts mean you pay more. {quote.warnings.join(' ')}
            </Text>
        </View>
    );
}
