import Link from 'next/link';
import { redirect } from 'next/navigation';
import type { Metadata } from 'next';
import { getAdmin } from '@/lib/auth';
import { getSettings } from '@/lib/settings';
import { LoginForm } from './loginform';
import { isReadOnlyDemo } from '@/lib/demo';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'အုပ်ချုပ်သူ ဝင်ရောက်ရန်',
  robots: { index: false, follow: false },
};

export default async function AdminLoginPage() {
  if (isReadOnlyDemo()) {
    return <main className="container" style={{ paddingBlock: '4rem' }}><h1>Admin access disabled</h1><p>This public preview is read-only.</p><Link href="/">Return to the bookstore</Link></main>;
  }
  if (await getAdmin()) redirect('/admin');
  const settings = getSettings();
  const showHint = process.env.NODE_ENV !== 'production' || process.env.SHOW_DEMO_CREDENTIALS === '1';

  return (
    <div className="admin-login">
      <div className="card login-card">
        <div className="login-mark" aria-hidden="true">
          မဂ
        </div>
        <div className="eyebrow">Admin</div>
        <h1 style={{ fontSize: '1.35rem', marginTop: 8 }}>{settings.store_name}</h1>
        <p className="small muted" style={{ marginTop: 4, marginBottom: 22 }}>
          အုပ်ချုပ်သူ ဧရိယာ။ ခွင့်ပြုထားသော အကောင့်များသာ ဝင်ရောက်နိုင်ပါသည်။
        </p>

        <LoginForm showHint={showHint} />

        <div className="divider" />
        <Link href="/" className="small" style={{ textDecoration: 'none' }}>
          ← ဆိုင်သို့ ပြန်သွားရန်
        </Link>
      </div>
    </div>
  );
}
