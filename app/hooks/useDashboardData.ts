import { useState, useCallback, useRef } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth-context';
import { useFocusEffect } from 'expo-router';
import { calculateDebtToIncome, getHealthScore } from '@/lib/refinance-calculator';
import { fetchProducts, fetchUserLoans, type UserLoan } from '@/lib/quotes';

import { strategies, type Option } from '@/lib/strategy';

export function useDashboardData() {
    const { user } = useAuth();
    const [activeLoans, setLoans] = useState<UserLoan[]>([]);
    const [bestQuote, setBestQuote] = useState<Option | null>(null);
    const [loading, setLoading] = useState(true);
    const [failed, setFailed] = useState(false);
    const [refreshing, setRefreshing] = useState(false);
    const [firstName, setFirstName] = useState('User');
    const [unreadCount, setUnreadCount] = useState(0);
    const [salary, setSalary] = useState<number | null>(null);
    const generation = useRef(0);

    const fetchLoans = useCallback(async () => {
        const request = ++generation.current;
        setSalary(null);
        setBestQuote(null);
        setLoans([]);
        setFailed(false);
        setLoading(true);
        if (!user) return;
        try {
            const [loans, products, profile, notifications] = await Promise.all([
                fetchUserLoans(user.id),
                fetchProducts().catch(() => []),
                supabase.from('profiles').select('first_name, full_name, salary').eq('id', user.id).maybeSingle(),
                supabase.from('notifications').select('*', { count: 'exact', head: true })
                    .eq('user_id', user.id).eq('is_read', false),
            ]);
            if (request !== generation.current) return;
            setLoans(loans);
            const { save, limited } = strategies(loans, products, profile.data?.salary ?? null);
            setBestQuote(!limited && save && save.quote.monthlySavings > 0 &&
                save.loans.every(loan => loan.remaining_as_of === save.quote.valuationDate) ? save : null);
            setUnreadCount(notifications.count ?? 0);
            const data = profile.data;
            setFirstName(data?.first_name || data?.full_name?.split(' ')[0] || user.user_metadata?.first_name || user.email?.split('@')[0] || 'User');
            const income = Number(data?.salary);
            setSalary(Number.isFinite(income) && income > 0 ? income : null);
        } catch {
            if (request === generation.current) setFailed(true);
        } finally {
            if (request === generation.current) {
                setLoading(false);
                setRefreshing(false);
            }
        }
    }, [user]);

    useFocusEffect(useCallback(() => {
        void fetchLoans();
        return () => { generation.current++; };
    }, [fetchLoans]));

    const totalDebt = activeLoans.reduce((sum, l) => sum + l.remaining_amount, 0);
    const totalEmi = activeLoans.reduce((sum, l) => sum + l.monthly_emi, 0);
    const dtiRatio = salary && activeLoans.every(l => Number.isFinite(l.monthly_emi) && l.monthly_emi > 0)
        ? calculateDebtToIncome(totalEmi, salary) : null;
    const healthScore = dtiRatio !== null ? getHealthScore(dtiRatio) : null;
    return {
        activeLoans, loading, failed, refreshing, setRefreshing, firstName, unreadCount,
        totalDebt, totalEmi, dtiRatio, healthScore, bestQuote, fetchLoans,
    };
}
