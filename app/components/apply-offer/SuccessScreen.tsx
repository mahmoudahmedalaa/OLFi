import { primaryActionColors, primaryActionStyle } from '@/lib/ui-status-colors';
import React from 'react';
import { View, ScrollView, Text, TouchableOpacity, Animated } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors, BorderRadius, Typography } from '@/lib/constants';
import { QuoteSummary, type Quote } from './QuoteSummary';

interface Props {
    quote: Quote;
    theme: any;
    router: any;
    params: {
        bankName?: string;
    };
    successAnim: Animated.Value;
    checkmarkScale: Animated.Value;
    applicationReference: string;
}

export function SuccessScreen({
    theme,
    router,
    params,
    quote,
    successAnim,
    checkmarkScale,
    applicationReference,
}: Props) {
    return (
        <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.bg }}>
            <ScrollView><Animated.View style={{
                flex: 1,
                justifyContent: 'center',
                alignItems: 'center',
                padding: 32,
                opacity: successAnim,
                transform: [{ scale: successAnim.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1] }) }],
            }}>
                <Animated.View style={{
                    width: 100,
                    height: 100,
                    borderRadius: 50,
                    backgroundColor: Colors.brand.emerald + '20',
                    justifyContent: 'center',
                    alignItems: 'center',
                    marginBottom: 24,
                    transform: [{ scale: checkmarkScale }],
                }}>
                    <Ionicons name="checkmark-circle" size={64} color={Colors.brand.emerald} />
                </Animated.View>

                <Text style={{
                    ...Typography.h1,
                    color: theme.colors.textPrimary,
                    textAlign: 'center',
                    marginBottom: 8,
                }}>
                    Application Submitted!
                </Text>

                <View style={{
                    backgroundColor: theme.colors.card,
                    borderRadius: BorderRadius.md,
                    paddingHorizontal: 16,
                    paddingVertical: 10,
                    marginBottom: 20,
                    borderWidth: 1,
                    borderColor: theme.colors.border,
                }}>
                    <Text style={{ ...Typography.caption, color: theme.colors.textTertiary, textAlign: 'center' }}>
                        Application reference
                    </Text>
                    <Text style={{ ...Typography.bodyBold, color: theme.colors.textPrimary, marginTop: 3, textAlign: 'center' }}>
                        {applicationReference}
                    </Text>
                </View>

                <Text style={{
                    ...Typography.body,
                    color: theme.colors.textSecondary,
                    textAlign: 'center',
                    marginBottom: 32,
                    lineHeight: 24,
                }}>
                    Your refinance application for{' '}
                    <Text style={{ fontWeight: '600', color: Colors.brand.emerald }}>
                        {params.bankName}
                    </Text>
                    {' '}has been submitted for OLFi review. Terms are subject to lender approval.
                </Text>

                <QuoteSummary quote={quote} />

                {/* Action Buttons */}
                <TouchableOpacity
                    onPress={() => router.replace('/my-applications' as any)}
                    activeOpacity={0.8}
                    style={{ width: '100%', marginBottom: 12 }}
                >
                    <View style={[{
                            borderRadius: BorderRadius.md,
                            height: 52,
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexDirection: 'row',
                            gap: 8,
                        }, primaryActionStyle]}>
                        <Ionicons name="documents-outline" size={18} color={primaryActionColors.foreground} />
                        <Text style={{ ...Typography.bodyBold, color: primaryActionColors.foreground }}>
                            View My Applications
                        </Text>
                    </View>
                </TouchableOpacity>

                <TouchableOpacity
                    onPress={() => router.back()}
                    style={{
                        width: '100%',
                        height: 52,
                        borderRadius: BorderRadius.md,
                        alignItems: 'center',
                        justifyContent: 'center',
                        borderWidth: 1,
                        borderColor: theme.colors.border,
                    }}
                >
                    <Text style={{ ...Typography.bodyBold, color: theme.colors.textSecondary }}>
                        Back to Offer
                    </Text>
                </TouchableOpacity>
            </Animated.View>
            </ScrollView>
        </SafeAreaView>
    );
}
