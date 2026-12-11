export type NavItem = { href: string; label: string };

// Only routes that exist. Belajar, Tentang, and Privasi are placeholder pages until F1-05 and F1-09 fill them (U22).
// The system switcher (US-01) sits next to this nav in the header; the login link joins in F1-08.
export const MAIN_NAV: readonly NavItem[] = [
  { href: '/belajar', label: 'Belajar' },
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
