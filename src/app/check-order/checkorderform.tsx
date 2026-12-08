'use client';

import { useActionState } from 'react';
import { useFormStatus } from 'react-dom';
import { lookupOrderAction, type LookupState } from '@/app/actions/lookup';
import { useT } from '@/components/i18nprovider';
import { StatusBadge } from '@/components/statusbadge';

const initialState: LookupState = null;

function Submit() {
  const { pending } = useFormStatus();
  const { t } = useT();
  return (
    <button type="submit" className="btn btn--block" disabled={pending} aria-busy={pending}>
      {pending ? (
        <>
          <span className="btn__spinner" aria-hidden="true" />
          {t('စစ်ဆေးနေသည်…')}
        </>
      ) : (
        t('အခြေအနေ စစ်ဆေးမည်')
      )}
    </button>
  );
}

export function CheckOrderForm() {
  const [state, formAction] = useActionState(lookupOrderAction, initialState);
  const { t } = useT();

  return (
    <div className="stack stack-lg">
      <form action={formAction} className="card card__pad stack" noValidate>
        <div className="field">
          <label className="field__label" htmlFor="orderNumber">
            {t('မှာယူမှုအမှတ်')} <span className="field__req">*</span>
          </label>
          <input
            id="orderNumber"
            name="orderNumber"
            className="input mono"
            placeholder="MGB-XXXX-XXXX-XXXX"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            required
          />
          <p className="field__hint">{t('ဥပမာ — MGB-7K2P-9QXF-4M3T')}</p>
        </div>

        <div className="field">
          <label className="field__label" htmlFor="lookup-email">
            {t('မှာယူစဉ် သုံးခဲ့သော အီးမေးလ်')} <span className="field__req">*</span>
          </label>
          <input
            id="lookup-email"
            name="email"
            type="email"
            className="input"
            inputMode="email"
            autoComplete="email"
            required
          />
          <p className="field__hint">
            {t('မှာယူမှုအမှတ်နှင့် အီးမေးလ် နှစ်ခုလုံး ကိုက်ညီမှသာ အခြေအနေ ပြသပါမည်။')}
          </p>
        </div>

        <Submit />
      </form>

      {state && !state.ok && state.message ? (
        <div className="notice notice--error" role="alert">
          <span className="notice__icon" aria-hidden="true">
            !
          </span>
          <span>{state.message}</span>
        </div>
      ) : null}

      {state?.ok && state.result ? (
        <div className="card card__pad stack" aria-live="polite">
          <div className="spread">
            <div>
              <div className="tiny muted">{t('မှာယူမှုအမှတ်')}</div>
              <div className="mono strong">{state.result.orderNumber}</div>
            </div>
            <StatusBadge status={state.result.status} />
          </div>
          <div className="divider" style={{ margin: '4px 0' }} />
          <div>
            <div className="tiny muted">{t('စာအုပ်')}</div>
            <div className="strong">{state.result.bookTitle}</div>
          </div>

          {state.result.status === 'APPROVED' && state.result.downloadPath ? (
            <>
              <div className="notice notice--success">
                <span className="notice__icon" aria-hidden="true">
                  ✓
                </span>
                <span>
                  {t(
                    'သင့်မှာယူမှုကို အတည်ပြုပြီးပါပြီ။ အောက်ပါလင့်ဖြင့် စာအုပ်ကို ဒေါင်းလုဒ်ရယူနိုင်ပါသည်။ ဤလင့်အသစ်ကို ထုတ်ပေးလိုက်သဖြင့် ယခင်လင့်များ ပျက်ပြယ်သွားပါပြီ။',
                  )}
                </span>
              </div>
              <a href={state.result.downloadPath} className="btn btn--lg btn--block">
                {t('စာအုပ် ဒေါင်းလုဒ်ရယူရန်')}
              </a>
              <p className="tiny muted">
                {t(
                  'လင့်ကို မမျှဝေပါနှင့်။ ဒီစာမျက်နှာကို ပြန်လည်စစ်ဆေးတိုင်း လင့်အသစ် ထွက်ပေါ်ပြီး ယခင်လင့် အလိုအလျောက် ပျက်ပြယ်သွားပါမည်။',
                )}
              </p>
            </>
          ) : null}

          {state.result.status === 'PENDING' ? (
            <div className="notice notice--warn">
              <span className="notice__icon" aria-hidden="true">
                !
              </span>
              <span>
                {t(
                  'ငွေလွှဲပြေစာကို အုပ်ချုပ်သူ စစ်ဆေးနေဆဲ ဖြစ်ပါသည်။ အတည်ပြုပြီးပါက အီးမေးလ်ဖြင့် အသိပေးပါမည်။',
                )}
              </span>
            </div>
          ) : null}

          {state.result.status === 'REJECTED' ? (
            <div className="notice notice--error">
              <span className="notice__icon" aria-hidden="true">
                !
              </span>
              <span>
                {t(
                  'ဤမှာယူမှုကို အတည်ပြုနိုင်ခြင်း မရှိပါ။ အီးမေးလ်တွင် အကြောင်းပြချက် ပါဝင်ပါက ပြန်လည်စစ်ဆေးပြီး ဆက်သွယ်ပါ။',
                )}
              </span>
            </div>
          ) : null}
        </div>
      ) : null}

      <div className="panel">
        <div className="how__title">{t('လုံခြုံမှု')}</div>
        <p className="small muted" style={{ marginTop: 8 }}>
          {t(
            'စစ်ဆေးမှု ကြိုးစားသည့် အရေအတွက်ကို ကန့်သတ်ထားပါသည်။ မှာယူမှုအမှတ်နှင့် အီးမေးလ် မကိုက်ညီပါက တူညီသော အဖြေကိုသာ ပြသပါသည် — မည်သည့်အချက် မှားနေသည်ကို မဖော်ပြပါ။ ဖုန်းနံပါတ်၊ ပြေစာပုံနှင့် အတွင်းမှတ်ချက်များကို ဤစာမျက်နှာတွင် မပြသပါ။',
          )}
        </p>
      </div>
    </div>
  );
}
