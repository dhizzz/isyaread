import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'isyaread',
  description: 'Web belajar bahasa isyarat BISINDO dan SIBI.',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="id" className="h-full antialiased">
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
