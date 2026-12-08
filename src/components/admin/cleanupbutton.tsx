'use client';

import { useActionState } from 'react';
import { cleanupReceiptsAction, type AdminState } from '@/app/actions/admin';
import { SubmitButton } from '@/components/submitbutton';

const initial: AdminState = null;

export function CleanupButton() {
  const [state, formAction] = useActionState(cleanupReceiptsAction, initial);

  return (
    <form action={formAction} className="stack">
      {state?.message ? (
        <div className="notice notice--success" role="status">
          <span className="notice__icon" aria-hidden="true">
            ✓
          </span>
          <span>{state.message}</span>
        </div>
      ) : null}
      <SubmitButton
        label="သက်တမ်းလွန် ပြေစာများ ဖျက်မည်"
        pendingLabel="ဖျက်နေသည်…"
        className="btn btn--danger"
        confirmMessage="သိမ်းဆည်းကာလ ကျော်သော ပြေစာများကို အပြီးအပိုင် ဖျက်ရန် သေချာပါသလား။"
      />
    </form>
  );
}
