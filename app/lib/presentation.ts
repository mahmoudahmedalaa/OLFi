import type { Language } from './language-context';

export function getLocalizedName(name: string, language: Language, email?: string | null): string {
    if (language !== 'ar' || email?.toLowerCase() !== 'hassan.demo@olfi.app') return name;
    const approvedDemoNames: Record<string, string> = {
        Hassan: 'حسن',
        'Hassan Al Mansoori': 'حسن المنصوري',
    };
    return approvedDemoNames[name.trim()] ?? name;
}

export function getInitials(name: string): string {
    return name.trim().split(/\s+/).slice(0, 2).map(part => Array.from(part)[0] ?? '').join('').toLocaleUpperCase();
}

// Fixture preparation notes must not be presented as lender/customer instructions.
// Keep genuine document requests and other customer messages intact.
export function customerNote(note: string | null | undefined): string | null {
    const value = note?.trim();
    if (!value || /synthetic demo case|figures reconciled|demo preparation/i.test(value)) return null;
    return value;
}

export function formatMoneyAED(amount: number, language: Language = 'en'): string {
    const formatted = Number(amount).toLocaleString(language === 'ar' ? 'ar-AE' : 'en-AE', {
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
    });
    return `${language === 'ar' ? 'د.إ' : 'AED'} ${formatted}`;
}

// A single-debt comparison must never show another debt's saving insight.
export function recommendationsForDebt<T extends { loan: { id: string } }>(recommendations: readonly T[], loanId?: string): T[] {
    return loanId ? recommendations.filter(recommendation => recommendation.loan.id === loanId) : [];
}
