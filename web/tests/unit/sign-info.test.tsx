import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ReviewStatusBadge } from '@/components/review-status-badge';
import { SignInfo } from '@/features/learn/sign-info';
import { letterSign } from './sign-fixture';

// Reads the <dd> that follows the <dt> with this label.
function valueOf(label: string): HTMLElement {
  const term = screen.getByText(label, { selector: 'dt' });
  const value = term.nextElementSibling;
  if (!(value instanceof HTMLElement) || value.tagName !== 'DD') throw new Error(`No value after "${label}"`);
  return value;
}

describe('SignInfo', () => {
  it('shows the system, region, source, and review status of a BISINDO sign', () => {
    render(<SignInfo sign={letterSign('A')} />);

    expect(within(valueOf('Sistem')).getByText('BISINDO')).toBeDefined();
    expect(valueOf('Daerah').textContent).toBe('Kota uji');
    const link = within(valueOf('Sumber')).getByRole('link', { name: 'Video uji' });
    expect(link.getAttribute('href')).toBe('https://www.youtube.com/watch?v=vid00000001');
    expect(valueOf('Sumber').textContent).toBe('Video uji oleh Kanal uji');
    expect(valueOf('Status tinjauan').textContent).toBe(
      'Belum ditinjauIsyarat ini belum ditinjau orang Tuli atau pengajar.',
    );
  });

  it('drops the not-yet-reviewed note once a sign is reviewed', () => {
    const review = { status: 'community_reviewed', reviewer: 'Peninjau uji', date: '2026-12-01' } as const;
    render(<SignInfo sign={letterSign('A', { review })} />);

    expect(valueOf('Status tinjauan').textContent).toBe('Ditinjau komunitas oleh Peninjau uji, 2026-12-01');
  });

  it('says the region is unknown when a BISINDO sign has none (content rule 2)', () => {
    render(<SignInfo sign={letterSign('A', { region: null })} />);

    expect(valueOf('Daerah').textContent).toBe('daerah tidak diketahui');
  });

  it('leaves the region out for SIBI, which is one national system', () => {
    render(<SignInfo sign={letterSign('A', { system: 'sibi' })} />);

    expect(within(valueOf('Sistem')).getByText('SIBI')).toBeDefined();
    expect(screen.queryByText('Daerah')).toBeNull();
  });

  it('shows a source without a link as plain text', () => {
    render(<SignInfo sign={letterSign('A', { source: { title: 'Buku uji', channel: null, url: null } })} />);

    expect(within(valueOf('Sumber')).queryByRole('link')).toBeNull();
    expect(valueOf('Sumber').textContent).toBe('Buku uji');
  });
});

describe('ReviewStatusBadge', () => {
  it.each([
    ['unreviewed', 'Belum ditinjau'],
    ['self_checked', 'Dicek sendiri'],
    ['community_reviewed', 'Ditinjau komunitas'],
    ['rejected', 'Ditolak'],
  ] as const)('names the %s status', (status, label) => {
    const reviewed = status !== 'unreviewed';
    const { container } = render(
      <ReviewStatusBadge
        review={{ status, reviewer: reviewed ? 'Peninjau uji' : null, date: reviewed ? '2026-12-01' : null }}
      />,
    );

    expect(container.textContent).toBe(reviewed ? `${label} oleh Peninjau uji, 2026-12-01` : label);
  });
});
