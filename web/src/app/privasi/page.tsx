import type { Metadata } from 'next';
import { PagePlaceholder } from '@/components/page-placeholder';

export const metadata: Metadata = { title: 'Privasi' };

// Replaced in F1-09.
export default function PrivacyPage() {
  return (
    <PagePlaceholder
      title="Privasi"
      upcoming="Di sini nanti dijelaskan data apa yang disimpan, di mana, berapa lama, dan cara menghapusnya, termasuk cara kerja kamera."
    />
  );
}
