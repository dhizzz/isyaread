import { beforeEach, describe, expect, it, vi } from 'vitest';
import { syncAccount } from '@/features/account/guest-merge';
import type { AccountSnapshot } from '@/features/account/store';
import { emptyProgress } from '@/features/progress/guest-progress';
import { PROGRESS_KEY, getProgress, updateProgress } from '@/features/progress/progress-store';

const actions = vi.hoisted(() => ({ mergeGuestProgress: vi.fn(), getMyProgress: vi.fn() }));
vi.mock('@/features/account/actions', () => actions);

const SNAPSHOT: AccountSnapshot = { progress: emptyProgress(), timezone: 'Asia/Jakarta' };
const at = '2026-12-13T03:00:00.000Z';

function storeGuest() {
  window.localStorage.setItem(PROGRESS_KEY, JSON.stringify({ ...emptyProgress(), lessons: { l1: { status: 'passed', updatedAt: at, bestScore: 9 } } }));
}

beforeEach(() => {
  window.localStorage.clear();
  vi.resetAllMocks();
  actions.getMyProgress.mockResolvedValue({ ok: true, snapshot: SNAPSHOT });
});

describe('syncAccount', () => {
  it('only loads the account when this browser has no guest progress', async () => {
    expect(await syncAccount()).toEqual({ kind: 'account', snapshot: SNAPSHOT });
    expect(actions.mergeGuestProgress).not.toHaveBeenCalled();
  });

  it('names guest progress with a merge id, merges it, and removes it from this browser', async () => {
    storeGuest();
    actions.mergeGuestProgress.mockResolvedValue({ ok: true, merged: true, snapshot: SNAPSHOT });
    expect(await syncAccount()).toEqual({ kind: 'account', snapshot: SNAPSHOT });
    const [{ mergeId, progress }] = actions.mergeGuestProgress.mock.calls[0] as [{ mergeId: string; progress: { mergeId: string } }];
    expect(mergeId).toMatch(/^[0-9a-f-]{36}$/);
    expect(progress.mergeId).toBe(mergeId);
    expect(window.localStorage.getItem(PROGRESS_KEY)).toBeNull();
  });

  it('merges once: two syncs started together on one page send the same merge id', async () => {
    storeGuest();
    let release: () => void = () => {};
    const gate = new Promise<void>((resolve) => (release = resolve));
    actions.mergeGuestProgress.mockImplementation(async () => {
      await gate;
      return { ok: true, merged: true, snapshot: SNAPSHOT };
    });
    const first = syncAccount();
    const second = syncAccount();
    release();
    await Promise.all([first, second]);
    const ids = actions.mergeGuestProgress.mock.calls.map(([input]) => (input as { mergeId: string }).mergeId);
    expect(new Set(ids).size).toBe(1);
  });

  it('keeps an id that was already sent, so a retry after a failure is not merged twice', async () => {
    storeGuest();
    actions.mergeGuestProgress.mockResolvedValueOnce({ ok: false, error: 'server_error' });
    expect(await syncAccount()).toEqual({ kind: 'failed' });
    const firstId = getProgress().mergeId;
    expect(firstId).toBeDefined();
    actions.mergeGuestProgress.mockResolvedValueOnce({ ok: true, merged: false, snapshot: SNAPSHOT });
    expect(await syncAccount()).toEqual({ kind: 'account', snapshot: SNAPSHOT });
    expect((actions.mergeGuestProgress.mock.calls[1]![0] as { mergeId: string }).mergeId).toBe(firstId);
    expect(window.localStorage.getItem(PROGRESS_KEY)).toBeNull();
  });

  it('sends progress written during the merge again, under a new id', async () => {
    storeGuest();
    actions.mergeGuestProgress
      .mockImplementationOnce(async () => {
        updateProgress((stored) => ({ ...stored, signs: { a: { understoodAt: at } } }));
        return { ok: true, merged: true, snapshot: SNAPSHOT };
      })
      .mockResolvedValueOnce({ ok: true, merged: true, snapshot: SNAPSHOT });
    await syncAccount();
    const [first, second] = actions.mergeGuestProgress.mock.calls.map(([input]) => input as { mergeId: string; progress: { signs: object } });
    expect(second!.mergeId).not.toBe(first!.mergeId);
    expect(second!.progress.signs).toHaveProperty('a');
    expect(window.localStorage.getItem(PROGRESS_KEY)).toBeNull();
  });

  it('keeps progress in this browser when the server cannot store it yet', async () => {
    storeGuest();
    actions.mergeGuestProgress.mockResolvedValue({ ok: false, error: 'not_configured' });
    expect(await syncAccount()).toEqual({ kind: 'guest' });
    expect(getProgress().lessons.l1?.status).toBe('passed');
  });
});
