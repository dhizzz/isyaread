import { PageContainer } from '@/components/page-container';

// The full home page from brief §9 (system cards, start button) arrives with the lesson pages in F1-05.
export default function HomePage() {
  return (
    <PageContainer className="flex flex-1 flex-col justify-center">
      <h1 className="text-3xl font-bold">isyaread</h1>
      <p className="text-lg">Web belajar bahasa isyarat BISINDO dan SIBI.</p>
      <p className="text-muted">Situs ini sedang dibangun. Materi pelajaran belum tersedia.</p>
    </PageContainer>
  );
}
