import 'server-only';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { hasAdminAccess, isOpenDemoAdmin } from './admin-access';

export async function sessionClient() {
  const cookieStore = await cookies();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error('Admin sign-in is not configured.');
  return createServerClient(url, key, {
    cookieOptions: { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/' },
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (updates) => {
        try { updates.forEach(({ name, value, options }) => cookieStore.set(name, value, options)); }
        catch { /* Server components cannot write cookies; sign-in actions can. */ }
      },
    },
  });
}

export async function requireAdmin() {
  if (isOpenDemoAdmin(process.env.OLFI_ADMIN_DEMO_ACCESS)) return { mode: 'demo' as const };
  const client = await sessionClient();
  const { data: { user }, error } = await client.auth.getUser();
  if (error || !user) redirect('/login');
  if (!hasAdminAccess(user, process.env.OLFI_ADMIN_USER_IDS)) redirect('/login?error=access');
  return { mode: 'authenticated' as const, user };
}
