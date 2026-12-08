'use client';

import { useActionState } from 'react';
import { useFormStatus } from 'react-dom';
import { loginAction, type AdminState } from '@/app/actions/admin';

const initialState: AdminState = null;

function Submit() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="btn btn--block btn--lg" disabled={pending} aria-busy={pending}>
      {pending ? (
        <>
          <span className="btn__spinner" aria-hidden="true" />
          ဝင်ရောက်နေသည်…
        </>
      ) : (
        'ဝင်ရောက်ရန်'
      )}
    </button>
  );
}

export function LoginForm({ showHint }: { showHint: boolean }) {
  const [state, formAction] = useActionState(loginAction, initialState);

  return (
    <form action={formAction} className="stack" noValidate>
      {state?.message ? (
        <div className="notice notice--error" role="alert">
          <span className="notice__icon" aria-hidden="true">
            !
          </span>
          <span>{state.message}</span>
        </div>
      ) : null}

      <div className="field">
        <label className="field__label" htmlFor="admin-email">
          အုပ်ချုပ်သူ အီးမေးလ်
        </label>
        <input
          id="admin-email"
          name="email"
          type="email"
          className="input"
          autoComplete="username"
          required
        />
      </div>

      <div className="field">
        <label className="field__label" htmlFor="admin-password">
          စကားဝှက်
        </label>
        <input
          id="admin-password"
          name="password"
          type="password"
          className="input"
          autoComplete="current-password"
          required
        />
      </div>

      <Submit />

      {showHint ? (
        <div className="notice notice--info">
          <span className="notice__icon" aria-hidden="true">
            i
          </span>
          <span className="tiny">
            Demo အကောင့် — <span className="mono">owner@bookstore.test</span> /{' '}
            <span className="mono">bookstore-demo-2026</span>. ထုတ်လုပ်ရေး မတင်မီ{' '}
            <span className="mono">.env.local</span> မှ ပြောင်းပါ။
          </span>
        </div>
      ) : null}
    </form>
  );
}
