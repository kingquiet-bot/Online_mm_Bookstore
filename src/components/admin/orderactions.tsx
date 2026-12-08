'use client';

import { useActionState } from 'react';
import {
  approveOrderAction,
  rejectOrderAction,
  retryApprovalAction,
  type AdminState,
} from '@/app/actions/admin';
import { SubmitButton } from '@/components/submitbutton';
import type { EmailDelivery, Order } from '@/lib/store';

const initial: AdminState = null;

function Feedback({ state }: { state: AdminState }) {
  if (!state?.message) return null;
  return (
    <div className={`notice ${state.ok ? 'notice--success' : 'notice--error'}`} role="status">
      <span className="notice__icon" aria-hidden="true">
        {state.ok ? '✓' : '!'}
      </span>
      <span>{state.message}</span>
    </div>
  );
}

export function OrderActions({
  order,
  deliveries,
}: {
  order: Order;
  deliveries: EmailDelivery[];
}) {
  const [approveState, approveAction] = useActionState(approveOrderAction, initial);
  const [rejectState, rejectAction] = useActionState(rejectOrderAction, initial);
  const [retryState, retryAction] = useActionState(retryApprovalAction, initial);

  const latestApproval = deliveries.find((row) => row.kind === 'APPROVAL');

  if (order.status === 'PENDING') {
    return (
      <div className="card card__pad stack">
        <h2 style={{ fontSize: '1.02rem' }}>ဆုံးဖြတ်ချက်</h2>
        <p className="small muted">
          ငွေလွှဲပြေစာနှင့် ငွေလွှဲမှုကို စစ်ဆေးပြီးမှ အတည်ပြုပါ။ အတည်ပြုပြီးပါက ဒေါင်းလုဒ်လင့်ကို
          ဖောက်သည်အီးမေးလ်သို့ ပို့ပါမည်။
        </p>

        <Feedback state={approveState} />
        <Feedback state={rejectState} />

        <form action={approveAction}>
          <input type="hidden" name="orderId" value={order.id} />
          <SubmitButton label="အတည်ပြုမည်" pendingLabel="အတည်ပြုနေသည်…" />
        </form>

        <div className="divider" style={{ margin: '2px 0' }} />

        <details>
          <summary className="small strong" style={{ cursor: 'pointer' }}>
            ပယ်ချရန်
          </summary>
          <form action={rejectAction} className="stack" style={{ marginTop: 12 }}>
            <input type="hidden" name="orderId" value={order.id} />
            <div className="field">
              <label className="field__label" htmlFor="reason">
                ဖောက်သည်သို့ ပြသနိုင်သော အကြောင်းပြချက် (မဖြစ်မနေ မဟုတ်)
              </label>
              <textarea
                id="reason"
                name="reason"
                className="textarea"
                maxLength={300}
                placeholder="ဥပမာ — ငွေလွှဲပြေစာနှင့် ငွေလွှဲမှု ကိုက်ညီမှု မတွေ့ပါ။"
              />
              <p className="field__hint">
                ဤစာသားကို ဖောက်သည်ထံ အီးမေးလ်တွင် ပြသပါမည်။ အတွင်းပိုင်း မှတ်ချက်များ မထည့်ပါနှင့်။
              </p>
            </div>
            <SubmitButton
              label="ပယ်ချမည်"
              pendingLabel="ပယ်ချနေသည်…"
              className="btn btn--danger btn--block"
              confirmMessage="ဤမှာယူမှုကို ပယ်ချရန် သေချာပါသလား။"
            />
          </form>
        </details>
      </div>
    );
  }

  if (order.status === 'APPROVED') {
    const failed = latestApproval?.status === 'FAILED';
    return (
      <div className="card card__pad stack">
        <h2 style={{ fontSize: '1.02rem' }}>အီးမေးလ် ပို့ဆောင်မှု</h2>

        {failed ? (
          <div className="notice notice--warn">
            <span className="notice__icon" aria-hidden="true">
              !
            </span>
            <span>
              နောက်ဆုံး အတည်ပြုအီးမေးလ် ပို့ဆောင်မှု မအောင်မြင်ပါ။ ပြန်ပို့ပါက လင့်အသစ် ထုတ်ပေးပြီး
              ယခင်လင့်ကို ပျက်ပြယ်စေပါမည်။
            </span>
          </div>
        ) : (
          <div className="notice notice--success">
            <span className="notice__icon" aria-hidden="true">
              ✓
            </span>
            <span>အတည်ပြုအီးမေးလ်ကို ပို့ပြီးပါပြီ။ ပြန်ပို့ပါက လင့်အသစ် ထုတ်ပေးပါမည်။</span>
          </div>
        )}

        <Feedback state={retryState} />
        <Feedback state={approveState} />

        <form action={retryAction}>
          <input type="hidden" name="orderId" value={order.id} />
          <SubmitButton
            label="အီးမေးလ် ပြန်ပို့မည်"
            pendingLabel="ပြန်ပို့နေသည်…"
            className="btn btn--ghost btn--block"
            confirmMessage="ပြန်ပို့ပါက ယခင်ဒေါင်းလုဒ်လင့် ပျက်ပြယ်သွားပါမည်။ ဆက်လုပ်မည်လား။"
          />
        </form>
        <p className="tiny muted">
          ပြန်ပို့တိုင်း token အသစ် ထုတ်ပေးပြီး သိမ်းထားသော hash ကို အစားထိုးပါသည် — ယခင်လင့်များ
          အားလုံး ချက်ချင်း ပျက်ပြယ်သွားပါသည်။
        </p>
      </div>
    );
  }

  return (
    <div className="card card__pad stack">
      <h2 style={{ fontSize: '1.02rem' }}>ပယ်ချထားသည်</h2>
      <Feedback state={rejectState} />
      <p className="small muted">ဤမှာယူမှုကို ပယ်ချထားပါသည်။ ထပ်မံ အတည်ပြု၍ မရပါ။</p>
      {order.rejection_reason ? (
        <div className="panel" style={{ background: '#fbfdfc' }}>
          <div className="tiny muted">ဖောက်သည်သို့ ပြသခဲ့သော အကြောင်းပြချက်</div>
          <div className="small">{order.rejection_reason}</div>
        </div>
      ) : null}
    </div>
  );
}
