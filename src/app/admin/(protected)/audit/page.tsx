import { listAuditEvents } from '@/lib/audit';
import { formatDateTime } from '@/lib/format';

export const dynamic = 'force-dynamic';

const ACTION_LABEL: Record<string, string> = {
  'admin.login': 'အုပ်ချုပ်သူ ဝင်ရောက်',
  'order.created': 'မှာယူမှု ဖန်တီး',
  'order.approved': 'မှာယူမှု အတည်ပြု',
  'order.rejected': 'မှာယူမှု ပယ်ချ',
  'order.approval_email_retry': 'အတည်ပြုအီးမေးလ် ပြန်ပို့',
  'order.download_link_issued': 'ဒေါင်းလုဒ်လင့် အသစ်ထုတ်',
  'receipts.cleanup': 'ပြေစာ ဖျက်ရှင်း',
  'book.created': 'စာအုပ် ဖန်တီး',
  'book.updated': 'စာအုပ် ပြင်',
  'book.published': 'စာအုပ် ထုတ်ဝေ',
  'book.unpublished': 'စာအုပ် ဖျောက်',
  'book.archived': 'စာအုပ် Archive',
  'book.restored': 'စာအုပ် ပြန်ယူ',
  'payment.created': 'ငွေပေးချေမှု ထည့်',
  'payment.updated': 'ငွေပေးချေမှု ပြင်',
  'payment.activated': 'ငွေပေးချေမှု ဖွင့်',
  'payment.deactivated': 'ငွေပေးချေမှု ပိတ်',
  'settings.updated': 'ဆက်တင် ပြင်',
};

export default async function AdminAuditPage() {
  const events = listAuditEvents(200);

  return (
    <>
      <div className="admin-topbar">
        <div>
          <h1 className="admin-title">မှတ်တမ်း</h1>
          <p className="admin-sub">အရေးကြီး လုပ်ဆောင်ချက်များ၏ audit မှတ်တမ်း — token နှင့် လျှို့ဝှက်ချက် မပါဝင်ပါ</p>
        </div>
      </div>

      {events.length === 0 ? (
        <div className="card card__pad" style={{ textAlign: 'center' }}>
          <p className="small muted">မှတ်တမ်း မရှိသေးပါ။</p>
        </div>
      ) : (
        <div className="table-wrap">
          <table className="data">
            <thead>
              <tr>
                <th>အချိန်</th>
                <th>လုပ်ဆောင်ချက်</th>
                <th>အုပ်ချုပ်သူ</th>
                <th>အသေးစိတ်</th>
              </tr>
            </thead>
            <tbody>
              {events.map((event) => (
                <tr key={event.id}>
                  <td className="small muted nowrap">{formatDateTime(event.created_at)}</td>
                  <td className="nowrap">{ACTION_LABEL[event.action] ?? event.action}</td>
                  <td className="mono small">{event.actor}</td>
                  <td className="small">{event.summary}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
