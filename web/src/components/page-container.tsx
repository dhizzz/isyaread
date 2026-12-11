import type { ReactNode } from 'react';

type Props = { children: ReactNode; className?: string };

// Same width and side padding as the header and footer, so every page starts at the logo's left edge.
// Text stays within max-w-2xl for comfortable line length.
export function PageContainer({ children, className = '' }: Props) {
  return (
    <div className={`mx-auto w-full max-w-5xl px-4 py-12 sm:px-6 ${className}`}>
      <div className="flex max-w-2xl flex-col gap-4">{children}</div>
    </div>
  );
}
