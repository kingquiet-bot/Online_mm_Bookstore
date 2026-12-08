'use client';

import { useActionState } from 'react';
import { saveSettingsAction, type AdminState } from '@/app/actions/admin';
import { SubmitButton } from '@/components/submitbutton';

const initial: AdminState = null;

export function SettingsForm({ settings }: { settings: Record<string, string> }) {
  const [state, formAction] = useActionState(saveSettingsAction, initial);

  return (
    <form action={formAction} className="stack stack-lg">
      {state?.message ? (
        <div className={`notice ${state.ok ? 'notice--success' : 'notice--error'}`} role="status">
          <span className="notice__icon" aria-hidden="true">
            {state.ok ? '✓' : '!'}
          </span>
          <span>{state.message}</span>
        </div>
      ) : null}

      <section className="card card__pad stack">
        <h2 style={{ fontSize: '1.02rem' }}>ဆိုင် အချက်အလက်</h2>
        <div className="form-grid">
          <div className="field field--full">
            <label className="field__label" htmlFor="store_name">
              ဆိုင်အမည်
            </label>
            <input id="store_name" name="store_name" className="input" defaultValue={settings.store_name} required />
          </div>
          <div className="field field--full">
            <label className="field__label" htmlFor="store_tagline">
              ဆိုင်အမည် အောက်တွင် ပြသမည့် စာသား
            </label>
            <input id="store_tagline" name="store_tagline" className="input" defaultValue={settings.store_tagline} />
          </div>
          <div className="field field--full">
            <label className="field__label" htmlFor="store_author_name">
              စာရေးသူ / ဆိုင် ပိုင်ရှင် အမည်
            </label>
            <input id="store_author_name" name="store_author_name" className="input" defaultValue={settings.store_author_name} />
          </div>
          <div className="field field--full">
            <label className="field__label" htmlFor="store_intro">
              မိတ်ဆက် စာသား
            </label>
            <textarea
              id="store_intro"
              name="store_intro"
              className="textarea"
              style={{ minHeight: 120 }}
              defaultValue={settings.store_intro}
              required
            />
          </div>
        </div>

        <div className="divider" />
        <h3 style={{ fontSize: '0.95rem' }}>English storefront</h3>
        <p className="small muted">
          Used when a visitor switches the site to English. Blank values fall back to the Burmese text above.
        </p>
        <div className="form-grid">
          <div className="field">
            <label className="field__label" htmlFor="store_name_en">
              Store name
            </label>
            <input
              id="store_name_en"
              name="store_name_en"
              className="input"
              defaultValue={settings.store_name_en}
            />
          </div>
          <div className="field">
            <label className="field__label" htmlFor="store_author_name_en">
              Owner / author name
            </label>
            <input
              id="store_author_name_en"
              name="store_author_name_en"
              className="input"
              defaultValue={settings.store_author_name_en}
            />
          </div>
          <div className="field field--full">
            <label className="field__label" htmlFor="store_tagline_en">
              Tagline
            </label>
            <input
              id="store_tagline_en"
              name="store_tagline_en"
              className="input"
              defaultValue={settings.store_tagline_en}
            />
          </div>
          <div className="field field--full">
            <label className="field__label" htmlFor="store_intro_en">
              Introduction
            </label>
            <textarea
              id="store_intro_en"
              name="store_intro_en"
              className="textarea"
              style={{ minHeight: 100 }}
              defaultValue={settings.store_intro_en}
            />
          </div>
        </div>
      </section>

      <section className="card card__pad stack">
        <h2 style={{ fontSize: '1.02rem' }}>ပြေစာ သိမ်းဆည်းကာလ</h2>
        <div className="field" style={{ maxWidth: 280 }}>
          <label className="field__label" htmlFor="receipt_retention_days">
            ရက် အရေအတွက်
          </label>
          <input
            id="receipt_retention_days"
            name="receipt_retention_days"
            type="number"
            min={1}
            max={3650}
            className="input"
            defaultValue={settings.receipt_retention_days}
          />
          <p className="field__hint">
            ဤကာလ ကျော်လွန်ပြီး အတည်ပြု/ပယ်ချ ပြီးသော မှာယူမှုများ၏ ပြေစာများကို အုပ်ချုပ်သူက
            ဖျက်နိုင်ပါသည်။ စောင့်ဆိုင်းနေသော မှာယူမှုများကို မဖျက်ပါ။
          </p>
        </div>
      </section>

      <section className="card card__pad stack">
        <h2 style={{ fontSize: '1.02rem' }}>အသိပေးချက်</h2>

        <label className="row" style={{ alignItems: 'flex-start', gap: 10 }}>
          <input
            type="checkbox"
            name="admin_email_enabled"
            defaultChecked={settings.admin_email_enabled === 'true'}
            style={{ width: 18, height: 18, marginTop: 5, accentColor: 'var(--jade)' }}
          />
          <span>
            <span className="strong" style={{ display: 'block' }}>
              မှာယူမှုအသစ် အီးမေးလ် အသိပေးချက်
            </span>
            <span className="small muted">အုပ်ချုပ်သူထံ မှာယူမှုအသစ် ရောက်တိုင်း အီးမေးလ် ပို့မည် (MVP)</span>
          </span>
        </label>

        <div className="divider" style={{ margin: '4px 0' }} />

        <label className="row" style={{ alignItems: 'flex-start', gap: 10, opacity: 0.6 }}>
          <input
            type="checkbox"
            name="telegram_enabled"
            defaultChecked={settings.telegram_enabled === 'true'}
            style={{ width: 18, height: 18, marginTop: 5, accentColor: 'var(--jade)' }}
          />
          <span>
            <span className="strong" style={{ display: 'block' }}>
              Telegram အသိပေးချက် <span className="badge badge--neutral">နောက်မှ</span>
            </span>
            <span className="small muted">
              ဤ MVP တွင် Telegram မပါဝင်ပါ။ ဆက်တင်ကို သိမ်းထားနိုင်ပြီး နောက်တွင် ချိတ်ဆက်နိုင်ပါသည်။
            </span>
          </span>
        </label>

        <label className="row" style={{ alignItems: 'flex-start', gap: 10 }}>
          <input
            type="checkbox"
            name="telegram_basic_alert_only"
            defaultChecked={settings.telegram_basic_alert_only === 'true'}
            style={{ width: 18, height: 18, marginTop: 5, accentColor: 'var(--jade)' }}
          />
          <span>
            <span className="strong" style={{ display: 'block' }}>
              အခြေခံ အသိပေးချက် / မှာယူမှု အနှစ်ချုပ်သာ ပို့ရန်
            </span>
            <span className="small muted">
              ဤအချက်ကို ရွေးထားပါက အုပ်ချုပ်သူ အသိပေးအီးမေးလ်တွင် ဖောက်သည်အသေးစိတ် (အမည်၊ ဖုန်း၊
              အီးမေးလ်) မပါဝင်ဘဲ မှာယူမှုအမှတ်၊ စာအုပ်နှင့် ပမာဏသာ ပါဝင်မည်။ ပြေစာပုံကို
              ဘယ်အီးမေးလ်တွင်မှ မည်သည့်အခါမျှ မထည့်ပါ။
            </span>
          </span>
        </label>
      </section>

      <SubmitButton label="ဆက်တင်များ သိမ်းမည်" pendingLabel="သိမ်းနေသည်…" className="btn btn--lg" />
    </form>
  );
}
