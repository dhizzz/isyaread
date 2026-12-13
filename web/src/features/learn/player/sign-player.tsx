'use client';

import type { Sign } from '@isyaread/content';
import { useEffect, useRef, useState } from 'react';
import { SourceCredit } from '@/components/source-credit';
import {
  clipOf,
  embedUrl,
  formatSpeed,
  insideClip,
  playerErrorKind,
  sequenceStep,
  shouldSeekBeforePlay,
  supportedSpeeds,
  watchUrl,
  type Clip,
} from '@/features/learn/player/clip';
import { CLIP_POLL_MS, PLAYBACK_SPEEDS, PLAYER_LOAD_TIMEOUT_MS, SEEK_SETTLE_POLLS } from '@/features/learn/player/config';
import { loadYouTubeApi, type YouTubePlayer } from '@/features/learn/player/youtube-api';
import { playerShortcut } from '@/features/learn/shortcuts';

type Props = {
  sign: Pick<Sign, 'gloss' | 'video' | 'source'>;
  /** Off where the page credits the source itself, such as the lesson info card. */
  showCredit?: boolean;
  /** R replays and 1 2 3 change speed, from anywhere on the page (brief §9). Only one player per page should set it. */
  keyboardShortcuts?: boolean;
  /**
   * What the buttons call the video, in place of "isyarat <gloss>". A quiz passes something neutral, since the gloss
   * is the answer.
   */
  label?: string;
  /**
   * Where the error panels send a visitor to report a broken video (brief §9), such as the dictionary entry's report
   * form. Left out in quizzes and reviews, where a link to the entry would give the answer away.
   */
  reportHref?: string;
};

type Status =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'ready' }
  | { kind: 'error'; message: string }
  | { kind: 'unavailable' };

const MESSAGES = {
  loadFailed: 'Pemutar YouTube tidak bisa dimuat. Periksa koneksi internet atau pemblokir iklan, lalu coba lagi.',
  notResponding: 'Pemutar YouTube tidak merespons. Coba lagi, atau buka videonya langsung di YouTube.',
  playerError: (code: number) =>
    `Pemutar YouTube mengalami galat (kode ${code}). Coba lagi, atau buka videonya langsung di YouTube.`,
  unavailable:
    'Video ini tidak bisa diputar di sini. Videonya mungkin sudah dihapus, dibuat privat, atau pemiliknya tidak mengizinkan video ditanam di situs lain.',
  noVideo: 'Video untuk isyarat ini belum tersedia.',
};

const BUTTON =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-control border border-muted/60 px-4 font-medium disabled:cursor-not-allowed disabled:opacity-50';
// Pressed buttons are filled and bold, so the state is not carried by hue alone (brief §10).
const TOGGLE = `${BUTTON} aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:font-bold aria-pressed:text-on-primary`;
const PRIMARY_BUTTON = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-control bg-primary px-5 font-semibold text-on-primary';
// The IFrame API asks for a player of at least 200 by 200 px, more than 16:9 gives at 360 px wide. The height is
// 16:9 of the container width with a 200 px floor. aspect-ratio with min-height was tried first: as a flex item it
// widened the box past the screen to keep the ratio. The ring takes no room from the player, unlike a border.
const MEDIA_BOX = 'relative h-[max(200px,56.25cqw)] w-full overflow-hidden rounded-card bg-surface ring-1 ring-muted/30';
const PANEL = 'pointer-events-auto absolute inset-0 flex flex-col items-center justify-center gap-3 bg-surface p-4 text-center';

/**
 * Plays one sign as a clip of its YouTube video, with repeat and slow speeds (brief US-03).
 * Nothing loads from YouTube until the visitor presses play (brief §18).
 */
export function SignPlayer({ sign, showCredit = true, keyboardShortcuts = false, label, reportHref }: Props) {
  const clip = clipOf(sign.video);
  return (
    // The container makes cqw in MEDIA_BOX mean this player's width.
    <div className="@container flex w-full flex-col gap-3">
      {/* One player per video: switching signs within it seeks, and a different video starts over from the preview. */}
      {clip ? (
        <ClipPlayer
          key={clip.youtubeId}
          clips={[clip]}
          label={label ?? `isyarat ${sign.gloss}`}
          keyboardShortcuts={keyboardShortcuts}
          reportHref={reportHref}
        />
      ) : (
        <NoVideo />
      )}
      {showCredit && <SourceCredit source={sign.source} />}
    </div>
  );
}

type SequenceProps = {
  /** Cuts of one video, played in order (see sequenceOf). */
  clips: readonly Clip[];
  /** What the buttons call the video; neutral in a quiz, where the spelled word is the answer. */
  label: string;
};

/** Several clips of one video in a row, such as the letters of a fingerspelled word (brief §12). */
export function SequencePlayer({ clips, label }: SequenceProps) {
  const first = clips[0];
  return (
    <div className="@container flex w-full flex-col gap-3">
      {first ? <ClipPlayer key={first.youtubeId} clips={clips} label={label} keyboardShortcuts={false} /> : <NoVideo />}
    </div>
  );
}

/** Identity of a list of cuts, so a re-render with equal clips does not restart playback. */
const clipsKey = (clips: readonly Clip[]) => clips.map((clip) => `${clip.startSec}-${clip.endSec}`).join(',');

type ClipPlayerProps = { clips: readonly Clip[]; label: string; keyboardShortcuts: boolean; reportHref?: string };

/**
 * Which clip of the list is playing; only the player's own steps move it. settling counts the polls left to wait after
 * a seek between clips until the position has arrived (see insideClip and SEEK_SETTLE_POLLS).
 */
type Cursor = { clips: readonly Clip[]; index: number; settling: number };

function currentClip(cursor: Cursor): Clip {
  return cursor.clips[cursor.index] ?? cursor.clips[0]!;
}

function seekToClip(player: YouTubePlayer, cursor: Cursor, index: number) {
  cursor.index = index;
  cursor.settling = cursor.clips.length > 1 ? SEEK_SETTLE_POLLS : 0;
  player.seekTo(currentClip(cursor).startSec, true);
}

function ClipPlayer({ clips, label, keyboardShortcuts, reportHref }: ClipPlayerProps) {
  const [attempt, setAttempt] = useState(0);
  const [status, setStatus] = useState<Status>({ kind: 'idle' });
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [speeds, setSpeeds] = useState<number[]>([1]);
  const [muted, setMuted] = useState(true);
  const [autoRepeat, setAutoRepeat] = useState(true);

  const hostRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<YouTubePlayer | null>(null);
  // Player events fire long after the render that set them up, so they read the latest values through refs.
  const cursorRef = useRef<Cursor>({ clips, index: 0, settling: 0 });
  const autoRepeatRef = useRef(autoRepeat);
  const mutedRef = useRef(muted);
  const chosenSpeedRef = useRef(1);
  const appliedKeyRef = useRef<string | null>(null);
  const primaryActionRef = useRef<HTMLElement | null>(null);
  const restoreFocusRef = useRef(false);

  useEffect(() => {
    autoRepeatRef.current = autoRepeat;
    mutedRef.current = muted;
  }, [autoRepeat, muted]);

  // A new sign from the same video seeks the running player instead of loading another one.
  const key = clipsKey(clips);
  useEffect(() => {
    cursorRef.current.clips = clips;
    const player = playerRef.current;
    if (!player || status.kind !== 'ready' || appliedKeyRef.current === key) return;
    appliedKeyRef.current = key;
    seekToClip(player, cursorRef.current, 0);
    player.playVideo();
    // clips is read through its key, so a new array with the same cuts does not restart playback.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, status.kind]);

  useEffect(() => {
    if (attempt === 0) return;
    const host = hostRef.current;
    if (!host) return;

    let cancelled = false;
    let failed = false;
    let player: YouTubePlayer | null = null;
    let poll: number | undefined;
    let readyTimer: number | undefined;

    // The IFrame API removes its iframe on destroy(), so the iframe is built here rather than rendered by React,
    // which would otherwise try to remove a node that is already gone.
    const iframe = document.createElement('iframe');
    iframe.src = embedUrl(currentClip(cursorRef.current), window.location.origin);
    // Generic on purpose: the iframe outlives sign changes within the same video.
    iframe.title = 'Pemutar video isyarat dari YouTube';
    iframe.allow = 'autoplay; encrypted-media; picture-in-picture';
    // YouTube's own controls are off, so keyboard focus stays on the buttons below.
    iframe.tabIndex = -1;
    iframe.className = 'absolute inset-0 size-full';
    host.append(iframe);

    const stopPolling = () => {
      window.clearInterval(poll);
      poll = undefined;
    };
    const startPolling = (target: YouTubePlayer) => {
      if (poll !== undefined) return;
      // endSeconds stops working after any seekTo (IFrame API reference), so the cut is enforced here.
      poll = window.setInterval(() => {
        const cursor = cursorRef.current;
        const position = target.getCurrentTime();
        if (cursor.settling > 0) {
          if (insideClip(position, currentClip(cursor))) cursor.settling = 0;
          else {
            cursor.settling -= 1;
            return;
          }
        }
        const step = sequenceStep(position, cursor.clips, cursor.index, autoRepeatRef.current);
        if (step.kind === 'seek') seekToClip(target, cursorRef.current, step.index);
        else if (step.kind === 'stop') target.pauseVideo();
      }, CLIP_POLL_MS);
    };
    const fail = (next: Status) => {
      if (cancelled) return;
      failed = true;
      window.clearTimeout(readyTimer);
      stopPolling();
      setPlaying(false);
      setStatus(next);
    };

    loadYouTubeApi().then(
      (api) => {
        if (cancelled) return;
        readyTimer = window.setTimeout(
          () => fail({ kind: 'error', message: MESSAGES.notResponding }),
          PLAYER_LOAD_TIMEOUT_MS,
        );
        player = new api.Player(iframe, {
          events: {
            onReady: ({ target }) => {
              if (cancelled || failed) return;
              window.clearTimeout(readyTimer);
              playerRef.current = target;
              appliedKeyRef.current = clipsKey(cursorRef.current.clips);
              // Muted by default: the signs are visual, a looping soundtrack gets in the way, and muted playback is
              // the case browsers least often block.
              if (mutedRef.current) target.mute();
              else target.unMute();
              if (chosenSpeedRef.current !== 1) target.setPlaybackRate(chosenSpeedRef.current);
              seekToClip(target, cursorRef.current, 0);
              target.playVideo();
              setSpeeds(supportedSpeeds(target.getAvailablePlaybackRates()));
              setSpeed(target.getPlaybackRate());
              setStatus({ kind: 'ready' });
            },
            onStateChange: ({ target, data }) => {
              if (cancelled || failed) return;
              const isPlaying = data === api.PlayerState.PLAYING;
              setPlaying(isPlaying);
              if (isPlaying) startPolling(target);
              else stopPolling();
              // A clip that ends with the video reaches ENDED before the poll sees its end.
              if (data === api.PlayerState.ENDED) {
                const { clips: list, index } = cursorRef.current;
                const step = sequenceStep(Number.POSITIVE_INFINITY, list, index, autoRepeatRef.current);
                if (step.kind === 'seek') seekToClip(target, cursorRef.current, step.index);
              }
            },
            // setPlaybackRate is only a suggestion, so the buttons show the rate the player reports.
            onPlaybackRateChange: ({ data }) => {
              if (!cancelled) setSpeed(data);
            },
            onError: ({ data }) => {
              fail(
                playerErrorKind(data) === 'unavailable'
                  ? { kind: 'unavailable' }
                  : { kind: 'error', message: MESSAGES.playerError(data) },
              );
            },
          },
        });
      },
      () => fail({ kind: 'error', message: MESSAGES.loadFailed }),
    );

    return () => {
      cancelled = true;
      window.clearTimeout(readyTimer);
      stopPolling();
      playerRef.current = null;
      if (player) player.destroy();
      else iframe.remove();
    };
  }, [attempt]);

  useEffect(() => {
    if (!keyboardShortcuts || status.kind !== 'ready') return;
    const onKeyDown = (event: KeyboardEvent) => {
      const shortcut = playerShortcut(event);
      const player = playerRef.current;
      if (!shortcut || !player) return;
      event.preventDefault();
      if (shortcut.type === 'replay') {
        seekToClip(player, cursorRef.current, 0);
        player.playVideo();
        return;
      }
      // Same rule as the speed buttons, which are disabled for speeds this video does not offer.
      if (!speeds.includes(shortcut.speed)) return;
      chosenSpeedRef.current = shortcut.speed;
      player.setPlaybackRate(shortcut.speed);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [keyboardShortcuts, status.kind, speeds]);

  // The preview button disappears once pressed. When the player settles, focus moves to its main action, but only
  // if nothing else took focus in the meantime.
  useEffect(() => {
    if (status.kind === 'idle' || status.kind === 'loading' || !restoreFocusRef.current) return;
    restoreFocusRef.current = false;
    const active = document.activeElement;
    if (active === null || active === document.body) primaryActionRef.current?.focus();
  }, [status.kind]);

  const start = () => {
    restoreFocusRef.current = true;
    setStatus({ kind: 'loading' });
    setAttempt((count) => count + 1);
  };
  const togglePlay = () => {
    const player = playerRef.current;
    if (!player) return;
    if (playing) {
      player.pauseVideo();
      return;
    }
    // Outside the current clip (stopped at the end, or moved away) the whole list starts over.
    if (shouldSeekBeforePlay(player.getCurrentTime(), currentClip(cursorRef.current))) seekToClip(player, cursorRef.current, 0);
    player.playVideo();
  };
  const replay = () => {
    const player = playerRef.current;
    if (!player) return;
    seekToClip(player, cursorRef.current, 0);
    player.playVideo();
  };
  const chooseSpeed = (next: number) => {
    chosenSpeedRef.current = next;
    playerRef.current?.setPlaybackRate(next);
  };
  const toggleMuted = () => {
    const player = playerRef.current;
    if (!player) return;
    if (muted) player.unMute();
    else player.mute();
    setMuted(!muted);
  };
  const setPrimaryAction = (node: HTMLElement | null) => {
    primaryActionRef.current = node;
  };

  return (
    <div className="flex flex-col gap-3">
      <div className={MEDIA_BOX}>
        <div ref={hostRef} className="absolute inset-0" />
        {/* Always mounted, so screen readers hear loading and error messages as they replace each other. */}
        <div aria-live="polite" className="pointer-events-none absolute inset-0">
          {status.kind === 'idle' && (
            <div className={PANEL}>
              <button type="button" onClick={start} className={PRIMARY_BUTTON}>
                <PlayIcon />
                Putar video {label}
              </button>
              <p className="max-w-sm text-sm text-muted">
                Video ditayangkan dari YouTube. Pemutarnya baru dimuat setelah tombol ini ditekan.
              </p>
            </div>
          )}
          {status.kind === 'loading' && (
            <div className={PANEL}>
              <p>Memuat video {label}…</p>
            </div>
          )}
          {status.kind === 'error' && (
            <div className={PANEL}>
              <p className="max-w-md">{status.message}</p>
              <div className="flex flex-wrap items-center justify-center gap-4">
                <button ref={setPrimaryAction} type="button" onClick={start} className={PRIMARY_BUTTON}>
                  Coba lagi
                </button>
                <WatchLink clip={clips[0]!} />
                {reportHref && <ReportLink href={reportHref} />}
              </div>
            </div>
          )}
          {status.kind === 'unavailable' && (
            <div className={PANEL}>
              <p className="max-w-md">{MESSAGES.unavailable}</p>
              <div className="flex flex-wrap items-center justify-center gap-4">
                <WatchLink clip={clips[0]!} ref={setPrimaryAction} />
                {reportHref && <ReportLink href={reportHref} />}
              </div>
            </div>
          )}
        </div>
      </div>

      {status.kind === 'ready' && (
        <div className="flex flex-wrap items-center gap-2">
          <button ref={setPrimaryAction} type="button" onClick={togglePlay} className={BUTTON}>
            {playing ? 'Jeda' : 'Putar'}
          </button>
          <button type="button" onClick={replay} className={BUTTON}>
            Ulang
          </button>
          <button
            type="button"
            aria-pressed={autoRepeat}
            onClick={() => setAutoRepeat(!autoRepeat)}
            className={TOGGLE}
          >
            Ulang otomatis
          </button>
          <div role="group" aria-label="Kecepatan" className="flex gap-1">
            {PLAYBACK_SPEEDS.map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={speed === option}
                disabled={!speeds.includes(option)}
                onClick={() => chooseSpeed(option)}
                className={TOGGLE}
              >
                {formatSpeed(option)}
              </button>
            ))}
          </div>
          <button type="button" aria-pressed={!muted} onClick={toggleMuted} className={TOGGLE}>
            Suara
          </button>
        </div>
      )}
    </div>
  );
}

function WatchLink({ clip, ref }: { clip: Clip; ref?: (node: HTMLAnchorElement | null) => void }) {
  return (
    <a
      ref={ref}
      href={watchUrl(clip)}
      className="pointer-events-auto inline-flex min-h-11 items-center rounded-control underline underline-offset-4"
    >
      Buka di YouTube
    </a>
  );
}

function ReportLink({ href }: { href: string }) {
  return (
    <a href={href} className="pointer-events-auto inline-flex min-h-11 items-center rounded-control underline underline-offset-4">
      Laporkan video rusak
    </a>
  );
}

function NoVideo() {
  return (
    <div className={MEDIA_BOX}>
      <div className={PANEL}>
        <p>{MESSAGES.noVideo}</p>
      </div>
    </div>
  );
}

function PlayIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4 fill-current">
      <path d="M4 2.5v11l9-5.5z" />
    </svg>
  );
}
