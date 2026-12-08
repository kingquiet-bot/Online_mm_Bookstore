'use client';

import { useCallback, useRef, useState } from 'react';

type CopyState = 'idle' | 'copied' | 'failed';

async function copyText(value: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(value);
      return true;
    }
  } catch {
    // fall through to the legacy path
  }
  try {
    const area = document.createElement('textarea');
    area.value = value;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(area);
    return ok;
  } catch {
    return false;
  }
}

export function CopyButton({
  value,
  label = 'ကူးယူရန်',
  copiedLabel = 'ကူးယူပြီး',
  failedLabel = 'မအောင်မြင်ပါ',
  className = 'copy-btn',
}: {
  value: string;
  label?: string;
  copiedLabel?: string;
  failedLabel?: string;
  className?: string;
}) {
  const [state, setState] = useState<CopyState>('idle');
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const onClick = useCallback(async () => {
    const ok = await copyText(value);
    setState(ok ? 'copied' : 'failed');
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setState('idle'), 2600);
  }, [value]);

  return (
    <>
      <button
        type="button"
        className={className}
        data-state={state}
        onClick={onClick}
        aria-label={`${label}: ${value}`}
      >
        {state === 'copied' ? copiedLabel : state === 'failed' ? failedLabel : label}
      </button>
      <span className="sr-only" role="status" aria-live="polite">
        {state === 'copied' ? 'အကောင့်နံပါတ်ကို ကူးယူပြီးပါပြီ' : ''}
        {state === 'failed' ? 'ကူးယူ၍ မရပါ။ ကိုယ်တိုင် ရွေးချယ်ကူးယူပါ။' : ''}
      </span>
    </>
  );
}
