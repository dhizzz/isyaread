import type { Metadata } from 'next';
import { PagePlaceholder } from '@/components/page-placeholder';

export const metadata: Metadata = { title: 'Belajar' };

// Replaced by the system and module pages in F1-05.
export default function LearnPage() {
  return (
    <PagePlaceholder
      title="Belajar"
      upcoming="Di sini nanti kamu memilih BISINDO atau SIBI, lalu membuka modul dan pelajarannya."
    />
  );
}
