export type NavItem = { href: string; label: string };

// Only routes that exist (U22). Progress links on to /ulang, so the header stays short on phones (U43).
// The system switcher (US-01) and the account item (features/auth, F1-08) sit next to this nav in the header.
export const MAIN_NAV: readonly NavItem[] = [
  { href: '/belajar', label: 'Belajar' },
  { href: '/kamus', label: 'Kamus' },
  { href: '/progress', label: 'Progress' },
  { href: '/tentang', label: 'Tentang' },
];

export const FOOTER_NAV: readonly NavItem[] = [
  { href: '/tentang', label: 'Tentang dan kredit' },
  { href: '/privasi', label: 'Privasi' },
];

/**
 * aria-current for a nav link: "page" on the page itself, "true" anywhere below it (so Belajar stays marked inside a
 * lesson), and nothing elsewhere. The home link never takes the section form, or it would be current on every page.
 */
export function navCurrent(pathname: string | null, href: string): 'page' | 'true' | undefined {
  if (pathname === null) return undefined;
  if (pathname === href) return 'page';
  if (href !== '/' && pathname.startsWith(`${href}/`)) return 'true';
  return undefined;
}
