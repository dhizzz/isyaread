import type { ReactNode } from 'react';

type Props = {
  children: ReactNode;
  className?: string;
  /** Lets the content use the full container width, for layouts with a side column such as the lesson page. */
  wide?: boolean;
};

// Same width and side padding as the header and footer, so every page starts at the logo's left edge.
// Text stays within max-w-2xl for comfortable line length unless the page asks for the full width.
export function PageContainer({ children, className = '', wide = false }: Props) {
  return (
    <div className={`mx-auto w-full max-w-5xl px-4 py-12 sm:px-6 ${className}`}>
      <div className={`flex flex-col gap-4 ${wide ? '' : 'max-w-2xl'}`}>{children}</div>
    </div>
  );
}
