import { useState, useCallback, useMemo, useRef } from 'react';
import { useFocusEffect } from 'expo-router';
import { useAuth } from '@/lib/auth-context';
import { useLanguage } from '@/lib/language-context';
import { fetchProducts, fetchUserLoans, rankQuotes, quoteKey, type BankProduct, type UserLoan } from '@/lib/quotes';
import { supabase } from '@/lib/supabase';
export type { BankProduct, UserLoan } from '@/lib/quotes';

function offersFor(loans: UserLoan[], products: BankProduct[], salary: number | null) {
    return rankQuotes(loans, products, salary).map(({ product, quote }) => ({
        ...quote,
        quoteKey: quoteKey(quote),
        productId: product.id,
        productData: product,
        bankName: product.bank?.name,
        productName: product.name,
        loanIds: quote.debtIds,
    }));
}

export type ConsolidationOffer = ReturnType<typeof offersFor>[number];
export interface PersonalizedRecommendation {
    loan: UserLoan;
    topOffers: ConsolidationOffer[];
}

export type OfferMatchMode = 'portfolio' | 'single_debt' | 'consolidation';

export function useOffersData() {
    const { user } = useAuth();
    const { t } = useLanguage();
    const [selectedOffer, setSelectedOffer] = useState<string | null>(null);
    const [products, setProducts] = useState<BankProduct[]>([]);
    const [salary, setSalary] = useState<number | null>(null);
    const [userLoans, setUserLoans] = useState<UserLoan[]>([]);
    const [recommendations, setRecommendations] = useState<PersonalizedRecommendation[]>([]);
    const [failed, setFailed] = useState(false);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [activeFilters, setActiveFilters] = useState<string[]>([]);
    const [selectedBanks, setSelectedBanks] = useState<string[]>([]);
    const [selectedLoanIds, setSelectedLoanIds] = useState<Set<string>>(new Set());
    const selectionAccount = useRef<string | null>(null);
    const currentAccount = useRef(user?.id ?? null);
    currentAccount.current = user?.id ?? null;
    const selectionTouched = useRef(false);
    const loadRequest = useRef(0);
    const toggleLoanSelection = useCallback((loanId: string) => {
        selectionTouched.current = true;
        setSelectedLoanIds(prev => {
            const next = new Set(prev);
            if (next.has(loanId)) next.delete(loanId);
            else next.add(loanId);
            return next;
        });
    }, []);

    const selectAllLoans = useCallback(() => {
        selectionTouched.current = true;
        if (selectedLoanIds.size === userLoans.length) {
            setSelectedLoanIds(new Set());
        } else {
            setSelectedLoanIds(new Set(userLoans.map(l => l.id)));
        }
    }, [selectedLoanIds.size, userLoans]);

    const toggleFilter = useCallback((key: string) => {
        setActiveFilters((prev) =>
            prev.includes(key) ? prev.filter((f) => f !== key) : [...prev, key]
        );
    }, []);

    const toggleBank = useCallback((bankName: string) => {
        setSelectedBanks((prev) =>
            prev.includes(bankName)
                ? prev.filter((b) => b !== bankName)
                : [...prev, bankName]
        );
    }, []);

    const clearAllFilters = useCallback(() => {
        setActiveFilters([]);
        setSelectedBanks([]);
    }, []);

    const loadAll = useCallback(async () => {
        const account = user?.id ?? null;
        const request = ++loadRequest.current;
        try {
            const [prods, loans, profile] = await Promise.all([
                fetchProducts(), account ? fetchUserLoans(account) : [],
                account ? supabase.from('profiles').select('salary').eq('id', account).maybeSingle() : null,
            ]);
            if (profile?.error) throw profile.error;
            const income = profile?.data?.salary ?? null;
            if (currentAccount.current !== account || loadRequest.current !== request) return;
            setFailed(false);
            setSalary(income);
            setProducts(prods);
            setUserLoans(loans);
            if (selectionAccount.current !== account || !selectionTouched.current) {
                selectionAccount.current = account;
                selectionTouched.current = false;
                setSelectedLoanIds(new Set(loans.map(loan => loan.id)));
            } else {
                // Refresh keeps an explicit clear and removes stale debt IDs.
                setSelectedLoanIds(previous => new Set(loans.filter(loan => previous.has(loan.id)).map(loan => loan.id)));
            }
            setRecommendations(loans.map(loan => ({ loan, topOffers: offersFor([loan], prods, income) })));
        } catch (e) {
            if (currentAccount.current !== account || loadRequest.current !== request) return;
            setFailed(true);
            setProducts([]);
            setUserLoans([]);
            setRecommendations([]);
            console.error('Failed to load data:', e);
        } finally {
            if (currentAccount.current === account && loadRequest.current === request) {
                setLoading(false);
                setRefreshing(false);
            }
        }
    }, [user?.id]);

    useFocusEffect(useCallback(() => {
        setLoading(true);
        void loadAll();
        return () => { loadRequest.current++; };
    }, [loadAll]));

    const consolidationOffers = useMemo(() => {
        const selected = userLoans.filter(loan => selectedLoanIds.has(loan.id));
        return selected.length >= 2 ? offersFor(selected, products, salary) : [];
    }, [selectedLoanIds, userLoans, products, salary]);

    const matchMode: OfferMatchMode = selectedLoanIds.size === userLoans.length && userLoans.length > 1
        ? 'portfolio'
        : selectedLoanIds.size === 1
            ? 'single_debt'
            : 'consolidation';

    const comparisonLoanId = matchMode === 'single_debt'
        ? Array.from(selectedLoanIds)[0]
        : undefined;

    const matchedProducts = useMemo(() => {
        if (!comparisonLoanId) return [];
        const recommendation = recommendations.find((candidate) => candidate.loan.id === comparisonLoanId);
        return recommendation?.topOffers.map((offer) => offer.productData) ?? [];
    }, [comparisonLoanId, recommendations]);

    const matchingContext = useMemo(() => {
        if (matchMode === 'portfolio') return t('offers.allContext').replace('{count}', String(userLoans.length));
        if (matchMode === 'consolidation') return t('offers.selectedContext').replace('{count}', String(selectedLoanIds.size));
        return t('offers.singleContext');
    }, [matchMode, selectedLoanIds.size, userLoans.length, t]);

    const filteredProducts = products.filter((p) => {
        // Bank filter
        if (selectedBanks.length > 0) {
            if (!p.bank?.name || !selectedBanks.includes(p.bank.name)) return false;
        }

        // Feature filters
        for (const filter of activeFilters) {
            const featureMatch = p.features?.some((f) =>
                f.toLowerCase().includes(filter.replace(/_/g, ' '))
            );
            if (!featureMatch) return false;
        }
        return true;
    });

    return {
        selectedOffer,
        setSelectedOffer,
        products,
        salary,
        failed,
        userLoans,
        recommendations,
        loading,
        refreshing,
        setRefreshing,
        activeFilters,
        selectedBanks,
        selectedLoanIds,
        consolidationOffers,
        filteredProducts,
        matchMode,
        matchingContext,
        matchedProducts,
        comparisonLoanId,
        toggleLoanSelection,
        selectAllLoans,
        toggleFilter,
        toggleBank,
        clearAllFilters,
        loadAll,
    };
}
