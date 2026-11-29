import { primaryActionColors, primaryActionStyle } from '@/lib/ui-status-colors';
import React, { useState, useEffect, useCallback } from 'react';
import {
    View,
    Text,
    ScrollView,
    TouchableOpacity,
    ActivityIndicator,
    Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { router, useLocalSearchParams } from 'expo-router';
import { Colors, BorderRadius } from '@/lib/constants';
import { useTheme } from '@/lib/theme-context';
import { useAuth } from '@/lib/auth-context';
import { useLanguage } from '@/lib/language-context';
import { supabase } from '@/lib/supabase';
import { trackOfferViewed } from '@/lib/analytics';
import SavingsChart from '@/components/SavingsChart';
import { TermTooltip } from '@/components/ui/TermTooltip';

import InfoBottomSheet from '@/components/ui/InfoBottomSheet';
import {
    calculateRefinanceOffer,
    calculateBreakEvenPoint,
    generateConsolidationSavingsTimeline,
    generateSavingsTimeline,
    estimateRemainingMonths,
    formatAED,
    type LoanDetails,
    type BankOffer,
    type RefinanceResult,
} from '@/lib/refinance-calculator';
import { DEMO_DEBTS, DEMO_TOTALS, getDemoOffer } from '@/lib/demo-data';

export default function OfferDetailsScreen() {
    const { theme } = useTheme();
    const { user } = useAuth();
    const { t, isRtl } = useLanguage();
    const params = useLocalSearchParams<{
        productId: string;
        loanId?: string;
        demoOfferKey?: string;
        loanIds?: string;
        section?: string;
        expectedMonthlySavings?: string;
    }>();
    const demoOffer = getDemoOffer(params.demoOfferKey);

    const [loading, setLoading] = useState(true);
    const [savingsUnavailable, setSavingsUnavailable] = useState(false);
    const [product, setProduct] = useState<any>(null);
    const [userLoans, setUserLoans] = useState<any[]>([]);
    const [refinanceResults, setRefinanceResults] = useState<RefinanceResult[]>([]);
    const [selectedLoanId, setSelectedLoanId] = useState<string | null>(null);
    const submitting = false;
    const fadeAnim = useState(new Animated.Value(0))[0];

    const profitRateSheetRef = React.useRef<any>(null);
    const feeSheetRef = React.useRef<any>(null);
    const scrollRef = React.useRef<ScrollView>(null);
    const savingsSectionY = React.useRef<number | null>(null);
    const scrollLayout = React.useRef({ contentHeight: 0, viewportHeight: 0 });
    const scrolledToSavings = React.useRef(false);

    useEffect(() => {
        scrolledToSavings.current = false;
        savingsSectionY.current = null;
        setSavingsUnavailable(false);
    }, [params.productId, params.loanIds, params.section]);

    const fetchData = useCallback(async () => {
        if (!user || !params.productId) return;
        try {
            // Fetch product with bank details
            const { data: fetchedProduct, error: prodErr } = await supabase
                .from('bank_products')
                .select(`
                    *,
                    bank:banks!bank_products_bank_id_fkey (id, name, is_islamic, website_url, logo_url, min_salary)
                `)
                .eq('id', params.productId)
                .single();

            if (prodErr && !demoOffer) throw prodErr;
            const productData = fetchedProduct ?? (demoOffer ? {
                id: demoOffer.productId,
                name: demoOffer.productName,
                product_type: 'personal',
                interest_rate_min: demoOffer.annualProfitRate,
                interest_rate_max: demoOffer.annualProfitRate,
                processing_fee_pct: demoOffer.processingFeePercent,
                early_settlement_fee_pct: 1,
                max_tenure_months: demoOffer.tenureMonths,
                min_amount: 10000,
                max_amount: 1000000,
                features: demoOffer.reasons,
                bank: {
                    id: `demo-${demoOffer.key}`,
                    name: demoOffer.bankName,
                    is_islamic: true,
                },
            } : null);

            if (!productData) throw new Error('Offer not found');
            const displayProduct = demoOffer
                ? {
                    ...productData,
                    name: demoOffer.productName,
                    interest_rate_min: demoOffer.annualProfitRate,
                    interest_rate_max: demoOffer.annualProfitRate,
                    max_tenure_months: demoOffer.tenureMonths,
                    processing_fee_pct: demoOffer.processingFeePercent,
                    features: demoOffer.reasons,
                    bank: { ...productData.bank, name: demoOffer.bankName, is_islamic: true },
                }
                : productData;
            setProduct(displayProduct);
            trackOfferViewed(displayProduct.id, displayProduct.bank?.name || '');

            // Fetch saved debts for comparison
            const { data: loanData, error: loanErr } = await supabase
                .from('user_loans')
                .select('*')
                .eq('user_id', user.id)
                .eq('status', 'active')
                .order('remaining_amount', { ascending: false });

            if (loanErr) throw loanErr;
            setUserLoans(loanData || []);

            if (params.section === 'savings') {
                const requestedIds = new Set((params.loanIds || '').split(',').filter(Boolean));
                // A dashboard shortcut must explain the exact amount and debts the customer saw.
                const matchesSavingsReport = demoOffer && demoOffer.productId === params.productId
                    && demoOffer.monthlySaving > 0
                    && demoOffer.monthlySaving === Number(params.expectedMonthlySavings)
                    && requestedIds.size === DEMO_DEBTS.length
                    && loanData?.length === DEMO_DEBTS.length
                    && DEMO_DEBTS.every((debt) => requestedIds.has(debt.id)
                        && loanData.some((loan) => loan.id === debt.id
                            && Number(loan.remaining_amount) === debt.remainingAmount
                            && Number(loan.monthly_emi) === debt.monthlyPayment
                            && Number(loan.interest_rate) === debt.annualRate
                            && Number(loan.tenure_months) === debt.remainingMonths));
                if (!matchesSavingsReport) {
                    setSavingsUnavailable(true);
                    return;
                }
            }

            if (demoOffer && loanData?.length) {
                const requestedLoanIds = new Set((params.loanIds || '').split(',').filter(Boolean));
                const anchorLoan = loanData.find((loan) => requestedLoanIds.has(loan.id)) || loanData[0];
                setRefinanceResults([{
                    productId: anchorLoan.id,
                    bankName: demoOffer.bankName,
                    productName: demoOffer.productName,
                    newRate: demoOffer.annualProfitRate,
                    newEmi: demoOffer.newMonthlyPayment,
                    newTenureMonths: demoOffer.tenureMonths,
                    monthlySavings: demoOffer.monthlySaving,
                    totalSavings: demoOffer.estimatedNetSaving,
                    processingFee: demoOffer.processingFee,
                    netSavings: demoOffer.estimatedNetSaving,
                    breakEvenMonths: Math.ceil(demoOffer.processingFee / demoOffer.monthlySaving),
                    savingsPercentage: demoOffer.burdenReductionPercent,
                    isIslamic: true,
                    features: demoOffer.reasons,
                }]);
                setSelectedLoanId(anchorLoan.id);
                return;
            }

            // Calculate refinance results for each loan
            if (productData && loanData) {
                const offer: BankOffer = {
                    productId: productData.id,
                    bankName: productData.bank?.name || '',
                    productName: productData.name,
                    interestRateMin: productData.interest_rate_min || 0,
                    interestRateMax: productData.interest_rate_max || 0,
                    processingFeePct: productData.processing_fee_pct,
                    earlysettlementFeePct: productData.early_settlement_fee_pct,
                    maxTenureMonths: productData.max_tenure_months,
                    minAmount: productData.min_amount,
                    maxAmount: productData.max_amount,
                    isIslamic: productData.bank?.is_islamic || false,
                    features: Array.isArray(productData.features) ? productData.features : [],
                };

                const results: RefinanceResult[] = [];
                for (const loan of loanData) {
                    // Only compare same loan type
                    if (loan.loan_type !== productData.product_type && productData.product_type !== 'personal') continue;

                    const remaining = estimateRemainingMonths(
                        loan.remaining_amount,
                        loan.monthly_emi,
                        loan.interest_rate
                    );

                    const loanDetails: LoanDetails = {
                        remainingAmount: loan.remaining_amount,
                        interestRate: loan.interest_rate,
                        monthlyEmi: loan.monthly_emi,
                        remainingMonths: remaining,
                    };

                    const result = calculateRefinanceOffer(loanDetails, offer);
                    if (result) {
                        results.push({ ...result, productId: loan.id }); // Re-use productId field for loanId
                    }
                }
                setRefinanceResults(results);

                // Auto-select the requested saved debt only when it is eligible; otherwise use the best eligible debt.
                if (params.loanId && results.some((result) => result.productId === params.loanId)) {
                    setSelectedLoanId(params.loanId);
                } else if (results.length > 0) {
                    setSelectedLoanId(results[0].productId);
                } else {
                    setSelectedLoanId(null);
                }
            }
        } catch (e) {
            console.error('Failed to fetch offer details:', e);
            if (params.section === 'savings') setSavingsUnavailable(true);
        } finally {
            setLoading(false);
            Animated.timing(fadeAnim, {
                toValue: 1,
                duration: 400,
                useNativeDriver: true,
            }).start();
        }
    }, [user, params.productId, params.loanId, params.loanIds, params.section, params.expectedMonthlySavings, demoOffer, fadeAnim]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const selectedResult = refinanceResults.find((r) => r.productId === selectedLoanId);
    const selectedLoan = demoOffer && selectedLoanId
        ? {
            id: selectedLoanId,
            bank_name: '3 connected institutions',
            loan_type: 'consolidation',
            remaining_amount: DEMO_TOTALS.outstandingDebt,
            monthly_emi: DEMO_TOTALS.currentMonthlyPayment,
            interest_rate: 14.01,
        }
        : userLoans.find((l) => l.id === selectedLoanId);
    const canApply = Boolean(selectedResult && selectedLoan && product && user);
    const eligibilityMessage = userLoans.length === 0
        ? 'Add a saved debt first so OLFi can compare it with this finance product.'
        : refinanceResults.length === 0
            ? 'This finance product cannot be matched to your saved debts right now.'
            : 'Select one of your saved debts to continue.';

    const requestedLoanIds = new Set((params.loanIds || '').split(',').filter(Boolean));
    const consolidationDebts = requestedLoanIds.size
        ? userLoans.filter((loan) => requestedLoanIds.has(loan.id))
        : userLoans;
    const savingsTimeline = selectedResult
        ? demoOffer
            ? generateConsolidationSavingsTimeline(
                consolidationDebts.map((loan) => ({
                    monthlyPayment: Number(loan.monthly_emi),
                    remainingMonths: Number(loan.tenure_months),
                })),
                selectedResult.newEmi,
                selectedResult.processingFee,
                selectedResult.newTenureMonths,
            )
            : generateSavingsTimeline(
                selectedResult.monthlySavings,
                selectedResult.processingFee,
                selectedResult.newTenureMonths,
            )
        : [];

    const scrollToSavingsWhenReady = () => {
        const y = savingsSectionY.current;
        if (params.section !== 'savings' || loading || savingsUnavailable
            || !selectedResult || selectedResult.monthlySavings <= 0 || savingsTimeline.length < 2
            || scrolledToSavings.current || y === null || !scrollRef.current
            || scrollLayout.current.viewportHeight <= 0 || scrollLayout.current.contentHeight <= y) return;
        scrollRef.current.scrollTo({ y: Math.max(0, y - 12), animated: false });
        scrolledToSavings.current = true;
    };

    const handleApply = () => {
        const result = selectedResult;
        const loan = selectedLoan;
        if (!result || !loan || !product || !user) {
            return;
        }

        router.push({
            pathname: '/apply-offer' as any,
            params: {
                productId: product.id,
                productName: product.name,
                bankName: product.bank?.name || '',
                loanId: loan.id,
                monthlySavings: String(result.monthlySavings),
                totalSavings: String(result.netSavings),
                newRate: String(result.newRate),
                newEmi: String(result.newEmi),
                loanRemainingAmount: String(loan.remaining_amount),
                loanMonthlyEmi: String(loan.monthly_emi),
                processingFee: String(result.processingFee),
                maxTenureMonths: String(product.max_tenure_months || 48),
                defaultTenure: String(result.newTenureMonths),
                demoOfferKey: params.demoOfferKey,
                loanIds: params.loanIds,
            },
        });
    };

    if (loading) {
        return (
            <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.bg, justifyContent: 'center', alignItems: 'center' }}>
                <ActivityIndicator size="large" color={Colors.brand.emerald} />

            </SafeAreaView>
        );
    }

    if (savingsUnavailable) {
        return (
            <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.bg, justifyContent: 'center', alignItems: 'center', padding: 32 }}>
                <Text style={{ fontSize: 20, fontWeight: '700', color: theme.colors.textPrimary, textAlign: 'center' }}>
                    {t('debtSummary.savingsUnavailable')}
                </Text>
                <Text style={{ fontSize: 15, lineHeight: 22, color: theme.colors.textSecondary, textAlign: 'center', marginTop: 12 }}>
                    {t('debtSummary.savingsChanged')}
                </Text>
                <TouchableOpacity accessibilityRole="button" onPress={() => router.back()} style={{ minHeight: 48, padding: 14, marginTop: 16 }}>
                    <Text style={{ fontSize: 16, fontWeight: '600', color: theme.isDark ? Colors.brand.emerald : '#006B52', textAlign: isRtl ? 'right' : 'left' }}>{t('common.back')}</Text>
                </TouchableOpacity>
            </SafeAreaView>
        );
    }

    if (!product) {
        return (
            <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.bg, justifyContent: 'center', alignItems: 'center', padding: 40 }}>
                <Ionicons name="alert-circle-outline" size={48} color={theme.colors.textTertiary} />
                <Text style={{ fontSize: 17, fontWeight: '600', color: theme.colors.textPrimary, marginTop: 16 }}>
                    Offer Not Found
                </Text>
                <TouchableOpacity onPress={() => router.back()} style={{ marginTop: 20 }}>
                    <Text style={{ fontSize: 15, color: Colors.brand.emerald, fontWeight: '600' }}>Go Back</Text>
                </TouchableOpacity>
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.bg }}>
            {/* Header */}
            <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 12 }}>
                <TouchableOpacity onPress={() => router.back()} style={{ marginRight: 12, padding: 4 }}>
                    <Ionicons name="chevron-back" size={24} color={theme.colors.textPrimary} />
                </TouchableOpacity>
                <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 18, fontWeight: '700', color: theme.colors.textPrimary }}>
                        {product.name}
                    </Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 2 }}>
                        <Text style={{ fontSize: 13, color: theme.colors.textSecondary, marginRight: 8 }}>
                            {demoOffer ? 'Consolidate 3 debts into one monthly instalment' : product.bank?.name}
                        </Text>

                    </View>
                </View>
            </View>

            <ScrollView
                ref={scrollRef}
                onLayout={(event) => {
                    scrollLayout.current.viewportHeight = event.nativeEvent.layout.height;
                    scrollToSavingsWhenReady();
                }}
                onContentSizeChange={(_width, height) => {
                    scrollLayout.current.contentHeight = height;
                    scrollToSavingsWhenReady();
                }}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingBottom: 120 }}
            >
                <Animated.View style={{ opacity: fadeAnim }}>
                    {/* Rate Header Card */}
                    {!demoOffer && <View style={{ paddingHorizontal: 20, marginBottom: 20 }}>
                        <LinearGradient
                            colors={product.bank?.is_islamic
                                ? [Colors.brand.teal, '#0D9488']
                                : theme.gradients.premium
                            }
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 1 }}
                            style={{
                                borderRadius: BorderRadius.lg,
                                padding: 24,
                            }}
                        >
                            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                    <Text style={{ fontSize: 13, fontWeight: '600', color: product.bank?.is_islamic ? '#011819' : 'rgba(255,255,255,0.8)', textTransform: 'uppercase', letterSpacing: 0.5 }}>
                                        Starting Profit Rate
                                    </Text>
                                    <TouchableOpacity onPress={() => profitRateSheetRef.current?.present()} style={{ marginLeft: 6 }}>
                                        <Ionicons name="information-circle-outline" size={16} color={product.bank?.is_islamic ? '#011819' : 'rgba(255,255,255,0.8)'} />
                                    </TouchableOpacity>
                                </View>
                                {product.bank?.is_islamic && (
                                    <View style={{ backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12 }}>
                                        <Text style={{ fontSize: 10, fontWeight: '700', color: product.bank?.is_islamic ? '#011819' : '#fff', textTransform: 'uppercase' }}>Islamic Finance</Text>
                                    </View>
                                )}
                            </View>
                            <View style={{ flexDirection: 'row', alignItems: 'baseline', marginTop: 8 }}>
                                <Text style={{ fontSize: 42, fontWeight: '800', color: product.bank?.is_islamic ? '#011819' : '#fff', letterSpacing: -1 }}>
                                    {product.interest_rate_min}%
                                </Text>
                                <Text style={{ fontSize: 16, fontWeight: '500', color: product.bank?.is_islamic ? '#011819' : 'rgba(255,255,255,0.8)', marginLeft: 4 }}>
                                    Profit Rate
                                </Text>
                            </View>
                            {product.interest_rate_max && product.interest_rate_max !== product.interest_rate_min && (
                                <Text style={{ fontSize: 13, color: product.bank?.is_islamic ? '#011819' : 'rgba(255,255,255,0.7)', marginTop: 4 }}>
                                    Up to {product.interest_rate_max}% Profit Rate
                                </Text>
                            )}
                        </LinearGradient>
                    </View>}

                    {/* Product Details */}
                    {!demoOffer && <View style={{ paddingHorizontal: 20, marginBottom: 20 }}>
                        <View style={{
                            backgroundColor: theme.colors.card,
                            borderRadius: BorderRadius.lg,
                            padding: 20,
                            borderWidth: 1,
                            borderColor: theme.colors.border,
                        }}>
                            <Text style={{ fontSize: 13, fontWeight: '600', color: theme.colors.textTertiary, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 16 }}>
                                Product Details
                            </Text>

                            <DetailRow label="Financing Type" value={product.product_type?.replace(/_/g, ' ').replace(/^\w/, (c: string) => c.toUpperCase())} theme={theme} icon="document-text-outline" />
                            {product.min_amount && (
                                <DetailRow label="Min Amount" value={formatAED(product.min_amount)} theme={theme} icon="remove-circle-outline" />
                            )}
                            {product.max_amount && (
                                <DetailRow label="Max Amount" value={formatAED(product.max_amount)} theme={theme} icon="add-circle-outline" />
                            )}
                            {product.max_tenure_months && (
                                <DetailRow label="Max Tenure" value={`${product.max_tenure_months} months`} theme={theme} icon="calendar-outline" />
                            )}
                            {product.processing_fee_pct != null && (
                                <DetailRow label="Processing Fee" value={`${product.processing_fee_pct}%`} theme={theme} icon="receipt-outline" onInfoPress={() => feeSheetRef.current?.present()} />
                            )}
                            {product.early_settlement_fee_pct != null && (
                                <DetailRow label="Early Settlement" value={`${product.early_settlement_fee_pct}%`} theme={theme} icon="flash-outline" onInfoPress={() => feeSheetRef.current?.present()} />
                            )}
                            {product.bank?.min_salary && (
                                <DetailRow label="Min Salary" value={formatAED(product.bank.min_salary)} theme={theme} icon="wallet-outline" isLast />
                            )}
                        </View>
                    </View>}

                    {/* Features */}
                    {!demoOffer && product.features && Array.isArray(product.features) && product.features.length > 0 && (
                        <View style={{ paddingHorizontal: 20, marginBottom: 20 }}>
                            <View style={{
                                backgroundColor: theme.colors.card,
                                borderRadius: BorderRadius.lg,
                                padding: 20,
                                borderWidth: 1,
                                borderColor: theme.colors.border,
                            }}>
                                <Text style={{ fontSize: 13, fontWeight: '600', color: theme.colors.textTertiary, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 12 }}>
                                    Features
                                </Text>
                                {product.features.map((feature: string, i: number) => (
                                    <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8 }}>
                                        <Ionicons name="checkmark-circle" size={18} color={Colors.brand.emerald} />
                                        <Text style={{ fontSize: 14, color: theme.colors.textPrimary, flex: 1 }}>
                                            {feature}
                                        </Text>
                                    </View>
                                ))}
                            </View>
                        </View>
                    )}

                    {/* ── Savings Comparison Section ── */}
                    {refinanceResults.length > 0 && (
                        <>
                            {/* Loan Selector (if multiple loans) */}
                            {userLoans.length > 1 && !demoOffer && (
                                <View style={{ paddingHorizontal: 20, marginBottom: 12 }}>
                                    <Text style={{ fontSize: 13, fontWeight: '600', color: theme.colors.textTertiary, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 10 }}>
                                        Compare Against Saved Debt
                                    </Text>
                                    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -4 }}>
                                        {userLoans.filter(l => refinanceResults.some(r => r.productId === l.id)).map((loan) => {
                                            const isSelected = selectedLoanId === loan.id;
                                            return (
                                                <TouchableOpacity
                                                    key={loan.id}
                                                    onPress={() => setSelectedLoanId(loan.id)}
                                                    style={{
                                                        paddingHorizontal: 14,
                                                        paddingVertical: 8,
                                                        borderRadius: 20,
                                                        backgroundColor: isSelected ? Colors.brand.emerald : theme.colors.card,
                                                        borderWidth: isSelected ? 0 : 1,
                                                        borderColor: theme.colors.border,
                                                        marginHorizontal: 4,
                                                    }}
                                                >
                                                    <Text style={{
                                                        fontSize: 13,
                                                        fontWeight: '600',
                                                        color: isSelected ? '#011819' : theme.colors.textSecondary,
                                                    }}>
                                                        {loan.bank_name || 'Saved debt'} • {formatAED(loan.remaining_amount)}
                                                    </Text>
                                                </TouchableOpacity>
                                            );
                                        })}
                                    </ScrollView>
                                </View>
                            )}

                            {/* Savings Summary */}
                            {selectedResult && (
                                <View style={{ paddingHorizontal: 20, marginBottom: 20 }}>
                                    <View style={{
                                        backgroundColor: theme.colors.card,
                                        borderRadius: BorderRadius.lg,
                                        overflow: 'hidden',
                                        borderWidth: 1,
                                        borderColor: Colors.brand.emerald + '40',
                                    }}>
                                        <LinearGradient
                                            colors={['rgba(16,185,129,0.12)', 'rgba(16,185,129,0.04)']}
                                            style={{ padding: 20 }}
                                        >
                                            <Text style={{ fontSize: 13, fontWeight: '600', color: Colors.brand.emerald, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 16 }}>
                                                💰 Your Potential Savings
                                            </Text>

                                            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 16 }}>
                                                <View style={{ flex: 1 }}>
                                                    <Text style={{ fontSize: 11, color: theme.colors.textTertiary, marginBottom: 4 }}>Monthly Savings</Text>
                                                    <Text style={{ fontSize: 24, fontWeight: '700', color: Colors.brand.emerald }}>
                                                        {formatAED(selectedResult.monthlySavings)}
                                                    </Text>
                                                </View>
                                                <View style={{ flex: 1, alignItems: 'flex-end' }}>
                                                    <Text style={{ fontSize: 11, color: theme.colors.textTertiary, marginBottom: 4 }}>Total Net Savings</Text>
                                                    <Text style={{ fontSize: 24, fontWeight: '700', color: Colors.brand.emerald }}>
                                                        {formatAED(selectedResult.netSavings)}
                                                    </Text>
                                                </View>
                                            </View>

                                            <View style={{ flexDirection: 'row', gap: 12 }}>
                                                <SavingsPill
                                                    label={
                                                        <TermTooltip
                                                            term="New Monthly EMI"
                                                            short="New EMI"
                                                            definition="Equated Monthly Instalment - your new fixed monthly repayment if you refinance with this product."
                                                            labelStyle={{ fontSize: 10, color: theme.colors.textTertiary }}
                                                        />
                                                    }
                                                    value={formatAED(selectedResult.newEmi)}
                                                    theme={theme}
                                                />
                                                <SavingsPill
                                                    label={
                                                        <TermTooltip
                                                            term="New Profit Rate"
                                                            definition="The annual profit rate you would pay under the new Islamic finance product, lower than your current rate."
                                                            labelStyle={{ fontSize: 10, color: theme.colors.textTertiary }}
                                                        />
                                                    }
                                                    value={`${selectedResult.newRate}%`}
                                                    theme={theme}
                                                />
                                                {selectedResult.breakEvenMonths > 0 && (
                                                    <SavingsPill label="Break-Even" value={`${selectedResult.breakEvenMonths}mo`} theme={theme} />
                                                )}
                                            </View>

                                            {selectedResult.processingFee > 0 && (
                                                <Text style={{ fontSize: 12, color: theme.colors.textTertiary, marginTop: 12 }}>
                                                    * Processing fee of {formatAED(selectedResult.processingFee)} already deducted from net savings
                                                </Text>
                                            )}
                                        </LinearGradient>
                                    </View>
                                </View>
                            )}

                            {demoOffer && (
                                <View style={{ paddingHorizontal: 20, marginBottom: 20 }}>
                                    <View style={{
                                        backgroundColor: theme.colors.card,
                                        borderRadius: BorderRadius.lg,
                                        padding: 20,
                                        borderWidth: 1,
                                        borderColor: Colors.brand.emerald + '40',
                                    }}>
                                        <Text style={{ fontSize: 13, fontWeight: '700', color: Colors.brand.emerald, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 12 }}>
                                            Why this is your best match
                                        </Text>
                                        {demoOffer.reasons.map((reason) => (
                                            <View key={reason} style={{ flexDirection: 'row', gap: 9, marginBottom: 9 }}>
                                                <Ionicons name="checkmark-circle" size={17} color={Colors.brand.emerald} />
                                                <Text style={{ flex: 1, fontSize: 13, lineHeight: 19, color: theme.colors.textSecondary }}>
                                                    {reason}
                                                </Text>
                                            </View>
                                        ))}
                                        <Text style={{ fontSize: 12, lineHeight: 18, color: theme.colors.textTertiary, marginTop: 4 }}>
                                            Indicative match · Subject to final lender approval
                                        </Text>
                                    </View>
                                </View>
                            )}

                            {/* Savings Chart */}
                            {savingsTimeline.length >= 2 && (
                                <View
                                    onLayout={(event) => {
                                        savingsSectionY.current = event.nativeEvent.layout.y;
                                        scrollToSavingsWhenReady();
                                    }}
                                    style={{ paddingHorizontal: 20, marginBottom: 20 }}
                                >
                                    <SavingsChart
                                        data={savingsTimeline}
                                        processingFee={selectedResult?.processingFee || 0}
                                        breakEvenMonth={selectedResult
                                            ? calculateBreakEvenPoint(selectedResult.monthlySavings, selectedResult.processingFee)
                                            : null}
                                    />
                                </View>
                            )}

                            {/* Before vs After comparison */}
                            {selectedResult && selectedLoan && (
                                <View style={{ paddingHorizontal: 20, marginBottom: 20 }}>
                                    <View style={{
                                        backgroundColor: theme.colors.card,
                                        borderRadius: BorderRadius.lg,
                                        padding: 20,
                                        borderWidth: 1,
                                        borderColor: theme.colors.border,
                                    }}>
                                        <Text style={{ fontSize: 13, fontWeight: '600', color: theme.colors.textTertiary, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 16 }}>
                                            Current vs New
                                        </Text>

                                        {!demoOffer && <CompareRow
                                            label="Interest / Profit Rate"
                                            current={`${selectedLoan.interest_rate}%`}
                                            newVal={`${selectedResult.newRate}%`}
                                            theme={theme}
                                            improved
                                        />}
                                        <CompareRow
                                            label={demoOffer ? 'Combined monthly payment' : 'Monthly instalment'}
                                            current={formatAED(selectedLoan.monthly_emi)}
                                            newVal={formatAED(selectedResult.newEmi)}
                                            theme={theme}
                                            improved
                                        />
                                        {demoOffer && <CompareRow label="Monthly payments" current="3" newVal="1" theme={theme} improved />}
                                        <CompareRow
                                            label={demoOffer ? 'Repayment schedule' : 'Remaining term'}
                                            current={demoOffer ? 'Mixed terms' : `${estimateRemainingMonths(selectedLoan.remaining_amount, selectedLoan.monthly_emi, selectedLoan.interest_rate)}mo`}
                                            newVal={`${selectedResult.newTenureMonths}mo`}
                                            theme={theme}
                                            isLast
                                        />
                                    </View>
                                </View>
                            )}
                        </>
                    )}

                    {/* No loans message */}
                    {userLoans.length === 0 && (
                        <View style={{ paddingHorizontal: 20, marginBottom: 20 }}>
                            <View style={{
                                backgroundColor: theme.colors.card,
                                borderRadius: BorderRadius.lg,
                                padding: 24,
                                alignItems: 'center',
                                borderWidth: 1,
                                borderColor: theme.colors.border,
                            }}>
                                <Ionicons name="calculator-outline" size={40} color={theme.colors.textTertiary} />
                                <Text style={{ fontSize: 16, fontWeight: '600', color: theme.colors.textPrimary, marginTop: 12 }}>
                                    Add a saved debt to see savings
                                </Text>
                                <Text style={{ fontSize: 13, color: theme.colors.textSecondary, textAlign: 'center', marginTop: 4 }}>
                                    Track your current debt to see how much you could save by switching to this offer.
                                </Text>
                                <TouchableOpacity
                                    onPress={() => router.push('/add-loan')}
                                    style={{ marginTop: 16 }}
                                >
                                    <View style={[{
                                            paddingHorizontal: 24,
                                            paddingVertical: 12,
                                            borderRadius: BorderRadius.md,
                                        }, primaryActionStyle]}>
                                        <Text style={{ fontSize: 14, fontWeight: '600', color: primaryActionColors.foreground }}>
                                            Add Your Debt
                                        </Text>
                                    </View>
                                </TouchableOpacity>
                            </View>
                        </View>
                    )}

                    {/* No refinance possible */}
                    {userLoans.length > 0 && refinanceResults.length === 0 && (
                        <View style={{ paddingHorizontal: 20, marginBottom: 20 }}>
                            <View style={{
                                backgroundColor: theme.colors.card,
                                borderRadius: BorderRadius.lg,
                                padding: 24,
                                alignItems: 'center',
                                borderWidth: 1,
                                borderColor: theme.colors.border,
                            }}>
                                <Ionicons name="information-circle-outline" size={40} color={theme.colors.textTertiary} />
                                <Text style={{ fontSize: 16, fontWeight: '600', color: theme.colors.textPrimary, marginTop: 12 }}>
                                    No savings available
                                </Text>
                                <Text style={{ fontSize: 13, color: theme.colors.textSecondary, textAlign: 'center', marginTop: 4 }}>
                                    This finance product does not match your saved debts or does not create meaningful savings right now.
                                </Text>
                            </View>
                        </View>
                    )}
                </Animated.View>
            </ScrollView>

            {/* Apply Button (Fixed Bottom) */}
            <View style={{
                position: 'absolute',
                bottom: 0,
                left: 0,
                right: 0,
            }}>
                <BlurView
                    tint={theme.isDark ? "dark" : "light"}
                    intensity={80}
                    style={{
                        paddingHorizontal: 20,
                        paddingBottom: 34,
                        paddingTop: 12,
                        backgroundColor: theme.isDark ? 'rgba(26, 29, 33, 0.7)' : 'rgba(255, 255, 255, 0.7)',
                        borderTopWidth: 1,
                        borderTopColor: theme.colors.border,
                    }}
                >
                    {!canApply && (
                        <Text style={{ color: theme.colors.textSecondary, fontSize: 12, textAlign: 'center', marginBottom: 10, lineHeight: 17 }}>
                            {eligibilityMessage}
                        </Text>
                    )}
                    <TouchableOpacity onPress={handleApply} activeOpacity={0.8} disabled={submitting || !canApply}>
                        <View style={[{
                                borderRadius: BorderRadius.md,
                                height: 56,
                                alignItems: 'center',
                                justifyContent: 'center',
                                flexDirection: 'row',
                                gap: 8,
                            }, primaryActionStyle, (submitting || !canApply) && { backgroundColor: '#334155', borderColor: '#64748B' }]}>
                            {submitting ? (
                                <ActivityIndicator color={!canApply || submitting ? '#fff' : primaryActionColors.foreground} size="small" />
                            ) : (
                                <>
                                    <Ionicons name="checkmark-circle" size={20} color={!canApply || submitting ? '#fff' : primaryActionColors.foreground} />
                                    <Text style={{ fontSize: 17, fontWeight: '700', color: !canApply || submitting ? '#fff' : primaryActionColors.foreground }}>
                                        {canApply ? 'Apply for Finance' : 'Not Eligible Yet'}
                                    </Text>
                                </>
                            )}
                        </View>
                    </TouchableOpacity>
                </BlurView>
            </View>

            {/* Bottom Sheets */}
            <InfoBottomSheet
                bottomSheetRef={profitRateSheetRef}
                title="What is a Profit Rate?"
                description="Unlike conventional interest, a Profit Rate is a fixed, pre-agreed markup based on an underlying asset transaction."
                insightTitle="Islamic Finance Framework"
                insightText="Under the Murabaha or Wakalah structure, financing is provided through the sale and purchase of tangible assets. The profit is fixed upfront and cannot jump unexpectedly."
                footerText="This ensures full transparency and compliance with ethical Sharia principles."
            />
            <InfoBottomSheet
                bottomSheetRef={feeSheetRef}
                title="Understanding Fees"
                description="Banks charge administrative fees to cover the actual cost of processing your application and structuring the Sharia-compliant contracts."
                insightTitle="Ethical Fee Structure"
                insightText="Processing and settlement fees are permissible as long as they represent the actual operational cost of the service provided by the institution, rather than a hidden cost of borrowing."
            />
        </SafeAreaView>
    );
}

// ─── Helper Components ─────────────────────────────────────────────────────

function DetailRow({ label, value, theme, icon, isLast = false, onInfoPress }: {
    label: string;
    value: string;
    theme: any;
    icon: string;
    isLast?: boolean;
    onInfoPress?: () => void;
}) {
    return (
        <View style={{
            flexDirection: 'row',
            alignItems: 'center',
            paddingVertical: 10,
            borderBottomWidth: isLast ? 0 : 1,
            borderBottomColor: theme.colors.border,
        }}>
            <Ionicons name={icon as any} size={18} color={theme.colors.textTertiary} style={{ marginRight: 12 }} />
            <Text style={{ fontSize: 14, color: theme.colors.textSecondary, flex: 1 }}>
                {label}
            </Text>
            {onInfoPress && (
                <TouchableOpacity onPress={onInfoPress} style={{ marginRight: 8, padding: 2 }}>
                    <Ionicons name="information-circle-outline" size={16} color={theme.colors.textTertiary} />
                </TouchableOpacity>
            )}
            <Text style={{ fontSize: 14, fontWeight: '600', color: theme.colors.textPrimary }}>
                {value}
            </Text>
        </View>
    );
}

function SavingsPill({ label, value, theme }: { label: React.ReactNode; value: string; theme: any }) {
    return (
        <View style={{
            flex: 1,
            backgroundColor: 'rgba(16,185,129,0.08)',
            borderRadius: BorderRadius.md,
            paddingVertical: 10,
            paddingHorizontal: 12,
            alignItems: 'center',
        }}>
            <View style={{ marginBottom: 2 }}>
                {typeof label === 'string' ? (
                    <Text style={{ fontSize: 10, color: theme.colors.textTertiary }}>{label}</Text>
                ) : label}
            </View>
            <Text style={{ fontSize: 14, fontWeight: '700', color: Colors.brand.emerald }}>{value}</Text>
        </View>
    );
}

function CompareRow({ label, current, newVal, theme, improved = false, isLast = false }: {
    label: React.ReactNode;
    current: string;
    newVal: string;
    theme: any;
    improved?: boolean;
    isLast?: boolean;
}) {
    return (
        <View style={{
            flexDirection: 'row',
            alignItems: 'center',
            paddingVertical: 10,
            borderBottomWidth: isLast ? 0 : 1,
            borderBottomColor: theme.colors.border,
        }}>
            {typeof label === 'string' ? (
                <Text style={{ flex: 1, fontSize: 13, color: theme.colors.textTertiary }}>{label}</Text>
            ) : (
                <View style={{ flex: 1 }}>{label}</View>
            )}
            <Text style={{
                fontSize: 14,
                color: theme.colors.textSecondary,
                textDecorationLine: improved ? 'line-through' : 'none',
                marginRight: 12,
            }}>
                {current}
            </Text>
            <Text style={{ fontSize: 14, fontWeight: '700', color: improved ? Colors.brand.emerald : theme.colors.textPrimary }}>
                {newVal}
            </Text>
        </View>
    );
}
