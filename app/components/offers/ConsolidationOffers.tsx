import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, BorderRadius, Spacing } from '@/lib/constants';
import { useTheme } from '@/lib/theme-context';
import { useLanguage } from '@/lib/language-context';
import { router } from 'expo-router';
import { formatAED } from '@/lib/refinance-calculator';
import type { ConsolidationOffer } from '@/hooks/useOffersData';

interface ConsolidationOffersProps {
    consolidationOffers: ConsolidationOffer[];
    context?: string;
}

export default function ConsolidationOffers({ consolidationOffers, context }: ConsolidationOffersProps) {
    const { theme } = useTheme();
    const { t, language } = useLanguage();
    if (consolidationOffers.length === 0) return (
        <Text style={{ color: theme.colors.textSecondary, padding: Spacing.xl }}>
            {language === 'ar' ? 'لا تتوفر مقارنة لهذه الديون. تحقق من المبالغ والأقساط والمدة المتبقية.' : 'No estimate available. Check the selected balances, payments and remaining terms.'}
        </Text>
    );

    return (
        <View style={{ marginBottom: Spacing['2xl'] }}>
            <View style={{ paddingHorizontal: Spacing.xl, marginBottom: Spacing.lg }}>
                <Text style={{ fontSize: 17, fontWeight: '600', color: theme.colors.textPrimary }}>
                    {language === 'ar' ? 'مقارنة العروض' : 'Compare offers'}
                </Text>
                <Text style={{ fontSize: 13, color: theme.colors.textSecondary, marginTop: 4 }}>
                    {context || t('offers.matchedDebts')}
                </Text>
            </View>

            {consolidationOffers.map((offer, idx) => {
                const recommended = idx === 0 && !offer.incomplete && offer.netSavings > 0;
                return (
                    <View key={offer.productId} style={{ paddingHorizontal: Spacing.xl, marginBottom: Spacing.lg }}>
                        <TouchableOpacity
                            activeOpacity={0.8}
                            onPress={() => router.push({
                                pathname: '/offer-details' as any,
                                params: {
                                    productId: offer.productId,
                                    isConsolidation: 'true',
                                    quoteKey: offer.quoteKey,
                                    loanIds: offer.loanIds.join(','),
                                },
                            })}
                        >
                            <View style={{
                                backgroundColor: theme.colors.card,
                                borderRadius: BorderRadius.lg,
                                padding: Spacing.xl,
                                borderWidth: 1,
                                borderColor: recommended ? Colors.brand.emerald : theme.colors.border,
                            }}>
                                {recommended && (
                                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 12 }}>
                                        <Ionicons name="star" size={14} color="#FFD700" />
                                        <Text style={{ fontSize: 11, fontWeight: '700', color: theme.colors.textPrimary, letterSpacing: 0.5 }}>
                                            {language === 'ar' ? 'أعلى وفر تقديري' : 'HIGHEST ESTIMATED NET SAVING'}
                                        </Text>
                                    </View>
                                )}

                                <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12, marginBottom: 16 }}>
                                    <View style={{ flex: 1 }}>
                                        <Text numberOfLines={1} style={{ fontSize: 17, fontWeight: '600', color: theme.colors.textPrimary }}>
                                            {offer.bankName}
                                        </Text>
                                        <Text numberOfLines={1} style={{ fontSize: 13, color: theme.colors.textSecondary, marginTop: 2 }}>
                                            {offer.productName}
                                        </Text>
                                    </View>
                                    <View style={{ alignItems: 'flex-end' }}>
                                        <Text style={{ fontSize: 24, fontWeight: '700', color: Colors.brand.emerald }}>
                                            {Number(offer.annualRate.toFixed(4))}%
                                        </Text>
                                        <Text style={{ fontSize: 11, color: theme.colors.textTertiary }}>{offer.months + (language === 'ar' ? ' شهر' : ' months')}</Text>
                                    </View>
                                </View>

                                <View style={{
                                    gap: 8, backgroundColor: theme.colors.bg, borderRadius: BorderRadius.md, padding: 12,
                                }}>
                                    <Metric label={language === 'ar' ? 'فرق الشهر الأول' : offer.monthlySavings < 0 ? 'First-month increase' : 'First-month relief'} value={formatAED(offer.monthlySavings)} theme={theme} />
                                    <Metric label={t('offers.newInstalment')} value={formatAED(offer.monthlyPayment)} theme={theme} />
                                    <Metric label={offer.netSavings < 0 ? (language === 'ar' ? 'صافي الخسارة التقديرية' : 'Estimated net loss') : language === 'ar' ? 'صافي الوفر التقديري' : 'Estimated net saving'} value={formatAED(offer.netSavings)} theme={theme} />
                                    {offer.incomplete && <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>
                                        {language === 'ar' ? 'تقدير غير مكتمل. راجع الافتراضات في التفاصيل.' : 'Incomplete estimate. Review assumptions in details.'}
                                    </Text>}
                                </View>
                            </View>
                        </TouchableOpacity>
                    </View>
                );
            })}
        </View>
    );
}

function Metric({ label, value, theme }: {
    label: string;
    value: string;
    theme: ReturnType<typeof useTheme>['theme'];
}) {
    return (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 4 }}>
            <Text style={{ fontSize: 13, color: theme.colors.textSecondary }}>{label}</Text>
            <Text style={{ fontSize: 15, fontWeight: '600', color: theme.colors.textPrimary }}>{value}</Text>
        </View>
    );
}
