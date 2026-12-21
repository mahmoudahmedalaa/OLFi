import { primaryActionColors } from '@/lib/ui-status-colors';
import React, { useState, useMemo, useRef } from 'react';
import {
    View,
    Text,
    ScrollView,
    TouchableOpacity,
    TextInput,
    KeyboardAvoidingView,
    Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Colors, BorderRadius } from '@/lib/constants';
import { useTheme } from '@/lib/theme-context';
import { calculateRefinance, payment } from '../../supabase/functions/_shared/refinance';
import {
    BottomSheetModal,
    BottomSheetModalProvider,
} from '@gorhom/bottom-sheet';
import InfoBottomSheet from '@/components/ui/InfoBottomSheet';
import { TermTooltip } from '@/components/ui/TermTooltip';

type CalcMode = 'emi' | 'affordability' | 'comparison';

// ─── Formatting helpers ──────────────────────────────────────────────


function formatAEDFull(amount: number): string {
    return `AED ${amount.toLocaleString('en-US', { maximumFractionDigits: 2 })}`;
}

/** Add thousands separators to a numeric string for display in inputs */
function addThousandSeparators(val: string): string {
    const parts = val.split('.');
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return parts.join('.');
}

/** Strip formatting from display value to get raw number */
function stripFormatting(val: string): string {
    return val.replace(/,/g, '');
}

function valid(value: string) {
    return /^(?:[0-9]+[.]?[0-9]*|[.][0-9]+)$/.test(value) && Number.isFinite(Number(value));
}

function estimate(amount: string, rate: string, term: string, offerRate = rate, offerTerm = term, fees = '0') {
    if (![amount, rate, term, offerRate, offerTerm, fees].every(valid)) return null;
    try {
        const balance = Number(amount);
        return calculateRefinance({
            valuationDate: new Date().toISOString().slice(0, 10),
            debts: [{id: 'current', balance, annualRate: Number(rate), remainingMonths: Number(term),
                monthlyPayment: payment(balance, Number(rate), Number(term)), settlementFee: 0}],
            annualRate: Number(offerRate), months: Number(offerTerm), upfrontFees: Number(fees), financedFees: 0,
        });
    } catch {
        return null;
    }
}


const TAB_GUIDANCE: Record<CalcMode, { title: string; description: string }> = {
    emi: {
        title: 'EMI Calculator',
        description: 'EMI means Equated Monthly Instalment: the fixed amount you pay each month. Enter your financing details to see the monthly payment, total cost, and interest share.',
    },
    affordability: {
        title: '🏦 Affordability Check',
        description: 'Set a monthly budget for all debt payments. This estimate excludes fees and does not determine eligibility.',
    },
    comparison: {
        title: '⚖️ Current Loan vs New Offer',
        description: 'Compare estimated payments using fixed annual reducing rates. Include all settlement and new financing fees paid upfront. Enter zero if none.',
    },
};

export default function CalculatorScreen() {
    const { theme } = useTheme();
    const [mode, setMode] = useState<CalcMode>('emi');


    const interestRateSheetRef = useRef<BottomSheetModal>(null);

    // EMI Calculator state
    const [principal, setPrincipal] = useState('');
    const [rate, setRate] = useState('');
    const [tenure, setTenure] = useState('');

    // Affordability state
    const [budget, setBudget] = useState('');
    const [existingEmi, setExistingEmi] = useState('');
    const [desiredRate, setDesiredRate] = useState('');
    const [desiredTenure, setDesiredTenure] = useState('');

    // ─── Comparison state ─── Current Loan vs Buyout Offer
    const [compPrincipal, setCompPrincipal] = useState('');
    const [compCurrentRate, setCompCurrentRate] = useState('');
    const [compCurrentTenure, setCompCurrentTenure] = useState('');
    const [compNewRate, setCompNewRate] = useState('');
    const [compNewTenure, setCompNewTenure] = useState('');

    const [fees, setFees] = useState('');
    const emiResult = useMemo(() => {
        const p = Number(principal);
        const plan = estimate(principal, rate, tenure);
        if (!plan) return null;
        const total = plan.totalNew;
        const interest = total - p;
        return { emi: plan.monthlyPayment, total, interest, interestPct: interest / total * 100 };
    }, [principal, rate, tenure]);

    const affordResult = useMemo(() => {
        if (![budget, existingEmi, desiredRate, desiredTenure].every(valid)) return null;
        const availableEmi = Math.max(Number(budget) - Number(existingEmi), 0);
        if (!availableEmi) return { maxLoan: 0, availableEmi, totalInterest: 0, totalPayable: 0 };
        const r = Number(desiredRate) / 1200;
        const t = Number(desiredTenure);
        const maxLoan = Math.floor(100 * availableEmi * (r ? -Math.expm1(-t * Math.log1p(r)) / r : t)) / 100;
        const plan = estimate(String(maxLoan), desiredRate, desiredTenure);
        if (!plan) return null;
        return { maxLoan, availableEmi, totalInterest: plan.totalNew - maxLoan, totalPayable: plan.totalNew };
    }, [budget, existingEmi, desiredRate, desiredTenure]);

    const compResult = useMemo(() => {
        const plan = estimate(compPrincipal, compCurrentRate, compCurrentTenure, compNewRate, compNewTenure, fees);
        if (!plan) return null;
        return {
            ...plan, emiCur: plan.timeline[1].oldPayment, emiNew: plan.monthlyPayment,
            totalCur: plan.totalOld, interestCur: plan.totalOld - plan.principal,
            interestNew: plan.totalNew - plan.principal - plan.timeline[0].newPayment,
            monthlyDiff: plan.monthlySavings, newCheaper: plan.netSavings > 0,
        };
    }, [compPrincipal, compCurrentRate, compCurrentTenure, compNewRate, compNewTenure, fees]);

    const MODES: { key: CalcMode; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
        { key: 'emi', label: 'EMI', icon: 'calculator' },
        { key: 'affordability', label: 'Affordability', icon: 'wallet' },
        { key: 'comparison', label: 'Compare', icon: 'git-compare' },
    ];

    const guidance = TAB_GUIDANCE[mode];

    return (
        <BottomSheetModalProvider>
            <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.bg }}>
                {/* Header */}
                <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 12 }}>
                    <TouchableOpacity onPress={() => router.back()} style={{ padding: 4, marginRight: 12 }}>
                        <Ionicons name="chevron-back" size={24} color={theme.colors.textPrimary} />
                    </TouchableOpacity>
                    <Text style={{ fontSize: 18, fontWeight: '700', color: theme.colors.textPrimary, flex: 1 }}>
                        Calculator
                    </Text>
                </View>

                {/* Mode Tabs */}
                <View style={{ flexDirection: 'row', paddingHorizontal: 20, marginBottom: 12, gap: 8 }}>
                    {MODES.map((m) => (
                        <TouchableOpacity
                            key={m.key}
                            onPress={() => setMode(m.key)}
                            style={{
                                flex: 1,
                                flexDirection: 'row',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: 6,
                                paddingVertical: 10,
                                borderRadius: BorderRadius.md,
                                backgroundColor: mode === m.key ? Colors.brand.emerald : theme.colors.card,
                                borderWidth: mode === m.key ? 0 : 1,
                                borderColor: theme.colors.border,
                            }}
                        >
                            <Ionicons name={m.icon} size={16} color={mode === m.key ? primaryActionColors.foreground : theme.colors.textSecondary} />
                            <Text style={{
                                fontSize: 13,
                                fontWeight: '600',
                                color: mode === m.key ? primaryActionColors.foreground : theme.colors.textSecondary,
                            }}>
                                {m.label}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </View>

                <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
                    <ScrollView
                        showsVerticalScrollIndicator={false}
                        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40 }}
                    >
                        {/* ─── Guidance Banner ─── */}
                        <View style={{
                            backgroundColor: `${Colors.brand.teal}08`,
                            borderRadius: BorderRadius.lg,
                            padding: 14,
                            marginBottom: 16,
                            borderLeftWidth: 3,
                            borderLeftColor: Colors.brand.teal,
                        }}>
                            <Text style={{ fontSize: 15, fontWeight: '700', color: theme.colors.textPrimary, marginBottom: 4 }}>
                                {guidance.title}
                            </Text>
                            <Text style={{ fontSize: 13, color: theme.colors.textSecondary, lineHeight: 19 }}>
                                {guidance.description}
                            </Text>
                        </View>

                        {/* ─── EMI Calculator ─── */}
                        {mode === 'emi' && (
                            <>
                                <CalcInput
                                    label="Financing Amount (AED)"
                                    value={addThousandSeparators(principal)}
                                    onChangeText={(t) => setPrincipal(stripFormatting(t))}
                                    icon="cash-outline"
                                    theme={theme}
                                    prefix="AED"
                                />
                                <CalcInput
                                    label="Interest Rate"
                                    value={rate}
                                    onChangeText={setRate}
                                    icon="trending-up-outline"
                                    theme={theme}
                                    suffix="%"
                                    onInfoPress={() => interestRateSheetRef.current?.present()}
                                />
                                <CalcInput
                                    label="Tenure"
                                    value={tenure}
                                    onChangeText={setTenure}
                                    icon="calendar-outline"
                                    theme={theme}
                                    suffix="months"
                                />

                                {emiResult && (
                                    <View style={{ marginTop: 20 }}>
                                        <LinearGradient
                                            colors={theme.gradients.brand}
                                            start={{ x: 0, y: 0 }}
                                            end={{ x: 1, y: 1 }}
                                            style={{ borderRadius: BorderRadius.xl, padding: 24 }}
                                        >
                                            <TermTooltip
                                                term="Monthly EMI"
                                                definition="Equated Monthly Instalment. This is your fixed monthly repayment covering both principal and profit or interest."
                                                labelStyle={{ fontSize: 12, color: 'rgba(255,255,255,0.7)', textTransform: 'uppercase', letterSpacing: 0.5 }}
                                            />
                                            <Text style={{ fontSize: 34, fontWeight: '800', color: '#fff', marginTop: 4 }}>
                                                {formatAEDFull(emiResult.emi)}
                                            </Text>
                                            <View style={{ flexDirection: 'row', gap: 20, marginTop: 16 }}>
                                                <ResultItem label="Total Payable" value={formatAEDFull(emiResult.total)} />
                                                <ResultItem label="Total Interest" value={formatAEDFull(emiResult.interest)} />
                                                <ResultItem label="Interest Share" value={`${emiResult.interestPct.toFixed(1)}%`} />
                                            </View>
                                        </LinearGradient>

                                        {/* Explanation */}
                                        <View style={{
                                            backgroundColor: theme.colors.card,
                                            borderRadius: BorderRadius.lg,
                                            padding: 14,
                                            marginTop: 12,
                                            borderWidth: 1,
                                            borderColor: theme.colors.border,
                                        }}>
                                            <Text style={{ fontSize: 12, color: theme.colors.textSecondary, lineHeight: 18 }}>
                                                💡 For every AED 100 you pay, AED {emiResult.interestPct.toFixed(0)} goes to interest and AED {(100 - emiResult.interestPct).toFixed(0)} reduces your loan balance.
                                            </Text>
                                        </View>

                                        {/* Interest vs Principal bar */}
                                        <View style={{ marginTop: 12 }}>
                                            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
                                                <Text style={{ fontSize: 12, color: theme.colors.textSecondary }}>Principal ({(100 - emiResult.interestPct).toFixed(0)}%)</Text>
                                                <Text style={{ fontSize: 12, color: theme.colors.textSecondary }}>Interest ({emiResult.interestPct.toFixed(0)}%)</Text>
                                            </View>
                                            <View style={{ flexDirection: 'row', height: 10, borderRadius: 5, overflow: 'hidden' }}>
                                                <View style={{ flex: 100 - emiResult.interestPct, backgroundColor: Colors.brand.emerald }} />
                                                <View style={{ flex: emiResult.interestPct, backgroundColor: Colors.brand.teal }} />
                                            </View>
                                        </View>
                                    </View>
                                )}
                            </>
                        )}

                        {/* ─── Affordability Calculator ─── */}
                        {mode === 'affordability' && (
                            <>
                                <CalcInput
                                    label="Monthly debt budget (AED)"
                                    value={addThousandSeparators(budget)}
                                    onChangeText={(t) => setBudget(stripFormatting(t))}
                                    icon="wallet-outline"
                                    theme={theme}
                                    prefix="AED"
                                />
                                <CalcInput
                                    label="Existing Monthly Payments (AED)"
                                    value={addThousandSeparators(existingEmi)}
                                    onChangeText={(t) => setExistingEmi(stripFormatting(t))}
                                    icon="remove-circle-outline"
                                    theme={theme}
                                    prefix="AED"
                                    placeholder="0 if no existing financing"
                                />
                                <CalcInput
                                    label="Expected Interest Rate"
                                    value={desiredRate}
                                    onChangeText={setDesiredRate}
                                    icon="trending-up-outline"
                                    theme={theme}
                                    suffix="%"
                                    onInfoPress={() => interestRateSheetRef.current?.present()}
                                />
                                <CalcInput
                                    label="Desired Financing Term"
                                    value={desiredTenure}
                                    onChangeText={setDesiredTenure}
                                    icon="calendar-outline"
                                    theme={theme}
                                    suffix="months"
                                />

                                {affordResult && (
                                    <View style={{ marginTop: 20 }}>
                                        <LinearGradient
                                            colors={['#3B82F6', '#1D4ED8']}
                                            start={{ x: 0, y: 0 }}
                                            end={{ x: 1, y: 1 }}
                                            style={{ borderRadius: BorderRadius.xl, padding: 24 }}
                                        >
                                            <Text style={{ fontSize: 12, color: 'rgba(255,255,255,0.7)', textTransform: 'uppercase', letterSpacing: 0.5 }}>
                                                Estimated financing before fees
                                            </Text>
                                            <Text style={{ fontSize: 34, fontWeight: '800', color: '#fff', marginTop: 4 }}>
                                                {formatAEDFull(affordResult.maxLoan)}
                                            </Text>
                                            <View style={{ flexDirection: 'row', gap: 20, marginTop: 16 }}>
                                                <ResultItem label="Max Monthly Payment" value={formatAEDFull(affordResult.availableEmi)} />

                                            </View>
                                        </LinearGradient>

                                        <Text style={{color: theme.colors.textSecondary}}>
                                            {affordResult.availableEmi ? 'Final payment may vary slightly due to rounding.' : 'Existing payments use your entire debt budget.'}
                                        </Text>
                                        {/* Cost breakdown */}
                                        {affordResult.maxLoan > 0 && (
                                            <View style={{
                                                backgroundColor: theme.colors.card,
                                                borderRadius: BorderRadius.lg,
                                                padding: 14,
                                                marginTop: 12,
                                                borderWidth: 1,
                                                borderColor: theme.colors.border,
                                            }}>
                                                <Text style={{ fontSize: 13, fontWeight: '700', color: theme.colors.textPrimary, marginBottom: 8 }}>
                                                    💰 Financing Cost Breakdown
                                                </Text>
                                                <View style={{ gap: 6 }}>
                                                    <ExplainRow label="Total you'd repay" value={formatAEDFull(affordResult.totalPayable)} theme={theme} />
                                                    <ExplainRow label="Of which is interest" value={formatAEDFull(affordResult.totalInterest)} theme={theme} />
                                                </View>
                                            </View>
                                        )}

                                    </View>
                                )}
                            </>
                        )}

                        {/* ─── Compare: Current Loan vs Buyout Offer ─── */}
                        {mode === 'comparison' && (
                            <>
                                {/* loan amount */}
                                <CalcInput
                                    label="Loan Amount (AED)"
                                    value={addThousandSeparators(compPrincipal)}
                                    onChangeText={(t) => setCompPrincipal(stripFormatting(t))}
                                    icon="cash-outline"
                                    theme={theme}
                                    prefix="AED"
                                />

                                {/* Current Loan section */}
                                <View style={{ marginTop: 4 }}>
                                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                                        <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: '#EF4444' }} />
                                        <Text style={{ fontSize: 13, fontWeight: '700', color: theme.colors.textSecondary, textTransform: 'uppercase', letterSpacing: 0.8 }}>
                                            Current Loan
                                        </Text>
                                    </View>
                                    <View style={{ flexDirection: 'row', gap: 12 }}>
                                        <View style={{ flex: 1 }}>
                                            <CalcInput label="Interest Rate" value={compCurrentRate} onChangeText={setCompCurrentRate} icon="analytics-outline" theme={theme} color="#EF4444" suffix="%" />
                                        </View>
                                        <View style={{ flex: 1 }}>
                                            <CalcInput label="Remaining Term" value={compCurrentTenure} onChangeText={setCompCurrentTenure} icon="calendar-outline" theme={theme} color="#EF4444" suffix="mo" />
                                        </View>
                                    </View>
                                </View>

                                {/* New Offer section */}
                                <View style={{ marginTop: 4 }}>
                                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                                        <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: Colors.brand.emerald }} />
                                        <Text style={{ fontSize: 13, fontWeight: '700', color: theme.colors.textSecondary, textTransform: 'uppercase', letterSpacing: 0.8 }}>
                                            New Buyout Offer
                                        </Text>
                                    </View>
                                    <View style={{ flexDirection: 'row', gap: 12 }}>
                                        <View style={{ flex: 1 }}>
                                            <CalcInput label="New Rate" value={compNewRate} onChangeText={setCompNewRate} icon="analytics-outline" theme={theme} color={Colors.brand.emerald} suffix="%" />
                                        </View>
                                        <View style={{ flex: 1 }}>
                                            <CalcInput label="New Term" value={compNewTenure} onChangeText={setCompNewTenure} icon="calendar-outline" theme={theme} color={Colors.brand.emerald} suffix="mo" />
                                        </View>
                                    </View>
                                </View>
                                <CalcInput label="Total upfront fees (AED)" value={fees} onChangeText={setFees} icon="wallet-outline" theme={theme} placeholder="0 if none" />
                                {compResult && (
                                    <View style={{ marginTop: 20, gap: 12 }}>
                                        {/* Current Loan card */}
                                        <View style={{
                                            backgroundColor: theme.colors.card,
                                            borderRadius: BorderRadius.lg,
                                            padding: 16,
                                            borderWidth: 1,
                                            borderColor: theme.colors.border,
                                        }}>
                                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                                                <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: '#EF4444' }} />
                                                <Text style={{ fontSize: 13, fontWeight: '700', color: theme.colors.textSecondary }}>Current Loan  ·  {compCurrentRate}%  ·  {compCurrentTenure} mo</Text>
                                            </View>
                                            <View style={{ flexDirection: 'row', gap: 0 }}>
                                                <View style={{ flex: 1 }}>
                                                    <TermTooltip
                                                        term="Monthly EMI"
                                                        definition="Equated Monthly Instalment. This is your current fixed monthly repayment."
                                                        labelStyle={{ fontSize: 11, color: theme.colors.textTertiary }}
                                                    />
                                                    <Text style={{ fontSize: 16, fontWeight: '700', color: theme.colors.textPrimary }}>{formatAEDFull(compResult.emiCur)}</Text>
                                                </View>
                                                <View style={{ flex: 1 }}>
                                                    <Text style={{ fontSize: 11, color: theme.colors.textTertiary }}>Total Repayment</Text>
                                                    <Text style={{ fontSize: 16, fontWeight: '700', color: theme.colors.textPrimary }}>{formatAEDFull(compResult.totalCur)}</Text>
                                                </View>
                                                <View style={{ flex: 1 }}>
                                                    <Text style={{ fontSize: 11, color: theme.colors.textTertiary }}>Total Interest</Text>
                                                    <Text style={{ fontSize: 16, fontWeight: '700', color: '#EF4444' }}>{formatAEDFull(compResult.interestCur)}</Text>
                                                </View>
                                            </View>
                                        </View>

                                        {/* New Offer card */}
                                        <View style={{
                                            backgroundColor: compResult.newCheaper ? `${Colors.brand.emerald}10` : theme.colors.card,
                                            borderRadius: BorderRadius.lg,
                                            padding: 16,
                                            borderWidth: 1,
                                            borderColor: compResult.newCheaper ? Colors.brand.emerald : theme.colors.border,
                                        }}>
                                            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                                                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                                                    <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.brand.emerald }} />
                                                    <Text style={{ fontSize: 13, fontWeight: '700', color: theme.colors.textSecondary }}>New Offer  ·  {compNewRate}%  ·  {compNewTenure} mo</Text>
                                                </View>
                                                {compResult.newCheaper && (
                                                    <View style={{ backgroundColor: `${Colors.brand.emerald}20`, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 }}>
                                                        <Text style={{ fontSize: 11, fontWeight: '700', color: Colors.brand.emerald }}>LOWER TOTAL</Text>
                                                    </View>
                                                )}
                                            </View>
                                            <View style={{ flexDirection: 'row', gap: 0 }}>
                                                <View style={{ flex: 1 }}>
                                                    <TermTooltip
                                                        term="Monthly EMI"
                                                        definition="Equated Monthly Instalment. This is your new fixed monthly repayment if you switch to this offer."
                                                        labelStyle={{ fontSize: 11, color: theme.colors.textTertiary }}
                                                    />
                                                    <Text style={{ fontSize: 16, fontWeight: '700', color: theme.colors.textPrimary }}>{formatAEDFull(compResult.emiNew)}</Text>
                                                </View>
                                                <View style={{ flex: 1 }}>
                                                    <Text style={{ fontSize: 11, color: theme.colors.textTertiary }}>Total Repayment</Text>
                                                    <Text style={{ fontSize: 16, fontWeight: '700', color: theme.colors.textPrimary }}>{formatAEDFull(compResult.totalNew)}</Text>
                                                </View>
                                                <View style={{ flex: 1 }}>
                                                    <Text style={{ fontSize: 11, color: theme.colors.textTertiary }}>Total Interest</Text>
                                                    <Text style={{ fontSize: 16, fontWeight: '700', color: Colors.brand.emerald }}>{formatAEDFull(compResult.interestNew)}</Text>
                                                </View>
                                            </View>
                                        </View>

                                        {/* Savings summary banner */}
                                        <LinearGradient
                                            colors={compResult.newCheaper ? [`${Colors.brand.emerald}18`, `${Colors.brand.emerald}06`] : [`${Colors.brand.teal}10`, `${Colors.brand.teal}04`]}
                                            style={{ borderRadius: BorderRadius.lg, padding: 16, gap: 10 }}
                                        >
                                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                                                <Ionicons
                                                    name={compResult.newCheaper ? 'trending-down' : 'trending-up'}
                                                    size={26}
                                                    color={compResult.newCheaper ? Colors.brand.emerald : '#EF4444'}
                                                />
                                                <View style={{ flex: 1 }}>
                                                    <Text style={{ fontSize: 15, fontWeight: '800', color: theme.colors.textPrimary }}>
                                                        {compResult.netSavings === 0 ? 'Same total cost' : compResult.newCheaper
                                                            ? `Save ${formatAEDFull(compResult.netSavings)} after fees`
                                                            : `New offer costs ${formatAEDFull(-compResult.netSavings)} more overall`}


                                                    </Text>
                                                    {compResult.monthlyDiff > 0 && (
                                                        <Text style={{ fontSize: 13, color: theme.colors.textSecondary, marginTop: 2 }}>
                                                            {formatAEDFull(compResult.monthlyDiff)} less in month one
                                                        </Text>
                                                    )}
                                                    {compResult.monthlyDiff < 0 && (
                                                        <Text style={{ fontSize: 13, color: theme.colors.textSecondary, marginTop: 2 }}>
                                                            {formatAEDFull(Math.abs(compResult.monthlyDiff))} more in month one
                                                        </Text>
                                                    )}
                                                </View>
                                            </View>
                                            <Text style={{color: theme.colors.textSecondary}}>
                                                {compResult.breakEvenMonth === null ? 'No lasting break-even' : `Break-even from month ${compResult.breakEvenMonth}`}
                                            </Text>
                                            {Number(compNewTenure) > Number(compCurrentTenure) && <Text style={{color: theme.colors.textSecondary}}>Payments continue for longer.</Text>}
                                            {compResult.warnings.map(w => <Text key={w} style={{color: theme.colors.textSecondary}}>{w}</Text>)}








                                        </LinearGradient>
                                    </View>
                                )}
                            </>
                        )}
                        {((mode === 'emi' && !emiResult && [principal, rate, tenure].every(Boolean)) ||
                          (mode === 'comparison' && !compResult && [compPrincipal, compCurrentRate, compCurrentTenure, compNewRate, compNewTenure, fees].every(Boolean)) ||
                          (mode === 'affordability' && !affordResult && [budget, existingEmi, desiredRate, desiredTenure].every(Boolean))) &&
                            <Text style={{ color: theme.colors.textSecondary }}>Check amounts and rates. Enter whole months from 1 to 1,200.</Text>}
                    </ScrollView>
                </KeyboardAvoidingView>

                <InfoBottomSheet
                    bottomSheetRef={interestRateSheetRef}
                    title="Interest Rate"
                    description="This is the annual interest rate on your current loan. It is the primary cost of borrowing. Enter the rate from your existing loan agreement or bank statement."
                    insightTitle="How it affects you"
                    insightText="Use the annual reducing balance rate, not a flat rate."
                    footerText="This payment estimate excludes additional fees."

                />
            </SafeAreaView>
        </BottomSheetModalProvider>
    );
}

// ─── Helpers ─────────────────────────────────────────────────────────

function CalcInput({
    label,
    value,
    onChangeText,
    icon,
    theme,
    color,
    prefix,
    suffix,
    placeholder,
    onInfoPress,
}: {
    label: string;
    value: string;
    onChangeText: (t: string) => void;
    icon: keyof typeof Ionicons.glyphMap;
    theme: any;
    color?: string;
    prefix?: string;
    suffix?: string;
    placeholder?: string;
    onInfoPress?: () => void;
}) {
    return (
        <View style={{ marginBottom: 14 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
                <Text style={{ fontSize: 13, fontWeight: '600', color: theme.colors.textSecondary }}>
                    {label}
                </Text>
                {onInfoPress && (
                    <TouchableOpacity onPress={onInfoPress} style={{ paddingHorizontal: 6, paddingVertical: 2 }}>
                        <Ionicons name="information-circle-outline" size={16} color={theme.colors.textTertiary} />
                    </TouchableOpacity>
                )}
            </View>
            <View style={{
                flexDirection: 'row',
                alignItems: 'center',
                backgroundColor: theme.colors.card,
                borderRadius: BorderRadius.md,
                borderWidth: 1,
                borderColor: theme.colors.border,
                paddingHorizontal: 14,
            }}>
                <Ionicons name={icon} size={18} color={color || theme.colors.textTertiary} style={{ marginRight: 10 }} />
                {prefix && (
                    <Text style={{ fontSize: 14, color: theme.colors.textTertiary, marginRight: 4 }}>{prefix}</Text>
                )}
                <TextInput
                    value={value}
                    onChangeText={onChangeText}
                    keyboardType="decimal-pad"
                    placeholder={placeholder || '0'}
                    placeholderTextColor={theme.colors.textDisabled}
                    style={{
                        flex: 1,
                        fontSize: 16,
                        color: theme.colors.textPrimary,
                        paddingVertical: 12,
                    }}
                />
                {suffix && (
                    <Text style={{ fontSize: 14, fontWeight: '500', color: theme.colors.textTertiary, marginLeft: 4 }}>{suffix}</Text>
                )}
            </View>
        </View>
    );
}

function ResultItem({ label, value }: { label: string; value: string }) {
    return (
        <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 11, color: 'rgba(255,255,255,0.6)', marginBottom: 2 }}>{label}</Text>
            <Text style={{ fontSize: 16, fontWeight: '700', color: '#fff' }}>{value}</Text>
        </View>
    );
}

function ExplainRow({ label, value, theme, bold, negative }: { label: string; value: string; theme: any; bold?: boolean; negative?: boolean }) {
    return (
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={{ fontSize: 13, color: theme.colors.textSecondary }}>{label}</Text>
            <Text style={{
                fontSize: 13,
                fontWeight: bold ? '700' : '500',
                color: negative ? Colors.error : bold ? Colors.brand.emerald : theme.colors.textPrimary,
            }}>
                {value}
            </Text>
        </View>
    );
}
