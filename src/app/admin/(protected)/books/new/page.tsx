import Link from 'next/link';
import { BookForm } from '@/components/admin/bookform';

export const dynamic = 'force-dynamic';

export default function NewBookPage() {
  return (
    <>
      <div className="admin-topbar">
        <div>
          <Link href="/admin/books" className="small muted" style={{ textDecoration: 'none' }}>
            ← စာအုပ်များ
          </Link>
          <h1 className="admin-title">စာအုပ်အသစ်</h1>
        </div>
      </div>
      <BookForm book={null} initialChapters="" initialChaptersEn="" />
    </>
  );
}
