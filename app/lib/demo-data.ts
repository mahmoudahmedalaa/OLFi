import { calculateEMI } from './refinance-calculator';

export const DEMO_EMAIL = 'hassan.demo@olfi.app';
export const DEMO_PASSWORD = 'OLFiDemo2026!';
export const DEMO_MODE = process.env.EXPO_PUBLIC_OLFI_DEMO_MODE === 'true';

export const DEMO_PROFILE = {
    fullName: 'Hassan Al Mansoori',
    firstName: 'Hassan',
    lastName: 'Al Mansoori',
    phone: '0500007420',
    nationality: 'Emirati',
    dateOfBirth: '1988-09-14',
    employer: 'Gulf Horizon Logistics',
    jobTitle: 'Operations Manager',
    employmentType: 'Salaried',
    monthlySalary: 22_000,
    salaryBank: 'Emirates NBD',
    city: 'Dubai',
    country: 'United Arab Emirates',
    olfiScore: 742,
} as const;

export const DEMO_DEBTS = [
    {
        id: '8a9a3a9a-91ad-4fd5-a10e-000000000001',
        bankId: '145bc7a3-fd22-4a02-b967-fa35b08eb9a8',
        bankName: 'Emirates NBD',
        loanType: 'personal',
        originalAmount: 120_000,
        remainingAmount: 85_000,
        annualRate: 8.49,
        rateDisplay: '8.49% reducing interest rate',
        monthlyPayment: 3_230,
        remainingMonths: 31,
        startDate: '2023-12-28',
        endDate: '2029-02-28',
        notes: 'Personal finance | Current | No missed payments in 12 months | Refinance eligible | Account •••• 1842 | Next payment 2026-07-28',
    },
    {
        id: '8a9a3a9a-91ad-4fd5-a10e-000000000002',
        bankId: '870f7205-47b6-4f40-8580-5db9b5fe0d1c',
        bankName: 'First Abu Dhabi Bank',
        loanType: 'credit_card',
        originalAmount: 30_000,
        remainingAmount: 22_000,
        annualRate: 35.88,
        rateDisplay: '2.99% monthly finance charge',
        monthlyPayment: 1_350,
        remainingMonths: 24,
        startDate: '2024-01-25',
        endDate: '2028-07-25',
        notes: 'FAB Credit Card | Current | No missed payments | 73% utilisation | Minimum AED 1,100 | Average payment AED 1,350 | 24-month payoff estimate | Card •••• 7304 | Next payment 2026-07-25',
    },
    {
        id: '8a9a3a9a-91ad-4fd5-a10e-000000000003',
        bankId: null,
        bankName: 'ADIB',
        loanType: 'auto',
        originalAmount: 74_000,
        remainingAmount: 38_000,
        annualRate: 5.75,
        rateDisplay: '5.75% reducing profit rate',
        monthlyPayment: 1_850,
        remainingMonths: 22,
        startDate: '2024-03-01',
        endDate: '2028-05-01',
        notes: 'Auto finance | Current | No missed payments | Refinance optional | Account •••• 2916 | Next payment 2026-08-01 | Toyota Land Cruiser Prado',
    },
] as const;

export const DEMO_TOTALS = {
    outstandingDebt: DEMO_DEBTS.reduce((sum, debt) => sum + debt.remainingAmount, 0),
    currentMonthlyPayment: DEMO_DEBTS.reduce((sum, debt) => sum + debt.monthlyPayment, 0),
    currentRemainingRepayment: DEMO_DEBTS.reduce(
        (sum, debt) => sum + debt.monthlyPayment * debt.remainingMonths,
        0,
    ),
    activeLiabilities: DEMO_DEBTS.length,
    connectedInstitutions: 3,
    monthlySalary: DEMO_PROFILE.monthlySalary,
} as const;

export type DemoOfferKey = 'dib' | 'adib' | 'al_hilal';

interface DemoOfferDefinition {
    key: DemoOfferKey;
    productId: string;
    bankName: string;
    productName: string;
    structure: 'Tawarruq' | 'Murabaha';
    annualProfitRate: number;
    tenureMonths: number;
    processingFeePercent: number;
    processingFeeCap: number;
    processingFeeMinimum: number;
    badge: string;
    rank: number;
    reasons: string[];
}

const DEMO_OFFER_DEFINITIONS: readonly DemoOfferDefinition[] = [
    {
        key: 'dib',
        productId: '1ded308b-994c-4b86-b9a6-7c8e7643a433',
        bankName: 'Dubai Islamic Bank',
        productName: 'Debt Consolidation Finance',
        structure: 'Tawarruq',
        annualProfitRate: 5.99,
        tenureMonths: 48,
        processingFeePercent: 1.05,
        processingFeeCap: 2_500,
        processingFeeMinimum: 520,
        badge: 'OLFi Recommended',
        rank: 1,
        reasons: [
            'Balances monthly relief with a reasonable 48-month tenure',
            'Consolidates all three liabilities into one payment',
            'Matches Hassan’s salary and strong repayment history',
            'Sharia-compliant Tawarruq structure',
        ],
    },
    {
        key: 'adib',
        productId: '4eb04090-8e2d-4f3a-866c-691eb4f65d94',
        bankName: 'Abu Dhabi Islamic Bank',
        productName: 'Personal Finance Buyout',
        structure: 'Murabaha',
        annualProfitRate: 6.25,
        tenureMonths: 36,
        processingFeePercent: 1.05,
        processingFeeCap: 2_500,
        processingFeeMinimum: 520,
        badge: 'Lowest total cost',
        rank: 2,
        reasons: [
            'Lowest estimated total repayment',
            'Faster debt-free date',
            'Higher monthly instalment than the recommended offer',
        ],
    },
    {
        key: 'al_hilal',
        productId: '8a9a3a9a-91ad-4fd5-a10e-000000000060',
        bankName: 'Al Hilal Bank',
        productName: 'Flexible Debt Buyout Finance',
        structure: 'Tawarruq',
        annualProfitRate: 6.75,
        tenureMonths: 60,
        processingFeePercent: 1.05,
        processingFeeCap: 2_500,
        processingFeeMinimum: 520,
        badge: 'Lowest monthly payment',
        rank: 3,
        reasons: [
            'Strongest immediate affordability relief',
            'Lowest monthly commitment',
            'Longer term and higher total profit than the other offers',
        ],
    },
] as const;

export interface DemoCalculatedOffer extends DemoOfferDefinition {
    refinanceAmount: number;
    newMonthlyPayment: number;
    monthlySaving: number;
    annualSaving: number;
    processingFee: number;
    totalRepayment: number;
    totalProfit: number;
    estimatedNetSaving: number;
    debtServiceRatioBefore: number;
    debtServiceRatioAfter: number;
    burdenReductionPercent: number;
}

export interface DemoDebtCalculationInput {
    remainingAmount: number;
    monthlyPayment: number;
    remainingMonths: number;
}

interface DemoCalculationTotals {
    outstandingDebt: number;
    currentMonthlyPayment: number;
    currentRemainingRepayment: number;
    monthlySalary: number;
}

function roundPercent(value: number): number {
    return Math.round(value * 10) / 10;
}

function calculateDemoOffer(
    definition: DemoOfferDefinition,
    totals: DemoCalculationTotals = DEMO_TOTALS,
): DemoCalculatedOffer {
    const newMonthlyPayment = Math.round(calculateEMI(
        totals.outstandingDebt,
        definition.annualProfitRate,
        definition.tenureMonths
    ));
    const processingFee = Math.max(
        definition.processingFeeMinimum,
        Math.min(
            Math.round(totals.outstandingDebt * definition.processingFeePercent / 100),
            definition.processingFeeCap,
        ),
    );
    const totalRepayment = newMonthlyPayment * definition.tenureMonths;
    const monthlySaving = totals.currentMonthlyPayment - newMonthlyPayment;

    return {
        ...definition,
        refinanceAmount: totals.outstandingDebt,
        newMonthlyPayment,
        monthlySaving,
        annualSaving: monthlySaving * 12,
        processingFee,
        totalRepayment,
        totalProfit: totalRepayment - totals.outstandingDebt,
        estimatedNetSaving: totals.currentRemainingRepayment - totalRepayment - processingFee,
        debtServiceRatioBefore: roundPercent(totals.currentMonthlyPayment / totals.monthlySalary * 100),
        debtServiceRatioAfter: roundPercent(newMonthlyPayment / totals.monthlySalary * 100),
        burdenReductionPercent: roundPercent(monthlySaving / totals.currentMonthlyPayment * 100),
    };
}

export function calculateDemoOffersForDebts(
    debts: readonly DemoDebtCalculationInput[],
): DemoCalculatedOffer[] {
    const totals: DemoCalculationTotals = {
        outstandingDebt: debts.reduce((sum, debt) => sum + debt.remainingAmount, 0),
        currentMonthlyPayment: debts.reduce((sum, debt) => sum + debt.monthlyPayment, 0),
        currentRemainingRepayment: debts.reduce(
            (sum, debt) => sum + debt.monthlyPayment * debt.remainingMonths,
            0,
        ),
        monthlySalary: DEMO_PROFILE.monthlySalary,
    };

    return DEMO_OFFER_DEFINITIONS
        .map((definition) => calculateDemoOffer(definition, totals))
        .sort((a, b) => a.rank - b.rank);
}

export const DEMO_OFFERS = calculateDemoOffersForDebts(DEMO_DEBTS);

export function getDemoOffer(key: DemoOfferKey | string | undefined): DemoCalculatedOffer | null {
    return DEMO_OFFERS.find((offer) => offer.key === key) ?? null;
}

export function isDemoCustomer(email: string | null | undefined): boolean {
    return email?.toLowerCase() === DEMO_EMAIL;
}

export function formatDemoApplicationReference(applicationId: string): string {
    return `OLFI-QFTH-${applicationId.replace(/-/g, '').slice(0, 9).toUpperCase()}`;
}

export function calculateDemoApplicationOutcome(
    debts: readonly DemoDebtCalculationInput[],
    annualRate: number,
    tenureMonths: number,
    processingFee: number,
) {
    const principal = debts.reduce((sum, debt) => sum + debt.remainingAmount, 0);
    const currentMonthly = debts.reduce((sum, debt) => sum + debt.monthlyPayment, 0);
    const currentRepayment = debts.reduce((sum, debt) => sum + debt.monthlyPayment * debt.remainingMonths, 0);
    const newMonthlyPayment = Math.round(calculateEMI(principal, annualRate, tenureMonths));
    const grossSaving = currentRepayment - newMonthlyPayment * tenureMonths;
    return { newMonthlyPayment, monthlySaving: currentMonthly - newMonthlyPayment, grossSaving, netSaving: grossSaving - processingFee };
}
