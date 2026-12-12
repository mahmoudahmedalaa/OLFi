import Sidebar from '../components/Sidebar';
import { requireAdmin } from '@/lib/auth';
import { signOut } from '@/lib/session-actions';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const access = await requireAdmin();
  return <div className="flex min-h-screen">
    <Sidebar />
    <main className="flex-1 ml-64 p-8">
      {access.mode === 'authenticated' && <form action={signOut} className="flex justify-end mb-4"><button className="text-sm text-gray-300 hover:text-white">Sign out</button></form>}
      {children}
    </main>
  </div>;
}
