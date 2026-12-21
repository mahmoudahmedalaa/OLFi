import { useEffect, useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { supabase } from '@/lib/supabase';
import { meetsMinimum, fetchProducts, fetchUserLoans, quoteKey, quoteProduct } from '@/lib/quotes';

export async function loadSelection(userId: string, productId: string, loanIds?: string, expected?: string) {
    const products = await fetchProducts();
    const product = products.find(row => row.id === productId);
    if (!product?.bank) throw new Error('Product unavailable');
    if (loanIds === undefined && expected === undefined) return { product, loans: [], quote: null };
    if (!loanIds || !expected || !userId) throw new Error('Selection missing');
    const [active, profile] = await Promise.all([
        fetchUserLoans(userId),
        supabase.from('profiles').select('salary').eq('id', userId).maybeSingle(),
    ]);
    if (profile.error) throw profile.error;
    if (!meetsMinimum(product, profile.data?.salary)) throw new Error('Salary requirement not met');
    const loans = loanIds.split(',').map(id => {
        const loan = active.find(row => row.id === id);
        if (!loan) throw new Error('Debt unavailable');
        return loan;
    });
    const quote = quoteProduct(loans, product);
    if (quoteKey(quote) !== expected) throw new Error('Estimate changed');
    return { product, loans, quote };
}

export function useSelectedQuote(userId = '') {
    const { productId, loanIds, quoteKey: expected } = useLocalSearchParams<{
        productId: string; loanIds?: string; quoteKey?: string;
    }>();
    const key = JSON.stringify([userId, productId, loanIds, expected]);
    const [state, setState] = useState<{ key: string; data: Awaited<ReturnType<typeof loadSelection>> | null }>();
    useEffect(() => {
        let active = true;
        loadSelection(userId, productId, loanIds, expected).then(
            data => { if (active) setState({ key, data }); },
            () => { if (active) setState({ key, data: null }); },
        );
        return () => { active = false; };
    }, [key, userId, productId, loanIds, expected]);
    return { loading: state?.key !== key, selection: state?.key === key ? state.data : null, productId, loanIds, expected };
}
