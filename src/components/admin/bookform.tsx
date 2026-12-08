'use client';

import { useActionState } from 'react';
import { saveBookAction, type AdminState } from '@/app/actions/admin';
import { SubmitButton } from '@/components/submitbutton';
import type { Book } from '@/lib/store';

const initial: AdminState = null;

export function BookForm({
  book,
  initialChapters,
  initialChaptersEn,
}: {
  book: Book | null;
  initialChapters: string;
  initialChaptersEn: string;
}) {
  const [state, formAction] = useActionState(saveBookAction, initial);

  return (
    <form action={formAction} className="stack stack-lg" encType="multipart/form-data">
      {book ? <input type="hidden" name="id" value={book.id} /> : null}

      {state?.message ? (
        <div className={`notice ${state.ok ? 'notice--success' : 'notice--error'}`} role="alert">
          <span className="notice__icon" aria-hidden="true">
            {state.ok ? '✓' : '!'}
          </span>
          <span>{state.message}</span>
        </div>
      ) : null}

      <section className="card card__pad stack">
        <h2 style={{ fontSize: '1.02rem' }}>အခြေခံ အချက်အလက်</h2>

        <div className="form-grid">
          <div className="field field--full">
            <label className="field__label" htmlFor="title">
              စာအုပ်အမည် <span className="field__req">*</span>
            </label>
            <input
              id="title"
              name="title"
              className="input"
              defaultValue={book?.title ?? ''}
              aria-invalid={state?.fieldErrors?.title ? 'true' : undefined}
              required
            />
            {state?.fieldErrors?.title ? <p className="field__error">{state.fieldErrors.title}</p> : null}
          </div>

          <div className="field">
            <label className="field__label" htmlFor="slug">
              Slug (URL) <span className="field__req">*</span>
            </label>
            <input
              id="slug"
              name="slug"
              className="input mono"
              placeholder="my-book-slug"
              defaultValue={book?.slug ?? ''}
              aria-invalid={state?.fieldErrors?.slug ? 'true' : undefined}
              required
            />
            <p className="field__hint">အင်္ဂလိပ်စာ၊ ဂဏန်းနှင့် - သာ။ ဥပမာ — yangon-evenings</p>
            {state?.fieldErrors?.slug ? <p className="field__error">{state.fieldErrors.slug}</p> : null}
          </div>

          <div className="field">
            <label className="field__label" htmlFor="author">
              ရေးသားသူ <span className="field__req">*</span>
            </label>
            <input
              id="author"
              name="author"
              className="input"
              defaultValue={book?.author ?? ''}
              aria-invalid={state?.fieldErrors?.author ? 'true' : undefined}
              required
            />
            {state?.fieldErrors?.author ? <p className="field__error">{state.fieldErrors.author}</p> : null}
          </div>

          <div className="field field--full">
            <label className="field__label" htmlFor="subtitle">
              ခေါင်းစဉ်ခွဲ
            </label>
            <input id="subtitle" name="subtitle" className="input" defaultValue={book?.subtitle ?? ''} />
          </div>

          <div className="field">
            <label className="field__label" htmlFor="priceMmk">
              ဈေးနှုန်း (ကျပ်) <span className="field__req">*</span>
            </label>
            <input
              id="priceMmk"
              name="priceMmk"
              type="number"
              min={0}
              step={100}
              className="input"
              defaultValue={book?.price_mmk ?? 5000}
              aria-invalid={state?.fieldErrors?.priceMmk ? 'true' : undefined}
              required
            />
            {state?.fieldErrors?.priceMmk ? <p className="field__error">{state.fieldErrors.priceMmk}</p> : null}
          </div>

          <div className="field">
            <label className="field__label" htmlFor="isPublished">
              ထုတ်ဝေမှု
            </label>
            <label className="row" style={{ minHeight: 48 }}>
              <input
                id="isPublished"
                name="isPublished"
                type="checkbox"
                defaultChecked={book ? book.is_published === 1 : true}
                style={{ width: 18, height: 18, accentColor: 'var(--jade)' }}
              />
              <span className="small">ဆိုင်တွင် ချက်ချင်း ပြသမည်</span>
            </label>
          </div>

          <div className="field field--full">
            <label className="field__label" htmlFor="description">
              ဖော်ပြချက် <span className="field__req">*</span>
            </label>
            <textarea
              id="description"
              name="description"
              className="textarea"
              style={{ minHeight: 140 }}
              defaultValue={book?.description ?? ''}
              aria-invalid={state?.fieldErrors?.description ? 'true' : undefined}
              required
            />
            {state?.fieldErrors?.description ? (
              <p className="field__error">{state.fieldErrors.description}</p>
            ) : null}
          </div>

          <div className="field field--full">
            <label className="field__label" htmlFor="chapters">
              မာတိကာ (တစ်ကြောင်းလျှင် တစ်ခန်း)
            </label>
            <textarea
              id="chapters"
              name="chapters"
              className="textarea"
              style={{ minHeight: 140 }}
              defaultValue={initialChapters}
              placeholder={'အခန်း ၁ — အစ\nအခန်း ၂ — အလယ်'}
            />
          </div>
        </div>
      </section>

      <section className="card card__pad stack">
        <h2 style={{ fontSize: '1.02rem' }}>English edition (optional)</h2>
        <p className="small muted">
          Shown when a visitor switches the storefront to English. Leave blank to fall back to the Burmese text.
        </p>

        <div className="form-grid">
          <div className="field field--full">
            <label className="field__label" htmlFor="title_en">
              English title
            </label>
            <input id="title_en" name="title_en" className="input" defaultValue={book?.title_en ?? ''} />
          </div>
          <div className="field field--full">
            <label className="field__label" htmlFor="subtitle_en">
              English subtitle
            </label>
            <input id="subtitle_en" name="subtitle_en" className="input" defaultValue={book?.subtitle_en ?? ''} />
          </div>
          <div className="field">
            <label className="field__label" htmlFor="author_en">
              Author (English)
            </label>
            <input id="author_en" name="author_en" className="input" defaultValue={book?.author_en ?? ''} />
          </div>
          <div className="field field--full">
            <label className="field__label" htmlFor="description_en">
              English description
            </label>
            <textarea
              id="description_en"
              name="description_en"
              className="textarea"
              style={{ minHeight: 100 }}
              defaultValue={book?.description_en ?? ''}
            />
          </div>
          <div className="field field--full">
            <label className="field__label" htmlFor="chapters_en">
              Contents (English, one chapter per line)
            </label>
            <textarea
              id="chapters_en"
              name="chapters_en"
              className="textarea"
              style={{ minHeight: 110 }}
              defaultValue={initialChaptersEn}
            />
          </div>
        </div>
      </section>

      <section className="card card__pad stack">
        <h2 style={{ fontSize: '1.02rem' }}>ဖိုင်များ</h2>

        <div className="field">
          <label className="field__label" htmlFor="cover">
            မျက်နှာဖုံးပုံ (JPEG / PNG / WebP, ၄ MB အထိ)
          </label>
          <input id="cover" name="cover" type="file" accept="image/jpeg,image/png,image/webp" />
          {book?.cover_image_key ? (
            <p className="field__hint">လက်ရှိ မျက်နှာဖုံး ရှိပါသည်။ အသစ် ရွေးချယ်မှသာ အစားထိုးပါမည်။</p>
          ) : null}
        </div>

        <div className="field">
          <label className="field__label" htmlFor="cover_en">
            English cover (optional, JPEG / PNG / WebP)
          </label>
          <input id="cover_en" name="cover_en" type="file" accept="image/jpeg,image/png,image/webp" />
          <p className="field__hint">Shown when the storefront is in English. Falls back to the main cover.</p>
        </div>

        <div className="field">
          <label className="field__label" htmlFor="pdf">
            ပုဂ္ဂလိက PDF ဖိုင် {book ? '(အစားထိုးလိုမှ ရွေးပါ)' : <span className="field__req">*</span>}
          </label>
          <input id="pdf" name="pdf" type="file" accept="application/pdf" />
          <p className="field__hint">
            PDF သည် ပုဂ္ဂလိက သိမ်းဆည်းခန်းတွင် ရှိမည်။ အများပြည်သူ လင့် ဘယ်သောအခါမှ မထုတ်ပေးပါ။
          </p>
          {state?.fieldErrors?.pdf ? <p className="field__error">{state.fieldErrors.pdf}</p> : null}
        </div>
      </section>

      <SubmitButton
        label={book ? 'ပြောင်းလဲမှုများ သိမ်းမည်' : 'စာအုပ် ဖန်တီးမည်'}
        pendingLabel="သိမ်းနေသည်…"
        className="btn btn--lg"
      />
    </form>
  );
}
