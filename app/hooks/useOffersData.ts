import { useState, useEffect, useCallback, useMemo } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth-context';
import {
    calculateRefinanceOffer,
    rankOffers,
    calculateConsolidationOffers,
    type LoanDetails,
    type BankOffer,
    type RefinanceResult,
} from '@/lib/refinance-calculator';
import { calculateDemoOffersForDebts, isDemoCustomer, type DemoOfferKey } from '@/lib/demo-data';

export interface BankProduct {
    id: string;
    name: string;
    product_type: string;
    interest_rate_min: number | null;
    interest_rate_max: number | null;
    min_amount: number | null;
    max_amount: number | null;
    max_tenure_months: number | null;
    processing_fee_pct: number | null;
    early_settlement_fee_pct: number | null;
    features: string[];
    bank: {
        id: string;
        name: string;
        is_islamic: boolean;
    };
}

export interface UserLoan {
    id: string;
    bank_name: string | null;
    loan_type: string;
    remaining_amount: number;
    interest_rate: number;
    monthly_emi: number;
    tenure_months: number;
}

export interface PersonalizedRecommendation {
    loan: UserLoan;
    topOffers: (RefinanceResult & { productData: BankProduct })[];
}

export type ConsolidationOffer = RefinanceResult & {
    productData?: BankProduct;
    demoOfferKey?: DemoOfferKey;
    badge?: string;
    reasons?: string[];
    loanIds?: string[];
};

export type OfferMatchMode = 'portfolio' | 'single_debt' | 'consolidation';

export function useOffersData() {
    const { user } = useAuth();
    const [selectedOffer, setSelectedOffer] = useState<string | null>(null);
    const [products, setProducts] = useState<BankProduct[]>([]);
    const [userLoans, setUserLoans] = useState<UserLoan[]>([]);
    const [recommendations, setRecommendations] = useState<PersonalizedRecommendation[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [activeFilters, setActiveFilters] = useState<string[]>([]);
    const [selectedBanks, setSelectedBanks] = useState<string[]>([]);
    const [selectedLoanIds, setSelectedLoanIds] = useState<Set<string>>(new Set());
    const [consolidationOffers, setConsolidationOffers] = useState<ConsolidationOffer[]>([]);
    const demoCustomer = isDemoCustomer(user?.email);

    const toggleLoanSelection = useCallback((loanId: string) => {
        setSelectedLoanIds(prev => {
            const next = new Set(prev);
            if (next.has(loanId)) next.delete(loanId);
            else next.add(loanId);
            return next;
        });
    }, []);

    const selectAllLoans = useCallback(() => {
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

    const fetchProducts = useCallback(async () => {
        try {
            const { data, error } = await supabase
                .from('bank_products')
                .select(`
                    id, name, product_type,
                    interest_rate_min, interest_rate_max,
                    min_amount, max_amount, max_tenure_months,
                    processing_fee_pct, early_settlement_fee_pct, features,
                    bank:banks!bank_products_bank_id_fkey (id, name, is_islamic)
                `)
                .eq('is_active', true)
                .order('interest_rate_min', { ascending: true });

            if (error) throw error;

            const transformed = (data || []).map((item: any) => ({
                ...item,
                bank: item.bank,
                features: Array.isArray(item.features) ? item.features : [],
            }));

            return transformed as BankProduct[];
        } catch (e) {
            console.error('Failed to fetch products:', e);
            return [];
        }
    }, []);

    const fetchUserLoans = useCallback(async () => {
        if (!user) return [];
        try {
            const { data, error } = await supabase
                .from('user_loans')
                .select('id, bank_name, loan_type, remaining_amount, interest_rate, monthly_emi, tenure_months')
                .eq('user_id', user.id)
                .eq('status', 'active');

            if (error) throw error;
            return (data || []) as UserLoan[];
        } catch (e) {
            console.error('Failed to fetch user loans:', e);
            return [];
        }
    }, [user]);

    const computeRecommendations = useCallback(
        (loans: UserLoan[], prods: BankProduct[]): PersonalizedRecommendation[] => {
            if (loans.length === 0 || prods.length === 0) return [];

            const recs: PersonalizedRecommendation[] = [];

            for (const loan of loans) {
                const loanDetails: LoanDetails = {
                    remainingAmount: loan.remaining_amount,
                    interestRate: loan.interest_rate,
                    monthlyEmi: loan.monthly_emi,
                    remainingMonths: loan.tenure_months,
                };

                const bankOffers: BankOffer[] = prods.map((p) => ({
                    productId: p.id,
                    bankName: p.bank?.name || 'Unknown',
                    productName: p.name,
                    interestRateMin: p.interest_rate_min || 0,
                    interestRateMax: p.interest_rate_max || 0,
                    processingFeePct: p.processing_fee_pct,
                    earlysettlementFeePct: p.early_settlement_fee_pct,
                    maxTenureMonths: p.max_tenure_months,
                    minAmount: p.min_amount,
                    maxAmount: p.max_amount,
                    isIslamic: p.bank?.is_islamic || false,
                    features: p.features?.map((f: any) => (typeof f === 'string' ? f : '')) || [],
                }));

                const results: RefinanceResult[] = [];
                for (const offer of bankOffers) {
                    const result = calculateRefinanceOffer(loanDetails, offer);
                    if (result && result.monthlySavings > 0) {
                        results.push(result);
                    }
                }

                const ranked = rankOffers(results);
                if (ranked.length > 0) {
                    const topOffers = ranked.slice(0, 3).map((r) => ({
                        ...r,
                        productData: prods.find((p) => p.id === r.productId)!,
                    }));
                    recs.push({ loan, topOffers });
                }
            }

            return recs;
        },
        []
    );

    const loadAll = useCallback(async () => {
        try {
            const [prods, loans] = await Promise.all([fetchProducts(), fetchUserLoans()]);
            setProducts(prods);
            setUserLoans(loans);
            setRecommendations(computeRecommendations(loans, prods));
        } catch (e) {
            console.error('Failed to load data:', e);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [fetchProducts, fetchUserLoans, computeRecommendations, demoCustomer]);

    useEffect(() => {
        loadAll();
    }, [loadAll]);

    useEffect(() => {
        const selectedLoans = selectedLoanIds.size === 0
            ? userLoans
            : userLoans.filter((loan) => selectedLoanIds.has(loan.id));

        if (selectedLoans.length < 2 || products.length === 0) {
            setConsolidationOffers([]);
            return;
        }

        if (demoCustomer) {
            const loanIds = selectedLoans.map((loan) => loan.id);
            const calculatedOffers = calculateDemoOffersForDebts(selectedLoans.map((loan) => ({
                remainingAmount: loan.remaining_amount,
                monthlyPayment: loan.monthly_emi,
                remainingMonths: loan.tenure_months,
            })));
            const demoResults: ConsolidationOffer[] = calculatedOffers.map((offer) => {
                const savedProduct = products.find((product) => product.id === offer.productId);
                const productData: BankProduct = savedProduct
                    ? {
                        ...savedProduct,
                        name: offer.productName,
                        interest_rate_min: offer.annualProfitRate,
                        interest_rate_max: offer.annualProfitRate,
                        max_tenure_months: offer.tenureMonths,
                        processing_fee_pct: offer.processingFeePercent,
                    }
                    : {
                        id: offer.productId,
                        name: offer.productName,
                        product_type: 'personal',
                        interest_rate_min: offer.annualProfitRate,
                        interest_rate_max: offer.annualProfitRate,
                        min_amount: offer.refinanceAmount,
                        max_amount: offer.refinanceAmount,
                        max_tenure_months: offer.tenureMonths,
                        processing_fee_pct: offer.processingFeePercent,
                        early_settlement_fee_pct: 1,
                        features: offer.reasons,
                        bank: {
                            id: `demo-${offer.key}`,
                            name: offer.bankName,
                            is_islamic: true,
                        },
                    };

                return {
                    productId: offer.productId,
                    bankName: offer.bankName,
                    productName: offer.productName,
                    newRate: offer.annualProfitRate,
                    newEmi: offer.newMonthlyPayment,
                    newTenureMonths: offer.tenureMonths,
                    monthlySavings: offer.monthlySaving,
                    totalSavings: offer.estimatedNetSaving,
                    processingFee: offer.processingFee,
                    netSavings: offer.estimatedNetSaving,
                    breakEvenMonths: Math.ceil(offer.processingFee / offer.monthlySaving),
                    savingsPercentage: offer.burdenReductionPercent,
                    isIslamic: true,
                    features: offer.reasons,
                    productData,
                    demoOfferKey: offer.key,
                    badge: offer.badge,
                    reasons: offer.reasons,
                    loanIds,
                };
            });
            setConsolidationOffers(demoResults);
            return;
        }

        const loanDetails: LoanDetails[] = selectedLoans.map(l => ({
            remainingAmount: l.remaining_amount,
            interestRate: l.interest_rate,
            monthlyEmi: l.monthly_emi,
            remainingMonths: l.tenure_months,
        }));

        const bankOffers: BankOffer[] = products.map(p => ({
            productId: p.id,
            bankName: p.bank?.name || 'Unknown',
            productName: p.name,
            interestRateMin: p.interest_rate_min || 0,
            interestRateMax: p.interest_rate_max || 0,
            processingFeePct: p.processing_fee_pct,
            earlysettlementFeePct: p.early_settlement_fee_pct,
            maxTenureMonths: p.max_tenure_months,
            minAmount: p.min_amount,
            maxAmount: p.max_amount,
            isIslamic: p.bank?.is_islamic || false,
            features: p.features?.map((f: any) => (typeof f === 'string' ? f : '')) || [],
        }));

        const results = calculateConsolidationOffers(loanDetails, bankOffers);
        const enriched = results.slice(0, 5).map(r => ({
            ...r,
            productData: products.find(p => p.id === r.productId),
        }));

        setConsolidationOffers(enriched);
    }, [selectedLoanIds, userLoans, products, demoCustomer]);

    const matchMode: OfferMatchMode = selectedLoanIds.size === 0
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
        if (matchMode === 'portfolio') return `Best matches across all ${userLoans.length} tracked debts`;
        if (matchMode === 'consolidation') return `Best matches for ${selectedLoanIds.size} selected debts`;
        const loan = userLoans.find((candidate) => candidate.id === comparisonLoanId);
        if (!loan) return 'Best matches for your selected debt';
        return `Best matches for your ${loan.bank_name || ''} ${loan.loan_type.replace(/_/g, ' ')}`.replace(/\s+/g, ' ');
    }, [comparisonLoanId, matchMode, selectedLoanIds.size, userLoans]);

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
