import Link from 'next/link';
import { navCurrent, type NavItem } from '@/lib/navigation';

type Props = {
  items: readonly NavItem[];
  /** Null renders every link unmarked, which is what the server sends before the client knows the path. */
  pathname: string | null;
};

// The current link is bold and underlined, so it is not marked by color alone (brief §10).
// The negative right margin cancels the last link's padding, so its text lines up with the header's right edge.
export function NavLinks({ items, pathname }: Props) {
  return (
    <ul className="-mr-3 flex flex-wrap items-center gap-x-1 gap-y-1">
      {items.map((item) => (
        <li key={item.href}>
          <Link
            href={item.href}
            aria-current={navCurrent(pathname, item.href)}
            className="inline-flex min-h-11 items-center rounded-control px-3 text-text underline-offset-4 hover:underline [&[aria-current]]:font-semibold [&[aria-current]]:underline"
          >
            {item.label}
          </Link>
        </li>
      ))}
    </ul>
  );
}
