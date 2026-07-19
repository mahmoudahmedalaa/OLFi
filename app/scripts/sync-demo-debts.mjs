import fs from 'node:fs';
import { createClient } from '@supabase/supabase-js';

const EMAIL = 'hassan.demo@olfi.app';
const PASSWORD = 'OLFiDemo2026!';
const DEBTS = [
  { bank_name: 'Emirates NBD', loan_type: 'personal', interest_rate: 8.49, tenure_months: 31, end_date: '2029-02-28', notes: 'Personal finance | Current | No missed payments in 12 months | Refinance eligible | Account •••• 1842 | Next payment 2026-07-28' },
  { bank_name: 'First Abu Dhabi Bank', loan_type: 'credit_card', interest_rate: 35.88, tenure_months: 24, end_date: '2028-07-25', notes: 'FAB Credit Card | Current | No missed payments | 73% utilisation | Minimum AED 1,100 | Average payment AED 1,350 | 24-month payoff estimate | Card •••• 7304 | Next payment 2026-07-25' },
  { bank_name: 'ADIB', loan_type: 'auto', interest_rate: 5.75, tenure_months: 22, end_date: '2028-05-01', notes: 'Auto finance | Current | No missed payments | Refinance optional | Account •••• 2916 | Next payment 2026-08-01 | Toyota Land Cruiser Prado' },
];

const source = fs.readFileSync(new URL('../lib/supabase.ts', import.meta.url), 'utf8');
const url = source.match(/const supabaseUrl = '([^']+)'/)?.[1];
const anonKey = source.match(/const supabaseAnonKey =\s*\n?\s*'([^']+)'/)?.[1];
if (!url || !anonKey) throw new Error('Could not read the mobile Supabase public configuration.');

const supabase = createClient(url, anonKey, { auth: { persistSession: false } });
const { data: authData, error: authError } = await supabase.auth.signInWithPassword({ email: EMAIL, password: PASSWORD });
if (authError || !authData.user) throw authError ?? new Error('Demo sign-in failed.');

for (const debt of DEBTS) {
  const { data, error } = await supabase
    .from('user_loans')
    .update({
      interest_rate: debt.interest_rate,
      tenure_months: debt.tenure_months,
      end_date: debt.end_date,
      notes: debt.notes,
      updated_at: new Date().toISOString(),
    })
    .eq('user_id', authData.user.id)
    .eq('bank_name', debt.bank_name)
    .eq('loan_type', debt.loan_type)
    .select('id');
  if (error) throw error;
  if (data?.length !== 1) throw new Error(`Expected one ${debt.bank_name} ${debt.loan_type} debt, found ${data?.length ?? 0}.`);
}

const { data: verified, error: verifyError } = await supabase
  .from('user_loans')
  .select('bank_name,loan_type,interest_rate,remaining_amount,monthly_emi')
  .eq('user_id', authData.user.id)
  .eq('status', 'active');
if (verifyError) throw verifyError;
if (verified?.length !== 3) throw new Error(`Expected three active demo debts, found ${verified?.length ?? 0}.`);
console.table(verified);
console.log('Demo debt rates synced without deleting debts or applications.');
