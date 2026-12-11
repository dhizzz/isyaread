'use client';

import { usePathname } from 'next/navigation';
import { NavLinks } from '@/components/nav-links';
import type { NavItem } from '@/lib/navigation';

export function CurrentNavLinks({ items }: { items: readonly NavItem[] }) {
  return <NavLinks items={items} pathname={usePathname()} />;
}
