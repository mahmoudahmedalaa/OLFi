import React from 'react';
import { Text, Button, Animated, Dimensions, KeyboardAvoidingView, Platform, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors, Typography } from '@/lib/constants';
import { useTheme } from '@/lib/theme-context';

import { useApplyOffer } from '@/hooks/useApplyOffer';
import { CustomizeOfferStep } from '@/components/apply-offer/CustomizeOfferStep';
import { ContactDetailsStep } from '@/components/apply-offer/ContactDetailsStep';
import { OptionalRichDataStep } from '@/components/apply-offer/OptionalRichDataStep';
import { ReviewSubmitStep } from '@/components/apply-offer/ReviewSubmitStep';
import { SuccessScreen } from '@/components/apply-offer/SuccessScreen';
import { WizardHeader } from '@/components/apply-offer/WizardHeader';
import { WizardFooter } from '@/components/apply-offer/WizardFooter';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export default function ApplyOfferScreen() {
    const { theme } = useTheme();
    const offerData = useApplyOffer();

    if (offerData.verifyingOffer) {
        return (
            <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.bg, justifyContent: 'center', alignItems: 'center' }}>
                <ActivityIndicator size="large" color={Colors.brand.emerald} />
                <Text style={{ ...Typography.caption, color: theme.colors.textSecondary, marginTop: 12 }}>
                    Checking your estimate…
                </Text>
            </SafeAreaView>
        );
    }

    const { quote, product } = offerData;
    if (!quote || !product) {
        return (
            <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.bg, justifyContent: 'center', padding: 24 }}>
                <Text style={{ color: theme.colors.textPrimary }}>This estimate is unavailable or has changed.</Text>
                <Button title="Refresh offers" onPress={() => offerData.router.replace('/(tabs)/offers')} />
            </SafeAreaView>
        );
    }

    if (offerData.submitted) {
        return (
            <SuccessScreen
                theme={theme}
                router={offerData.router}
                params={offerData.params}
                successAnim={offerData.successAnim}
                checkmarkScale={offerData.checkmarkScale}
                quote={quote}
                applicationReference={offerData.applicationReference}
            />
        );
    }

    return (
        <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.bg }}>
            <WizardHeader
                theme={theme}
                step={offerData.step}
                totalSteps={offerData.totalSteps}
                animateToStep={offerData.animateToStep}
                router={offerData.router}
            />

            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={{ flex: 1 }}
            >
                <Animated.View style={{
                    flex: 1,
                    flexDirection: 'row',
                    width: SCREEN_WIDTH * offerData.totalSteps,
                    transform: [{
                        translateX: offerData.slideAnim.interpolate({
                            inputRange: [0, 1, 2, 3],
                            outputRange: [0, -SCREEN_WIDTH, -SCREEN_WIDTH * 2, -SCREEN_WIDTH * 3],
                        }),
                    }],
                }}>
                    <CustomizeOfferStep
                        theme={theme}
                        quote={quote}
                        setSelectedTenure={offerData.setSelectedTenure}
                        product={product}
                    />

                    <ContactDetailsStep
                        theme={theme}
                        user={offerData.user}
                        params={offerData.params}
                        formData={offerData.formData}
                        setFormData={offerData.setFormData}
                    />

                    <OptionalRichDataStep
                        theme={theme}
                        formData={offerData.formData}
                        setFormData={offerData.setFormData}
                    />

                    <ReviewSubmitStep
                        theme={theme}
                        user={offerData.user}
                        params={offerData.params}
                        quote={quote}
                        formData={offerData.formData}
                        setFormData={offerData.setFormData}
                    />
                </Animated.View>
            </KeyboardAvoidingView>

            <WizardFooter
                theme={theme}
                step={offerData.step}
                canProceedStep0={offerData.canProceedStep0}
                canProceedStep2={offerData.canProceedStep2}
                submitting={offerData.submitting}
                animateToStep={offerData.animateToStep}
                handleSubmit={offerData.handleSubmit}
            />
        </SafeAreaView>
    );
}
