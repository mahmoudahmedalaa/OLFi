'use server';
import { redirect } from 'next/navigation';
import { sessionClient } from './auth';
import { hasAdminAccess } from './admin-access';

export async function signIn(form: FormData) {
  const email = String(form.get('email') || '').trim();
  const password = String(form.get('password') || '');
  if (!email || !password) redirect('/login?error=credentials');
  const client = await sessionClient();
  const { data, error } = await client.auth.signInWithPassword({ email, password });
  if (error || !data.user) redirect('/login?error=credentials');
  if (!hasAdminAccess(data.user, process.env.OLFI_ADMIN_USER_IDS)) {
    await client.auth.signOut({ scope: 'local' });
    redirect('/login?error=access');
  }
  redirect('/');
}

export async function signOut() {
  const client = await sessionClient();
  await client.auth.signOut({ scope: 'local' });
  redirect('/login');
}
