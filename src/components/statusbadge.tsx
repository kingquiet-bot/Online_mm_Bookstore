'use client';

import { useT } from '@/components/i18nprovider';
import type { OrderStatus } from '@/lib/store';

const LABELS: Record<OrderStatus, string> = {
  PENDING: 'စောင့်ဆိုင်းနေသည်',
  APPROVED: 'အတည်ပြုပြီး',
  REJECTED: 'ပယ်ချပြီး',
};

const CLASSES: Record<OrderStatus, string> = {
  PENDING: 'badge badge--pending',
  APPROVED: 'badge badge--approved',
  REJECTED: 'badge badge--rejected',
};

export function StatusBadge({ status }: { status: OrderStatus }) {
  const { t } = useT();
  return <span className={CLASSES[status]}>{t(LABELS[status])}</span>;
}
