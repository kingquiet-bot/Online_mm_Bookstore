import { CleanupButton } from '@/components/admin/cleanupbutton';
import { SettingsForm } from '@/components/admin/settingsform';
import { getSettings } from '@/lib/settings';

export const dynamic = 'force-dynamic';

export default function AdminSettingsPage() {
  const settings = getSettings();

  return (
    <>
      <div className="admin-topbar">
        <div>
          <h1 className="admin-title">ဆက်တင်</h1>
          <p className="admin-sub">ဆိုင်အချက်အလက်၊ ပြေစာ သိမ်းဆည်းကာလနှင့် အသိပေးချက်</p>
        </div>
      </div>

      <div className="detail-grid">
        <SettingsForm settings={settings} />

        <aside className="stack stack-lg">
          <section className="card card__pad stack">
            <h2 style={{ fontSize: '1.02rem' }}>ပြေစာ ဖျက်ရန်</h2>
            <p className="small muted">
              သိမ်းဆည်းကာလ ({settings.receipt_retention_days} ရက်) ကျော်လွန်ပြီး အတည်ပြု/ပယ်ချ ပြီးသော
              မှာယူမှုများ၏ ပြေစာပုံများကို ဖျက်ပါမည်။ လုပ်ဆောင်ချက်တိုင်း audit မှတ်တမ်းတွင် ပါဝင်ပါမည်။
            </p>
            <CleanupButton />
          </section>

          <section className="panel stack" style={{ gap: 8 }}>
            <h2 style={{ fontSize: '0.95rem' }}>စနစ် အခြေအနေ</h2>
            <div className="spread small">
              <span className="muted">ဒေတာဘေ့စ်</span>
              <span>SQLite (ဒေသတွင်း demo)</span>
            </div>
            <div className="spread small">
              <span className="muted">ဖိုင်သိမ်းဆည်းမှု</span>
              <span>Local adapter (သီးသန့်)</span>
            </div>
            <div className="spread small">
              <span className="muted">အီးမေးလ်</span>
              <span>File adapter (data/mail)</span>
            </div>
            <div className="spread small">
              <span className="muted">အချိန်ဇုန်</span>
              <span>Asia/Yangon</span>
            </div>
            <p className="tiny muted" style={{ marginTop: 6 }}>
              ထုတ်လုပ်ရေး အတွက် Supabase + transactional email သို့ ကူးပြောင်းရန်{' '}
              <span className="mono">docs/PRODUCTION_MIGRATION.md</span> ကို ကြည့်ပါ။
            </p>
          </section>
        </aside>
      </div>
    </>
  );
}
