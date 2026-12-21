import React from 'react';
import { Text, ScrollView, Dimensions } from 'react-native';
import Slider from '@react-native-community/slider';
import { Colors, Typography } from '@/lib/constants';
import type { BankProduct } from '@/lib/quotes';
import { QuoteSummary, type Quote } from './QuoteSummary';

interface Props {
    theme: any;
    quote: Quote;
    product: BankProduct;
    setSelectedTenure: (val: number) => void;
}

export function CustomizeOfferStep({ theme, quote, product, setSelectedTenure }: Props) {
    const max = product.max_tenure_months ?? quote.months;
    const min = product.min_tenure_months ?? max;
    return (
        <ScrollView style={{ width: Dimensions.get('window').width }} contentContainerStyle={{ padding: 20, paddingBottom: 100 }}>
            <Text style={{ ...Typography.h1, color: theme.colors.textPrimary }}>{product.name}</Text>
            <Text style={{ ...Typography.body, color: theme.colors.textSecondary }}>Term · {quote.months} months</Text>
            {min < max && <Slider
                accessibilityLabel="Term in months"
                minimumValue={min}
                maximumValue={max}
                value={quote.months}
                step={1}
                onValueChange={setSelectedTenure}
                minimumTrackTintColor={Colors.brand.emerald}
            />}
            <QuoteSummary quote={quote} />
        </ScrollView>
    );
}
