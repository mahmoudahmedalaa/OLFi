import React from 'react';
import { Text, View } from 'react-native';
import { BorderRadius, Spacing } from '@/lib/constants';
import { useTheme } from '@/lib/theme-context';
import { useLanguage } from '@/lib/language-context';
import { recommendationsForDebt } from '@/lib/presentation';
import OfferList from './OfferList';
import type { BankProduct, PersonalizedRecommendation } from '@/hooks/useOffersData';

interface Props {
    products: BankProduct[];
    recommendations: PersonalizedRecommendation[];
    selectedOffer: string | null;
    setSelectedOffer: (id: string | null) => void;
    comparisonLoanId?: string;
    context: string;
}

export default function MatchedProductOffers({
    products,
    recommendations,
    selectedOffer,
    setSelectedOffer,
    comparisonLoanId,
    context,
}: Props) {
    const { theme } = useTheme();
    const { t, language } = useLanguage();

    if (products.length === 0) {
        return (
            <View style={{ paddingHorizontal: Spacing.xl, marginBottom: Spacing.xl }}>
                <View style={{ padding: Spacing.xl, borderRadius: BorderRadius.lg, backgroundColor: theme.colors.card }}>
                    <Text style={{ fontSize: 16, fontWeight: '700', color: theme.colors.textPrimary }}>{t('offers.noMatch')}</Text>
                    <Text style={{ fontSize: 13, lineHeight: 19, color: theme.colors.textSecondary, marginTop: 6 }}>
                        {t('offers.noMatchDescription')}
                    </Text>
                </View>
            </View>
        );
    }

    return (
        <View style={{ marginBottom: Spacing.xl }}>
            <View style={{ paddingHorizontal: Spacing.xl, marginBottom: 4 }}>
                <Text style={{ fontSize: 13, color: theme.colors.textSecondary }}>{context}</Text>
            </View>
            <OfferList
                filteredProducts={products}
                recommendations={recommendationsForDebt(recommendations, comparisonLoanId)}
                activeFilters={[]}
                selectedBanks={[]}
                selectedOffer={selectedOffer}
                setSelectedOffer={setSelectedOffer}
                title={language === 'ar' ? 'مقارنة العروض' : 'Compare offers'}
                comparisonLoanId={comparisonLoanId}
            />
        </View>
    );
}
