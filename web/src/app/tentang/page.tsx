import type { Metadata } from 'next';
import { PagePlaceholder } from '@/components/page-placeholder';

export const metadata: Metadata = { title: 'Tentang' };

// Replaced in F1-09.
export default function AboutPage() {
  return (
    <PagePlaceholder
      title="Tentang"
      upcoming="Di sini nanti ada penjelasan BISINDO dan SIBI, serta kredit untuk pembuat video dan dataset beserta lisensinya."
    />
  );
}
