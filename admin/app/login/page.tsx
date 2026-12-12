import { signIn } from '@/lib/session-actions';

export default async function Login({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return <main className="min-h-screen flex items-center justify-center p-6">
    <form action={signIn} className="w-full max-w-sm bg-gray-900 border border-gray-800 rounded-xl p-8 space-y-5">
      <h1 className="text-2xl font-semibold">OLFi Admin</h1>
      <p className="text-sm text-gray-400">Sign in with your administrator account.</p>
      {error && <p role="alert" className="text-sm text-red-300">{error === 'access' ? 'This account does not have admin access.' : 'Check your email and password and try again.'}</p>}
      <label className="block text-sm">Email<input name="email" type="email" autoComplete="username" required className="mt-2 block w-full rounded-lg bg-gray-950 border border-gray-700 p-3" /></label>
      <label className="block text-sm">Password<input name="password" type="password" autoComplete="current-password" required className="mt-2 block w-full rounded-lg bg-gray-950 border border-gray-700 p-3" /></label>
      <button type="submit" className="w-full rounded-lg bg-emerald-400 text-gray-950 font-semibold p-3 hover:bg-emerald-300">Sign in</button>
    </form>
  </main>;
}
