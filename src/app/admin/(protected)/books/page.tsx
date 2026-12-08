import Link from 'next/link';
import { setBookStateAction } from '@/app/actions/admin';
import { formatMmk } from '@/lib/format';
import { coverUrl } from '@/lib/media';
import { listAllBooks } from '@/lib/store';

export const dynamic = 'force-dynamic';

export default async function AdminBooksPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string }>;
}) {
  const { saved } = await searchParams;
  const books = listAllBooks();

  return (
    <>
      <div className="admin-topbar">
        <div>
          <h1 className="admin-title">စာအုပ်များ</h1>
          <p className="admin-sub">ထုတ်ဝေမှု၊ ဖိုင်နှင့် ဈေးနှုန်း စီမံရန်</p>
        </div>
        <Link href="/admin/books/new" className="btn btn--sm">
          + စာအုပ်အသစ်
        </Link>
      </div>

      {saved ? (
        <div className="notice notice--success" style={{ marginBottom: 16 }} role="status">
          <span className="notice__icon" aria-hidden="true">
            ✓
          </span>
          <span>စာအုပ် အချက်အလက် သိမ်းဆည်းပြီးပါပြီ။</span>
        </div>
      ) : null}

      {books.length === 0 ? (
        <div className="card card__pad" style={{ textAlign: 'center', padding: '48px 20px' }}>
          <h2 style={{ fontSize: '1.02rem' }}>စာအုပ် မရှိသေးပါ</h2>
          <p className="small muted" style={{ marginTop: 6 }}>
            ပထမဆုံး စာအုပ်ကို ဖန်တီးပါ။ PDF ဖိုင်နှင့် မျက်နှာဖုံးပုံ လိုအပ်ပါသည်။
          </p>
          <Link href="/admin/books/new" className="btn" style={{ marginTop: 16 }}>
            စာအုပ်အသစ် ဖန်တီးရန်
          </Link>
        </div>
      ) : (
        <div className="table-wrap">
          <table className="data">
            <thead>
              <tr>
                <th>စာအုပ်</th>
                <th>ဈေးနှုန်း</th>
                <th>အခြေအနေ</th>
                <th>ဖိုင်</th>
                <th aria-label="လုပ်ဆောင်ချက်" />
              </tr>
            </thead>
            <tbody>
              {books.map((book) => {
                const cover = coverUrl(book.cover_image_key);
                return (
                  <tr key={book.id}>
                    <td>
                      <div className="row" style={{ gap: 12, flexWrap: 'nowrap' }}>
                        {cover ? (
                          <img
                            src={cover}
                            alt=""
                            width={40}
                            height={56}
                            style={{ width: 40, height: 56, objectFit: 'cover', borderRadius: 5, border: '1px solid var(--line)' }}
                          />
                        ) : (
                          <div style={{ width: 40, height: 56, borderRadius: 5, background: '#eef2f0' }} />
                        )}
                        <div style={{ minWidth: 0 }}>
                          <div className="strong">{book.title}</div>
                          <div className="tiny muted mono">/{book.slug}</div>
                        </div>
                      </div>
                    </td>
                    <td className="nowrap">{formatMmk(book.price_mmk)}</td>
                    <td>
                      {book.is_archived === 1 ? (
                        <span className="badge badge--neutral">Archived</span>
                      ) : book.is_published === 1 ? (
                        <span className="badge badge--approved">ထုတ်ဝေထား</span>
                      ) : (
                        <span className="badge badge--pending">မထုတ်ဝေရသေး</span>
                      )}
                    </td>
                    <td className="tiny muted">
                      <div>PDF ✓</div>
                      <div>{book.cover_image_key ? 'မျက်နှာဖုံး ✓' : 'မျက်နှာဖုံး —'}</div>
                    </td>
                    <td>
                      <div className="row" style={{ justifyContent: 'flex-end', gap: 6, flexWrap: 'nowrap' }}>
                        <Link href={`/admin/books/${book.id}`} className="btn btn--sm btn--ghost">
                          ပြင်ရန်
                        </Link>
                        {book.is_archived === 1 ? (
                          <form action={setBookStateAction}>
                            <input type="hidden" name="id" value={book.id} />
                            <input type="hidden" name="action" value="restore" />
                            <button type="submit" className="btn btn--sm btn--ghost">
                              ပြန်ယူရန်
                            </button>
                          </form>
                        ) : (
                          <>
                            <form action={setBookStateAction}>
                              <input type="hidden" name="id" value={book.id} />
                              <input type="hidden" name="action" value={book.is_published === 1 ? 'unpublish' : 'publish'} />
                              <button type="submit" className="btn btn--sm btn--ghost">
                                {book.is_published === 1 ? 'ဖျောက်ရန်' : 'ထုတ်ဝေရန်'}
                              </button>
                            </form>
                            <form action={setBookStateAction}>
                              <input type="hidden" name="id" value={book.id} />
                              <input type="hidden" name="action" value="archive" />
                              <button type="submit" className="btn btn--sm btn--danger">
                                Archive
                              </button>
                            </form>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
