import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { hasAdminAccess, isOpenDemoAdmin } from '@/lib/admin-access';

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  if (isOpenDemoAdmin(process.env.OLFI_ADMIN_DEMO_ACCESS)) return response;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) {
    if (request.nextUrl.pathname === '/login') return response;
    return NextResponse.redirect(new URL('/login', request.url));
  }
  const client = createServerClient(url, key, {
    cookieOptions: { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/' },
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (updates) => {
        updates.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        updates.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });
  const { data: { user }, error } = await client.auth.getUser();
  if (request.nextUrl.pathname !== '/login' && (error || !user || !hasAdminAccess(user, process.env.OLFI_ADMIN_USER_IDS))) {
    const redirect = NextResponse.redirect(new URL(user ? '/login?error=access' : '/login', request.url));
    response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
    return redirect;
  }
  return response;
}

export const config = { matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'] };
