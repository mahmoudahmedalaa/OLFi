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
    if (consolidationOffers.length === 0) return null;

    return (
        <View style={{ marginBottom: Spacing['2xl'] }}>
            <View style={{ paddingHorizontal: Spacing.xl, marginBottom: Spacing.lg }}>
                <Text style={{ fontSize: 17, fontWeight: '600', color: theme.colors.textPrimary }}>
                    {t('offers.recommended')}
                </Text>
                <Text style={{ fontSize: 13, color: theme.colors.textSecondary, marginTop: 4 }}>
                    {context || t('offers.matchedDebts')}
                </Text>
            </View>

            {consolidationOffers.map((offer, idx) => {
                const recommended = idx === 0;
                return (
                    <View key={offer.productId} style={{ paddingHorizontal: Spacing.xl, marginBottom: Spacing.lg }}>
                        <TouchableOpacity
                            activeOpacity={0.8}
                            onPress={() => router.push({
                                pathname: '/offer-details' as any,
                                params: {
                                    productId: offer.productId,
                                    isConsolidation: 'true',
                                    demoOfferKey: offer.demoOfferKey,
                                    loanIds: offer.loanIds?.join(','),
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
                                            {language === 'ar' ? t('offers.recommendedBadge') : offer.badge?.toUpperCase() || 'OLFI RECOMMENDED'}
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
                                            {offer.newRate}%
                                        </Text>
                                        <Text style={{ fontSize: 11, color: theme.colors.textTertiary }}>{t('offers.profitRate')}</Text>
                                    </View>
                                </View>

                                <View style={{
                                    flexDirection: 'row',
                                    backgroundColor: theme.colors.bg,
                                    borderRadius: BorderRadius.md,
                                    padding: 12,
                                    justifyContent: 'space-between',
                                }}>
                                    <Metric label={t('offers.monthlySaving')} value={formatAED(offer.monthlySavings)} color={Colors.brand.emerald} theme={theme} />
                                    <Metric label={t('offers.newInstalment')} value={formatAED(offer.newEmi)} align="center" theme={theme} />
                                    <Metric label={t('offers.totalSaving')} value={formatAED(offer.totalSavings)} align="flex-end" theme={theme} />
                                </View>
                            </View>
                        </TouchableOpacity>
                    </View>
                );
            })}
        </View>
    );
}

function Metric({ label, value, align = 'flex-start', color, theme }: {
    label: string;
    value: string;
    align?: 'flex-start' | 'center' | 'flex-end';
    color?: string;
    theme: ReturnType<typeof useTheme>['theme'];
}) {
    return (
        <View style={{ alignItems: align }}>
            <Text style={{ fontSize: 11, color: theme.colors.textTertiary, marginBottom: 2 }}>{label}</Text>
            <Text style={{ fontSize: 15, fontWeight: '600', color: color || theme.colors.textPrimary }}>{value}</Text>
        </View>
    );
}
