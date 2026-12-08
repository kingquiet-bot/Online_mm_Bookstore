'use client';

import { useActionState } from 'react';
import { savePaymentMethodAction, type AdminState } from '@/app/actions/admin';
import { SubmitButton } from '@/components/submitbutton';
import type { PaymentMethod } from '@/lib/store';

const initial: AdminState = null;

export function PaymentEditor({ method }: { method: PaymentMethod | null }) {
  const [state, formAction] = useActionState(savePaymentMethodAction, initial);

  return (
    <form action={formAction} className="card card__pad stack">
      {method ? <input type="hidden" name="id" value={method.id} /> : null}
      <h2 style={{ fontSize: '1.02rem' }}>{method ? 'ငွေပေးချေမှု ပြင်ရန်' : 'နည်းလမ်းအသစ် ထည့်ရန်'}</h2>

      {state?.message ? (
        <div className={`notice ${state.ok ? 'notice--success' : 'notice--error'}`} role="status">
          <span className="notice__icon" aria-hidden="true">
            {state.ok ? '✓' : '!'}
          </span>
          <span>{state.message}</span>
        </div>
      ) : null}

      <div className="field">
        <label className="field__label" htmlFor="providerName">
          ဘဏ် / ဝေါလက် အမည် <span className="field__req">*</span>
        </label>
        <input
          id="providerName"
          name="providerName"
          className="input"
          placeholder="KBZ Bank / Wave Money"
          defaultValue={method?.provider_name ?? ''}
          required
        />
      </div>

      <div className="field">
        <label className="field__label" htmlFor="accountName">
          အကောင့်အမည် <span className="field__req">*</span>
        </label>
        <input
          id="accountName"
          name="accountName"
          className="input"
          defaultValue={method?.account_name ?? ''}
          required
        />
      </div>

      <div className="field">
        <label className="field__label" htmlFor="accountNameEn">
          Account name (English)
        </label>
        <input
          id="accountNameEn"
          name="accountNameEn"
          className="input"
          defaultValue={method?.account_name_en ?? ''}
        />
        <p className="field__hint">Shown when the storefront is in English.</p>
      </div>

      <div className="field">
        <label className="field__label" htmlFor="accountNumber">
          အကောင့်နံပါတ် <span className="field__req">*</span>
        </label>
        <input
          id="accountNumber"
          name="accountNumber"
          className="input mono"
          defaultValue={method?.account_number ?? ''}
          required
        />
      </div>

      <div className="form-grid">
        <div className="field">
          <label className="field__label" htmlFor="sortOrder">
            အစီအစဉ်
          </label>
          <input
            id="sortOrder"
            name="sortOrder"
            type="number"
            className="input"
            defaultValue={method?.sort_order ?? 0}
          />
        </div>
        <div className="field">
          <label className="field__label" htmlFor="isActive">
            အခြေအနေ
          </label>
          <label className="row" style={{ minHeight: 48 }}>
            <input
              id="isActive"
              name="isActive"
              type="checkbox"
              defaultChecked={method ? method.is_active === 1 : true}
              style={{ width: 18, height: 18, accentColor: 'var(--jade)' }}
            />
            <span className="small">မှာယူရာတွင် ပြသမည်</span>
          </label>
        </div>
      </div>

      <SubmitButton
        label={method ? 'သိမ်းမည်' : 'ထည့်မည်'}
        pendingLabel="သိမ်းနေသည်…"
        className="btn"
      />
    </form>
  );
}
