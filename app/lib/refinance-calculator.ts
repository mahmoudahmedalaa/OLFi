export { payment as calculateEMI } from '../../supabase/functions/_shared/refinance';

/**
 * Calculate total cost of a loan (total of all EMI payments)
 */
export function totalLoanCost(emi: number, months: number): number {
    return emi * months;
}

/**
 * Calculate remaining months from current EMI and remaining amount
 * Useful when we only know EMI and balance, not original tenure
 */
export function estimateRemainingMonths(
    remainingAmount: number,
    monthlyEmi: number,
    annualRate: number
): number {
    if (annualRate === 0) return Math.ceil(remainingAmount / monthlyEmi);
    const monthlyRate = annualRate / 100 / 12;
    // n = -log(1 - P*r/EMI) / log(1+r)
    const inner = 1 - (remainingAmount * monthlyRate) / monthlyEmi;
    if (inner <= 0) return Number.NaN;
    return Math.ceil(-Math.log(inner) / Math.log(1 + monthlyRate));
}
export function formatAED(amount: number): string {
    return `AED ${amount.toLocaleString('en-US', { maximumFractionDigits: 2 })}`;
}

// ─── Financial Health Report Functions ──────────────────────────────────

export interface HealthScore {
    score: 'excellent' | 'good' | 'fair' | 'poor';
    color: string;
    label: string;
    description: string;
    percentage: number; // 0-100 for gauge display
}

/**
 * Calculate Debt-to-Income ratio
 * DTI = (Total Monthly Debt Payments / Gross Monthly Income) × 100
 */
export function calculateDebtToIncome(totalMonthlyDebt: number, monthlySalary: number): number {
    if (monthlySalary <= 0) return 0;
    return Math.round((totalMonthlyDebt / monthlySalary) * 1000) / 10; // one decimal
}

/**
 * Get a health score based on DTI ratio
 * UAE banking standards:
 *  - Excellent: DTI < 20%
 *  - Good: 20-35%
 *  - Fair: 35-50%
 *  - Poor: > 50%
 */
export function getHealthScore(dtiRatio: number): HealthScore {
    if (dtiRatio < 20) {
        return {
            score: 'excellent',
            color: '#011819', // brand teal
            label: 'Excellent',
            description: 'Your debt level is very manageable. You have strong financial health.',
            percentage: Math.max(90, 100 - dtiRatio),
        };
    }
    if (dtiRatio < 35) {
        return {
            score: 'good',
            color: '#3B82F6', // blue
            label: 'Good',
            description: 'Your debt is within a healthy range. Keep your payments on track.',
            percentage: 70 + Math.round((35 - dtiRatio) / 15 * 20),
        };
    }
    if (dtiRatio < 50) {
        return {
            score: 'fair',
            color: '#F59E0B', // amber
            label: 'Fair',
            description: 'Your debt burden is moderate. Refinancing could help reduce your payments.',
            percentage: 40 + Math.round((50 - dtiRatio) / 15 * 30),
        };
    }
    return {
        score: 'poor',
        color: '#EF4444', // red
        label: 'Needs Attention',
        description: 'Your debt burden is high. We strongly recommend exploring refinance options.',
        percentage: Math.max(10, 40 - Math.round((dtiRatio - 50) / 2)),
    };
}
