'use client';

import { useState } from 'react';
import { useLocale } from 'next-intl';
import { calculateRefinance, payment } from '../../../supabase/functions/_shared/refinance';

export function SavingsCalculator() {
    const ar = useLocale() === 'ar';
    const labels = ar
        ? ['الرصيد المتبقي (درهم)', 'المعدل السنوي الحالي (%)', 'الأشهر المتبقية', 'المعدل السنوي الجديد (%)', 'المدة الجديدة بالأشهر', 'رسوم التسوية والتمويل المقدمة (درهم)']
        : ['Outstanding balance (AED)', 'Current annual rate (%)', 'Months left', 'New annual rate (%)', 'New term (months)', 'Upfront settlement and new loan fees (AED)'];
    const [values, setValues] = useState<string[]>(() => labels.map(() => ''));
    const money = (value: number) => value.toLocaleString(ar ? 'ar-AE' : 'en-AE', {style: 'currency', currency: 'AED'});
    let result;
    let message = ar ? 'أدخل جميع القيم واكتب صفرًا إن لم توجد رسوم أو فائدة.' : 'Complete every field. Enter zero for no interest or no fees.';
    if (values.every(Boolean)) {
        try {
            const [balance, rate, term, annualRate, months, upfrontFees] = values.map(Number);
            result = calculateRefinance({
                valuationDate: new Date().toISOString().slice(0, 10),
                debts: [{ id: 'current', balance, annualRate: rate, remainingMonths: term,
                    monthlyPayment: payment(balance, rate, term), settlementFee: 0 }],
                annualRate, months, upfrontFees, financedFees: 0,
            });
        } catch {
            message = ar ? 'تحقق من المبالغ والمعدلات وأدخل المدة بأشهر كاملة.' : 'Check amounts and rates. Use whole months from 1 to 1,200.';
        }
    }
    return (
        <section className="scroll-mt-28 py-24 bg-base-dark border-t border-white/5" id="savings">
            <div className="container mx-auto px-6 max-w-7xl">
                <div className="grid lg:grid-cols-2 gap-12 items-center bg-white/[0.02] border border-white/5 rounded-3xl p-6 lg:p-16">
                    <div>
                        <h2 className="text-4xl font-bold mb-6">{ar ? 'قارن تكلفة التمويل' : 'Compare repayment costs'}</h2>
                        <div className="grid sm:grid-cols-2 gap-5">
                            {labels.map((label, i) => (
                                <label key={i} className="flex flex-col justify-between gap-2 text-sm text-base-beige/90">
                                    {label}
                                    <input type="number" min={i === 2 || i === 4 ? 1 : 0} step={i === 2 || i === 4 ? 1 : 'any'}
                                        className="bg-black/40 border border-white/20 rounded-xl p-3 w-full focus:border-brand-teal"
                                        value={values[i]} onChange={event => setValues(values.map((v, j) => i === j ? event.target.value : v))} />
                                </label>
                            ))}
                        </div>
                    </div>
                    <div className="min-w-0 text-center p-6 sm:p-10 bg-black/40 rounded-3xl border border-white/5">
                        <div aria-live="polite" className="space-y-4">
                            {result ? <>
                                <p>{ar ? 'صافي التوفير (السالب تكلفة إضافية)' : 'Net savings after fees (negative means extra cost)'}</p>
                                <strong className="block text-3xl font-bold text-[#4FD1C5] break-words">{money(result.netSavings)}</strong>
                                <p>{ar ? 'توفير الشهر الأول' : 'First-month savings'} · {money(result.monthlySavings)}</p>
                                <p>{ar ? 'الإجمالي الحالي' : 'Current total'} · {money(result.totalOld)}</p>
                                <p>{ar ? 'الإجمالي الجديد' : 'New total'} · {money(result.totalNew)}</p>
                                {Number(values[4]) > Number(values[2]) && <p>{ar ? 'المدة الجديدة أطول.' : 'You would make payments for longer.'}</p>}
                                {result.warnings.map(w => <p key={w} className="text-sm">{ar ? (w.includes('payoff quote') ? 'يُستخدم الرصيد بدلًا من مبلغ التسوية الفعلي.' : 'قد تختلف الدفعة الأخيرة أو مدة السداد.') : w}</p>)}
                            </> : <p>{message}</p>}
                        </div>
                        <p className="mt-6 text-sm text-white/70">{ar ? 'تقدير بأقساط شهرية على رصيد متناقص ومعدلات ثابتة ورسوم مقدمة فقط.' : 'Estimate using fixed annual rates on a reducing balance, monthly payments and upfront fees only.'}</p>
                        <a href="#waitlist" className="block mt-8 px-6 py-4 bg-base-beige text-base-dark rounded-xl font-bold">{ar ? 'انضم إلى قائمة الانتظار' : 'Join the waitlist'}</a>
                    </div>
                </div>
            </div>
        </section>
    );
}
