'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

export function AdminNav({ pendingCount }: { pendingCount: number }) {
  const pathname = usePathname();
  const items = [
    { href: '/admin', label: 'မှာယူမှုများ' },
    { href: '/admin/books', label: 'စာအုပ်များ' },
    { href: '/admin/payments', label: 'ငွေပေးချေမှု' },
    { href: '/admin/settings', label: 'ဆက်တင်' },
    { href: '/admin/audit', label: 'မှတ်တမ်း' },
  ];

  return (
    <nav className="admin-nav" aria-label="အုပ်ချုပ်သူ လမ်းညွှန်">
      {items.map((item) => {
        const active = item.href === '/admin' ? pathname === '/admin' : pathname.startsWith(item.href);
        return (
          <Link key={item.href} href={item.href} aria-current={active ? 'page' : undefined}>
            {item.label}
            {item.href === '/admin' && pendingCount > 0 ? (
              <span className="admin-nav__count">{pendingCount}</span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}
