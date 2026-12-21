import React, { useMemo, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import Svg, { Path } from 'react-native-svg';

import { BorderRadius, Spacing, Typography, Colors } from '@/lib/constants';
import { useTheme } from '@/lib/theme-context';
import { useLanguage } from '@/lib/language-context';
import { quoteKey, type BankProduct, type UserLoan } from '@/lib/quotes';
import { strategies } from '@/lib/strategy';

const goals = ['save', 'relief', 'simplify'] as const;
export type Goal = typeof goals[number];
type Props = {
    loans: UserLoan[];
    products: BankProduct[];
    salary: number | null;
    goal: Goal;
    setGoal: (goal: Goal) => void;
};

const debtTypes = ['personal', 'credit_card', 'auto', 'mortgage', 'other'] as const;

const mint = '#89F1CE';
const ink = '#053734';

// Fine curved lines in the corner echo the engraving on a banknote.
const engraving = Array.from({ length: 26 }, (_, i) =>
    `M ${i * 3} -4 C ${i * 2 + 22} ${48 - i * 2}, ${126 - i * 2} ${12 + i * 4}, 136 ${36 + i * 3}`
).join(' ');

function Comparison({ before, after, labels, ar }: {
    before: string; after: string; labels: [string, string]; ar: boolean;
}) {
    const { fontScale, width } = useWindowDimensions();
    const stack = Math.max(before.length, after.length) * 9.5 * fontScale > (Math.min(width, 600) - 134) / 2;
    const value = (label: string, amount: string) => (
        <View style={stack ? styles.wrappedRow : styles.column}>
            <Text style={styles.comparisonLabel}>{label}</Text>
            <Text style={styles.comparisonValue}>{amount}</Text>
        </View>
    );
    return (
        <View style={stack ? styles.stacked : styles.row}>
            {value(labels[0], before)}
            {!stack && <Ionicons name={ar ? 'arrow-back' : 'arrow-forward'} color={ink} size={20} />}
            {value(labels[1], after)}
        </View>
    );
}

export default function GoalChoices({ loans, products, salary, goal, setGoal }: Props) {
    const { theme: { colors, isDark } } = useTheme();
    const { width } = useWindowDimensions();
    const { language, t } = useLanguage();
    const ar = language === 'ar';
    const labels = ar ? ['وفر إجمالاً', 'قسط أقل', 'ديون أقل'] : ['Save more', 'Pay less now', 'Simplify'];
    const [expanded, setExpanded] = useState(false);
    const result = useMemo(() => strategies(loans, products, salary), [loans, products, salary]);
    const option = result[goal];
    const quote = option?.quote;
    const keep = loans.filter(loan => !quote?.debtIds.includes(loan.id));
    const debtName = (loan: UserLoan) => t(`offers.${debtTypes.find(type => type === loan.loan_type) ?? 'other'}`);
    const headline = option && option.loans.length > 1
        ? (ar ? (option.loans.length === 2 ? 'اجمع دينين في تمويل واحد' : `اجمع ${option.loans.length} ديون في تمويل واحد`) : `Combine ${option.loans.length} debts into one`)
        : option && (ar ? `أعد تمويل ${debtName(option.loans[0])}` : `Refinance your ${debtName(option.loans[0])}`);
    const currency = ar ? 'د.إ' : 'AED';
    const number = (value: number) => Math.abs(value).toLocaleString('en-US', {
        minimumFractionDigits: Number.isInteger(value) ? 0 : 2, maximumFractionDigits: 2,
    });
    const money = (value: number) => `${currency} ${number(value)}`;
    const unchanged = keep.length === 1
        ? [keep[0].bank_name, debtName(keep[0])].filter(Boolean).join(' · ')
        : ar ? `${keep.length} ديون` : `${keep.length} debts`;
    const net = quote?.netSavings ?? 0;
    const monthly = quote?.monthlySavings ?? 0;
    const displayAmount = number(goal === 'relief' ? monthly : net);
    const amountSize = Math.min(44, (Math.min(width, 600) - 140) / (0.62 * displayAmount.length));
    const totalLabel = net > 0 ? (ar ? 'التوفير الإجمالي المقدّر' : 'Estimated total savings')
        : net < 0 ? (ar ? 'تكلفة إضافية إجمالاً' : 'Extra cost overall') : (ar ? 'نفس التكلفة الإجمالية' : 'Same total cost');
    const paymentLabel = monthly > 0 ? (ar ? 'تنخفض الدفعة الأولى بمقدار' : 'First payment drops by')
        : monthly < 0 ? (ar ? 'ترتفع الدفعة الأولى بمقدار' : 'First payment rises by')
        : (ar ? 'نفس الدفعة الأولى' : 'Same first payment');
    const accent = isDark ? mint : '#006451';
    const warning = isDark ? '#FFBC87' : '#913B08';
    const midpoint = option?.product.interest_rate_max != null && option.product.interest_rate_max !== option.product.interest_rate_min;
    const unknownFees = option?.loans.some(l => l.settlement_fee_aed == null);
    const stale = option?.loans.some(l => l.remaining_as_of !== quote?.valuationDate);
    const empty = {
        save: ar ? 'لم نجد وفراً إجمالياً في المقارنات المتاحة.' : 'None of the options checked reduced total cost.',
        relief: ar ? 'لم نجد دفعة أقل في الشهر الأول.' : 'None of the options checked lowered the first payment.',
        simplify: ar ? 'لم نجد طريقة لدمج دينين أو أكثر دون خسارة تقديرية.' : 'We found no way to combine two or more debts without an estimated loss.',
    };
    const note = [Typography.caption, { textAlign: ar ? 'right' as const : 'left' as const, color: isDark ? '#B4CCC6' : colors.textTertiary }];
    const primary = { textAlign: ar ? 'right' as const : 'left' as const, color: isDark ? '#F2F9F6' : colors.textPrimary };
    const detail = (label: string, value: string, color = primary.color) => (
        <View style={styles.wrappedRow}>
            <Text style={[styles.label, { color }]}>{label}</Text>
            <Text style={[styles.value, { color }]}>{value}</Text>
        </View>
    );
    const rows = (label: string, items: UserLoan[]) => (
        <View style={styles.stacked}>
            <Text style={[Typography.captionBold, { color: accent }]}>{label}</Text>
            {items.map(loan => (
                <View key={loan.id} style={styles.wrappedRow}>
                    <View>
                        <Text style={primary}>{debtName(loan)}</Text>
                        {!!loan.bank_name && <Text style={note}>{loan.bank_name}</Text>}
                    </View>
                    <Text style={[styles.value, primary]}>{money(loan.remaining_amount)}</Text>
                </View>
            ))}
        </View>
    );
    const filters = <>
        {result.skippedProcessing && <Text style={note}>{ar ? 'استبعدنا العروض التي لا تحدد رسوم المعالجة.' : 'Offers without a listed processing fee were skipped.'}</Text>}
        {result.limited && <Text style={note}>{ar ? 'فحصنا بعض الخيارات فقط. اختر الديون بنفسك لتجربة خيارات أخرى.' : 'Only some combinations were checked. Choose debts yourself to try others.'}</Text>}
    </>;
    return (
        <View style={styles.container}>
            <View style={[styles.goals, { backgroundColor: colors.cardElevated }]}>
                {goals.map((key, index) => (
                    <TouchableOpacity key={key} accessibilityRole="button" accessibilityState={{ selected: goal === key }}
                        onPress={() => { setGoal(key); setExpanded(false); }}
                        style={[styles.goal, goal === key && { backgroundColor: isDark ? '#F2F9F6' : ink }]}>
                        <Text style={[styles.goalLabel, { fontSize: width < 350 ? 13 : 14, color: goal === key ? (isDark ? ink : '#F2F9F6') : colors.textSecondary }]}>
                            {labels[index]}
                        </Text>
                    </TouchableOpacity>
                ))}
            </View>
            <View style={[styles.offer, { backgroundColor: colors.card, borderColor: colors.surface }]}>
                {quote && option ? <>
                    <View style={styles.summary} accessibilityLiveRegion="polite">
                        <View pointerEvents="none" style={styles.engraving}>
                            <Svg width={136} height={116} style={ar ? { transform: [{ scaleX: -1 }] } : undefined}>
                                <Path d={engraving} fill="none" stroke="#087860" strokeOpacity={0.36} strokeWidth={1} />
                            </Svg>
                        </View>
                        <Text style={[Typography.bodyBold, { color: ink }]}>
                            {goal === 'simplify' ? (ar ? 'إجمالي الدفعات الشهرية' : 'Monthly payments across all debts') :
                                goal === 'relief' ? (ar ? 'التخفيض المقدّر للدفعة الأولى' : 'Estimated first payment drop') : totalLabel}
                        </Text>
                        {goal === 'simplify' ? (
                            <View style={styles.count} accessible accessibilityLabel={ar ? `من ${loans.length} إلى ${keep.length + 1}` : `${loans.length} to ${keep.length + 1}`}>
                                <Text style={styles.amount}>{loans.length}</Text>
                                <Ionicons name={ar ? 'arrow-back' : 'arrow-forward'} size={34} color={ink} />
                                <Text style={styles.amount}>{keep.length + 1}</Text>
                            </View>
                        ) : (
                            <Text style={[styles.amount, { fontSize: amountSize, textAlign: ar ? 'right' : 'left' }]} adjustsFontSizeToFit numberOfLines={1}>
                                <Text style={styles.currency}>{currency} </Text>{displayAmount}
                            </Text>
                        )}
                        <View style={styles.comparison}>
                            {goal === 'simplify' ? (
                                <View style={styles.unchanged}>
                                    <Text style={styles.comparisonLabel}>{keep.length ? (ar ? 'بدون تغيير' : 'Unchanged') : (ar ? 'يشمل العرض' : 'Included')}</Text>
                                    <Text style={[styles.comparisonValue, { textAlign: ar ? 'right' : 'left' }]}>{keep.length ? unchanged : (ar ? 'جميع ديونك' : 'All your debts')}</Text>
                                </View>
                            ) : goal === 'relief'
                                ? <Comparison ar={ar} labels={ar ? ['الدفعة الحالية', 'الدفعة الأولى الجديدة'] : ['Current payment', 'New first payment']}
                                    before={money(quote.timeline[1].oldPayment)} after={money(quote.monthlyPayment)} />
                                : <Comparison ar={ar} labels={ar ? ['الإجمالي الحالي', 'الإجمالي الجديد'] : ['Current total', 'New total']}
                                    before={money(quote.totalOld)} after={money(quote.totalNew)} />}
                        </View>
                    </View>

                    <View style={styles.body}>
                        <Text accessibilityRole="header" style={[styles.headline, primary]}>{headline}</Text>
                        <Text style={note}>{quote.bankName} · {quote.months} {ar ? 'شهرًا' : 'months'}</Text>
                        <View style={[styles.facts, { borderColor: colors.surface }]}>
                            {goal !== 'save' && detail(totalLabel, net ? money(net) : '', net < 0 ? warning : accent)}
                            {goal !== 'relief' && detail(paymentLabel, monthly ? money(monthly) : '', monthly < 0 ? warning : primary.color)}
                            {detail(unknownFees ? (ar ? 'الرسوم المقدّمة المعروفة' : 'Known upfront fees') : (ar ? 'الرسوم المقدّمة' : 'Upfront fees'), money(quote.timeline[0].newPayment))}
                            <Text style={note}>
                                {keep.length > 0 && goal !== 'simplify'
                                    ? (ar ? 'التقدير لأرصدة الديون المحددة فقط.' : 'Based on current balances of selected debts only.')
                                    : (ar ? 'التقدير مبني على الأرصدة الحالية.' : 'Estimate based on current balances.')}
                                {unknownFees && <Text style={{ color: warning }}>{ar ? ' لا تشمل التقديرات رسوم التسوية المجهولة.' : ' Unknown settlement fees excluded.'}</Text>}
                                {stale && (ar ? ' تأكد من عدد الدفعات المتبقية اليوم.' : ' Confirm today’s remaining payment count.')}
                            </Text>
                            {filters}
                        </View>
                        <TouchableOpacity accessibilityRole="button" accessibilityState={{ expanded }}
                            onPress={() => setExpanded(value => !value)}
                            style={styles.disclosure}>
                            <Text style={[Typography.bodyBold, { color: accent }]}>{ar ? 'ما الذي يشمله التقدير؟' : 'What’s included?'}</Text>
                            <Ionicons name={expanded ? 'chevron-up' : 'chevron-down'} size={18} color={accent} />
                        </TouchableOpacity>
                        {expanded && <View style={styles.breakdown}>
                            {rows(ar ? 'إعادة التمويل' : 'Refinance', option.loans)}
                            {keep.length > 0 && rows(ar ? 'بدون تغيير' : 'Keep unchanged', keep)}
                            {detail(ar ? 'أقصى مدة' : 'Maximum term', `${quote.months} ${ar ? 'شهرًا' : 'months'}`)}
                            {detail(midpoint ? (ar ? 'منتصف نطاق المعدل' : 'Rate range midpoint') : (ar ? 'المعدل السنوي' : 'Annual rate'), `${Number(quote.annualRate.toFixed(4))}%`)}
                            {detail(ar ? 'رسوم المعالجة' : 'Processing fee', money(quote.processingFee))}
                            {detail(unknownFees ? (ar ? 'رسوم التسوية المعروفة' : 'Known settlement fees') : (ar ? 'رسوم التسوية' : 'Settlement fees'), option.loans.every(loan => loan.settlement_fee_aed == null)
                                ? (ar ? 'غير معروفة' : 'Unknown')
                                : money(quote.timeline[0].newPayment - quote.processingFee))}
                        </View>}
                        <TouchableOpacity accessibilityRole="button" style={[styles.action, { backgroundColor: isDark ? mint : ink }]} onPress={() => router.push({
                            pathname: '/offer-details',
                            params: { productId: option.product.id, loanIds: quote.debtIds.join(','), quoteKey: quoteKey(quote), section: 'savings' },
                        })}>
                            <Text style={[styles.actionText, { color: isDark ? Colors.dark.primary : mint }]}>{ar ? 'مراجعة التفاصيل' : 'Review details'}</Text>
                            <Ionicons name={ar ? 'arrow-back' : 'arrow-forward'} size={19} color={isDark ? Colors.dark.primary : mint} />
                        </TouchableOpacity>
                    </View>
                </> : <View style={styles.body}>
                    <Text style={[Typography.body, primary]}>
                        {result.hasQuotes ? empty[goal] : result.skippedProcessing ? (ar ? 'لا تتوفر مقارنة.' : 'No comparison available.') : ar ? 'لا تتوفر مقارنة. تحقق من الراتب والأرصدة والمدد المتبقية.' : 'No comparison available. Check salary, balances and remaining terms.'}
                    </Text>
                    {filters}
                </View>}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { marginHorizontal: Spacing.xl, gap: Spacing.lg },
    goals: { flexDirection: 'row', padding: 4, borderRadius: BorderRadius.lg },
    goal: { flex: 1, minHeight: 44, justifyContent: 'center', borderRadius: BorderRadius.md },
    goalLabel: { textAlign: 'center', fontWeight: '600' },
    offer: { borderRadius: BorderRadius.xl, overflow: 'hidden', borderWidth: 1 },
    summary: { backgroundColor: mint, padding: Spacing.xl, overflow: 'hidden' },
    engraving: { ...StyleSheet.absoluteFillObject, alignItems: 'flex-end' },
    amount: { fontSize: 44, letterSpacing: -1.2, fontWeight: '700', color: ink, writingDirection: 'ltr' },
    currency: { fontSize: 20, letterSpacing: 0 },
    count: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
    comparison: { marginTop: Spacing.lg, paddingTop: Spacing.md, borderTopColor: '#59CDAA', borderTopWidth: 1 },
    comparisonLabel: { ...Typography.caption, color: '#185E50' },
    comparisonValue: { color: ink, fontSize: 16, fontWeight: '700', fontVariant: ['tabular-nums'], writingDirection: 'ltr' },
    unchanged: { gap: 2 },
    column: { flex: 1, gap: 2 },
    row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.lg },
    wrappedRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', columnGap: 6, rowGap: 2 },
    stacked: { gap: Spacing.sm },
    body: { padding: Spacing.xl, gap: 4 },
    headline: { fontSize: 20, fontWeight: '700' },
    facts: { marginTop: Spacing.md, borderTopWidth: 1, paddingTop: Spacing.md, gap: Spacing.sm },
    label: { fontSize: 14, lineHeight: 20 },
    value: { fontSize: 15, fontWeight: '600', writingDirection: 'ltr', fontVariant: ['tabular-nums'] },
    disclosure: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 },
    breakdown: { gap: Spacing.md, paddingBottom: Spacing.lg },
    action: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, borderRadius: BorderRadius.lg, justifyContent: 'center', minHeight: 50 },
    actionText: { fontWeight: '700', fontSize: 16 },
});
