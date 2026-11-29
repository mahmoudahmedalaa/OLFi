import React from 'react';
import { View, Text, TouchableOpacity, useWindowDimensions, type TextStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { BorderRadius , Colors } from '@/lib/constants';
import { Theme } from '@/lib/theme-context';
import { useLanguage } from '@/lib/language-context';
import Skeleton from '@/components/ui/Skeleton';

interface Props {
    theme: Theme;
    loading: boolean;
    totalDebt: number;
    totalEmi: number;
    potentialMonthlySavings: number;
    demoCustomer?: boolean;
    activeLiabilities?: number;
    onViewSavings?: () => void;
}

export function DebtSummaryCard({
    theme,
    loading,
    totalDebt,
    totalEmi,
    potentialMonthlySavings,
    activeLiabilities = 0,
    onViewSavings,
}: Props) {
    const { t, isRtl } = useLanguage();
    const { width, fontScale } = useWindowDimensions();
    const stackAmounts = width < 370 || fontScale > 1.2;
    const textAlign = isRtl ? 'right' : 'left';
    const savingsLinkColor = theme.isDark ? Colors.brand.emerald : '#006B52';
    const hasSavingsLink = Boolean(onViewSavings && potentialMonthlySavings > 0);
    const numberStyle: TextStyle = { fontSize: 18, fontWeight: '600', fontVariant: ['tabular-nums'] };
    const formatAmount = (amount: number) => amount.toLocaleString(undefined, { maximumFractionDigits: 0 });

    return (
        <LinearGradient
            colors={theme.gradients.card}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{
                borderRadius: BorderRadius.xl,
                padding: 20,
                paddingBottom: !loading && activeLiabilities > 0 && hasSavingsLink ? 6 : 20,
                borderWidth: 1,
                borderColor: theme.colors.border,
            }}
        >
            {loading ? (
                <View style={{ gap: 8 }}>
                    <Skeleton width={120} height={14} />
                    <Skeleton width={200} height={40} style={{ marginVertical: 4 }} />
                    <Skeleton width={150} height={14} />
                </View>
            ) : (
                <>
                    <Text
                        style={{
                            fontSize: 13,
                            fontWeight: '500',
                            color: theme.colors.textSecondary,
                            textAlign,
                        }}
                    >
                        {t('debtSummary.totalOutstanding')}
                    </Text>
                    <Text
                        style={{
                            fontSize: totalDebt > 0 ? 34 : 22,
                            fontWeight: '700',
                            color: theme.colors.textPrimary,
                            marginTop: 8,
                            letterSpacing: -0.5,
                            textAlign,
                            fontVariant: ['tabular-nums'],
                        }}
                    >
                        {totalDebt > 0 ? `${t('common.aed')} ${formatAmount(totalDebt)}` : t('debtSummary.noDebtsYet')}
                    </Text>
                    {totalDebt > 0 && (
                        <View style={{
                            flexDirection: stackAmounts ? 'column' : isRtl ? 'row-reverse' : 'row',
                            marginTop: 20,
                            gap: 16,
                        }}>
                            <View style={{ flex: stackAmounts ? undefined : 1, minWidth: 0 }}>
                                <Text style={{ fontSize: 12, lineHeight: 17, minHeight: stackAmounts ? undefined : 34, color: theme.colors.textSecondary, marginBottom: 6, textAlign }}>
                                    {t('debtSummary.monthlyEmi')}
                                </Text>
                                <Text style={{ ...numberStyle, color: theme.colors.textPrimary, textAlign }}>
                                    {t('common.aed')} {formatAmount(totalEmi)}
                                </Text>
                            </View>
                            {!stackAmounts && <View style={{ width: 1, backgroundColor: theme.colors.border }} />}
                            <View style={{ flex: stackAmounts ? undefined : 1, minWidth: 0 }}>
                                <Text style={{ fontSize: 12, lineHeight: 17, minHeight: stackAmounts ? undefined : 34, color: theme.colors.textSecondary, marginBottom: 6, textAlign }}>
                                    {t('debtSummary.potentialSavings')}
                                </Text>
                                <Text style={{ ...numberStyle, color: Colors.brand.emerald, textAlign }}>
                                    {t('common.aed')} {formatAmount(potentialMonthlySavings)}
                                    <Text style={{ fontSize: 12 }}>{t('debtSummary.perMonth')}</Text>
                                </Text>
                            </View>
                        </View>
                    )}
                    {activeLiabilities > 0 && (
                        <View style={{ flexDirection: isRtl ? 'row-reverse' : 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: 12, rowGap: 12, marginTop: hasSavingsLink ? 0 : 16, minHeight: hasSavingsLink ? 44 : undefined }}>
                            <Text style={{ fontSize: 12, color: theme.colors.textSecondary, textAlign }}>
                                {t('debtSummary.debtsCount').replace('{count}', String(activeLiabilities))}
                            </Text>
                            {hasSavingsLink && (
                                <TouchableOpacity
                                    accessibilityRole="button"
                                    accessibilityLabel={t('debtSummary.viewSavingsBreakdown')}
                                    onPress={onViewSavings}
                                    style={{ minHeight: 44, flexDirection: isRtl ? 'row-reverse' : 'row', alignItems: 'center', gap: 5, flexShrink: 1 }}
                                >
                                    <Text style={{ fontSize: 12, fontWeight: '600', color: savingsLinkColor, textAlign, flexShrink: 1 }}>
                                        {t('debtSummary.viewSavingsBreakdown')}
                                    </Text>
                                    <Ionicons name={isRtl ? 'arrow-back' : 'arrow-forward'} size={13} color={savingsLinkColor} />
                                </TouchableOpacity>
                            )}
                        </View>
                    )}
                </>
            )}
        </LinearGradient>
    );
}
