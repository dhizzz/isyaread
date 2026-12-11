import { PageContainer } from '@/components/page-container';

// Shown while a route segment streams in. role="status" lets screen readers announce it without moving focus.
export default function Loading() {
  return (
    <PageContainer>
      <p role="status" className="text-lg text-muted">
        Memuat halaman…
      </p>
    </PageContainer>
  );
}
