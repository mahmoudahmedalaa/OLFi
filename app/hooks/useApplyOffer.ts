import { useMemo, useState, useRef, useEffect } from 'react';
import { Animated, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@/lib/auth-context';
import { supabase } from '@/lib/supabase';
import { quoteProduct } from '@/lib/quotes';
import { useSelectedQuote } from '@/components/apply-offer/useSelectedQuote';
import { hapticMedium, hapticSuccess } from '@/lib/haptics';
import { trackApplicationSubmitted } from '@/lib/analytics';
import { applicationReferenceFor } from '@/components/apply-offer/reference';

export interface ApplicationData {
    phone: string;
    salary: string;
    employer: string;
    callbackTime: 'morning' | 'afternoon' | 'evening' | '';
    consent: boolean;
}

export const CALLBACK_TIMES = [
    { key: 'morning' as const, label: 'Morning', sublabel: '9AM - 12PM', icon: 'sunny-outline' },
    { key: 'afternoon' as const, label: 'Afternoon', sublabel: '12PM - 5PM', icon: 'partly-sunny-outline' },
    { key: 'evening' as const, label: 'Evening', sublabel: '5PM - 9PM', icon: 'moon-outline' },
];

export function useApplyOffer() {
    const { user } = useAuth();
    const router = useRouter();
    const { loading: verifyingOffer, selection, productId } = useSelectedQuote(user?.id);
    const [months, setSelectedTenure] = useState<number>();
    const quote = useMemo(() => {
        if (!selection?.quote) return null;
        try {
            return months === undefined ? selection.quote : quoteProduct(selection.loans, selection.product, months);
        } catch {
            return null;
        }
    }, [selection, months]);
    const params = {
        productId,
        productName: selection?.product.name,
        bankName: selection?.product.bank.name,
        monthlySavings: String(quote?.monthlySavings),
    };

    const [step, setStep] = useState(0);
    const [submitting, setSubmitting] = useState(false);
    const [submitted, setSubmitted] = useState(false);
    const [applicationReference, setApplicationReference] = useState('');
    const submitLock = useRef(false);
    const slideAnim = useRef(new Animated.Value(0)).current;
    const successAnim = useRef(new Animated.Value(0)).current;
    const checkmarkScale = useRef(new Animated.Value(0)).current;

    const [formData, setFormData] = useState<ApplicationData>({
        phone: '',
        salary: '',
        employer: '',
        callbackTime: '',
        consent: false,
    });

    const totalSteps = 4;
    useEffect(() => {
        if (!user) return;
        let isMounted = true;
        const initData = async () => {
            try {
                const { data: profile } = await supabase
                    .from('profiles')
                    .select('phone, salary, employer')
                    .eq('id', user.id)
                    .maybeSingle();

                if (profile && isMounted) {
                    setFormData(prev => ({
                        ...prev,
                        phone: profile.phone || '',
                        salary: profile.salary ? String(profile.salary) : '',
                        employer: profile.employer || '',
                    }));
                }

            } catch (err) {
                console.error('Init error:', err);
            }
        };
        initData();
        return () => { isMounted = false; };
    }, [user]);

    const animateToStep = (nextStep: number) => {
        hapticMedium();
        Animated.spring(slideAnim, {
            toValue: nextStep,
            useNativeDriver: true,
            tension: 50,
            friction: 12,
        }).start();
        setStep(nextStep);
    };

    const handleSubmit = async () => {
        if (!user || !selection || !quote || !formData.consent || formData.phone.length < 9 || submitLock.current) return;

        submitLock.current = true;
        setSubmitting(true);
        try {
            const today = new Date().toISOString().slice(0, 10);
            if (quote.valuationDate !== today || selection.loans.some(loan => loan.remaining_as_of !== today)) {
                Alert.alert('Confirm remaining payments', 'Edit each selected debt and save today’s remaining payment count. Refresh offers and review the new estimate.');
                return;
            }
            const { data: inserted, error } = await supabase.functions.invoke('fetch-bank-offers', {
                body: {
                    action: 'submit', product_id: productId, user_loan_ids: quote.debtIds,
                    tenure_months: quote.months, expected_quote: quote,
                },
            });
            if (error || typeof inserted?.id !== 'string' || !inserted.id) {
                Alert.alert('Submission unconfirmed', 'Check My Applications for an existing request. Check your saved salary and refresh offers before retrying.');
                return;
            }
            const applicationId = inserted.id;

            const profileUpdates: Record<string, string | number> = {};
            if (formData.phone) profileUpdates.phone = formData.phone;
            if (formData.employer) profileUpdates.employer = formData.employer;

            if (Object.keys(profileUpdates).length > 0) {
                const { error: profileError } = await supabase.from('profiles').upsert({
                    id: user.id,
                    ...profileUpdates,
                    updated_at: new Date().toISOString(),
                });
                if (profileError) {
                    console.warn('Application submitted, but profile update failed:', profileError);
                }
            }

            const { error: notificationError } = await supabase.from('notifications').insert({
                user_id: user.id,
                title: 'Application Submitted! 🎉',
                body: `Your refinance application for ${params.bankName} has been submitted. We'll review it shortly.`,
                type: 'offer',
                data: { screen: 'my-applications', application_id: applicationId },
                application_id: applicationId,
            });
            if (notificationError) {
                console.warn('Application submitted, but notification insert failed:', notificationError);
            }

            setApplicationReference(applicationReferenceFor(applicationId));
            setSubmitted(true);
            trackApplicationSubmitted(productId, quote.monthlySavings);
            hapticSuccess();
            Animated.sequence([
                Animated.timing(successAnim, {
                    toValue: 1,
                    duration: 400,
                    useNativeDriver: true,
                }),
                Animated.spring(checkmarkScale, {
                    toValue: 1,
                    tension: 100,
                    friction: 6,
                    useNativeDriver: true,
                }),
            ]).start();
        } catch (e) {
            console.error('Failed to submit application:', e);
            Alert.alert('Error', 'Could not confirm submission. Check My Applications and refresh your offers before retrying.');
        } finally {
            setSubmitting(false);
            submitLock.current = false;
        }
    };

    const canProceedStep0 = formData.phone.length >= 9;
    const canProceedStep2 = formData.consent;

    return {
        user,
        router,
        params,
        step,
        totalSteps,
        submitting,
        submitted,
        applicationReference,
        slideAnim,
        successAnim,
        checkmarkScale,
        verifyingOffer,
        quote,
        product: selection?.product,
        formData,
        setFormData,
        setSelectedTenure,
        animateToStep,
        handleSubmit,
        canProceedStep0,
        canProceedStep2,
    };
}
