import { fetchDecisionAnalytics } from '@/lib/actions';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

const currency = new Intl.NumberFormat('en-AE', {
    style: 'currency', currency: 'AED', maximumFractionDigits: 0,
});

const compactCurrency = new Intl.NumberFormat('en-AE', {
    style: 'currency', currency: 'AED', notation: 'compact', maximumFractionDigits: 2,
});

const label = (value: string) => value.replace(/_/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());

export default async function AnalyticsPage() {
    const analytics = await fetchDecisionAnalytics();
    const pipelineStages = [
        ['submitted', 'Submitted', 'text-blue-400'],
        ['under_review', 'Under Review', 'text-amber-400'],
        ['documents_required', 'Documents Required', 'text-orange-400'],
        ['approved', 'Approved', 'text-emerald-400'],
        ['rejected', 'Rejected', 'text-red-400'],
    ] as const;

    return (
        <div>
            <div className="mb-8">
                <h1 className="text-2xl font-bold">Decision Analytics</h1>
                <p className="mt-2 text-sm text-gray-400">30-day commercial demand, portfolio opportunity, and application operations.</p>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4 mb-10">
                <Metric title="Active Tracked Debt" value={compactCurrency.format(analytics.totalTrackedDebt)} note="Size of the refinanceable portfolio" tone="text-indigo-400" />
                <Metric title="Applications Submitted" value={String(analytics.applicationsSubmitted)} note="Demand reaching the application stage" tone="text-blue-400" />
                <Metric title="Projected Monthly Reduction" value={currency.format(analytics.projectedMonthlyReduction)} note="Customer payment reduction in submitted applications" tone="text-emerald-400" />
                <Metric title="Offer-to-Application" value={`${analytics.offerToApplicationConversion}%`} note="Which matched offers convert into demand" tone="text-amber-400" />
            </div>

            <section className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden mb-8">
                <SectionTitle title="Provider Demand" note="Use this to prioritize lender relationships and products customers actually request." />
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead className="bg-gray-800/50 text-gray-400">
                            <tr>
                                <Th>Provider</Th><Th numeric>Offer Views</Th><Th numeric>Applications</Th>
                                <Th numeric>Conversion</Th><Th numeric>Projected Monthly Reduction</Th><Th numeric>Approval Rate</Th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-800">
                            {analytics.providers.map((row) => (
                                <tr key={row.provider} className="hover:bg-gray-800/30">
                                    <td className="px-6 py-4 font-medium">{row.provider}</td>
                                    <Td value={row.views} /><Td value={row.applications} /><Td value={`${row.conversion}%`} />
                                    <Td value={currency.format(row.projectedMonthlyReduction)} highlight />
                                    <Td value={`${row.approvalRate}%`} />
                                </tr>
                            ))}
                            {analytics.providers.length === 0 && <Empty colSpan={6}>Demand appears after customers view matched offers.</Empty>}
                        </tbody>
                    </table>
                </div>
            </section>

            <div className="grid grid-cols-1 gap-8 xl:grid-cols-3 mb-8">
                <section className="xl:col-span-2 bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
                    <SectionTitle title="Debt Portfolio Opportunity" note="Shows where customer debt is concentrated so OLFi can source relevant lender coverage." />
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead className="bg-gray-800/50 text-gray-400">
                                <tr><Th>Current Provider</Th><Th>Debt Type</Th><Th numeric>Debts</Th><Th numeric>Outstanding</Th><Th numeric>Avg Rate</Th><Th numeric>Monthly Payments</Th></tr>
                            </thead>
                            <tbody className="divide-y divide-gray-800">
                                {analytics.portfolio.slice(0, 12).map((row) => (
                                    <tr key={`${row.provider}-${row.debtType}`} className="hover:bg-gray-800/30">
                                        <td className="px-6 py-4 font-medium">{row.provider}</td>
                                        <td className="px-6 py-4 text-gray-300">{label(row.debtType)}</td>
                                        <Td value={row.debts} /><Td value={currency.format(row.outstanding)} />
                                        <Td value={`${row.averageRate.toFixed(2)}%`} /><Td value={currency.format(row.monthlyPayment)} />
                                    </tr>
                                ))}
                                {analytics.portfolio.length === 0 && <Empty colSpan={6}>No active tracked debt.</Empty>}
                            </tbody>
                        </table>
                    </div>
                </section>

                <section className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
                    <SectionTitle title="Application Operations" note="Highlights pipeline volume and cases needing action." />
                    <div className="p-6 space-y-4">
                        {pipelineStages.map(([key, stageLabel, tone]) => (
                            <div key={key} className="flex items-center justify-between">
                                <span className="text-sm text-gray-300">{stageLabel}</span>
                                <span className={`text-xl font-bold ${tone}`}>{analytics.pipeline[key] || 0}</span>
                            </div>
                        ))}
                        <div className="border-t border-gray-800 pt-5 mt-5 grid grid-cols-2 gap-4">
                            <div>
                                <p className="text-xs text-gray-500">Avg Open Age</p>
                                <p className="text-xl font-bold mt-1">{analytics.averageOpenAgeDays}d</p>
                            </div>
                            <div>
                                <p className="text-xs text-gray-500">Needs Follow-up</p>
                                <p className={`text-xl font-bold mt-1 ${analytics.overdueApplications ? 'text-orange-400' : 'text-emerald-400'}`}>{analytics.overdueApplications}</p>
                            </div>
                        </div>
                    </div>
                </section>
            </div>
        </div>
    );
}

function Metric({ title, value, note, tone }: { title: string; value: string; note: string; tone: string }) {
    return <div className="min-w-0 bg-gray-900 border border-gray-800 rounded-xl p-5">
        <p className="text-sm text-gray-400">{title}</p>
        <p className={`text-3xl font-bold mt-2 whitespace-nowrap ${tone}`}>{value}</p>
        <p className="text-xs text-gray-500 mt-3 leading-5">{note}</p>
    </div>;
}

function SectionTitle({ title, note }: { title: string; note: string }) {
    return <div className="px-6 py-4 border-b border-gray-800">
        <h2 className="text-lg font-semibold">{title}</h2><p className="text-xs text-gray-500 mt-1">{note}</p>
    </div>;
}

function Th({ children, numeric = false }: { children: React.ReactNode; numeric?: boolean }) {
    return <th className={`${numeric ? 'text-right' : 'text-left'} px-6 py-3 font-medium whitespace-nowrap`}>{children}</th>;
}

function Td({ value, highlight = false }: { value: React.ReactNode; highlight?: boolean }) {
    return <td className={`px-6 py-4 text-right whitespace-nowrap ${highlight ? 'font-semibold text-emerald-400' : 'text-gray-300'}`}>{value}</td>;
}

function Empty({ children, colSpan }: { children: React.ReactNode; colSpan: number }) {
    return <tr><td colSpan={colSpan} className="px-6 py-10 text-center text-gray-500">{children}</td></tr>;
}
