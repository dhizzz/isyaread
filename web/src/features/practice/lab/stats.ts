import { LAB_STATS_FRAMES } from '@/features/practice/config';

export type Sample = { atMs: number; detectMs: number; totalMs: number; drawMs: number };
export type Stats = { fps: number; detectMs: number; totalMs: number; drawMs: number };

export const addSample = (samples: readonly Sample[], sample: Sample): Sample[] => [...samples, sample].slice(-LAB_STATS_FRAMES);

/** Averages over the last detections, or null while there are too few to tell a rate. */
export function summarize(samples: readonly Sample[]): Stats | null {
  const first = samples[0];
  const last = samples.at(-1);
  if (!first || !last || last.atMs <= first.atMs) return null;
  const mean = (read: (sample: Sample) => number) => samples.reduce((sum, sample) => sum + read(sample), 0) / samples.length;
  return {
    fps: ((samples.length - 1) * 1000) / (last.atMs - first.atMs),
    detectMs: mean((sample) => sample.detectMs),
    totalMs: mean((sample) => sample.totalMs),
    drawMs: mean((sample) => sample.drawMs),
  };
}
