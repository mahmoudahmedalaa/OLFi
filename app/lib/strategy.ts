import { meetsMinimum, quoteProduct, type BankProduct, type UserLoan } from './quotes';

export type Option = { loans: UserLoan[]; product: BankProduct; quote: ReturnType<typeof quoteProduct> };

function byId(a: { id: string }, b: { id: string }) {
    return a.id.localeCompare(b.id);
}

// Full consolidation first, then smaller groups in stable order. Generate lazily
// so the comparison budget also bounds the number of subsets visited.
function* selections(debts: UserLoan[]) {
    yield debts;
    for (let size = 1; size < debts.length; size++) {
        const indices = Array.from({ length: size }, (_, i) => i);
        while (true) {
            yield indices.map(i => debts[i]);
            let i = size - 1;
            while (i >= 0 && indices[i] === debts.length - size + i) i--;
            if (i < 0) break;
            indices[i]++;
            for (let j = i + 1; j < size; j++) indices[j] = indices[j - 1] + 1;
        }
    }
}

export function strategies(loans: UserLoan[], products: BankProduct[], salary: number | null) {
    const result: { save: Option | null; relief: Option | null; simplify: Option | null; limited: boolean; hasQuotes: boolean; skippedProcessing: boolean } =
        { save: null, relief: null, simplify: null, limited: false, hasQuotes: false,
            skippedProcessing: false };
    if (!loans.length || new Set(loans.map(l => l.id)).size !== loans.length) return result;
    const eligible = products.filter(p => p.product_type === 'personal' && meetsMinimum(p, salary));
    result.skippedProcessing = eligible.some(p => p.processing_fee_pct == null);
    const offers = eligible.filter(p => p.processing_fee_pct != null).sort(byId);
    if (!offers.length) return result;

    let budget = 2048;
    for (const selected of selections([...loans].sort(byId))) {
        for (const product of offers) {
            if (--budget < 0) return { ...result, limited: true };
            let quote: Option['quote'];
            try {
                quote = quoteProduct(selected, product);
            } catch {
                continue; // Incomplete inputs or outside product limits.
            }
            // Unselected debts stay unchanged on both sides of each comparison.
            result.hasQuotes = true;
            const option = { loans: selected, product, quote };
            const { save, relief, simplify } = result;
            if (quote.netSavings > (save?.quote.netSavings ?? 0)) result.save = option;
            if (quote.monthlySavings > 0 && (!relief || quote.monthlySavings > relief.quote.monthlySavings ||
                (quote.monthlySavings === relief.quote.monthlySavings && quote.netSavings > relief.quote.netSavings))) {
                result.relief = option;
            }
            if (selected.length >= 2 && quote.netSavings >= 0 && (!simplify || selected.length > simplify.loans.length ||
                (selected.length === simplify.loans.length && quote.netSavings > simplify.quote.netSavings))) {
                result.simplify = option;
            }
        }
    }
    return result;
}
