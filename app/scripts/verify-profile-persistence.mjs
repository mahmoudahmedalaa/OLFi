import fs from 'node:fs';
import { createClient } from '@supabase/supabase-js';

const source = fs.readFileSync(new URL('../lib/supabase.ts', import.meta.url), 'utf8');
const url = source.match(/const supabaseUrl = '([^']+)'/)?.[1];
const anonKey = source.match(/const supabaseAnonKey =\s*\n?\s*'([^']+)'/)?.[1];
if (!url || !anonKey) throw new Error('Could not read mobile Supabase configuration.');

const supabase = createClient(url, anonKey, { auth: { persistSession: false } });
const { data: signedIn, error: signInError } = await supabase.auth.signInWithPassword({
  email: 'hassan.demo@olfi.app', password: 'OLFiDemo2026!',
});
if (signInError || !signedIn.user) throw signInError ?? new Error('Demo sign-in failed.');

const { data: original, error: originalError } = await supabase
  .from('profiles').select('nationality').eq('id', signedIn.user.id).single();
if (originalError) throw originalError;
const originalNationality = original.nationality || null;
const originalMetadataNationality = signedIn.user.user_metadata?.nationality || null;

try {
  const { error: authError } = await supabase.auth.updateUser({ data: { nationality: 'Jordan' } });
  if (authError) throw authError;
  const { data: saved, error: saveError } = await supabase
    .from('profiles')
    .update({ nationality: 'Jordan', updated_at: new Date().toISOString() })
    .eq('id', signedIn.user.id)
    .select('nationality')
    .single();
  if (saveError) throw saveError;
  if (saved.nationality !== 'Jordan') throw new Error('Profile nationality did not persist.');
  console.log('Profile persistence verified with a temporary Jordan value.');
} finally {
  await supabase.auth.updateUser({ data: { nationality: originalMetadataNationality } });
  const { error: restoreError } = await supabase
    .from('profiles')
    .update({ nationality: originalNationality, updated_at: new Date().toISOString() })
    .eq('id', signedIn.user.id);
  if (restoreError) throw restoreError;
  console.log(`Profile nationality restored to ${originalNationality || 'empty'}.`);
}
