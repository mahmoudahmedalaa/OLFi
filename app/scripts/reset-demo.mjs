import fs from 'node:fs';
import { createClient } from '@supabase/supabase-js';

const EMAIL = 'hassan.demo@olfi.app';
const PASSWORD = 'OLFiDemo2026!';
const PROFILE = {
  full_name: 'Hassan Al Mansoori',
  first_name: 'Hassan',
  last_name: 'Al Mansoori',
  phone: '0500007420',
  nationality: 'Emirati',
  date_of_birth: '1988-09-14',
  salary: 22000,
  employer: 'Gulf Horizon Logistics',
  kyc_status: 'verified',
  onboarding_completed: true,
};
const DEBTS = [
  { id: '8a9a3a9a-91ad-4fd5-a10e-000000000001', bank_id: '145bc7a3-fd22-4a02-b967-fa35b08eb9a8', bank_name: 'Emirates NBD', loan_type: 'personal', original_amount: 120000, remaining_amount: 85000, interest_rate: 8.49, monthly_emi: 3230, tenure_months: 31, start_date: '2023-12-28', end_date: '2029-02-28', status: 'active', notes: 'Personal finance | Current | No missed payments in 12 months | Refinance eligible | Account •••• 1842 | Next payment 2026-07-28' },
  { id: '8a9a3a9a-91ad-4fd5-a10e-000000000002', bank_id: '870f7205-47b6-4f40-8580-5db9b5fe0d1c', bank_name: 'First Abu Dhabi Bank', loan_type: 'credit_card', original_amount: 30000, remaining_amount: 22000, interest_rate: 35.88, monthly_emi: 1350, tenure_months: 24, start_date: '2024-01-25', end_date: '2028-07-25', status: 'active', notes: 'FAB Credit Card | Current | No missed payments | 73% utilisation | Minimum AED 1,100 | Average payment AED 1,350 | 24-month payoff estimate | Card •••• 7304 | Next payment 2026-07-25' },
  { id: '8a9a3a9a-91ad-4fd5-a10e-000000000003', bank_id: null, bank_name: 'ADIB', loan_type: 'auto', original_amount: 74000, remaining_amount: 38000, interest_rate: 5.75, monthly_emi: 1850, tenure_months: 22, start_date: '2024-03-01', end_date: '2028-05-01', status: 'active', notes: 'Auto finance | Current | No missed payments | Refinance optional | Account •••• 2916 | Next payment 2026-08-01 | Toyota Land Cruiser Prado' },
];

const source = fs.readFileSync(new URL('../lib/supabase.ts', import.meta.url), 'utf8');
const url = source.match(/const supabaseUrl = '([^']+)'/)?.[1];
const anonKey = source.match(/const supabaseAnonKey =\s*\n?\s*'([^']+)'/)?.[1];
if (!url || !anonKey) throw new Error('Could not read the mobile Supabase public configuration.');

const supabase = createClient(url, anonKey, { auth: { persistSession: false } });
const { data: authData, error: authError } = await supabase.auth.signInWithPassword({ email: EMAIL, password: PASSWORD });
if (authError || !authData.user) throw authError ?? new Error('Demo sign-in failed.');
const userId = authData.user.id;

const { error: profileError } = await supabase.from('profiles').update({ ...PROFILE, updated_at: new Date().toISOString() }).eq('id', userId);
if (profileError) throw profileError;

// Deleting Hassan's own debts is protected by RLS. Existing demo applications
// are removed by the database's ON DELETE CASCADE, so rehearsals reset cleanly.
const { error: deleteError } = await supabase.from('user_loans').delete().eq('user_id', userId);
if (deleteError) throw deleteError;
const { error: insertError } = await supabase.from('user_loans').insert(DEBTS.map((debt) => ({ ...debt, user_id: userId })));
if (insertError) throw insertError;

const { data: seeded, error: verifyError } = await supabase.from('user_loans').select('remaining_amount,monthly_emi').eq('user_id', userId).eq('status', 'active');
if (verifyError) throw verifyError;
const totalDebt = (seeded ?? []).reduce((sum, debt) => sum + Number(debt.remaining_amount), 0);
const totalMonthly = (seeded ?? []).reduce((sum, debt) => sum + Number(debt.monthly_emi), 0);
if (seeded?.length !== 3 || totalDebt !== 145000 || totalMonthly !== 6430) {
  throw new Error(`Demo verification failed: ${seeded?.length ?? 0} debts, AED ${totalDebt}, AED ${totalMonthly}/month.`);
}

console.log(`Hassan demo reset: 3 debts, AED ${totalDebt.toLocaleString()}, AED ${totalMonthly.toLocaleString()}/month.`);
