import { useState, useEffect, useCallback } from 'react';
import { Alert, Platform } from 'react-native';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth-context';
import { calculateEMI } from '@/lib/refinance-calculator';

export interface Bank {
    id: string;
    name: string;
    is_islamic: boolean;
}

export const MONTHS = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
];

export function stripCommas(value: string): string {
    return value.replace(/,/g, '');
}

export function formatWithCommas(value: string): string {
    const cleaned = value.replace(/[^0-9.]/g, '');
    const parts = cleaned.split('.');
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return parts.length > 1 ? `${parts[0]}.${parts[1]}` : parts[0];
}

export function parseSettlementFee(value: string) {
    const raw = value.trim();
    if (!raw) return null;
    return /^\d{1,10}(?:\.\d{1,2})?$/.test(raw) ? Number(raw) : NaN;
}

export const rateHelp = 'Use the nominal annual reducing balance rate (%). For a monthly rate, multiply by 12. Ask your bank to convert a flat rate.';

export async function confirmRemaining(type: string, months: number, payment: number, rate: number) {
    const today = new Date().toISOString().slice(0, 10);
    const title = 'Confirm repayment details';
    const message = `As of today (${today} UTC), I have ${months} months remaining at a nominal annual reducing balance rate of ${rate}%. ` +
        (/card/i.test(type)
            ? `I plan to pay a fixed AED ${payment} every month with no new spending. This estimate does not model changing minimum payments.`
            : `My monthly payment is AED ${payment}.`);
    if (Platform.OS === 'web') return window.confirm(message) ? today : null;
    return new Promise<string | null>(resolve => {
        Alert.alert(title, message, [
            { text: 'Go back', style: 'cancel', onPress: () => resolve(null) },
            { text: 'Confirm and save', onPress: () => resolve(today) },
        ], { cancelable: false });
    });
}

export function useAddLoan() {
    const { user } = useAuth();

    const [banks, setBanks] = useState<Bank[]>([]);
    const [loadingBanks, setLoadingBanks] = useState(true);
    const [saving, setSaving] = useState(false);

    // Form state
    const [selectedBank, setSelectedBank] = useState<Bank | null>(null);
    const [showBankPicker, setShowBankPicker] = useState(false);
    const [customBankName, setCustomBankName] = useState('');
    const [loanType, setLoanType] = useState('personal');
    const [originalAmount, setOriginalAmount] = useState('');
    const [remainingAmount, setRemainingAmount] = useState('');
    const [interestRate, setInterestRate] = useState('');
    const [fee, setFee] = useState('');
    const [monthlyEmi, setMonthlyEmi] = useState('');
    const [tenureMonths, setTenureMonths] = useState('');

    // Date picker state
    const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
    const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth());
    const [showDatePicker, setShowDatePicker] = useState(false);

    // Success modal state
    const [showSuccess, setShowSuccess] = useState(false);
    const [savedLoanSummary, setSavedLoanSummary] = useState<{
        bankName: string;
        loanType: string;
        amount: number;
        rate: number;
        emi: number;
    } | null>(null);

    const fetchBanks = useCallback(async () => {
        try {
            const { data, error } = await supabase
                .from('banks')
                .select('id, name, is_islamic')
                .order('name');
            if (error) throw error;
            setBanks(data || []);
        } catch (e) {
            console.error('Failed to fetch banks:', e);
        } finally {
            setLoadingBanks(false);
        }
    }, []);

    useEffect(() => {
        fetchBanks();
    }, [fetchBanks]);

    const estimatePayment = () => {
        const balance = Number(stripCommas(remainingAmount));
        const rate = Number(interestRate);
        const months = Number(tenureMonths);
        if (!interestRate.trim() || !Number.isFinite(rate) || rate < 0 || rate > 99) {
            Alert.alert('Check your rate', rateHelp);
            return;
        }
        if (!Number.isFinite(balance) || balance <= 0 || !Number.isInteger(months) || months < 1 || months > 360) {
            Alert.alert('Check repayment details', 'Enter a positive remaining balance and 1 to 360 whole months remaining.');
            return;
        }
        if (monthlyEmi) return;
        try {
            setMonthlyEmi(String(calculateEMI(balance, rate, months)));
        } catch {
            Alert.alert('Cannot estimate payment', 'Check your balance, rate and months remaining or enter your statement payment.');
        }
    };

    const validate = (): string | null => {
        if (!selectedBank && !customBankName.trim()) return 'Please select or enter a bank name';
        const origRaw = stripCommas(originalAmount);
        const remRaw = stripCommas(remainingAmount);
        const emiRaw = stripCommas(monthlyEmi);
        const origAmount = Number(origRaw);
        const remAmount = Number(remRaw);
        const rate = Number(interestRate);
        const emi = Number(emiRaw);
        const tenure = Number(tenureMonths);

        if (!origRaw || !Number.isFinite(origAmount) || origAmount <= 0) return 'Please enter the original loan amount';
        if (!remRaw || !Number.isFinite(remAmount) || remAmount <= 0) return 'Please enter the remaining amount';
        if (remAmount > origAmount) return 'Remaining amount cannot be higher than the original amount';
        if (!interestRate.trim() || !Number.isFinite(rate) || rate < 0) return rateHelp;
        if (rate > 99) return 'Enter an annual rate from 0% to 99%.';
        if (!emiRaw || !Number.isFinite(emi) || emi <= 0) return 'Please enter the monthly EMI';
        if (!tenureMonths || !Number.isInteger(tenure) || tenure <= 0) return 'Please enter the loan tenure';
        if (tenure > 360) return 'Please enter a realistic loan tenure';
        return null;
    };

    const resetForm = useCallback(() => {
        setSelectedBank(null);
        setCustomBankName('');
        setLoanType('personal');
        setFee('');
        setOriginalAmount('');
        setRemainingAmount('');
        setInterestRate('');
        setMonthlyEmi('');
        setTenureMonths('');
        setSelectedYear(new Date().getFullYear());
        setSelectedMonth(new Date().getMonth());
    }, []);

    const handleSave = async () => {
        const err = validate();
        if (err) {
            Alert.alert('Validation Error', err);
            return;
        }
        if (!user) {
            Alert.alert('Error', 'You must be logged in');
            return;
        }

        const settlementFee = parseSettlementFee(fee);
        if (Number.isNaN(settlementFee)) {
            Alert.alert('Check settlement fee', 'Enter a non-negative AED amount with up to two decimal places or leave it blank.');
            return;
        }
        const confirmed = await confirmRemaining(loanType, Number(tenureMonths), Number(stripCommas(monthlyEmi)), Number(interestRate));
        if (!confirmed) return;
        setSaving(true);
        try {
            const tenure = Number(tenureMonths);
            const startDate = `${selectedYear}-${String(selectedMonth + 1).padStart(2, '0')}-01`;
            const endDate = new Date(new Date().getFullYear(), new Date().getMonth() + tenure, 1);
            const endStr = `${endDate.getFullYear()}-${String(endDate.getMonth() + 1).padStart(2, '0')}-01`;

            const bankName = selectedBank?.name || customBankName.trim();
            const origAmt = Number(stripCommas(originalAmount));
            const emiAmt = Number(stripCommas(monthlyEmi));
            const rate = Number(interestRate);

            const { error } = await supabase.from('user_loans').insert({
                user_id: user.id,
                bank_id: selectedBank?.id || null,
                bank_name: bankName,
                loan_type: loanType,
                original_amount: origAmt,
                remaining_amount: Number(stripCommas(remainingAmount)),
                interest_rate: rate,
                monthly_emi: emiAmt,
                settlement_fee_aed: settlementFee,
                remaining_as_of: confirmed,
                tenure_months: tenure,
                start_date: startDate,
                end_date: endStr,
                status: 'active',
            });

            if (error) throw error;

            setSavedLoanSummary({
                bankName,
                loanType,
                amount: origAmt,
                rate,
                emi: emiAmt,
            });
            setShowSuccess(true);
        } catch (e: any) {
            Alert.alert('Error', e.message || 'Failed to save loan');
        } finally {
            setSaving(false);
        }
    };

    const formattedDate = `${MONTHS[selectedMonth]} ${selectedYear}`;
    const currentYear = new Date().getFullYear();
    const years = Array.from({ length: 42 }, (_, i) => currentYear - 40 + i);

    return {
        banks,
        loadingBanks,
        saving,
        selectedBank,
        setSelectedBank,
        showBankPicker,
        setShowBankPicker,
        customBankName,
        setCustomBankName,
        loanType,
        setLoanType,
        originalAmount,
        setOriginalAmount,
        remainingAmount,
        setRemainingAmount,
        interestRate,
        setInterestRate,
        monthlyEmi,
        setMonthlyEmi,
        tenureMonths,
        setTenureMonths,
        selectedYear,
        setSelectedYear,
        selectedMonth,
        setSelectedMonth,
        showDatePicker,
        setShowDatePicker,
        showSuccess,
        setShowSuccess,
        savedLoanSummary,
        fee, setFee,
        estimatePayment,
        handleSave,
        resetForm,
        formattedDate,
        years,
    };
}
