import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, BorderRadius } from '@/lib/constants';
import { Theme } from '@/lib/theme-context';
import { useLanguage } from '@/lib/language-context';
import { type HealthScore } from '@/lib/refinance-calculator';
import { TermTooltip } from '@/components/ui/TermTooltip';
import { getHealthPresentationColor } from '@/lib/ui-status-colors';

interface Props {
    theme: Theme;
    healthScore: HealthScore | null;
    dtiRatio: number | null;
    totalEmi: number;
    router: any;
}

export function FinancialHealthCard({
    theme,
    healthScore,
    dtiRatio,
    totalEmi,
    router,
}: Props) {
    const { t, language } = useLanguage();
    const healthColor = healthScore ? getHealthPresentationColor(healthScore, theme.isDark) : Colors.info;

    return (
        <View
            style={{
                backgroundColor: theme.colors.card,
                borderRadius: BorderRadius.lg,
                padding: 20,
                borderWidth: 1,
                borderColor: theme.colors.border,
            }}
        >
            {/* Health Score Badge */}
            {healthScore ? (
                <View style={{ marginBottom: 20 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 }}>
                        <View
                            style={{
                                width: 48,
                                height: 48,
                                borderRadius: 24,
                                backgroundColor: `${healthColor}20`,
                                alignItems: 'center',
                                justifyContent: 'center',
                            }}
                        >
                            <Ionicons
                                name={
                                    healthScore.score === 'excellent' ? 'shield-checkmark' :
                                        healthScore.score === 'good' ? 'thumbs-up' :
                                            healthScore.score === 'fair' ? 'alert-circle' : 'warning'
                                }
                                size={24}
                                color={healthColor}
                            />
                        </View>
                        <View style={{ flex: 1 }}>
                            <Text style={{ fontSize: 18, fontWeight: '700', color: healthColor }}>
                                {t(`scoreCard.${healthScore.score}`)}
                            </Text>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2, flexWrap: 'wrap' }}>
                                <TermTooltip
                                    term={t('healthCard.dtiTerm')}
                                    short={t('healthCard.dti')}
                                    definition={t('healthCard.dtiDefinition')}
                                    labelStyle={{ fontSize: 13, color: theme.colors.textSecondary }}
                                />
                                <Text style={{ fontSize: 13, color: theme.colors.textSecondary }}>
                                    {dtiRatio}%
                                </Text>
                            </View>
                        </View>
                    </View>

                    {/* Health Bar */}
                    <View style={{ height: 6, backgroundColor: theme.colors.border, borderRadius: 3, overflow: 'hidden' }}>
                        <View
                            style={{
                                width: `${healthScore.percentage}%`,
                                height: '100%',
                                backgroundColor: healthColor,
                                borderRadius: 3,
                            }}
                        />
                    </View>
                    <Text style={{ fontSize: 12, color: theme.colors.textTertiary, marginTop: 8 }}>
                        {t(`healthCard.${healthScore.score}Desc`)}
                    </Text>
                </View>
            ) : (
                <TouchableOpacity
                    onPress={() => router.push('/edit-profile' as any)}
                    style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 12,
                        backgroundColor: `${Colors.info}15`,
                        padding: 14,
                        borderRadius: BorderRadius.md,
                        marginBottom: 20,
                    }}
                >
                    <Ionicons name="information-circle" size={20} color={Colors.info} />
                    <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 13, fontWeight: '600', color: Colors.info }}>
                            {t('healthCard.addSalary')}
                        </Text>
                        <Text style={{ fontSize: 12, color: theme.colors.textTertiary, marginTop: 2 }}>
                            {t('healthCard.tapToUpdate')}
                        </Text>
                    </View>
                    <Ionicons name="chevron-forward" size={16} color={Colors.info} />
                </TouchableOpacity>
            )}

            {/* Stats Row */}
            <View style={{ flexDirection: 'row', gap: 12 }}>
                <TouchableOpacity
                    onPress={() => router.push('/(tabs)/loans')}
                    activeOpacity={0.8}
                    style={{ flex: 1, backgroundColor: `${Colors.brand.emerald}10`, borderRadius: BorderRadius.md, padding: 14, alignItems: 'center' }}
                >
                    <Text style={{ fontSize: 11, color: theme.colors.textTertiary, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 4 }}>
                        {t('healthCard.monthlyDebt')}
                    </Text>
                    <Text style={{ fontSize: 16, fontWeight: '700', color: theme.colors.textPrimary }}>
                        {t('common.aed')} {totalEmi.toLocaleString(language === 'ar' ? 'ar-AE' : 'en-AE')}
                    </Text>
                </TouchableOpacity>
            </View>
        </View>
    );
}
