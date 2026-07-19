import React, { useState } from 'react';
import { ActivityIndicator, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { BorderRadius, Colors, Spacing } from '@/lib/constants';
import { useTheme } from '@/lib/theme-context';
import { useOffersData } from '@/hooks/useOffersData';
import FilterModal from '@/components/offers/FilterModal';
import OfferList from '@/components/offers/OfferList';

export default function AllProductsScreen() {
    const { theme } = useTheme();
    const [showFilters, setShowFilters] = useState(false);
    const {
        selectedOffer,
        setSelectedOffer,
        products,
        recommendations,
        loading,
        activeFilters,
        selectedBanks,
        filteredProducts,
        toggleFilter,
        toggleBank,
        clearAllFilters,
    } = useOffersData();
    const filterCount = activeFilters.length + selectedBanks.length;

    return (
        <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.bg }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: Spacing.xl, paddingVertical: Spacing.md }}>
                <TouchableOpacity onPress={() => router.back()} style={{ padding: 6, marginRight: 8 }}>
                    <Ionicons name="chevron-back" size={24} color={theme.colors.textPrimary} />
                </TouchableOpacity>
                <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 22, fontWeight: '800', color: theme.colors.textPrimary }}>All finance products</Text>
                    <Text style={{ fontSize: 12, color: theme.colors.textSecondary, marginTop: 2 }}>
                        Explore the complete OLFi product catalogue
                    </Text>
                </View>
                <TouchableOpacity
                    onPress={() => setShowFilters(true)}
                    style={{
                        width: 44,
                        height: 44,
                        borderRadius: BorderRadius.md,
                        borderWidth: 1,
                        borderColor: filterCount ? Colors.brand.emerald : theme.colors.border,
                        backgroundColor: theme.colors.card,
                        alignItems: 'center',
                        justifyContent: 'center',
                    }}
                >
                    <Ionicons name="options-outline" size={21} color={filterCount ? Colors.brand.emerald : theme.colors.textSecondary} />
                </TouchableOpacity>
            </View>

            {loading ? (
                <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
                    <ActivityIndicator color={Colors.brand.emerald} />
                </View>
            ) : (
                <ScrollView contentContainerStyle={{ paddingBottom: 80 }} showsVerticalScrollIndicator={false}>
                    <OfferList
                        filteredProducts={filteredProducts}
                        recommendations={recommendations}
                        activeFilters={activeFilters}
                        selectedBanks={selectedBanks}
                        selectedOffer={selectedOffer}
                        setSelectedOffer={setSelectedOffer}
                        title="All finance products"
                    />
                </ScrollView>
            )}

            <FilterModal
                visible={showFilters}
                onClose={() => setShowFilters(false)}
                activeFilters={activeFilters}
                toggleFilter={toggleFilter}
                selectedBanks={selectedBanks}
                toggleBank={toggleBank}
                products={products}
                onClearAll={clearAllFilters}
            />
        </SafeAreaView>
    );
}
