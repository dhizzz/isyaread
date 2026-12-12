import { SYSTEMS } from '@isyaread/content';
import type { Metadata } from 'next';
import { PageContainer } from '@/components/page-container';
import { SystemCard } from '@/features/learn/system-card';

export const metadata: Metadata = { title: 'Belajar' };

export default function LearnPage() {
  return (
    <PageContainer>
      <h1 className="text-3xl font-bold">Belajar</h1>
      <p className="text-lg">
        Pilih sistem isyarat. BISINDO dan SIBI adalah dua sistem yang berbeda, jadi materinya dipisah.
      </p>
      <ul className="flex flex-col gap-4">
        {SYSTEMS.map((system) => (
          <li key={system}>
            <SystemCard system={system} />
          </li>
        ))}
      </ul>
    </PageContainer>
  );
}
