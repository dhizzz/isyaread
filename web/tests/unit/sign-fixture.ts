import type { Sign, SignSystem } from '@isyaread/content';

// Fixture letter signs for lesson tests. Clip times are made up; nothing here is shown as real content.
export function letterSign(gloss: string, overrides: Partial<Sign> = {}): Sign {
  const system: SignSystem = overrides.system ?? 'bisindo';
  return {
    slug: `${system}-huruf-${gloss.toLowerCase()}`,
    system,
    gloss,
    aliases: [],
    type: 'letter',
    category: 'abjad',
    region: system === 'bisindo' ? 'Kota uji' : null,
    isMotion: false,
    handsUsed: 1,
    video: { youtubeId: 'vid00000001', startSec: 1, endSec: 2 },
    source: { title: 'Video uji', channel: 'Kanal uji', url: 'https://www.youtube.com/watch?v=vid00000001' },
    review: { status: 'unreviewed', reviewer: null, date: null },
    description: null,
    ...overrides,
  };
}
