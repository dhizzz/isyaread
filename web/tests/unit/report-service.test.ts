import { describe, expect, it, vi } from 'vitest';
import { NOTE_MAX } from '@/features/report/constants';
import { reportSign, type ReportStore } from '@/features/report/service';

function setup(saved: boolean | Error = true) {
  const report = vi.fn<ReportStore['report']>(async () => {
    if (saved instanceof Error) throw saved;
    return saved;
  });
  return { report, deps: { store: { report }, isSign: (slug: string) => slug === 'a', userId: null } };
}

describe('reportSign', () => {
  it('passes the cleaned input and both hourly limits to the store', async () => {
    const { report, deps } = setup();
    expect(await reportSign(deps, { signSlug: 'a', reason: 'wrong_region', note: '  daerah Jawa Timur  ' })).toEqual({ ok: true });
    expect(report).toHaveBeenCalledWith(null, { signSlug: 'a', reason: 'wrong_region', note: 'daerah Jawa Timur' }, { user: 5, guest: 20 });
  });

  it.each([
    ['an unknown reason', { signSlug: 'a', reason: 'spam' }],
    ['a note over the limit', { signSlug: 'a', reason: 'other', note: 'x'.repeat(NOTE_MAX + 1) }],
    ['a malformed slug', { signSlug: 'A B', reason: 'other' }],
    ['no input', undefined],
  ])('refuses %s', async (_name, input) => {
    const { report, deps } = setup();
    expect(await reportSign(deps, input)).toEqual({ ok: false, error: 'invalid_input' });
    expect(report).not.toHaveBeenCalled();
  });

  it('refuses a sign that is not in content', async () => {
    const { report, deps } = setup();
    expect(await reportSign(deps, { signSlug: 'zz', reason: 'other' })).toEqual({ ok: false, error: 'unknown_sign' });
    expect(report).not.toHaveBeenCalled();
  });

  it('answers rate_limited when the store reports the limit reached', async () => {
    expect(await reportSign(setup(false).deps, { signSlug: 'a', reason: 'other' })).toEqual({ ok: false, error: 'rate_limited' });
  });

  it('answers server_error when the store fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(await reportSign(setup(new Error('down')).deps, { signSlug: 'a', reason: 'other' })).toEqual({ ok: false, error: 'server_error' });
  });
});
