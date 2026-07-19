import React from 'react';
import { Text, View } from 'react-native';
import { BorderRadius, Spacing } from '@/lib/constants';
import { useTheme } from '@/lib/theme-context';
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

    if (products.length === 0) {
        return (
            <View style={{ paddingHorizontal: Spacing.xl, marginBottom: Spacing.xl }}>
                <View style={{ padding: Spacing.xl, borderRadius: BorderRadius.lg, backgroundColor: theme.colors.card }}>
                    <Text style={{ fontSize: 16, fontWeight: '700', color: theme.colors.textPrimary }}>No suitable match yet</Text>
                    <Text style={{ fontSize: 13, lineHeight: 19, color: theme.colors.textSecondary, marginTop: 6 }}>
                        We could not find a finance product that improves this debt after fees.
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
                recommendations={recommendations}
                activeFilters={[]}
                selectedBanks={[]}
                selectedOffer={selectedOffer}
                setSelectedOffer={setSelectedOffer}
                title="Recommended finance products"
                comparisonLoanId={comparisonLoanId}
            />
        </View>
    );
}
