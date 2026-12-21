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
import { Colors, Spacing, Typography } from '@/lib/constants';
import { useTheme } from '@/lib/theme-context';
import { useLanguage } from '@/lib/language-context';
import Animated, { FadeInUp } from 'react-native-reanimated';

// Hooks
import { useOffersData } from '@/hooks/useOffersData';

// Components
import GoalChoices, { type Goal } from '@/components/offers/GoalChoices';
import AddLoanBanner from '@/components/offers/AddLoanBanner';
import LoanSelection from '@/components/offers/LoanSelection';
import ConsolidationOffers from '@/components/offers/ConsolidationOffers';
import MatchedProductOffers from '@/components/offers/MatchedProductOffers';
import { router } from 'expo-router';
import { trackRecommendationsShown } from '@/lib/analytics';

export default function OffersScreen() {
    const { theme } = useTheme();
    const { t, language } = useLanguage();
    const ar = language === 'ar';
    const [goal, setGoal] = React.useState<Goal>('save');
    const [manual, setManual] = React.useState(false);
    const trackedRecommendationSet = useRef('');

    const {
        selectedOffer,
        setSelectedOffer,
        userLoans, products, salary, failed,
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
        if (loading || !manual) return;
        const productIds = matchMode === 'single_debt'
            ? matchedProducts.map((product) => product.id)
            : consolidationOffers.map((offer) => offer.productId);
        if (productIds.length === 0) return;
        const selectedDebtCount = matchMode === 'portfolio' ? userLoans.length : selectedLoanIds.size;
        const fingerprint = `${matchMode}:${selectedDebtCount}:${productIds.join(',')}`;
        if (trackedRecommendationSet.current === fingerprint) return;
        trackedRecommendationSet.current = fingerprint;
        trackRecommendationsShown(productIds, matchMode, selectedDebtCount);
    }, [manual, consolidationOffers, loading, matchMode, matchedProducts, selectedLoanIds.size, userLoans.length]);

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.bg }]} edges={['top']}>
            {/* Header */}
            <View style={[styles.header, { backgroundColor: theme.colors.bg }]}>
                <View style={styles.headerText}>
                    <Text style={[styles.title, { color: theme.colors.textPrimary }]}>
                        {t('offers.title')}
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
                        {failed ? (
                            <Text style={{ padding: Spacing.xl, color: theme.colors.textPrimary }}>
                                {ar ? 'تعذر تحديث البيانات. اسحب للأسفل للمحاولة مجدداً.' : 'Couldn’t refresh your data. Pull down to retry.'}
                            </Text>
                        ) : userLoans.length === 0 ? (
                            <AddLoanBanner userLoans={userLoans} loading={loading} />

                        ) : <>
                            <GoalChoices goal={goal} setGoal={setGoal} loans={userLoans} products={products} salary={salary} />
                            <TouchableOpacity accessibilityRole="button" accessibilityState={{ expanded: manual }}
                                onPress={() => setManual(value => !value)}
                                style={{ flexDirection: 'row', paddingHorizontal: Spacing.xl, minHeight: 58, alignItems: 'center', gap: Spacing.sm }}>
                                <Text style={{ flex: 1, color: theme.colors.textPrimary, fontSize: 16, fontWeight: '600' }}>
                                    {ar ? 'اختر الديون بنفسك' : 'Choose debts yourself'}
                                </Text>
                                <Ionicons name={manual ? 'chevron-up' : 'chevron-down'} color={theme.colors.textSecondary} size={20} />
                            </TouchableOpacity>
                            {manual && <>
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

                            </>}
                        </>}

                        <View style={{ paddingHorizontal: Spacing.xl, marginBottom: Spacing['2xl'] }}>
                            <TouchableOpacity
                                accessibilityRole="button"
                                onPress={() => router.push('/all-products' as any)}
                                activeOpacity={0.8}
                                style={{
                                    minHeight: 48,
                                    flexDirection: 'row',
                                    alignItems: 'center',
                                    gap: 8,
                                }}
                            >
                                <Text style={{ flex: 1, fontSize: 15, color: theme.colors.textSecondary }}>
                                    {t('offers.viewProducts')}
                                </Text>
                                <Ionicons name={ar ? 'arrow-back' : 'arrow-forward'} size={18} color={theme.colors.textSecondary} />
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
    title: {
        fontSize: 30,
        fontWeight: '700',
        letterSpacing: 0,
        lineHeight: 36,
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
