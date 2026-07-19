import { createClient } from '@supabase/supabase-js';

const APPROVED_ACCOUNTS = [
    ['0a45d1f6-f826-43fd-9fe2-12a5d0035fcf', 'jd@jd.com'],
    ['8290a790-eb40-41ce-8743-6b7ebe15d70d', 'olfi.screenshot.1779872749292@example.com'],
    ['aa9e397c-240d-4cd8-8ac8-2954cc56171d', 'ag@ag.com'],
    ['9b048d17-5a93-4dd4-b5f9-94c335755466', 'hassan@gmail.com'],
    ['0460c159-f5c5-4a36-91a6-43e87dcc689b', 'th@th.com'],
    ['1aaaa86e-9009-47b9-8eb1-0a14cccc1a05', 'sk@sk.com'],
    ['a186a78c-438a-48c5-9824-9c2c50e23a4b', 'janed@jd.com'],
    ['b16caec1-aa1a-4cc0-8402-ed224de99587', 'mol@mol.com'],
    ['0d478260-5ec1-420a-aa21-ca227f861a71', 'em@em.com'],
    ['51d46d2e-d3e7-41d9-9282-2cea16cceb62', 'jr@jr.com'],
    ['b08eb416-a0f0-484c-ace3-9e6df919a82c', 'oms@gmail.com'],
    ['065eea85-1af2-428f-ad24-2cca35f7c887', 'asasa@gmail.com'],
    ['b74915a2-9fa3-43ca-8a76-10ef8f6da6dc', 'tony@ts.com'],
    ['4d4e8371-f726-4ef3-a7ea-b0917e15ca6e', 'ar@ar.com'],
    ['456d97f6-ac68-43bf-ab0d-5841db9a0f7e', 'jl@gmail.com'],
];

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!supabaseUrl || !serviceRoleKey) {
    throw new Error('NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required.');
}

const execute = process.argv.includes('--execute');
const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
});
const ACTIVITY_TABLES = ['user_loans', 'refinance_applications', 'user_documents', 'notifications'];

async function countRows(table, userId) {
    const { count, error } = await supabase
        .from(table)
        .select('id', { count: 'exact', head: true })
        .eq('user_id', userId);
    if (error) throw new Error(`${table} check failed for ${userId}: ${error.message}`);
    return count || 0;
}

const preflight = [];
for (const [id, expectedEmail] of APPROVED_ACCOUNTS) {
    const { data, error } = await supabase.auth.admin.getUserById(id);
    if (error || !data.user) throw new Error(`Approved user ${id} was not found; no deletions performed.`);
    const actualEmail = (data.user.email || '').toLowerCase();
    if (actualEmail !== expectedEmail.toLowerCase()) {
        throw new Error(`Email mismatch for ${id}: expected ${expectedEmail}, found ${actualEmail}; no deletions performed.`);
    }

    const activity = Object.fromEntries(await Promise.all(
        ACTIVITY_TABLES.map(async (table) => [table, await countRows(table, id)]),
    ));
    if (Object.values(activity).some((count) => count !== 0)) {
        throw new Error(`Activity appeared for ${expectedEmail}: ${JSON.stringify(activity)}; no deletions performed.`);
    }
    preflight.push({ id, email: expectedEmail, activity });
}

console.table(preflight.map(({ id, email }) => ({ id, email, status: 'verified empty' })));
if (!execute) {
    console.log(`Dry run complete: ${preflight.length} approved accounts verified. Re-run with --execute to delete.`);
    process.exit(0);
}

for (const account of preflight) {
    const { error } = await supabase.auth.admin.deleteUser(account.id);
    if (error) throw new Error(`Deletion failed for ${account.email}: ${error.message}`);
    console.log(`Deleted ${account.email} (${account.id})`);
}

for (const account of preflight) {
    const { data } = await supabase.auth.admin.getUserById(account.id);
    if (data?.user) throw new Error(`Post-delete verification failed for ${account.email}.`);
}
console.log(`Deletion complete and verified: ${preflight.length} accounts removed.`);
