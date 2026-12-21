import { compareProduct } from '../../supabase/functions/_shared/refinance';

export interface BankProduct {
    id: string;
    name: string;
    product_type: string;
    interest_rate_min: number | null;
    interest_rate_max: number | null;
    min_amount: number | null;
    max_amount: number | null;
    min_tenure_months?: number | null;
    max_tenure_months: number | null;
    processing_fee_min_aed?: number | null;
    processing_fee_max_aed?: number | null;
    processing_fee_pct: number | null;
    early_settlement_fee_pct: number | null;
    features: string[];
    bank: {
        id: string;
        name: string;
        is_islamic: boolean;
        min_salary?: number | null;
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
    remaining_as_of?: string | null;
    settlement_fee_aed?: number | null;
}


export function quoteProduct(loans: UserLoan[], product: BankProduct, months?: number) {
    if (product.product_type !== 'personal') throw new Error('Select a personal refinance product.');
    const comparison = compareProduct(loans.map(loan => ({
        id: loan.id,
        balance: loan.remaining_amount,
        annualRate: loan.interest_rate,
        monthlyPayment: loan.monthly_emi,
        remainingMonths: loan.tenure_months,
        remainingAsOf: loan.remaining_as_of ?? null,
        settlementFee: loan.settlement_fee_aed ?? undefined,
        settlementFeeTreatment: 'upfront',
        kind: loan.loan_type,
    })), {
        minRate: product.interest_rate_min,
        maxRate: product.interest_rate_max,
        minMonths: product.min_tenure_months,
        maxMonths: product.max_tenure_months,
        minFee: product.processing_fee_min_aed ?? undefined,
        maxFee: product.processing_fee_max_aed ?? undefined,
        processingPct: product.processing_fee_pct,
        minAmount: product.min_amount,
        maxAmount: product.max_amount,
    }, new Date().toISOString().slice(0, 10), months);
    return {
        ...comparison,
        productId: product.id,
        productName: product.name,
        bankId: product.bank.id,
        bankName: product.bank.name,
    };
}

export function meetsMinimum(product: BankProduct, salary?: number | null) {
    const minimum = product.bank?.min_salary ?? 0;
    return Boolean(product.bank) && (minimum === 0 || (Number.isFinite(salary) && Number(salary) >= minimum));
}

export function rankQuotes(loans: UserLoan[], products: BankProduct[], salary?: number | null) {
    if (!loans.length) return [];
    return products.filter(product => meetsMinimum(product, salary)).flatMap(product => {
        try {
            return [{ product, quote: quoteProduct(loans, product) }];
        } catch {
            // Out-of-range products and incomplete inputs cannot produce a quote.
            return [];
        }
    }).sort((a, b) => b.quote.netSavings - a.quote.netSavings || a.product.id.localeCompare(b.product.id));
}

export async function fetchProducts(): Promise<BankProduct[]> {
    const { supabase } = await import('./supabase');
    const { data, error } = await supabase.from('bank_products')
        .select(`
            id, name, product_type, interest_rate_min, interest_rate_max,
            min_amount, max_amount, min_tenure_months, max_tenure_months,
            processing_fee_pct, processing_fee_min_aed, processing_fee_max_aed, early_settlement_fee_pct, features,
            bank:banks!bank_products_bank_id_fkey (id, name, is_islamic, min_salary)
        `)
        .eq('is_active', true)
        .order('interest_rate_min', { ascending: true });
    if (error) throw error;
    return (data ?? []).map((row: any) => ({
        ...row,
        features: Array.isArray(row.features) ? row.features.filter((f: unknown) => typeof f === 'string') : [],
    }));
}

export async function fetchUserLoans(userId: string): Promise<UserLoan[]> {
    const { supabase } = await import('./supabase');
    const { data, error } = await supabase.from('user_loans')
        .select('id, bank_name, loan_type, remaining_amount, interest_rate, monthly_emi, tenure_months, remaining_as_of, settlement_fee_aed')
        .eq('user_id', userId)
        .eq('status', 'active')
        .order('id');
    if (error) throw error;
    return data ?? [];
}

// Lightweight stale-view check only. Always recompute before submission.
export function quoteKey(quote: ReturnType<typeof quoteProduct>): string {
    const value = JSON.stringify(quote);
    let checksum = 0;
    for (let i = 0; i < value.length; i++) {
        checksum = (Math.imul(checksum, 31) + value.charCodeAt(i)) | 0;
    }
    return (checksum >>> 0).toString(36);
}
