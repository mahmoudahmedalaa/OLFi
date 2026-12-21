import React, { useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { primaryActionColors, primaryActionStyle } from '@/lib/ui-status-colors';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { useLanguage } from '@/lib/language-context';
import { formatMoneyAED as formatAED } from '@/lib/presentation';
import InfoBottomSheet from '@/components/ui/InfoBottomSheet';
import { Colors, BorderRadius } from '@/lib/constants';
import { useTheme } from '@/lib/theme-context';
import { useAuth } from '@/lib/auth-context';
import { trackOfferViewed } from '@/lib/analytics';
import SavingsChart from '@/components/SavingsChart';
import { QuoteSummary } from '@/components/apply-offer/QuoteSummary';
import { useSelectedQuote } from '@/components/apply-offer/useSelectedQuote';

export default function OfferDetailsScreen() {
    const { theme } = useTheme();
    const { user } = useAuth();
    const { loading, selection, productId, loanIds, expected } = useSelectedQuote(user?.id);
    const product = selection?.product;
    const quote = selection?.quote;
    const unconfirmed = selection?.loans.filter(loan => loan.remaining_as_of !== quote?.valuationDate) ?? [];
    const canApply = Boolean(user && quote && !unconfirmed.length);
    const submitting = false;
    useEffect(() => {
        if (product) trackOfferViewed(product.id, product.bank.name);
    }, [product]);
    const handleApply = () => {
        if (canApply) router.push({ pathname: '/apply-offer', params: { productId, loanIds, quoteKey: expected } });
    };
    const params = useLocalSearchParams<{ section?: string }>();
    const { t, isRtl } = useLanguage();
    const profitRateSheetRef = React.useRef<any>(null);
    const feeSheetRef = React.useRef<any>(null);
    const scrollRef = React.useRef<ScrollView>(null);
    const savingsSectionY = React.useRef<number | null>(null);
    const scrollLayout = React.useRef({ contentHeight: 0, viewportHeight: 0 });
    const scrolledToSavings = React.useRef(false);

    useEffect(() => {
        scrolledToSavings.current = false;
        savingsSectionY.current = null;
    }, [productId, loanIds, params.section]);

    const scrollToSavingsWhenReady = () => {
        const y = savingsSectionY.current;
        if (params.section !== 'savings' || loading
            || !quote
            || scrolledToSavings.current || y === null || !scrollRef.current
            || scrollLayout.current.viewportHeight <= 0 || scrollLayout.current.contentHeight <= y) return;
        scrollRef.current.scrollTo({ y: Math.max(0, y - 12), animated: false });
        scrolledToSavings.current = true;
    };
    if (loading) {
        return (
            <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.bg, justifyContent: 'center', alignItems: 'center' }}>
                <ActivityIndicator size="large" color={Colors.brand.emerald} />

            </SafeAreaView>
        );
    }

    if (!product || !selection || (params.section === 'savings' && !quote)) {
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

    return (
        <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.bg }}>
            {/* Header */}
            <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 12 }}>
                <TouchableOpacity accessibilityRole="button" accessibilityLabel={t('common.back')} onPress={() => router.back()} style={{ marginRight: 12, padding: 4 }}>
                    <Ionicons name="chevron-back" size={24} color={theme.colors.textPrimary} />
                </TouchableOpacity>
                <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 18, fontWeight: '700', color: theme.colors.textPrimary }}>
                        {product.name}
                    </Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 2 }}>
                        <Text style={{ fontSize: 13, color: theme.colors.textSecondary, marginRight: 8 }}>
                            {product.bank?.name}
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
                <View>
                    {/* Rate Header Card */}
                    <View style={{ paddingHorizontal: 20, marginBottom: 20 }}>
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
                                        Starting Annual Rate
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
                                    {product.interest_rate_min == null ? "Unavailable" : product.interest_rate_min + "%"}
                                </Text>
                                <Text style={{ fontSize: 16, fontWeight: '500', color: product.bank?.is_islamic ? '#011819' : 'rgba(255,255,255,0.8)', marginLeft: 4 }}>
                                    Annual Rate
                                </Text>
                            </View>
                            {product.interest_rate_max != null && product.interest_rate_max !== product.interest_rate_min && (
                                <Text style={{ fontSize: 13, color: product.bank?.is_islamic ? '#011819' : 'rgba(255,255,255,0.7)', marginTop: 4 }}>
                                    Up to {product.interest_rate_max}% Annual Rate
                                </Text>
                            )}
                        </LinearGradient>
                    </View>

                    {/* Product Details */}
                    <View style={{ paddingHorizontal: 20, marginBottom: 20 }}>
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
                            {product.min_amount != null && (
                                <DetailRow label="Min Amount" value={formatAED(product.min_amount)} theme={theme} icon="remove-circle-outline" />
                            )}
                            {product.max_amount != null && (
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
                            {product.bank?.min_salary != null && (
                                <DetailRow label="Min Salary" value={formatAED(product.bank.min_salary)} theme={theme} icon="wallet-outline" isLast />
                            )}
                        </View>
                    </View>

                    {/* Features */}
                    {product.features && Array.isArray(product.features) && product.features.length > 0 && (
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


                    {quote && <View style={{ paddingHorizontal: 20, gap: 8 }} onLayout={event => {
                        savingsSectionY.current = event.nativeEvent.layout.y;
                        scrollToSavingsWhenReady();
                    }}>
                        <Text style={{ color: theme.colors.textPrimary, fontWeight: '600' }}>Indicative match · Subject to final lender approval</Text>
                        {selection.loans.map(loan => <Text key={loan.id} style={{ color: theme.colors.textSecondary }}>{loan.bank_name} · {loan.loan_type.replace(/_/g, ' ')}</Text>)}
                        {unconfirmed.map(loan => (
                            <TouchableOpacity key={loan.id} accessibilityRole="button"
                                onPress={() => router.push({ pathname: '/edit-loan', params: { loanId: loan.id } })}>
                                <Text style={{ color: theme.colors.textPrimary, textDecorationLine: 'underline' }}>
                                    Edit {loan.bank_name} to confirm remaining payments today. Save and refresh offers before applying.
                                </Text>
                            </TouchableOpacity>
                        ))}
                        <QuoteSummary quote={quote} />
                        <SavingsChart data={quote.timeline} processingFee={quote.timeline[0].newPayment} breakEvenMonth={quote.breakEvenMonth} />
                    </View>}
                    {/* No loans message */}
                    {!quote && (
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
                                    Compare with your debts
                                </Text>
                                <Text style={{ fontSize: 13, color: theme.colors.textSecondary, textAlign: 'center', marginTop: 4 }}>
                                    Choose the debts you want to compare in Offers.
                                </Text>
                                <TouchableOpacity accessibilityRole="button" onPress={() => router.replace('/(tabs)/offers')} style={{ padding: 14 }}>
                                    <Text style={{ color: theme.colors.textPrimary }}>{t('dashboard.compare')}</Text>
                                </TouchableOpacity>
                                <Text style={{ color: theme.colors.textSecondary }}>Or add another debt.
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
                </View>
            </ScrollView>

            {/* Apply Button (Fixed Bottom) */}
            {canApply && <View style={{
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
            </View>}

            {/* Bottom Sheets */}
            <InfoBottomSheet
                bottomSheetRef={profitRateSheetRef}
                title="What is a Annual Rate?"
                description="This estimate assumes a fixed annual rate on the outstanding balance."
                insightTitle="Rate range"
                insightText="For a range, we use its midpoint. Your lender may offer different terms."
            />
            <InfoBottomSheet
                bottomSheetRef={feeSheetRef}
                title="Understanding Fees"
                description="The processing fee is paid upfront in this estimate."
                insightTitle="Early settlement"
                insightText="The product’s early settlement rate applies if you later repay it early. Ask existing lenders for their payoff charges."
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
