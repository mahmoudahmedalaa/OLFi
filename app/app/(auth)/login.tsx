import React, { useState } from 'react';
import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    Alert,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    ActivityIndicator,
    Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useAuth } from '@/lib/auth-context';
import { Colors, BorderRadius } from '@/lib/constants';
import { useTheme } from '@/lib/theme-context';
import { useLanguage } from '@/lib/language-context';
import { supabase } from '@/lib/supabase';
import { LanguageToggle } from '@/components/ui/LanguageToggle';
import { DEMO_EMAIL, DEMO_MODE, DEMO_PASSWORD } from '@/lib/demo-data';

export default function LoginScreen() {
    const [email, setEmail] = useState(DEMO_MODE ? DEMO_EMAIL : '');
    const [password, setPassword] = useState(DEMO_MODE ? DEMO_PASSWORD : '');
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [demoLoading, setDemoLoading] = useState(false);
    const { signIn } = useAuth();
    const { theme } = useTheme();
    const { t } = useLanguage();

    const handleLogin = async () => {
        if (loading || demoLoading) return;
        if (!email || !password) {
            Alert.alert('Error', 'Please fill in all fields');
            return;
        }
        setLoading(true);
        try {
            const { error } = await signIn(email, password);
            if (error) Alert.alert('Login Error', error.message);
        } catch (e: unknown) {
            Alert.alert('Error', e instanceof Error ? e.message : 'Unable to sign in.');
        } finally {
            setLoading(false);
        }
    };

    const handleDemoLogin = async () => {
        if (loading || demoLoading) return;
        setDemoLoading(true);
        try {
            const { error } = await signIn(DEMO_EMAIL, DEMO_PASSWORD);
            if (error) Alert.alert(t('common.error'), t('auth.demoUnavailable'));
        } catch {
            Alert.alert(t('common.error'), t('auth.demoUnavailable'));
        } finally {
            setDemoLoading(false);
        }
    };

    return (
        <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.bg }}>
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={{ flex: 1 }}
            >
                <ScrollView
                    contentContainerStyle={{
                        flexGrow: 1,
                        paddingHorizontal: 24,
                        paddingBottom: 32,
                    }}
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                >
                    {/* Language Switcher */}
                    <View style={{ alignItems: 'flex-end', marginTop: 16 }}>
                        <LanguageToggle />
                    </View>

                    {/* Logo & Welcome */}
                    <View style={{ alignItems: 'center', marginTop: 24, marginBottom: 40 }}>
                        <Image
                            source={require('@/assets/images/olfi-icon.png')}
                            style={{
                                width: 72,
                                height: 72,
                                borderRadius: 18,
                                marginBottom: 24,
                            }}
                        />
                        <Text
                            style={{
                                fontSize: 28,
                                fontWeight: '700',
                                color: theme.colors.textPrimary,
                                marginBottom: 8,
                            }}
                        >
                            {t('auth.welcomeBack')}
                        </Text>
                    </View>

                    {/* Email */}
                    <Text
                        style={{
                            fontSize: 13,
                            fontWeight: '600',
                            color: theme.colors.textSecondary,
                            marginBottom: 8,
                        }}
                    >
                        {t('auth.email')}
                    </Text>
                    <View
                        style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            backgroundColor: theme.colors.card,
                            borderRadius: BorderRadius.md,
                            paddingHorizontal: 16,
                            marginBottom: 16,
                            borderWidth: 1,
                            borderColor: theme.colors.border,
                            height: 52,
                        }}
                    >
                        <Ionicons
                            name="mail-outline"
                            size={20}
                            color={theme.colors.textTertiary}
                            style={{ marginRight: 12 }}
                        />
                        <TextInput
                            style={{
                                flex: 1,
                                fontSize: 15,
                                color: theme.colors.textPrimary,
                            }}
                            placeholder="your@email.com"
                            placeholderTextColor={theme.colors.textDisabled}
                            value={email}
                            onChangeText={setEmail}
                            autoCapitalize="none"
                            keyboardType="email-address"
                        />
                    </View>

                    {/* Password */}
                    <Text
                        style={{
                            fontSize: 13,
                            fontWeight: '600',
                            color: theme.colors.textSecondary,
                            marginBottom: 8,
                        }}
                    >
                        {t('auth.password')}
                    </Text>
                    <View
                        style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            backgroundColor: theme.colors.card,
                            borderRadius: BorderRadius.md,
                            paddingHorizontal: 16,
                            marginBottom: 24,
                            borderWidth: 1,
                            borderColor: theme.colors.border,
                            height: 52,
                        }}
                    >
                        <Ionicons
                            name="lock-closed-outline"
                            size={20}
                            color={theme.colors.textTertiary}
                            style={{ marginRight: 12 }}
                        />
                        <TextInput
                            style={{
                                flex: 1,
                                fontSize: 15,
                                color: theme.colors.textPrimary,
                            }}
                            placeholder="••••••••"
                            placeholderTextColor={theme.colors.textDisabled}
                            value={password}
                            onChangeText={setPassword}
                            secureTextEntry={!showPassword}
                        />
                        <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                            <Ionicons
                                name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                                size={20}
                                color={theme.colors.textTertiary}
                            />
                        </TouchableOpacity>
                    </View>

                    {/* Sign In Button */}
                    <TouchableOpacity onPress={handleLogin} disabled={loading || demoLoading} activeOpacity={0.8}>
                        <LinearGradient
                            colors={theme.gradients.brand}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 0 }}
                            style={{
                                borderRadius: BorderRadius.md,
                                height: 52,
                                alignItems: 'center',
                                justifyContent: 'center',
                            }}
                        >
                            {loading ? (
                                <ActivityIndicator color="#fff" />
                            ) : (
                                <Text
                                    style={{
                                        fontSize: 17,
                                        fontWeight: '600',
                                        color: '#fff',
                                    }}
                                >
                                    {t('auth.signIn')}
                                </Text>
                            )}
                        </LinearGradient>
                    </TouchableOpacity>

                    <TouchableOpacity
                        accessibilityRole="button"
                        accessibilityLabel={t('auth.tryDemo')}
                        accessibilityState={{ busy: demoLoading, disabled: loading || demoLoading }}
                        onPress={handleDemoLogin}
                        disabled={loading || demoLoading}
                        activeOpacity={0.8}
                        style={{
                            marginTop: 12,
                            minHeight: 48,
                            paddingHorizontal: 20,
                            paddingVertical: 12,
                            borderRadius: BorderRadius.md,
                            backgroundColor: Colors.brand.emerald,
                            alignItems: 'center',
                            justifyContent: 'center',
                            opacity: loading ? 0.6 : 1,
                        }}
                    >
                        {demoLoading ? (
                            <ActivityIndicator color="#011819" />
                        ) : (
                            <Text style={{ fontSize: 16, fontWeight: '600', color: '#011819' }}>
                                {t('auth.tryDemo')}
                            </Text>
                        )}
                    </TouchableOpacity>

                    {/* Forgot Password */}
                    <TouchableOpacity
                        style={{ alignItems: 'center', marginTop: 16 }}
                        onPress={() => {
                            Alert.prompt(
                                'Reset Password',
                                'Enter your email address and we\'ll send you a password reset link.',
                                [
                                    { text: 'Cancel', style: 'cancel' },
                                    {
                                        text: 'Send Reset Link',
                                        onPress: async (inputEmail?: string) => {
                                            const resetEmail = (inputEmail || email).trim();
                                            if (!resetEmail) {
                                                Alert.alert('Error', 'Please enter your email address.');
                                                return;
                                            }
                                            try {
                                                const { error } = await supabase.auth.resetPasswordForEmail(resetEmail, {
                                                    redirectTo: 'buyout://reset-password',
                                                });
                                                if (error) throw error;
                                                Alert.alert(
                                                    'Check Your Email ✉️',
                                                    `We've sent a password reset link to ${resetEmail}. Check your inbox (and spam folder).`
                                                );
                                            } catch (e: unknown) {
                                                Alert.alert('Error', e instanceof Error ? e.message : 'Failed to send reset email.');
                                            }
                                        },
                                    },
                                ],
                                'plain-text',
                                email
                            );
                        }}
                    >
                        <Text
                            style={{
                                fontSize: 13,
                                fontWeight: '500',
                                color: Colors.brand.emerald,
                            }}
                        >
                            {t('auth.forgotPassword')}
                        </Text>
                    </TouchableOpacity>

                    {/* Divider */}
                    <View
                        style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            marginVertical: 32,
                        }}
                    >
                        <View style={{ flex: 1, height: 1, backgroundColor: theme.colors.border }} />
                        <Text
                            style={{
                                fontSize: 13,
                                color: theme.colors.textTertiary,
                                marginHorizontal: 16,
                            }}
                        >
                            {t('auth.or')}
                        </Text>
                        <View style={{ flex: 1, height: 1, backgroundColor: theme.colors.border }} />
                    </View>

                    {/* Social Login */}
                    <TouchableOpacity
                        style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            justifyContent: 'center',
                            backgroundColor: theme.colors.card,
                            borderRadius: BorderRadius.md,
                            height: 52,
                            gap: 10,
                            borderWidth: 1,
                            borderColor: theme.colors.border,
                        }}
                        activeOpacity={0.7}
                    >
                        <Ionicons name="logo-apple" size={20} color={theme.colors.textPrimary} />
                        <Text
                            style={{
                                fontSize: 15,
                                fontWeight: '600',
                                color: theme.colors.textPrimary,
                            }}
                        >
                            {t('auth.continueWithApple')}
                        </Text>
                    </TouchableOpacity>

                    {/* Sign Up Link */}
                    <View
                        style={{
                            flexDirection: 'row',
                            justifyContent: 'center',
                            marginTop: 32,
                            gap: 4,
                        }}
                    >
                        <Text style={{ fontSize: 14, color: theme.colors.textSecondary }}>
                            {t('auth.noAccount')}
                        </Text>
                        <TouchableOpacity onPress={() => router.push('/(auth)/signup')}>
                            <Text
                                style={{
                                    fontSize: 14,
                                    fontWeight: '600',
                                    color: Colors.brand.emerald,
                                }}
                            >
                                {t('auth.signup')}
                            </Text>
                        </TouchableOpacity>
                    </View>

                    {/* Legal Links */}
                    <View style={{ flexDirection: 'row', justifyContent: 'center', marginTop: 32, gap: 16 }}>
                        <TouchableOpacity onPress={() => router.push('/terms-of-service')}>
                            <Text style={{ fontSize: 12, color: theme.colors.textTertiary }}>Terms of Service</Text>
                        </TouchableOpacity>
                        <Text style={{ fontSize: 12, color: theme.colors.textTertiary }}>•</Text>
                        <TouchableOpacity onPress={() => router.push('/privacy-policy')}>
                            <Text style={{ fontSize: 12, color: theme.colors.textTertiary }}>Privacy Policy</Text>
                        </TouchableOpacity>
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}
