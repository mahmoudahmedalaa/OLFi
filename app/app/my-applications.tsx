import React, { useState, useCallback, useMemo } from 'react';
import {
    View,
    Text,
    ScrollView,
    TouchableOpacity,
    ActivityIndicator,
    RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect, useSegments } from 'expo-router';
import type { ComponentProps } from 'react';
import { Colors, BorderRadius } from '@/lib/constants';
import { useTheme } from '@/lib/theme-context';
import { useAuth } from '@/lib/auth-context';
import { supabase } from '@/lib/supabase';
import { customerNote, formatMoneyAED } from '@/lib/presentation';
import { useLanguage } from '@/lib/language-context';
import { applicationReferenceFor } from '@/components/apply-offer/reference';
import { QuoteSummary, type Quote } from '@/components/apply-offer/QuoteSummary';
import { primaryActionColors } from '@/lib/ui-status-colors';

interface Application {
    id: string;
    status: string;
    quote_snapshot: Quote | null;
    monthly_savings: number;
    total_savings: number;
    new_rate: number;
    new_emi: number;
    admin_notes: string | null;
    rejection_reason: string | null;
    created_at: string;
    updated_at: string;
    documents: ApplicationDocument[];
    user_loan: {
        id: string;
        bank_name: string | null;
        loan_type: string;
        remaining_amount: number;
        interest_rate: number;
    } | null;
    bank_product: {
        id: string;
        name: string;
        bank: {
            name: string;
            is_islamic: boolean;
        } | null;
    } | null;
}

interface ApplicationDocument {
    id: string;
    application_id: string | null;
    document_type: string;
    file_name: string | null;
    status: string;
    created_at: string;
}

type IoniconName = ComponentProps<typeof Ionicons>['name'];
type ApplicationStatus = 'submitted' | 'under_review' | 'documents_required' | 'approved' | 'rejected';
type ApplicationFilter = 'all' | ApplicationStatus;
type RelatedOne<T> = T | T[] | null;
type ApplicationRow = Omit<Application, 'user_loan' | 'bank_product' | 'documents'> & {
    user_loan: RelatedOne<NonNullable<Application['user_loan']>>;
    bank_product: RelatedOne<NonNullable<Application['bank_product']>>;
};

function unwrapRelated<T>(value: RelatedOne<T>): T | null {
    if (Array.isArray(value)) return value[0] ?? null;
    return value;
}

function normalizeApplication(row: ApplicationRow, documents: ApplicationDocument[] = []): Application {
    return {
        ...row,
        documents,
        user_loan: unwrapRelated(row.user_loan),
        bank_product: unwrapRelated(row.bank_product),
    };
}

const STATUS_CONFIG: Record<string, { label: ApplicationStatus; color: string; icon: IoniconName; bg: string }> = {
    submitted: {
        label: 'submitted',
        color: '#3B82F6',
        icon: 'paper-plane',
        bg: '#3B82F620',
    },
    under_review: {
        label: 'under_review',
        color: '#F59E0B',
        icon: 'time',
        bg: '#F59E0B20',
    },
    documents_required: {
        label: 'documents_required',
        color: '#F97316',
        icon: 'document-text',
        bg: '#F9731620',
    },
    approved: {
        label: 'approved',
        color: '#10B981',
        icon: 'checkmark-circle',
        bg: '#10B98120',
    },
    rejected: {
        label: 'rejected',
        color: '#EF4444',
        icon: 'close-circle',
        bg: '#EF444420',
    },
};

const TIMELINE_STEPS = [
    { key: 'submitted', label: 'timelineSubmitted', fullLabel: 'timelineSubmittedFull' },
    { key: 'under_review', label: 'timelineReview', fullLabel: 'timelineReviewFull' },
    { key: 'documents_required', label: 'timelineDocuments', fullLabel: 'timelineDocumentsFull' },
    { key: 'sent_to_lender', label: 'timelineLender', fullLabel: 'timelineLenderFull' },
    { key: 'approved', label: 'timelineDecision', fullLabel: 'timelineDecisionFull' },
    { key: 'settlement', label: 'timelineSettlement', fullLabel: 'timelineSettlementFull' },
] as const;

const STATUS_PROGRESS: Record<string, number> = {
    submitted: 0,
    under_review: 1,
    documents_required: 2,
    approved: 4,
    rejected: 4,
};

const FILTERS: ApplicationFilter[] = ['all', 'submitted', 'under_review', 'documents_required', 'approved', 'rejected'];

export default function MyApplicationsScreen() {
    const [applications, setApplications] = useState<Application[]>([]);
    const [activeFilter, setActiveFilter] = useState<ApplicationFilter>('all');
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const { theme } = useTheme();
    const { t, language, isRtl } = useLanguage();
    const money = (amount: number) => formatMoneyAED(amount, language);
    const { user } = useAuth();
    const segments = useSegments();
    const showBackButton = segments[0] !== '(tabs)';

    const applicationStats = useMemo(() => ({
        all: applications.length,
        submitted: applications.filter(app => app.status === 'submitted').length,
        under_review: applications.filter(app => app.status === 'under_review').length,
        documents_required: applications.filter(app => app.status === 'documents_required').length,
        approved: applications.filter(app => app.status === 'approved').length,
        rejected: applications.filter(app => app.status === 'rejected').length,
    }), [applications]);

    const visibleApplications = useMemo(() => activeFilter === 'all'
        ? applications
        : applications.filter(app => app.status === activeFilter), [activeFilter, applications]);

    const summaryCopy = t('applications.count').replace('{count}', String(applications.length));
    const getBankMessage = (status: string, bankName: string, adminNotes: string | null, rejectionReason: string | null) => {
        const customerMessage = customerNote(status === 'rejected' ? rejectionReason : adminNotes);
        if (customerMessage) return customerMessage;
        const messageKey = status === 'documents_required' ? 'messageDocuments'
            : status === 'under_review' ? 'messageReview'
            : status === 'approved' ? 'messageApproved'
            : status === 'rejected' ? 'messageRejected' : 'messageSubmitted';
        return t(`applications.${messageKey}`).replace('{bank}', bankName);
    };
    const formatDocumentType = (type: string) => {
        const key = (['salary_certificate', 'bank_statement', 'emirates_id', 'passport'].includes(type) ? type : 'otherDocument') as 'salary_certificate' | 'bank_statement' | 'emirates_id' | 'passport' | 'otherDocument';
        return t(`applications.${key}`);
    };
    const documentStatus = (status: string) => {
        const key = status === 'verified' ? 'documentVerified' : status === 'rejected' ? 'documentRejected' : status === 'uploaded' ? 'documentUploaded' : 'documentPending';
        return t(`applications.${key}`);
    };

    const fetchApplications = useCallback(async () => {
        if (!user) {
            setLoading(false);
            setRefreshing(false);
            return;
        }
        try {
            const { data, error } = await supabase
                .from('refinance_applications')
                .select(`
                    id, status, quote_snapshot, monthly_savings, total_savings, new_rate, new_emi,
                    admin_notes, rejection_reason, created_at, updated_at,
                    user_loan:user_loans!refinance_applications_user_loan_id_fkey (
                        id, bank_name, loan_type, remaining_amount, interest_rate
                    ),
                    bank_product:bank_products!refinance_applications_bank_product_id_fkey (
                        id, name,
                        bank:banks!bank_products_bank_id_fkey (name, is_islamic)
                    )
                `)
                .eq('user_id', user.id)
                .order('created_at', { ascending: false });

            if (error) throw error;
            const rows = (data || []) as unknown as ApplicationRow[];
            const applicationIds = rows.map((row) => row.id);
            let documentsByApplication = new Map<string, ApplicationDocument[]>();

            if (applicationIds.length > 0) {
                const { data: documentRows, error: documentsError } = await supabase
                    .from('user_documents')
                    .select('id, application_id, document_type, file_name, status, created_at')
                    .eq('user_id', user.id)
                    .in('application_id', applicationIds)
                    .order('created_at', { ascending: false });

                if (!documentsError && documentRows) {
                    documentsByApplication = documentRows.reduce((map, document) => {
                        if (!document.application_id) return map;
                        const current = map.get(document.application_id) || [];
                        current.push(document as ApplicationDocument);
                        map.set(document.application_id, current);
                        return map;
                    }, new Map<string, ApplicationDocument[]>());
                }
            }

            setApplications(rows.map((row) => normalizeApplication(row, documentsByApplication.get(row.id) || [])));
        } catch {
            setApplications([]);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [user]);

    useFocusEffect(
        useCallback(() => {
            fetchApplications();
        }, [fetchApplications])
    );

    const formatDate = (dateStr: string) => {
        const d = new Date(dateStr);
        return d.toLocaleDateString(language === 'ar' ? 'ar-AE' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    };

    const formatTime = (dateStr: string) => {
        const d = new Date(dateStr);
        return d.toLocaleTimeString(language === 'ar' ? 'ar-AE' : 'en-GB', { hour: '2-digit', minute: '2-digit' });
    };

    if (loading) {
        return (
            <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.bg, justifyContent: 'center', alignItems: 'center' }}>
                <ActivityIndicator size="large" color={Colors.brand.emerald} />

            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.bg }}>
            {/* Header */}
            <View style={{ flexDirection: isRtl ? 'row-reverse' : 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 12 }}>
                {showBackButton && (
                    <TouchableOpacity onPress={() => router.back()} style={{ marginRight: 12, padding: 4 }}>
                        <Ionicons name="chevron-back" size={24} color={theme.colors.textPrimary} />
                    </TouchableOpacity>
                )}
                <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 20, fontWeight: '700', color: theme.colors.textPrimary, textAlign: isRtl ? 'right' : 'left' }}>
                        {t('applications.title')}
                    </Text>
                    <Text style={{ fontSize: 13, color: theme.colors.textSecondary, textAlign: isRtl ? 'right' : 'left' }}>
                        {t('applications.subtitle')}
                    </Text>
                </View>
            </View>

            <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingBottom: 32, paddingHorizontal: 20 }}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={() => {
                            setRefreshing(true);
                            fetchApplications();
                        }}
                        tintColor={Colors.brand.emerald}
                    />
                }
            >
                {applications.length === 0 ? (
                    <View style={{ paddingVertical: 60, alignItems: 'center' }}>
                        <View
                            style={{
                                width: 72,
                                height: 72,
                                borderRadius: 36,
                                backgroundColor: `${Colors.brand.emerald}15`,
                                alignItems: 'center',
                                justifyContent: 'center',
                                marginBottom: 16,
                            }}
                        >
                            <Ionicons name="documents-outline" size={36} color={Colors.brand.emerald} />
                        </View>
                        <Text style={{ fontSize: 18, fontWeight: '600', color: theme.colors.textPrimary }}>
                            {t('applications.empty')}
                        </Text>
                        <Text style={{ fontSize: 14, color: theme.colors.textSecondary, textAlign: 'center', marginTop: 8, maxWidth: 280 }}>
                            {t('applications.emptyDescription')}
                        </Text>
                        <TouchableOpacity
                            onPress={() => router.push('/(tabs)/offers')}
                            accessibilityRole="button"
                            activeOpacity={0.85}
                            style={{
                                marginTop: 24,
                                minHeight: 48,
                                minWidth: 160,
                                paddingHorizontal: 24,
                                paddingVertical: 14,
                                borderRadius: BorderRadius.md,
                                backgroundColor: primaryActionColors.background,
                                borderWidth: 1,
                                borderColor: primaryActionColors.border,
                                alignItems: 'center',
                                justifyContent: 'center',
                            }}
                        >
                            <Text style={{ fontSize: 15, fontWeight: '600', color: primaryActionColors.foreground }}>
                                {t('applications.browse')}
                            </Text>
                        </TouchableOpacity>
                    </View>
                ) : (
                    <>
                        <View
                            style={{
                                backgroundColor: theme.colors.card,
                                borderRadius: BorderRadius.lg,
                                borderWidth: 1,
                                borderColor: theme.colors.border,
                                padding: 14,
                                marginBottom: 14,
                            }}
                        >
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                                <View
                                    style={{
                                        width: 36,
                                        height: 36,
                                        borderRadius: 18,
                                        backgroundColor: applicationStats.documents_required > 0 ? '#F9731620' : `${Colors.brand.emerald}18`,
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                    }}
                                >
                                    <Ionicons
                                        name={applicationStats.documents_required > 0 ? 'alert-circle' : 'checkmark-circle'}
                                        size={19}
                                        color={applicationStats.documents_required > 0 ? '#F97316' : Colors.brand.emerald}
                                    />
                                </View>
                                <View style={{ flex: 1 }}>
                                    <Text style={{ fontSize: 15, fontWeight: '700', color: theme.colors.textPrimary }}>
                                        {summaryCopy}
                                    </Text>
                                    <Text style={{ fontSize: 12, color: theme.colors.textTertiary, marginTop: 2 }}>
                                        {applicationStats.documents_required > 0 ? t('applications.documentsNeededCount').replace('{count}', String(applicationStats.documents_required)) : t('applications.updates')}
                                    </Text>
                                </View>
                            </View>
                        </View>

                        <ScrollView
                            horizontal
                            showsHorizontalScrollIndicator={false}
                            contentContainerStyle={{ gap: 8, paddingBottom: 14 }}
                        >
                            {FILTERS.map((filter) => {
                                const selected = activeFilter === filter;
                                return (
                                    <TouchableOpacity
                                        key={filter}
                                        onPress={() => setActiveFilter(filter)}
                                        activeOpacity={0.8}
                                        style={{
                                            flexDirection: 'row',
                                            alignItems: 'center',
                                            gap: 7,
                                            paddingHorizontal: 13,
                                            paddingVertical: 12,
                                            minHeight: 44,
                                            borderRadius: 18,
                                            backgroundColor: selected ? Colors.brand.emerald : theme.colors.card,
                                            borderWidth: 1,
                                            borderColor: selected ? Colors.brand.emerald : theme.colors.border,
                                        }}
                                    >
                                        <Text style={{ fontSize: 13, fontWeight: '700', color: selected ? '#011819' : theme.colors.textSecondary }}>
                                            {t(`applications.${filter}`)}
                                        </Text>
                                        <View
                                            style={{
                                                minWidth: 20,
                                                height: 20,
                                                borderRadius: 10,
                                                paddingHorizontal: 6,
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                backgroundColor: selected ? 'rgba(255,255,255,0.18)' : theme.colors.cardElevated,
                                            }}
                                        >
                                            <Text style={{ fontSize: 11, fontWeight: '700', color: selected ? '#011819' : theme.colors.textTertiary }}>
                                                {applicationStats[filter]}
                                            </Text>
                                        </View>
                                    </TouchableOpacity>
                                );
                            })}
                        </ScrollView>

                        {visibleApplications.length === 0 ? (
                            <View style={{ paddingVertical: 42, alignItems: 'center' }}>
                                <Ionicons name="file-tray-outline" size={36} color={theme.colors.textTertiary} />
                                <Text style={{ fontSize: 15, fontWeight: '700', color: theme.colors.textPrimary, marginTop: 12 }}>
                                    {t('applications.nothing')}
                                </Text>
                                <Text style={{ fontSize: 13, color: theme.colors.textSecondary, marginTop: 4 }}>
                                    {t('applications.tryFilter')}
                                </Text>
                            </View>
                        ) : visibleApplications.map((app) => {
                        const statusConfig = STATUS_CONFIG[app.status] || STATUS_CONFIG.submitted;
                        const bankName = app.bank_product?.bank?.name || t('offers.bank');
                        const loanBank = app.user_loan?.bank_name || t('offers.bank');
                        const rawLoanType = app.user_loan?.loan_type || 'other';
                        const loanType = t(`offers.${(['personal', 'credit_card', 'auto', 'mortgage'].includes(rawLoanType) ? rawLoanType : 'other') as 'personal' | 'credit_card' | 'auto' | 'mortgage' | 'other'}`);
                        const progressIndex = STATUS_PROGRESS[app.status] ?? 0;
                        const bankMessage = getBankMessage(app.status, bankName, app.admin_notes, app.rejection_reason);
                        const needsDocuments = app.status === 'documents_required';
                        const latestDocument = app.documents[0];
                        const compactMessage = bankMessage;

                        return (
                            <View
                                key={app.id}
                                style={{
                                    backgroundColor: theme.colors.card,
                                    borderRadius: BorderRadius.lg,
                                    marginBottom: 16,
                                    borderWidth: 1,
                                    borderColor: theme.colors.border,
                                    overflow: 'hidden',
                                }}
                            >
                                <View style={{ padding: 16 }}>
                                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
                                        <View
                                            style={{
                                                flexDirection: 'row',
                                                alignItems: 'center',
                                                gap: 7,
                                                backgroundColor: statusConfig.bg,
                                                paddingHorizontal: 10,
                                                paddingVertical: 6,
                                                borderRadius: BorderRadius.sm,
                                            }}
                                        >
                                            <Ionicons name={statusConfig.icon} size={15} color={statusConfig.color} />
                                            <Text style={{ fontSize: 12, fontWeight: '800', color: statusConfig.color }}>
                                                {t(`applications.${statusConfig.label}`)}
                                            </Text>
                                        </View>
                                        <Text style={{ fontSize: 11, color: theme.colors.textTertiary }}>
                                            {t('applications.updated').replace('{date}', formatDate(app.updated_at))}
                                        </Text>
                                    </View>
                                    <Text style={{ fontSize: 11, fontWeight: '700', color: theme.colors.textTertiary, marginTop: -7, marginBottom: 14 }}>
                                        {t('applications.reference')}: {applicationReferenceFor(app.id)}
                                    </Text>

                                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 14 }}>
                                        <View style={{ flex: 1 }}>
                                            <Text style={{ fontSize: 11, color: theme.colors.textTertiary, marginBottom: 3 }}>
                                                {t('applications.current')}
                                            </Text>
                                            <Text style={{ fontSize: 16, fontWeight: '700', color: theme.colors.textPrimary }} numberOfLines={1}>
                                                {app.quote_snapshot ? app.quote_snapshot.debtIds.length + ' selected' : loanBank + ' ' + loanType}
                                            </Text>
                                        </View>
                                        <View
                                            style={{
                                                width: 28,
                                                height: 28,
                                                borderRadius: 14,
                                                backgroundColor: `${Colors.brand.emerald}15`,
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                            }}
                                        >
                                            <Ionicons name="arrow-forward" size={16} color={Colors.brand.emerald} />
                                        </View>
                                        <View style={{ flex: 1 }}>
                                            <Text style={{ fontSize: 11, color: theme.colors.textTertiary, marginBottom: 3 }}>
                                                {t('applications.offer')}
                                            </Text>
                                            <Text style={{ fontSize: 16, fontWeight: '700', color: theme.colors.textPrimary }} numberOfLines={1}>
                                                {bankName}
                                            </Text>
                                        </View>
                                    </View>

                                    {app.quote_snapshot ? <QuoteSummary quote={app.quote_snapshot} /> : (
                                    <View
                                        style={{
                                            flexDirection: 'row',
                                            backgroundColor: `${Colors.brand.emerald}08`,
                                            borderRadius: BorderRadius.md,
                                            paddingVertical: 12,
                                            paddingHorizontal: 10,
                                            gap: 6,
                                        }}
                                    >
                                        <View style={{ flex: 1 }}>
                                            <Text style={{ fontSize: 10, color: theme.colors.textTertiary, marginBottom: 2 }}>
                                                {t('applications.monthlySaving')}
                                            </Text>
                                            <Text style={{ fontSize: 15, fontWeight: '700', color: Colors.brand.emerald }}>
                                                {money(app.monthly_savings)}
                                            </Text>
                                        </View>
                                        <View style={{ width: 1, backgroundColor: theme.colors.border }} />
                                        <View style={{ flex: 1, alignItems: 'center' }}>
                                            <Text style={{ fontSize: 10, color: theme.colors.textTertiary, marginBottom: 2 }}>
                                                {t('applications.newRate')}
                                            </Text>
                                            <Text style={{ fontSize: 15, fontWeight: '700', color: theme.colors.textPrimary }}>
                                                {app.new_rate}%
                                            </Text>
                                        </View>
                                        <View style={{ width: 1, backgroundColor: theme.colors.border }} />
                                        <View style={{ flex: 1, alignItems: 'flex-end' }}>
                                            <Text style={{ fontSize: 10, color: theme.colors.textTertiary, marginBottom: 2 }}>
                                                {t('applications.totalSavings')}
                                            </Text>
                                            <Text style={{ fontSize: 15, fontWeight: '700', color: Colors.brand.emerald }}>
                                                {money(app.total_savings)}
                                            </Text>
                                        </View>
                                    </View>

                                    )}
                                    <View
                                        style={{
                                            backgroundColor: needsDocuments ? '#F9731610' : theme.colors.cardElevated,
                                            borderRadius: BorderRadius.md,
                                            padding: 12,
                                            marginTop: 12,
                                            flexDirection: 'row',
                                            gap: 8,
                                        }}
                                    >
                                        <Ionicons
                                            name={app.status === 'rejected' ? 'information-circle' : needsDocuments ? 'document-text' : 'chatbubble-ellipses'}
                                            size={17}
                                            color={statusConfig.color}
                                            style={{ marginTop: 1 }}
                                        />
                                        <Text style={{ fontSize: 13, lineHeight: 19, color: theme.colors.textSecondary, flex: 1 }}>
                                            {compactMessage}
                                        </Text>
                                    </View>

                                    {(needsDocuments || app.documents.length > 0) && (
                                        <TouchableOpacity
                                            activeOpacity={0.85}
                                            onPress={() => router.push({
                                                pathname: '/application-documents' as any,
                                                params: { applicationId: app.id, bankName },
                                            })}
                                            style={{
                                                marginTop: 12,
                                                borderRadius: BorderRadius.md,
                                                borderWidth: 1,
                                                borderColor: needsDocuments ? '#F9731640' : theme.colors.border,
                                                padding: 12,
                                                flexDirection: 'row',
                                                alignItems: 'center',
                                                gap: 12,
                                            }}
                                        >
                                            <View
                                                style={{
                                                    width: 36,
                                                    height: 36,
                                                    borderRadius: 18,
                                                    backgroundColor: needsDocuments ? '#F9731620' : `${Colors.brand.emerald}15`,
                                                    alignItems: 'center',
                                                    justifyContent: 'center',
                                                }}
                                            >
                                                <Ionicons name={needsDocuments ? 'cloud-upload-outline' : 'folder-open'} size={18} color={needsDocuments ? '#F97316' : Colors.brand.emerald} />
                                            </View>
                                            <View style={{ flex: 1 }}>
                                                <Text style={{ fontSize: 13, fontWeight: '800', color: theme.colors.textPrimary }}>
                                                    {needsDocuments ? t('applications.documentsRequested') : t('applications.documentsUploaded').replace('{count}', String(app.documents.length))}
                                                </Text>
                                                <Text style={{ fontSize: 12, color: theme.colors.textTertiary, marginTop: 2 }} numberOfLines={1}>
                                                    {latestDocument ? t('applications.latestDocument').replace('{document}', formatDocumentType(latestDocument.document_type)).replace('{status}', documentStatus(latestDocument.status)) : t('applications.uploadHelp')}
                                                </Text>
                                            </View>
                                            <View
                                                style={{
                                                    paddingHorizontal: 11,
                                                    paddingVertical: 7,
                                                    borderRadius: BorderRadius.sm,
                                                    backgroundColor: needsDocuments ? '#F97316' : `${Colors.brand.emerald}20`,
                                                }}
                                            >
                                                <Text style={{ fontSize: 12, fontWeight: '800', color: needsDocuments ? '#011819' : Colors.brand.emerald }}>
                                                    {needsDocuments ? t('applications.upload') : t('applications.view')}
                                                </Text>
                                            </View>
                                        </TouchableOpacity>
                                    )}

                                    <View style={{ marginTop: 16, paddingTop: 14, borderTopWidth: 1, borderTopColor: theme.colors.border }}>
                                        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                                        {TIMELINE_STEPS.map((step, index) => {
                                            const isRejectedDecision = app.status === 'rejected' && step.key === 'approved';
                                            const isComplete = index < progressIndex || app.status === 'approved';
                                            const isActive = index === progressIndex && app.status !== 'approved';
                                            const dotColor = isRejectedDecision ? Colors.error : isComplete ? Colors.brand.emerald : isActive ? statusConfig.color : theme.colors.border;
                                            return (
                                                <View key={step.key} style={{ flex: 1, alignItems: 'center' }}>
                                                    <View style={{ flexDirection: 'row', alignItems: 'center', width: '100%' }}>
                                                        {index > 0 && (
                                                            <View style={{ flex: 1, height: 2, backgroundColor: index <= progressIndex ? `${Colors.brand.emerald}80` : theme.colors.border }} />
                                                        )}
                                                        <View
                                                            style={{
                                                                width: 22,
                                                                height: 22,
                                                                borderRadius: 11,
                                                                backgroundColor: dotColor,
                                                                alignItems: 'center',
                                                                justifyContent: 'center',
                                                            }}
                                                        >
                                                            {(isComplete || isRejectedDecision) && (
                                                                <Ionicons name={isRejectedDecision ? 'close' : 'checkmark'} size={12} color={isRejectedDecision ? "#fff" : "#011819"} />
                                                            )}
                                                        </View>
                                                        {index < TIMELINE_STEPS.length - 1 && (
                                                            <View style={{ flex: 1, height: 2, backgroundColor: index < progressIndex ? `${Colors.brand.emerald}80` : theme.colors.border }} />
                                                        )}
                                                    </View>
                                                    <Text
                                                        style={{
                                                            fontSize: 10,
                                                            fontWeight: isActive || isComplete || isRejectedDecision ? '700' : '600',
                                                            color: isActive || isComplete || isRejectedDecision ? theme.colors.textPrimary : theme.colors.textTertiary,
                                                            marginTop: 6,
                                                        }}
                                                        numberOfLines={1}
                                                        accessibilityLabel={t(`applications.${step.fullLabel}`)}
                                                    >
                                                        {t(`applications.${isRejectedDecision ? 'timelineDecision' : step.label}`)}
                                                    </Text>
                                                </View>
                                            );
                                        })}
                                        </View>
                                        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 12 }}>
                                            <Text style={{ fontSize: 11, color: theme.colors.textTertiary }}>
                                                {t('applications.lastUpdate').replace('{time}', formatTime(app.updated_at))}
                                            </Text>
                                        </View>
                                    </View>
                                </View>
                            </View>
                        );
                    })}
                    </>
                )}
            </ScrollView>
        </SafeAreaView>
    );
}
