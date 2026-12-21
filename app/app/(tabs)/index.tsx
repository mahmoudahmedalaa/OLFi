import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Spacing, Typography } from '@/lib/constants';
import { useTheme } from '@/lib/theme-context';
import { useLanguage } from '@/lib/language-context';
import { useAuth } from '@/lib/auth-context';
import { getLocalizedName, getInitials } from '@/lib/presentation';
import { quoteKey } from '@/lib/quotes';

import { useDashboardData } from '@/hooks/useDashboardData';
import { DebtSummaryCard } from '@/components/dashboard/DebtSummaryCard';
import { FinancialHealthCard } from '@/components/dashboard/FinancialHealthCard';
import { QuickActionCard } from '@/components/dashboard/QuickActionCard';

export default function DashboardScreen() {
  const { theme } = useTheme();
  const { t, language, isRtl } = useLanguage();
  const { user } = useAuth();
  const [quickActionsExpanded, setQuickActionsExpanded] = useState(false);
  const insets = useSafeAreaInsets();
  const {
    loading,
    refreshing,
    setRefreshing,
    firstName,
    unreadCount,
    activeLoans,
    totalDebt,
    totalEmi,
    dtiRatio,
    healthScore,
    bestQuote,
    failed,
    fetchLoans,
  } = useDashboardData();

  const displayName = getLocalizedName(firstName, language, user?.email);
  const initials = getInitials(displayName);
  const savingsOffer = !loading && !refreshing && bestQuote && bestQuote.quote.netSavings > 0
    && bestQuote.quote.monthlySavings > 0 ? bestQuote : null;
  const viewSavingsBreakdown = savingsOffer ? () => router.push({
    pathname: '/offer-details',
    params: {
      productId: savingsOffer.product.id,
      loanIds: savingsOffer.quote.debtIds.join(','),
      quoteKey: quoteKey(savingsOffer.quote),
      section: 'savings',
    },
  }) : undefined;

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.bg }}>
      <ScrollView
        contentContainerStyle={{
          paddingTop: insets.top + Spacing.md,
          paddingBottom: 120,
        }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              fetchLoans();
            }}
            tintColor={Colors.brand.emerald}
          />
        }
      >
        {/* ── Inline Greeting Row ── */}
        <View
          style={{
            flexDirection: isRtl ? 'row-reverse' : 'row',
            alignItems: 'center',
            paddingHorizontal: Spacing.xl,
            marginBottom: Spacing.xl,
          }}
        >
          {/* Avatar */}
          <View
            style={{
              width: 44,
              height: 44,
              borderRadius: 22,
              backgroundColor: Colors.brand.emerald + '20',
              alignItems: 'center',
              justifyContent: 'center',
              marginRight: isRtl ? 0 : Spacing.md,
              marginLeft: isRtl ? Spacing.md : 0,
            }}
          >
            <Text
              style={{
                ...Typography.captionBold,
                color: Colors.brand.emerald,
              }}
            >
              {initials}
            </Text>
          </View>

          {/* Greeting Text */}
          <View style={{ flex: 1 }}>
            <Text
              style={{
                ...Typography.caption,
                color: theme.colors.textSecondary,
                textAlign: isRtl ? 'right' : 'left',
              }}
            >
              {t('dashboard.greeting')} 👋
            </Text>
            <Text
              style={{
                ...Typography.h1,
                color: theme.colors.textPrimary,
                marginTop: 2,
                textAlign: isRtl ? 'right' : 'left',
              }}
            >
              {displayName}
            </Text>
          </View>

          {/* Notification Bell */}
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={t('profile.notifications')}
            style={{
              width: 44,
              height: 44,
              borderRadius: 22,
              backgroundColor: theme.colors.card,
              alignItems: 'center',
              justifyContent: 'center',
              borderWidth: 1,
              borderColor: theme.colors.border,
            }}
            onPress={() => router.push('/notifications' as any)}
          >
            <Ionicons name="notifications-outline" size={20} color={theme.colors.textPrimary} />
            {unreadCount > 0 && (
              <View style={{
                position: 'absolute', top: 6, right: 6, width: 16, height: 16, borderRadius: 8,
                backgroundColor: Colors.error, alignItems: 'center', justifyContent: 'center',
              }}>
                <Text style={{ fontSize: 9, fontWeight: '700', color: '#fff' }}>
                  {unreadCount > 9 ? '9+' : unreadCount}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        </View>


        {/* ── Total Debt Summary Card ── */}
        <View style={{ paddingHorizontal: Spacing.xl, marginBottom: Spacing.xl }}>
          {failed ? (
            <Text style={{ color: theme.colors.textPrimary }} onPress={fetchLoans}>
              {language === 'ar' ? 'تعذر تحميل الديون. اضغط للمحاولة مجددًا.' : 'Couldn’t load debts. Tap to retry.'}
            </Text>
          ) : <DebtSummaryCard
            potentialMonthlySavings={savingsOffer?.quote.monthlySavings ?? 0}
            theme={theme}
            loading={loading}
            totalDebt={totalDebt}
            totalEmi={totalEmi}
            activeLiabilities={activeLoans.length}
            onViewSavings={viewSavingsBreakdown}
          />}
        </View>

        {/* ── Financial Health Report Card ── */}
        {activeLoans.length > 0 && (
          <View style={{ paddingHorizontal: Spacing.xl, marginBottom: Spacing['2xl'] }}>
            <Text
              style={{
                ...Typography.h3,
                color: theme.colors.textPrimary,
                marginBottom: Spacing.lg,
              }}
            >
              {t('dashboard.financialHealth')}
            </Text>
            <FinancialHealthCard
              theme={theme}
              healthScore={healthScore}
              dtiRatio={dtiRatio}
              totalEmi={totalEmi}
              router={router}
            />
          </View>
        )}

        {/* ── Quick Actions ── */}
        <View style={{ paddingHorizontal: Spacing.xl, marginBottom: Spacing['2xl'] }}>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityState={{ expanded: quickActionsExpanded }}
            onPress={() => setQuickActionsExpanded((expanded) => !expanded)}
            style={{
              minHeight: 56,
              flexDirection: isRtl ? 'row-reverse' : 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingVertical: Spacing.md,
              paddingHorizontal: Spacing.lg,
              borderRadius: 16,
              borderWidth: 1,
              borderColor: theme.colors.border,
              backgroundColor: theme.colors.card,
              marginBottom: quickActionsExpanded ? Spacing.md : 0,
            }}
          >
            <Text style={{ ...Typography.bodyBold, color: theme.colors.textPrimary }}>
              {t('dashboard.quickActions')}
            </Text>
            <Ionicons
              name={quickActionsExpanded ? 'chevron-up' : 'chevron-down'}
              size={20}
              color={theme.colors.textSecondary}
            />
          </TouchableOpacity>
          {quickActionsExpanded && (
            <View style={{ flexDirection: isRtl ? 'row-reverse' : 'row', flexWrap: 'wrap', gap: Spacing.md }}>
              <QuickActionCard
                icon="add-circle"
                label={t('dashboard.addFinance')}
                color={Colors.brand.emerald}
                theme={theme}
                onPress={() => router.push('/add-loan' as any)}
              />
              <QuickActionCard
                icon="calculator"
                label={t('dashboard.calculator')}
                color={Colors.brand.teal}
                theme={theme}
                onPress={() => router.push('/calculator' as any)}
              />
              <QuickActionCard
                icon="swap-horizontal"
                label={t('dashboard.compare')}
                color={Colors.info}
                theme={theme}
                onPress={() => router.push('/(tabs)/offers')}
              />
              <QuickActionCard
                icon="school-outline"
                label={t('dashboard.shariaCenter')}
                color={Colors.brand.emerald}
                theme={theme}
                onPress={() => router.push('/sharia-center' as any)}
              />
            </View>
          )}
        </View>

      </ScrollView>
    </View>
  );
}
