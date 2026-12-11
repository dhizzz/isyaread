import Link from 'next/link';
import { PageContainer } from '@/components/page-container';

type Props = {
  title: string;
  /** What the finished page will hold, so the visitor knows why the link exists. */
  upcoming: string;
};

// A page that is linked from the navigation but not built yet says so plainly (CLAUDE.md rule 3).
export function PagePlaceholder({ title, upcoming }: Props) {
  return (
    <PageContainer>
      <h1 className="text-3xl font-bold">{title}</h1>
      <p className="text-lg">Halaman ini sedang dibangun.</p>
      <p className="text-muted">{upcoming}</p>
      <p>
        <Link href="/" className="inline-flex min-h-11 items-center rounded-control underline underline-offset-4">
          Kembali ke beranda
        </Link>
      </p>
    </PageContainer>
  );
}
