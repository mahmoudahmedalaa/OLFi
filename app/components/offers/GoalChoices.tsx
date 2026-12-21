import React, { useMemo } from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { BorderRadius, Spacing } from '@/lib/constants';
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

export default function GoalChoices({ loans, products, salary, goal, setGoal }: Props) {
    const { theme: { colors, isDark } } = useTheme();
    const { language, t } = useLanguage();
    const ar = language === 'ar';
    const labels = ar ? ['وفر إجمالاً', 'قسط أقل', 'ديون أقل'] : ['Save more', 'Pay less now', 'Simplify'];
    const [expanded, setExpanded] = React.useState(false);
    const result = useMemo(() => strategies(loans, products, salary), [loans, products, salary]);
    const option = result[goal];
    const quote = option?.quote;
    const keep = loans.filter(loan => !quote?.debtIds.includes(loan.id));
    const debtName = (loan: UserLoan) => t(`offers.${debtTypes.find(type => type === loan.loan_type) ?? 'other'}`);
    const headline = option && option.loans.length > 1
        ? (ar ? `اجمع ${option.loans.length} ديون في تمويل واحد` : `Combine ${option.loans.length} debts into one`)
        : option && (ar ? `أعد تمويل ${debtName(option.loans[0])}` : `Refinance your ${debtName(option.loans[0])}`);
    const money = (value: number) => 'AED ' + Math.abs(value).toLocaleString('en-US', {
        minimumFractionDigits: Number.isInteger(value) ? 0 : 2, maximumFractionDigits: 2,
    });
    const net = quote?.netSavings ?? 0;
    const monthly = quote?.monthlySavings ?? 0;
    const overall = net > 0 ? (ar ? 'التوفير الإجمالي المقدّر' : 'Estimated total savings')
        : net < 0 ? (ar ? 'التكلفة الإضافية' : 'Extra cost') : (ar ? 'نفس التكلفة الإجمالية' : 'Same total cost');
    const first = monthly > 0 ? (ar ? 'تنخفض الدفعة الأولى بمقدار' : 'First payment drops by')
        : monthly < 0 ? (ar ? 'ترتفع الدفعة الأولى بمقدار' : 'First payment rises by')
        : (ar ? 'نفس الدفعة الأولى' : 'Same first payment');
    const accent = net < 0 ? (isDark ? '#FFBB8A' : '#953900') : net > 0 ? (isDark ? '#83E4CB' : '#006451') : colors.textPrimary;
    const midpoint = option?.product.interest_rate_max != null && option.product.interest_rate_max !== option.product.interest_rate_min;
    const payments = ar ? `من ${loans.length} دفعات إلى ${keep.length + 1}` : `${loans.length} → ${keep.length + 1} payments`;
    const empty = {
        save: ar ? 'لم نجد وفراً إجمالياً في المقارنات المتاحة.' : 'None of the options checked reduced total cost.',
        relief: ar ? 'لم نجد دفعة أقل في الشهر الأول.' : 'None of the options checked lowered the first payment.',
        simplify: ar ? 'لم نجد طريقة لدمج دينين أو أكثر دون خسارة تقديرية.' : 'We found no way to combine two or more debts without an estimated loss.',
    };
    const note = { color: colors.textSecondary, fontSize: 13, lineHeight: 19 };
    const bold = { color: colors.textPrimary, fontWeight: '700' as const, fontSize: 16 };
    const action = { backgroundColor: colors.textPrimary, borderRadius: BorderRadius.md, justifyContent: 'center' as const, minHeight: 50 };
    const rows = (label: string, items: UserLoan[]) => (
        <View style={{ gap: Spacing.xs }}>
            <Text style={bold}>{label}</Text>
            {items.map(loan => (
                <View key={loan.id} style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.sm }}>
                    <View style={{ flex: 1 }}>
                        <Text style={{ color: colors.textPrimary }}>{debtName(loan)}</Text>
                        {!!loan.bank_name && <Text style={note}>{loan.bank_name}</Text>}
                    </View>
                    <Text style={{ color: colors.textPrimary, fontVariant: ['tabular-nums'], writingDirection: 'ltr' }}>{money(loan.remaining_amount)}</Text>
                </View>
            ))}
        </View>
    );
    return (
        <View style={{ marginHorizontal: Spacing.xl, gap: Spacing.md }}>
            <View style={{ flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: colors.border }}>
                {goals.map((key, index) => (
                    <TouchableOpacity key={key} accessibilityRole="button" accessibilityState={{ selected: goal === key }}
                        onPress={() => { setGoal(key); setExpanded(false); }}
                        style={{ flex: 1, minHeight: 48, justifyContent: 'center', borderBottomWidth: 2,
                            borderBottomColor: goal === key ? colors.textPrimary : 'transparent' }}>
                        <Text style={{ textAlign: 'center', fontSize: 14, fontWeight: goal === key ? '700' : '500', color: goal === key ? colors.textPrimary : colors.textSecondary }}>
                            {labels[index]}
                        </Text>
                    </TouchableOpacity>
                ))}
            </View>
            <View style={{ backgroundColor: colors.card, borderRadius: BorderRadius.lg, padding: Spacing.lg, gap: Spacing.md }}>
                {quote && option ? <>
                    <Text accessibilityRole="header" style={[bold, { fontSize: 21 }]}>{headline}</Text>
                    <View style={{ gap: Spacing.xs }}>
                        <Text style={note}>{goal === 'simplify' ? (ar ? 'الدفعات الشهرية' : 'Monthly payments') : goal === 'relief' ? first : overall}</Text>
                        <Text adjustsFontSizeToFit numberOfLines={1} style={[bold, { fontSize: 32, fontVariant: ['tabular-nums'], color: goal === 'save' ? accent : colors.textPrimary }]}>
                            {goal === 'simplify' ? payments : money(goal === 'relief' ? monthly : net)}
                        </Text>
                        {goal !== 'save' && <Text style={[bold, { color: accent }]}>
                            {!net ? overall : ar ? overall + ' ' + money(net) : net > 0 ? `Saves ${money(net)} overall` : `Costs ${money(net)} more overall`}
                        </Text>}
                        {goal !== 'relief' && <Text style={{ color: colors.textPrimary }}>{first}{monthly !== 0 && ' ' + money(monthly)}</Text>}
                    </View>
                    <Text style={note}>
                        {ar ? 'التقدير مبني على الأرصدة الحالية.' : 'Estimate based on current balances.'}
                        {option.loans.some(l => l.settlement_fee_aed == null) && (ar ? ' لا تشمل التقديرات رسوم التسوية المجهولة.' : ' Unknown settlement fees excluded.')}
                        {option.loans.some(l => l.remaining_as_of !== quote.valuationDate) && (ar ? ' تأكد من عدد الدفعات المتبقية اليوم.' : ' Confirm today’s remaining payment count.')}
                    </Text>
                    <TouchableOpacity accessibilityRole="button" style={action} onPress={() => router.push({
                        pathname: '/offer-details',
                        params: { productId: option.product.id, loanIds: quote.debtIds.join(','), quoteKey: quoteKey(quote) },
                    })}>
                        <Text style={[bold, { textAlign: 'center', color: colors.bg }]}>{ar ? 'مراجعة التفاصيل' : 'Review details'}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity accessibilityRole="button" accessibilityState={{ expanded }}
                        onPress={() => setExpanded(value => !value)}
                        style={{ flexDirection: 'row', alignItems: 'center', minHeight: 44, gap: Spacing.sm }}>
                        <Text style={[note, { flex: 1, fontSize: 15 }]}>{ar ? 'ما الذي يشمله التقدير؟' : 'What’s included?'}</Text>
                        <Ionicons name={expanded ? 'chevron-up' : 'chevron-down'} size={18} color={colors.textSecondary} />
                    </TouchableOpacity>
                    {expanded && <>
                        <View>
                            <Text style={bold}>{quote.bankName}</Text>
                            <Text style={note}>{ar ? 'أقصى مدة' : 'Maximum term'} · {quote.months} {ar ? 'شهرًا' : 'months'}</Text>
                            <Text style={note}>{midpoint ? (ar ? 'منتصف نطاق المعدل' : 'Rate range midpoint') : (ar ? 'المعدل السنوي' : 'Annual rate')} · {Number(quote.annualRate.toFixed(4))}%</Text>
                        </View>
                        {rows(ar ? 'نقل' : 'Switch', option.loans)}
                        {keep.length > 0 && rows(ar ? 'إبقاء' : 'Keep', keep)}
                    </>}
                </> : <Text style={{ color: colors.textPrimary }}>
                    {result.hasQuotes ? empty[goal] : result.skippedProcessing ? (ar ? 'لا تتوفر مقارنة.' : 'No comparison available.') : ar ? 'لا تتوفر مقارنة. تحقق من الراتب والأرصدة والمدد المتبقية.' : 'No comparison available. Check salary, balances and remaining terms.'}
                </Text>}
                {result.skippedProcessing && <Text style={note}>{ar ? 'استبعدنا العروض التي لا تحدد رسوم المعالجة.' : 'Offers without a listed processing fee were skipped.'}</Text>}
                {result.limited && <Text style={note}>{ar ? 'فحصنا بعض الخيارات فقط. اختر الديون بنفسك لتجربة خيارات أخرى.' : 'Only some combinations were checked. Choose debts yourself to try others.'}</Text>}
            </View>
        </View>
    );
}
