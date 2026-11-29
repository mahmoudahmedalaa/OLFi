import React, { useEffect, useRef } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ActivityIndicator,
    RefreshControl,
    Platform,
    TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, Typography, BorderRadius } from '@/lib/constants';
import { useTheme } from '@/lib/theme-context';
import { useLanguage } from '@/lib/language-context';
import Animated, { FadeInUp } from 'react-native-reanimated';

// Hooks
import { useOffersData } from '@/hooks/useOffersData';

// Components
import AddLoanBanner from '@/components/offers/AddLoanBanner';
import LoanSelection from '@/components/offers/LoanSelection';
import ConsolidationOffers from '@/components/offers/ConsolidationOffers';
import MatchedProductOffers from '@/components/offers/MatchedProductOffers';
import { router } from 'expo-router';
import { trackRecommendationsShown } from '@/lib/analytics';

export default function OffersScreen() {
    const { theme } = useTheme();
    const { t } = useLanguage();
    const trackedRecommendationSet = useRef('');

    const {
        selectedOffer,
        setSelectedOffer,
        userLoans,
        recommendations,
        loading,
        refreshing,
        setRefreshing,
        selectedLoanIds,
        consolidationOffers,
        matchMode,
        matchingContext,
        matchedProducts,
        comparisonLoanId,
        toggleLoanSelection,
        selectAllLoans,
        loadAll,
    } = useOffersData();

    const onRefresh = React.useCallback(async () => {
        setRefreshing(true);
        await loadAll();
    }, [loadAll, setRefreshing]);

    useEffect(() => {
        if (loading) return;
        const productIds = matchMode === 'single_debt'
            ? matchedProducts.map((product) => product.id)
            : consolidationOffers.map((offer) => offer.productId);
        if (productIds.length === 0) return;
        const selectedDebtCount = matchMode === 'portfolio' ? userLoans.length : selectedLoanIds.size;
        const fingerprint = `${matchMode}:${selectedDebtCount}:${productIds.join(',')}`;
        if (trackedRecommendationSet.current === fingerprint) return;
        trackedRecommendationSet.current = fingerprint;
        trackRecommendationsShown(productIds, matchMode, selectedDebtCount);
    }, [consolidationOffers, loading, matchMode, matchedProducts, selectedLoanIds.size, userLoans.length]);

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.bg }]} edges={['top']}>
            {/* Header */}
            <View style={[styles.header, { backgroundColor: theme.colors.bg }]}>
                <View style={styles.headerText}>
                    <Text style={[styles.title, { color: theme.colors.textPrimary }]}>
                        {t('offers.title')}
                    </Text>
                    <Text style={[styles.headerDescription, { color: theme.colors.textSecondary }]}>
                        {t('offers.subtitle')}
                    </Text>
                </View>
            </View>

            <Animated.ScrollView
                style={styles.scrollView}
                contentContainerStyle={[styles.scrollContent]}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={onRefresh}
                        tintColor={Colors.brand.emerald}
                        colors={[Colors.brand.emerald]}
                    />
                }
                entering={FadeInUp.duration(600).springify()}
            >
                {loading ? (
                    <View style={styles.loadingContainer}>
                        <ActivityIndicator size="large" color={Colors.brand.emerald} />
                        <Text style={[styles.loadingText, { color: theme.colors.textSecondary }]}>
                            {t('offers.findingOffers')}
                        </Text>
                    </View>
                ) : (
                    <>
                        {/* Banner if user has no loans */}
                        <AddLoanBanner userLoans={userLoans} loading={loading} />

                        {/* Consolidation Section */}
                        <LoanSelection
                            userLoans={userLoans}
                            selectedLoanIds={selectedLoanIds}
                            toggleLoanSelection={toggleLoanSelection}
                            selectAllLoans={selectAllLoans}
                        />
                        {selectedLoanIds.size === 0 && userLoans.length > 0 ? (
                            <Text style={{ paddingHorizontal: Spacing.xl, marginBottom: Spacing.xl, color: theme.colors.textSecondary }}>{t('offers.selectPrompt')}</Text>
                        ) : matchMode === 'single_debt' ? (
                            <MatchedProductOffers
                                products={matchedProducts}
                                recommendations={recommendations}
                                selectedOffer={selectedOffer}
                                setSelectedOffer={setSelectedOffer}
                                comparisonLoanId={comparisonLoanId}
                                context={matchingContext}
                            />
                        ) : (
                            <ConsolidationOffers
                                consolidationOffers={consolidationOffers}
                                context={matchingContext}
                            />
                        )}

                        <View style={{ paddingHorizontal: Spacing.xl, marginBottom: Spacing['2xl'] }}>
                            <TouchableOpacity
                                onPress={() => router.push('/all-products' as any)}
                                activeOpacity={0.8}
                                style={{
                                    minHeight: 52,
                                    borderRadius: BorderRadius.md,
                                    borderWidth: 1,
                                    borderColor: theme.colors.border,
                                    backgroundColor: theme.colors.card,
                                    flexDirection: 'row',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    gap: 8,
                                }}
                            >
                                <Text style={{ fontSize: 15, fontWeight: '700', color: theme.colors.textPrimary }}>
                                    {t('offers.viewProducts')}
                                </Text>
                                <Ionicons name="arrow-forward" size={18} color={Colors.brand.emerald} />
                            </TouchableOpacity>
                        </View>
                    </>
                )}
            </Animated.ScrollView>

        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        paddingHorizontal: Spacing.xl,
        paddingTop: Platform.OS === 'android' ? Spacing.xl : 10,
        paddingBottom: Spacing.lg,
        gap: Spacing.md,
    },
    headerText: {
        flex: 1,
        minWidth: 0,
    },
    greeting: {
        ...Typography.caption,
        fontWeight: '500',
        marginBottom: 6,
    },
    title: {
        fontSize: 30,
        fontWeight: '700',
        letterSpacing: 0,
        lineHeight: 36,
    },
    headerDescription: {
        ...Typography.caption,
        marginTop: 8,
        lineHeight: 19,
    },
    scrollView: {
        flex: 1,
    },
    scrollContent: {
        paddingBottom: 120, // Space for tab bar
    },
    loadingContainer: {
        paddingTop: 80,
        alignItems: 'center',
        justifyContent: 'center',
    },
    loadingText: {
        marginTop: Spacing.lg,
        ...Typography.body,
        fontWeight: '500',
    },
});
