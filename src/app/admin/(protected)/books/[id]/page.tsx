import Link from 'next/link';
import { notFound } from 'next/navigation';
import { BookForm } from '@/components/admin/bookform';
import { getBookById, parseChapterJson, parseChapters } from '@/lib/store';

export const dynamic = 'force-dynamic';

export default async function EditBookPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const book = getBookById(id);
  if (!book) notFound();

  return (
    <>
      <div className="admin-topbar">
        <div>
          <Link href="/admin/books" className="small muted" style={{ textDecoration: 'none' }}>
            ← စာအုပ်များ
          </Link>
          <h1 className="admin-title">{book.title}</h1>
          <p className="admin-sub mono">/{book.slug}</p>
        </div>
        <Link href={`/books/${book.slug}`} className="btn btn--ghost btn--sm" target="_blank" rel="noreferrer">
          ဆိုင်တွင် ကြည့်ရန် ↗
        </Link>
      </div>
      <BookForm
        book={book}
        initialChapters={parseChapters(book).join('\n')}
        initialChaptersEn={parseChapterJson(book.chapters_json_en).join('\n')}
      />
    </>
  );
}
