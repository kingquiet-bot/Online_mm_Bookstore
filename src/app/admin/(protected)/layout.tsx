import Link from 'next/link';
import { requireAdmin } from '@/lib/auth';
import { getSettings } from '@/lib/settings';
import { countOrdersByStatus } from '@/lib/store';
import { AdminNav } from '@/components/admin/adminnav';
import { logoutAction } from '@/app/actions/admin';

export const dynamic = 'force-dynamic';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  const counts = countOrdersByStatus();
  const settings = getSettings();

  return (
    <div className="admin-shell">
      <aside className="admin-side">
        <Link href="/admin" className="admin-brand">
          <span className="admin-brand__mark" aria-hidden="true">
            မဂ
          </span>
          <span className="admin-brand__text">
            {settings.store_name}
            <span className="admin-brand__sub">Admin</span>
          </span>
        </Link>

        <AdminNav pendingCount={counts.PENDING} />

        <div className="admin-user">
          <span className="admin-user__mail" title={admin.email}>
            {admin.email}
          </span>
          <form action={logoutAction}>
            <button
              type="submit"
              className="btn btn--sm"
              style={{
                width: '100%',
                background: 'transparent',
                borderColor: 'rgba(255,255,255,.18)',
                color: '#d7e3e0',
              }}
            >
              ထွက်ရန်
            </button>
          </form>
        </div>
      </aside>

      <main className="admin-main">{children}</main>
    </div>
  );
}
