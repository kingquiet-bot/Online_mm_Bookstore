'use client';

import { useEffect, useState } from 'react';

export function ReceiptViewer({ src, title }: { src: string | null; title: string }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false);
    }
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open]);

  if (!src) {
    return (
      <div className="receipt-frame">
        <div className="receipt-empty">
          ပြေစာပုံ မရှိပါ။ သိမ်းဆည်းကာလ ပြည့်မီ၍ ဖျက်ထားခြင်း ဖြစ်နိုင်ပါသည်။
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="receipt-frame">
        <img src={src} alt={`${title} — ငွေလွှဲပြေစာ`} onClick={() => setOpen(true)} />
        <div className="receipt-meta">
          <span>သီးသန့် · အချိန်ကန့်သတ် လင့်</span>
          <button type="button" className="copy-btn" onClick={() => setOpen(true)}>
            ချဲ့ကြည့်ရန်
          </button>
        </div>
      </div>
      {open ? (
        <div
          className="lightbox"
          role="dialog"
          aria-modal="true"
          aria-label="ငွေလွှဲပြေစာ ချဲ့ကြည့်ပုံ"
          onClick={() => setOpen(false)}
        >
          <button
            type="button"
            className="lightbox__close"
            onClick={() => setOpen(false)}
            aria-label="ပိတ်ရန်"
          >
            ×
          </button>
          <img src={src} alt={`${title} — ငွေလွှဲပြေစာ ချဲ့ကြည့်ပုံ`} onClick={(e) => e.stopPropagation()} />
        </div>
      ) : null}
    </>
  );
}
