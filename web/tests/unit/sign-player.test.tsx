import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SignPlayer } from '@/features/learn/player/sign-player';
import { CLIP_POLL_MS, PLAYER_LOAD_TIMEOUT_MS } from '@/features/learn/player/config';
import type { YouTubePlayerEvents } from '@/features/learn/player/youtube-api';

const PLAYING = 1;
const PAUSED = 2;
const ENDED = 0;

// Stands in for YT.Player: records calls, and lets a test fire the events the real player would send.
class FakePlayer {
  static instances: FakePlayer[] = [];
  time = 0;
  rate = 1;
  rates = [0.25, 0.5, 0.75, 1, 1.5, 2];
  readonly playVideo = vi.fn();
  readonly pauseVideo = vi.fn();
  readonly seekTo = vi.fn((seconds: number) => {
    this.time = seconds;
  });
  readonly setPlaybackRate = vi.fn();
  readonly mute = vi.fn();
  readonly unMute = vi.fn();
  readonly destroy = vi.fn(() => this.element.remove());

  constructor(
    readonly element: HTMLIFrameElement,
    readonly options: { events: YouTubePlayerEvents },
  ) {
    FakePlayer.instances.push(this);
  }

  getCurrentTime = () => this.time;
  getPlaybackRate = () => this.rate;
  getAvailablePlaybackRates = () => this.rates;

  ready() {
    act(() => this.options.events.onReady?.({ target: this }));
  }
  state(data: number) {
    act(() => this.options.events.onStateChange?.({ target: this, data }));
  }
  rateChanged(data: number) {
    act(() => this.options.events.onPlaybackRateChange?.({ target: this, data }));
  }
  error(data: number) {
    act(() => this.options.events.onError?.({ target: this, data }));
  }
}

const { loadYouTubeApi } = vi.hoisted(() => ({ loadYouTubeApi: vi.fn() }));
vi.mock('@/features/learn/player/youtube-api', () => ({ loadYouTubeApi }));

const SOURCE = { title: 'Video uji', channel: 'Kanal uji', url: 'https://www.youtube.com/watch?v=vid00000001' };
const SIGN_A = { gloss: 'A', video: { youtubeId: 'vid00000001', startSec: 5.5, endSec: 11.5 }, source: SOURCE };
const SIGN_B = { gloss: 'B', video: { youtubeId: 'vid00000001', startSec: 12, endSec: 17.5 }, source: SOURCE };
const SIGN_OTHER_VIDEO = { gloss: 'C', video: { youtubeId: 'vid00000002', startSec: 3, endSec: 6 }, source: SOURCE };

function latestPlayer(): FakePlayer {
  const player = FakePlayer.instances.at(-1);
  if (!player) throw new Error('No player was created');
  return player;
}

// Presses the preview and lets the (already resolved) API promise create the player.
async function startPlayer(gloss = 'A') {
  fireEvent.click(screen.getByRole('button', { name: `Putar video isyarat ${gloss}` }));
  await act(async () => {});
  return latestPlayer();
}

async function startReadyPlayer() {
  const player = await startPlayer();
  player.ready();
  player.state(PLAYING);
  return player;
}

describe('SignPlayer', () => {
  beforeEach(() => {
    FakePlayer.instances = [];
    loadYouTubeApi.mockResolvedValue({
      Player: FakePlayer,
      PlayerState: { ENDED, PLAYING, PAUSED, BUFFERING: 3, CUED: 5 },
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    loadYouTubeApi.mockReset();
  });

  it('shows a preview and loads nothing from YouTube before play is pressed', () => {
    const { container } = render(<SignPlayer sign={SIGN_A} />);

    expect(screen.getByRole('button', { name: 'Putar video isyarat A' })).toBeDefined();
    expect(screen.getByText(/Pemutarnya baru dimuat setelah tombol ini ditekan/)).toBeDefined();
    expect(container.querySelector('iframe')).toBeNull();
    expect(loadYouTubeApi).not.toHaveBeenCalled();
  });

  it('credits the video source', () => {
    render(<SignPlayer sign={SIGN_A} />);

    expect(screen.getByRole('link', { name: 'Video uji' }).getAttribute('href')).toBe(SOURCE.url);
    expect(screen.getByText(/oleh Kanal uji/)).toBeDefined();
  });

  it('loads a youtube-nocookie player kept out of the tab order, then plays the clip muted', async () => {
    const { container } = render(<SignPlayer sign={SIGN_A} />);

    const player = await startPlayer();
    expect(screen.getByText('Memuat video isyarat A…')).toBeDefined();
    const iframe = container.querySelector('iframe');
    expect(iframe).toBe(player.element);
    expect(new URL(iframe?.src ?? '').origin).toBe('https://www.youtube-nocookie.com');
    expect(iframe?.tabIndex).toBe(-1);

    player.ready();
    expect(player.mute).toHaveBeenCalled();
    expect(player.seekTo).toHaveBeenCalledWith(5.5, true);
    expect(player.playVideo).toHaveBeenCalled();
    expect(screen.queryByText('Memuat video isyarat A…')).toBeNull();
  });

  it('moves focus to the play control once ready, since the pressed preview is gone', async () => {
    render(<SignPlayer sign={SIGN_A} />);

    const player = await startPlayer();
    player.ready();

    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Putar' }));
  });

  it('switches between play and pause with the player state', async () => {
    render(<SignPlayer sign={SIGN_A} />);
    const player = await startReadyPlayer();

    fireEvent.click(screen.getByRole('button', { name: 'Jeda' }));
    expect(player.pauseVideo).toHaveBeenCalledOnce();

    player.state(PAUSED);
    player.time = 8;
    player.seekTo.mockClear();
    fireEvent.click(screen.getByRole('button', { name: 'Putar' }));
    expect(player.seekTo).not.toHaveBeenCalled();
    expect(player.playVideo).toHaveBeenCalledTimes(2);
  });

  it('starts over when play is pressed after the clip end', async () => {
    render(<SignPlayer sign={SIGN_A} />);
    const player = await startReadyPlayer();
    player.state(PAUSED);
    player.time = 11.52;
    player.seekTo.mockClear();

    fireEvent.click(screen.getByRole('button', { name: 'Putar' }));

    expect(player.seekTo).toHaveBeenCalledWith(5.5, true);
  });

  it('replays from the clip start', async () => {
    render(<SignPlayer sign={SIGN_A} />);
    const player = await startReadyPlayer();
    player.time = 9;
    player.seekTo.mockClear();

    fireEvent.click(screen.getByRole('button', { name: 'Ulang' }));

    expect(player.seekTo).toHaveBeenCalledWith(5.5, true);
    expect(player.playVideo).toHaveBeenCalledTimes(2);
  });

  it('jumps back to the start at the cut while auto repeat is on', async () => {
    vi.useFakeTimers();
    render(<SignPlayer sign={SIGN_A} />);
    const player = await startReadyPlayer();
    player.seekTo.mockClear();

    player.time = 11;
    act(() => vi.advanceTimersByTime(CLIP_POLL_MS));
    expect(player.seekTo).not.toHaveBeenCalled();

    player.time = 11.5;
    act(() => vi.advanceTimersByTime(CLIP_POLL_MS));
    expect(player.seekTo).toHaveBeenCalledWith(5.5, true);
    expect(player.pauseVideo).not.toHaveBeenCalled();
  });

  it('pauses at the cut once auto repeat is turned off', async () => {
    vi.useFakeTimers();
    render(<SignPlayer sign={SIGN_A} />);
    const player = await startReadyPlayer();
    const toggle = screen.getByRole('button', { name: 'Ulang otomatis', pressed: true });

    fireEvent.click(toggle);
    expect(toggle.getAttribute('aria-pressed')).toBe('false');
    player.seekTo.mockClear();
    player.time = 11.6;
    act(() => vi.advanceTimersByTime(CLIP_POLL_MS));

    expect(player.pauseVideo).toHaveBeenCalledOnce();
    expect(player.seekTo).not.toHaveBeenCalled();
  });

  it('stops checking the cut while paused', async () => {
    vi.useFakeTimers();
    render(<SignPlayer sign={SIGN_A} />);
    const player = await startReadyPlayer();
    player.state(PAUSED);
    player.seekTo.mockClear();

    player.time = 12;
    act(() => vi.advanceTimersByTime(CLIP_POLL_MS * 4));

    expect(player.seekTo).not.toHaveBeenCalled();
  });

  it('restarts a clip that reaches the end of the video', async () => {
    render(<SignPlayer sign={SIGN_A} />);
    const player = await startReadyPlayer();
    player.seekTo.mockClear();

    player.state(ENDED);

    expect(player.seekTo).toHaveBeenCalledWith(5.5, true);
  });

  it('asks for a speed and marks the one the player reports', async () => {
    render(<SignPlayer sign={SIGN_A} />);
    const player = await startReadyPlayer();
    const slow = screen.getByRole('button', { name: '0,5x' });

    expect(screen.getByRole('button', { name: '1x' }).getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(slow);
    expect(player.setPlaybackRate).toHaveBeenCalledWith(0.5);
    // setPlaybackRate is only a suggestion; nothing changes until the player confirms.
    expect(slow.getAttribute('aria-pressed')).toBe('false');

    player.rateChanged(0.5);
    expect(slow.getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByRole('button', { name: '1x' }).getAttribute('aria-pressed')).toBe('false');
  });

  it('disables speeds the video does not offer', async () => {
    render(<SignPlayer sign={SIGN_A} />);
    const player = await startPlayer();
    player.rates = [1];
    player.ready();

    expect(screen.getByRole('button', { name: '0,5x' }).hasAttribute('disabled')).toBe(true);
    expect(screen.getByRole('button', { name: '0,75x' }).hasAttribute('disabled')).toBe(true);
    expect(screen.getByRole('button', { name: '1x' }).hasAttribute('disabled')).toBe(false);
  });

  it('turns sound on and off', async () => {
    render(<SignPlayer sign={SIGN_A} />);
    const player = await startReadyPlayer();
    const sound = screen.getByRole('button', { name: 'Suara', pressed: false });

    fireEvent.click(sound);
    expect(player.unMute).toHaveBeenCalledOnce();
    expect(sound.getAttribute('aria-pressed')).toBe('true');

    fireEvent.click(sound);
    expect(player.mute).toHaveBeenCalledTimes(2);
    expect(sound.getAttribute('aria-pressed')).toBe('false');
  });

  it('seeks the same player to the next sign from the same video', async () => {
    const { rerender } = render(<SignPlayer sign={SIGN_A} />);
    const player = await startReadyPlayer();
    player.seekTo.mockClear();

    rerender(<SignPlayer sign={SIGN_B} />);

    expect(player.seekTo).toHaveBeenCalledWith(12, true);
    expect(FakePlayer.instances).toHaveLength(1);
    expect(player.destroy).not.toHaveBeenCalled();
  });

  it('removes the player and shows the preview again for a sign from another video', async () => {
    const { rerender, container } = render(<SignPlayer sign={SIGN_A} />);
    const player = await startReadyPlayer();

    rerender(<SignPlayer sign={SIGN_OTHER_VIDEO} />);

    expect(player.destroy).toHaveBeenCalledOnce();
    expect(container.querySelector('iframe')).toBeNull();
    expect(screen.getByRole('button', { name: 'Putar video isyarat C' })).toBeDefined();
  });

  it('removes the player on unmount', async () => {
    const { unmount } = render(<SignPlayer sign={SIGN_A} />);
    const player = await startReadyPlayer();

    unmount();

    expect(player.destroy).toHaveBeenCalledOnce();
  });

  it('shows the error with a retry and a YouTube link, and retries with a new player', async () => {
    const { container } = render(<SignPlayer sign={SIGN_A} />);
    const player = await startPlayer();

    player.error(153);

    expect(screen.getByText(/galat \(kode 153\)/)).toBeDefined();
    expect(screen.getByRole('link', { name: 'Buka di YouTube' }).getAttribute('href')).toBe(
      'https://www.youtube.com/watch?v=vid00000001&t=5s',
    );
    const retry = screen.getByRole('button', { name: 'Coba lagi' });
    expect(document.activeElement).toBe(retry);

    fireEvent.click(retry);
    await act(async () => {});

    expect(player.destroy).toHaveBeenCalledOnce();
    expect(FakePlayer.instances).toHaveLength(2);
    expect(container.querySelectorAll('iframe')).toHaveLength(1);
  });

  it('ignores a ready event that arrives after an error', async () => {
    render(<SignPlayer sign={SIGN_A} />);
    const player = await startPlayer();

    player.error(5);
    player.ready();

    expect(screen.getByRole('button', { name: 'Coba lagi' })).toBeDefined();
    expect(screen.queryByRole('button', { name: 'Ulang' })).toBeNull();
  });

  it('says the video is unavailable for removed, private, or embed-blocked videos', async () => {
    render(<SignPlayer sign={SIGN_A} />);
    const player = await startPlayer();

    player.error(150);

    expect(screen.getByText(/Video ini tidak bisa diputar di sini/)).toBeDefined();
    expect(screen.getByRole('link', { name: 'Buka di YouTube' })).toBeDefined();
    expect(screen.queryByRole('button', { name: 'Coba lagi' })).toBeNull();
  });

  it('shows the load error when the YouTube script cannot be fetched', async () => {
    loadYouTubeApi.mockRejectedValue(new Error('YouTube IFrame API script failed to load'));
    render(<SignPlayer sign={SIGN_A} />);

    fireEvent.click(screen.getByRole('button', { name: 'Putar video isyarat A' }));
    await act(async () => {});

    expect(screen.getByText(/Pemutar YouTube tidak bisa dimuat/)).toBeDefined();
    expect(screen.getByRole('button', { name: 'Coba lagi' })).toBeDefined();
  });

  it('gives up when the player never becomes ready', async () => {
    vi.useFakeTimers();
    render(<SignPlayer sign={SIGN_A} />);
    await startPlayer();

    act(() => vi.advanceTimersByTime(PLAYER_LOAD_TIMEOUT_MS));

    expect(screen.getByText(/Pemutar YouTube tidak merespons/)).toBeDefined();
  });

  it('says so when the sign has no clip, without a play button', () => {
    render(<SignPlayer sign={{ ...SIGN_A, video: { youtubeId: 'vid00000001', startSec: null, endSec: null } }} />);

    expect(screen.getByText('Video untuk isyarat ini belum tersedia.')).toBeDefined();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('leaves the credit out when the source is unknown', () => {
    render(<SignPlayer sign={{ ...SIGN_A, source: { title: null, channel: null, url: null } }} />);

    expect(screen.queryByText(/Sumber video/)).toBeNull();
  });

  it('leaves the credit out when the page shows the source elsewhere', () => {
    render(<SignPlayer sign={SIGN_A} showCredit={false} />);

    expect(screen.queryByText(/Sumber video/)).toBeNull();
  });

  describe('keyboard shortcuts', () => {
    it('replays with R and asks for the speed on 1, 2, and 3 once the player is ready', async () => {
      render(<SignPlayer sign={SIGN_A} keyboardShortcuts />);
      const player = await startReadyPlayer();
      player.time = 9;
      player.seekTo.mockClear();

      fireEvent.keyDown(window, { key: 'r' });
      expect(player.seekTo).toHaveBeenCalledWith(5.5, true);
      expect(player.playVideo).toHaveBeenCalledTimes(2);

      fireEvent.keyDown(window, { key: '1' });
      expect(player.setPlaybackRate).toHaveBeenLastCalledWith(0.5);
      fireEvent.keyDown(window, { key: '3' });
      expect(player.setPlaybackRate).toHaveBeenLastCalledWith(1);
    });

    it('skips a speed the video does not offer, like the disabled button', async () => {
      render(<SignPlayer sign={SIGN_A} keyboardShortcuts />);
      const player = await startPlayer();
      player.rates = [1];
      player.ready();

      fireEvent.keyDown(window, { key: '1' });

      expect(player.setPlaybackRate).not.toHaveBeenCalled();
    });

    it('replays the sign currently shown after a seek to the next sign', async () => {
      const { rerender } = render(<SignPlayer sign={SIGN_A} keyboardShortcuts />);
      const player = await startReadyPlayer();
      rerender(<SignPlayer sign={SIGN_B} keyboardShortcuts />);
      player.seekTo.mockClear();

      fireEvent.keyDown(window, { key: 'R' });

      expect(player.seekTo).toHaveBeenCalledWith(12, true);
    });

    it('does nothing before the player is ready', async () => {
      render(<SignPlayer sign={SIGN_A} keyboardShortcuts />);
      const player = await startPlayer();

      fireEvent.keyDown(window, { key: 'r' });
      fireEvent.keyDown(window, { key: '2' });

      expect(player.seekTo).not.toHaveBeenCalled();
      expect(player.setPlaybackRate).not.toHaveBeenCalled();
    });

    it('is off unless the page turns it on', async () => {
      render(<SignPlayer sign={SIGN_A} />);
      const player = await startReadyPlayer();
      player.seekTo.mockClear();

      fireEvent.keyDown(window, { key: 'r' });
      fireEvent.keyDown(window, { key: '2' });

      expect(player.seekTo).not.toHaveBeenCalled();
      expect(player.setPlaybackRate).not.toHaveBeenCalled();
    });

    it('ignores keys typed into a field and browser combinations', async () => {
      const { container } = render(
        <>
          <input aria-label="Cari" />
          <SignPlayer sign={SIGN_A} keyboardShortcuts />
        </>,
      );
      const player = await startReadyPlayer();
      player.seekTo.mockClear();
      const field = container.querySelector('input');
      if (!field) throw new Error('No input');

      fireEvent.keyDown(field, { key: 'r' });
      fireEvent.keyDown(window, { key: 'r', metaKey: true });
      fireEvent.keyDown(window, { key: '1', ctrlKey: true });

      expect(player.seekTo).not.toHaveBeenCalled();
      expect(player.setPlaybackRate).not.toHaveBeenCalled();
    });

    it('stops listening once the player is gone', async () => {
      const { unmount } = render(<SignPlayer sign={SIGN_A} keyboardShortcuts />);
      const player = await startReadyPlayer();
      unmount();
      player.seekTo.mockClear();

      fireEvent.keyDown(window, { key: 'r' });

      expect(player.seekTo).not.toHaveBeenCalled();
    });
  });
});
