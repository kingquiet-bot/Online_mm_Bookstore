'use client';

import { useActionState, useEffect, useMemo, useRef, useState } from 'react';
import { useFormStatus } from 'react-dom';
import { createOrderAction, type OrderFormState } from '@/app/actions/orders';
import { CopyButton } from '@/components/copybutton';
import { useT } from '@/components/i18nprovider';
import { localizeBook } from '@/lib/content';
import { formatAmount } from '@/lib/format';
import type { Book, PaymentMethod } from '@/lib/store';

const initialState: OrderFormState = null;

const MAX_BYTES = 5 * 1024 * 1024;

function validateClient(
  input: {
    name: string;
    phone: string;
    email: string;
    paymentMethodId: string;
    file: File | null;
  },
  t: (text: string, vars?: Record<string, string | number>) => string,
): Record<string, string> {
  const errors: Record<string, string> = {};
  if (input.name.trim().length < 2) {
    errors.name = t('အမည် အနည်းဆုံး ၂ လုံး ဖြည့်ပေးပါ။');
  }
  const digits = input.phone.replace(/\D/g, '');
  if (!/^[0-9+\-()\s]{6,20}$/.test(input.phone.trim()) || digits.length < 7 || digits.length > 15) {
    errors.phone = t('ဖုန်းနံပါတ်ကို မှန်ကန်စွာ ဖြည့်ပါ။ ဥပမာ 09xxxxxxxxx');
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(input.email.trim())) {
    errors.email = t('မှန်ကန်သော အီးမေးလ်လိပ်စာ ဖြည့်ပါ။');
  }
  if (!input.paymentMethodId) errors.paymentMethodId = t('ငွေပေးချေမှု နည်းလမ်း ရွေးပါ။');
  if (!input.file) {
    errors.receipt = t('ငွေလွှဲပြေစာ ပုံ ရွေးချယ်ပေးပါ။');
  } else if (input.file.size > MAX_BYTES) {
    errors.receipt = t('ပုံအရွယ်အစား ၅ MB ထက် မကျော်ရပါ။');
  }
  return errors;
}

function SubmitArea() {
  const { pending } = useFormStatus();
  const { t } = useT();
  return (
    <div className="stack" style={{ gap: 12 }}>
      {pending ? (
        <div className="progress" role="progressbar" aria-label={t('တင်သွင်းနေသည်…')}>
          <div className="progress__bar" style={{ width: '55%' }} />
        </div>
      ) : null}
      <button type="submit" className="btn btn--lg btn--block" disabled={pending} aria-busy={pending}>
        {pending ? (
          <>
            <span className="btn__spinner" aria-hidden="true" />
            {t('တင်သွင်းနေသည်…')}
          </>
        ) : (
          t('မှာယူမှု တင်သွင်းမည်')
        )}
      </button>
      <p className="tiny muted" style={{ textAlign: 'center' }}>
        {t(
          'တင်သွင်းခြင်းဖြင့် သင့်အချက်အလက်ကို မှာယူမှု စစ်ဆေးရန်အတွက်သာ အသုံးပြုမည်ကို သဘောတူပါသည်။',
        )}
      </p>
    </div>
  );
}

export function OrderForm({
  book,
  methods,
  siteKey,
}: {
  book: Book;
  methods: PaymentMethod[];
  siteKey: string | null;
}) {
  const { locale, t } = useT();
  const display = localizeBook(book, locale);
  const [state, formAction] = useActionState(createOrderAction, initialState);
  const [localErrors, setLocalErrors] = useState<Record<string, string>>({});
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);

  const errors = useMemo(
    () => ({ ...(state?.errors ?? {}), ...localErrors }),
    [state?.errors, localErrors],
  );

  useEffect(() => {
    if (!file) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  useEffect(() => {
    if (siteKey && !document.querySelector('script[data-turnstile]')) {
      const script = document.createElement('script');
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js';
      script.async = true;
      script.defer = true;
      script.dataset.turnstile = 'true';
      document.head.appendChild(script);
    }
  }, [siteKey]);

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    const data = new FormData(event.currentTarget);
    const nextErrors = validateClient(
      {
        name: String(data.get('name') ?? ''),
        phone: String(data.get('phone') ?? ''),
        email: String(data.get('email') ?? ''),
        paymentMethodId: String(data.get('paymentMethodId') ?? ''),
        file,
      },
      t,
    );
    if (Object.keys(nextErrors).length > 0) {
      event.preventDefault();
      setLocalErrors(nextErrors);
      const firstKey = Object.keys(nextErrors)[0];
      const el = formRef.current?.querySelector<HTMLElement>(`[name="${firstKey}"]`);
      el?.focus();
      return;
    }
    setLocalErrors({});
  }

  const failureMessage = state?.message;

  return (
    <form
      ref={formRef}
      action={formAction}
      onSubmit={onSubmit}
      noValidate
      encType="multipart/form-data"
      className="stack stack-lg"
    >
      <input type="hidden" name="bookSlug" value={book.slug} />

      {failureMessage ? (
        <div className="notice notice--error form-error-summary" role="alert">
          <span className="notice__icon" aria-hidden="true">
            !
          </span>
          <span>{failureMessage}</span>
        </div>
      ) : null}

      <section className="card card__pad" aria-labelledby="pay-title">
        <h2 id="pay-title" style={{ fontSize: '1.05rem' }}>
          {t('၁။ ငွေပေးချေမှု နည်းလမ်း ရွေးပါ')}
        </h2>
        <p className="small muted" style={{ marginTop: 4, marginBottom: 16 }}>
          {t(
            'အောက်ပါ အကောင့်များထဲမှ တစ်ခုသို့ ငွေလွှဲပြီး ပြေစာပုံကို အောက်တွင် တင်ပါ။ အကောင့်နံပါတ်ကို နှိပ်၍ ကူးယူနိုင်ပါသည်။',
          )}
        </p>

        {methods.length === 0 ? (
          <div className="notice notice--warn">
            <span className="notice__icon" aria-hidden="true">
              !
            </span>
            <span>{t('ငွေပေးချေမှု နည်းလမ်း မရှိသေးပါ။ အုပ်ချုပ်သူကို ဆက်သွယ်ပါ။')}</span>
          </div>
        ) : (
          <div className="stack" style={{ gap: 10 }}>
            {methods.map((method, index) => (
              <label key={method.id} className="radio-card">
                <input
                  type="radio"
                  name="paymentMethodId"
                  value={method.id}
                  defaultChecked={index === 0}
                  required
                />
                <span style={{ flex: 1, minWidth: 0 }}>
                  <span className="strong" style={{ display: 'block', fontSize: '0.95rem' }}>
                    {method.provider_name}
                  </span>
                  <span className="small muted" style={{ display: 'block' }}>
                    {locale === 'en' && method.account_name_en ? method.account_name_en : method.account_name}
                  </span>
                  <span className="pay-method__account" style={{ display: 'block', marginTop: 2 }}>
                    {method.account_number}
                  </span>
                </span>
                <CopyButton value={method.account_number} label={t('ကူးယူရန်')} />
              </label>
            ))}
          </div>
        )}
        {errors.paymentMethodId ? (
          <p className="field__error" style={{ marginTop: 8 }}>
            {errors.paymentMethodId}
          </p>
        ) : null}
      </section>

      <section className="card card__pad" aria-labelledby="info-title">
        <h2 id="info-title" style={{ fontSize: '1.05rem' }}>
          {t('၂။ သင့်အချက်အလက်')}
        </h2>
        <p className="small muted" style={{ marginTop: 4, marginBottom: 16 }}>
          {t(
            'အီးမေးလ်သည် မဖြစ်မနေ လိုအပ်ပါသည် — အတည်ပြုချက်နှင့် ဒေါင်းလုဒ်လင့်ကို ထိုလိပ်စာသို့ ပို့ပါမည်။',
          )}
        </p>

        <div className="form-grid">
          <div className="field">
            <label className="field__label" htmlFor="name">
              {t('အမည်')} <span className="field__req">*</span>
            </label>
            <input
              id="name"
              name="name"
              className="input"
              autoComplete="name"
              defaultValue={state?.values?.name ?? ''}
              aria-invalid={errors.name ? 'true' : undefined}
              aria-describedby={errors.name ? 'name-error' : undefined}
              required
            />
            {errors.name ? (
              <p className="field__error" id="name-error">
                {errors.name}
              </p>
            ) : null}
          </div>

          <div className="field">
            <label className="field__label" htmlFor="phone">
              {t('ဖုန်းနံပါတ်')} <span className="field__req">*</span>
            </label>
            <input
              id="phone"
              name="phone"
              className="input"
              inputMode="tel"
              autoComplete="tel"
              placeholder="09xxxxxxxxx"
              defaultValue={state?.values?.phone ?? ''}
              aria-invalid={errors.phone ? 'true' : undefined}
              aria-describedby={errors.phone ? 'phone-error' : undefined}
              required
            />
            {errors.phone ? (
              <p className="field__error" id="phone-error">
                {errors.phone}
              </p>
            ) : null}
          </div>

          <div className="field field--full">
            <label className="field__label" htmlFor="email">
              {t('အီးမေးလ်')} <span className="field__req">*</span>
            </label>
            <input
              id="email"
              name="email"
              type="email"
              className="input"
              inputMode="email"
              autoComplete="email"
              defaultValue={state?.values?.email ?? ''}
              aria-invalid={errors.email ? 'true' : undefined}
              aria-describedby={errors.email ? 'email-error' : 'email-hint'}
              required
            />
            <p className="field__hint" id="email-hint">
              {t(
                'မှာယူမှု အတည်ပြုချက်နှင့် ဒေါင်းလုဒ်လင့်ကို ဤအီးမေးလ်သို့ ပို့ပါမည်။ မှန်ကန်စွာ ဖြည့်ပါ။',
              )}
            </p>
            {errors.email ? (
              <p className="field__error" id="email-error">
                {errors.email}
              </p>
            ) : null}
          </div>

          <div className="field field--full">
            <label className="field__label" htmlFor="notes">
              {t('မှတ်ချက်')}{' '}
              <span className="muted" style={{ fontWeight: 400 }}>
                ({t('မဖြစ်မနေ မဟုတ်')})
              </span>
            </label>
            <textarea
              id="notes"
              name="notes"
              className="textarea"
              maxLength={500}
              defaultValue={state?.values?.notes ?? ''}
              aria-describedby="notes-hint"
            />
            <p className="field__hint" id="notes-hint">
              {t(
                'လိုအပ်သည့် အချက်ရှိမှသာ ရေးပါ။ ဘဏ်လျှို့ဝှက်နံပါတ်၊ အတည်ပြုကုဒ် (OTP) စသည်တို့ကို ဤနေရာတွင် လုံးဝ မရေးပါနှင့်။',
              )}
            </p>
            {errors.notes ? <p className="field__error">{errors.notes}</p> : null}
          </div>
        </div>
      </section>

      <section className="card card__pad" aria-labelledby="receipt-title">
        <h2 id="receipt-title" style={{ fontSize: '1.05rem' }}>
          {t('၃။ ငွေလွှဲပြေစာ တင်ပါ')}
        </h2>
        <p className="small muted" style={{ marginTop: 4, marginBottom: 16 }}>
          {t('JPEG, PNG သို့မဟုတ် WebP ပုံ၊ အများဆုံး ၅ MB။ ပြေစာကို အများပြည်သူ မမြင်နိုင်ပါ။')}
        </p>

        <div className="file-drop">
          <input
            id="receipt"
            name="receipt"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            required
            aria-invalid={errors.receipt ? 'true' : undefined}
            aria-describedby={errors.receipt ? 'receipt-error' : 'receipt-hint'}
            onChange={(event) => setFile(event.target.files?.[0] ?? null)}
          />
          <p className="field__hint" id="receipt-hint">
            {t(
              'မှန်ကန်သော ငွေလွှဲပြေစာ ဖြစ်ရမည်။ ဖိုင်အမည် သို့မဟုတ် extension ကို မယုံကြည်ဘဲ ဖိုင်အမျိုးအစားကို စစ်ဆေးပါမည်။',
            )}
          </p>
          {previewUrl && file ? (
            <div className="preview-strip">
              <img src={previewUrl} alt="receipt preview" className="preview-thumb" />
              <span>
                {file.name} · {(file.size / 1024 / 1024).toFixed(2)} MB
                {file.size > MAX_BYTES ? ` · ${t('ပုံအရွယ်အစား ၅ MB ထက် မကျော်ရပါ။')}` : ''}
              </span>
            </div>
          ) : null}
        </div>
        {errors.receipt ? (
          <p className="field__error" id="receipt-error" style={{ marginTop: 8 }}>
            {errors.receipt}
          </p>
        ) : null}

        {siteKey ? (
          <div className="cf-turnstile" data-sitekey={siteKey} style={{ marginTop: 18 }} />
        ) : null}
      </section>

      <input type="hidden" name="locale" value={locale} />
      <SubmitArea />

      <p className="sr-only" aria-live="polite">
        {display.title}
      </p>
    </form>
  );
}
