import React from 'react';
import { View, Text, TouchableOpacity, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, BorderRadius } from '@/lib/constants';
import { useTheme } from '@/lib/theme-context';
import { useLanguage } from '@/lib/language-context';
import { formatAED } from '@/lib/refinance-calculator';
import type { UserLoan } from '@/hooks/useOffersData';

interface LoanSelectionProps {
    userLoans: UserLoan[];
    selectedLoanIds: Set<string>;
    toggleLoanSelection: (id: string) => void;
    selectAllLoans: () => void;
}

export default function LoanSelection({
    userLoans,
    selectedLoanIds,
    toggleLoanSelection,
    selectAllLoans,
}: LoanSelectionProps) {
    const { theme } = useTheme();
    const { t, isRtl } = useLanguage();

    if (userLoans.length === 0) return null;

    const rateLabel = (loan: UserLoan) => {
        if (loan.loan_type === 'credit_card') {
            return t('offers.monthlyCharge').replace('{rate}', (loan.interest_rate / 12).toFixed(2));
        }
        return t('offers.reducingRate').replace('{rate}', String(loan.interest_rate));
    };

    return (
        <View style={{ marginBottom: 24 }}>
            <View style={{ paddingHorizontal: 20, marginBottom: 12 }}>
                <View
                    style={{
                        backgroundColor: theme.colors.card,
                        borderRadius: BorderRadius.lg,
                        borderWidth: 1,
                        borderColor: theme.colors.border,
                        padding: 14,
                    }}
                >
                    <View style={{ flexDirection: isRtl ? 'row-reverse' : 'row', alignItems: 'center', gap: 10 }}>
                        <View
                            style={{
                                width: 34,
                                height: 34,
                                borderRadius: 17,
                                backgroundColor: `${Colors.brand.emerald}15`,
                                alignItems: 'center',
                                justifyContent: 'center',
                            }}
                        >
                            <Ionicons name="git-merge-outline" size={17} color={Colors.brand.emerald} />
                        </View>
                        <View style={{ flex: 1, minWidth: 0 }}>
                            <Text style={{ fontSize: 15, fontWeight: '700', color: theme.colors.textPrimary }}>
                                {t('offers.debtsToRefinance')}
                            </Text>
                        </View>
                        <TouchableOpacity
                            onPress={selectAllLoans}
                            activeOpacity={0.8}
                            style={{
                                paddingHorizontal: 10,
                                paddingVertical: 12,
                                minHeight: 44,
                                borderRadius: BorderRadius.sm,
                                backgroundColor: selectedLoanIds.size === userLoans.length ? `${Colors.brand.emerald}20` : theme.colors.cardElevated,
                                borderWidth: 1,
                                borderColor: selectedLoanIds.size === userLoans.length ? Colors.brand.emerald : theme.colors.border,
                            }}
                        >
                            <Text style={{ fontSize: 12, fontWeight: '800', color: Colors.brand.emerald }}>
                                {selectedLoanIds.size === userLoans.length ? t('offers.clearSelection') : t('offers.selectAll')}
                            </Text>
                        </TouchableOpacity>
                    </View>
                    <Text style={{ fontSize: 11, color: theme.colors.textTertiary, marginTop: 10 }}>
                        {t('offers.selectedCount').replace('{selected}', String(selectedLoanIds.size)).replace('{total}', String(userLoans.length))}
                    </Text>
                </View>
            </View>

            <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ paddingHorizontal: 20, gap: 12 }}
            >
                {userLoans.map(loan => {
                    const isSelected = selectedLoanIds.has(loan.id);
                    return (
                        <TouchableOpacity
                            key={loan.id}
                            activeOpacity={0.7}
                            onPress={() => toggleLoanSelection(loan.id)}
                            accessibilityRole="checkbox"
                            accessibilityState={{ checked: isSelected }}
                            accessibilityLabel={`${loan.bank_name || t('offers.bank')}, ${formatAED(loan.remaining_amount)}`}
                            style={{
                                width: 160,
                                padding: 12,
                                borderRadius: BorderRadius.md,
                                backgroundColor: isSelected ? `${Colors.brand.emerald}15` : theme.colors.card,
                                borderWidth: 1,
                                borderColor: isSelected ? Colors.brand.emerald : theme.colors.border,
                            }}
                        >
                            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                                <View style={{
                                    width: 28,
                                    height: 28,
                                    borderRadius: 6,
                                    backgroundColor: isSelected ? Colors.brand.emerald : theme.colors.cardElevated,
                                    borderWidth: 1,
                                    borderColor: isSelected ? Colors.brand.emerald : theme.colors.textSecondary,
                                    alignItems: 'center',
                                    justifyContent: 'center'
                                }}>
                                    <Ionicons
                                        name={isSelected ? "checkmark" : "square-outline"}
                                        size={isSelected ? 16 : 14}
                                        color={isSelected ? "#011819" : theme.colors.textSecondary}
                                    />
                                </View>
                            </View>
                            <Text style={{ fontSize: 14, fontWeight: '600', color: theme.colors.textPrimary, marginBottom: 4 }} numberOfLines={1}>
                                {loan.bank_name || t('offers.bank')} {t(`offers.${(['personal', 'credit_card', 'auto', 'mortgage'].includes(loan.loan_type) ? loan.loan_type : 'other') as 'personal' | 'credit_card' | 'auto' | 'mortgage' | 'other'}`)}
                            </Text>
                            <Text style={{ fontSize: 13, color: theme.colors.textSecondary }}>
                                {formatAED(loan.remaining_amount)}
                            </Text>
                            <Text style={{ fontSize: 11, color: theme.colors.textTertiary, marginTop: 2 }}>
                                {rateLabel(loan)}
                            </Text>
                        </TouchableOpacity>
                    );
                })}
            </ScrollView>
        </View>
    );
}
