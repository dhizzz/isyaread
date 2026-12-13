'use client';

import type { Sign } from '@isyaread/content';
import { useState } from 'react';
import { SystemBadge } from '@/components/system-badge';
import { entryHref } from '@/features/dictionary/search';
import { SignPlayer } from '@/features/learn/player/sign-player';
import { SYSTEM_INFO } from '@/features/learn/systems';
import { BROKEN_VIDEO_HASH } from '@/features/report/constants';

type Props = {
  sign: Sign;
  /** The same gloss in the other system (US-16), or null when the other system has no such sign yet. */
  pair: Sign | null;
};

const BUTTON = 'inline-flex min-h-11 items-center justify-center rounded-control border border-muted/60 px-4 font-medium';

/**
 * The detail page's player, with the side-by-side comparison when a pair exists. Brief §12 allows one YouTube player
 * per screen, so Q10's default applies: both sides are shown, and only the chosen side mounts a player.
 */
export function SignComparison({ sign, pair }: Props) {
  const [comparing, setComparing] = useState(false);
  const [active, setActive] = useState<'sign' | 'pair'>('sign');

  if (pair === null || !comparing) {
    return (
      <div className="flex max-w-2xl flex-col gap-3">
        <SignPlayer sign={sign} showCredit={false} keyboardShortcuts reportHref={`#${BROKEN_VIDEO_HASH}`} />
        {pair !== null && (
          <button type="button" onClick={() => setComparing(true)} className={`${BUTTON} self-start`}>
            Bandingkan dengan {SYSTEM_INFO[pair.system].name}
          </button>
        )}
      </div>
    );
  }

  const sides = [
    { key: 'sign', value: sign },
    { key: 'pair', value: pair },
  ] as const;
  return (
    <section aria-labelledby="perbandingan" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="perbandingan" className="text-xl font-semibold">
          {SYSTEM_INFO[sign.system].name} dan {SYSTEM_INFO[pair.system].name}
        </h2>
        <button
          type="button"
          onClick={() => {
            setComparing(false);
            setActive('sign');
          }}
          className={BUTTON}
        >
          Tutup perbandingan
        </button>
      </div>
      <p className="text-sm text-muted">Dua sistem ini berbeda. Putar satu per satu; hanya satu video yang dimuat.</p>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {sides.map(({ key, value }) => (
          <div key={key} className="flex flex-col gap-3 rounded-card border border-muted/30 p-4">
            <div className="flex flex-wrap items-center gap-2">
              <SystemBadge system={value.system} />
              <span className="text-lg font-semibold">{value.gloss}</span>
            </div>
            {active === key ? (
              // keyed by slug so switching sides always starts a fresh player for the other video
              <SignPlayer
                key={value.slug}
                sign={value}
                showCredit
                reportHref={key === 'sign' ? `#${BROKEN_VIDEO_HASH}` : `${entryHref(value)}#${BROKEN_VIDEO_HASH}`}
              />
            ) : (
              <button type="button" onClick={() => setActive(key)} className={`${BUTTON} aspect-video w-full`}>
                Putar isyarat {SYSTEM_INFO[value.system].name}
              </button>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
