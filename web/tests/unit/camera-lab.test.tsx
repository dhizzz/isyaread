import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { HANDEDNESS_TEST_FRAMES, LAB_STATS_FRAMES, MAX_RECORDING_MS } from '@/features/practice/config';
import type { Detection } from '@/features/practice/detector/hand-detector';
import type { FrameResult, Hand, Handedness } from '@/features/practice/detector/protocol';
import { countHand, EMPTY_COUNT, handednessVerdict } from '@/features/practice/lab/handedness-test';
import { isFull, recordingFileName, toRecording } from '@/features/practice/lab/recording';
import { addSample, summarize, type Sample } from '@/features/practice/lab/stats';
import { CameraLab } from '@/features/practice/ui/camera-lab';

const camera = vi.hoisted(() => ({ onDetection: (() => {}) as (detection: unknown) => void, start: vi.fn() }));
vi.mock('@/features/practice/ui/use-hand-camera', () => ({
  useHandCamera: (_: unknown, onDetection: (detection: unknown) => void) => {
    camera.onDetection = onDetection;
    return {
      blocked: null,
      status: { kind: 'running', delegate: 'GPU' },
      tooSlow: false,
      cameras: [
        { id: 'a', label: 'Kamera A' },
        { id: 'b', label: 'Kamera B' },
      ],
      cameraId: 'a',
      start: camera.start,
      turnOff: vi.fn(),
    };
  },
}));

const hand = (handedness: Handedness): Hand => ({ landmarks: [{ x: 0.5, y: 0.5, z: 0 }], handedness, handednessScore: 0.9 });
const frame = (tMs: number, ...hands: Hand[]): FrameResult => ({ tMs, imageWidth: 640, imageHeight: 480, hands });

describe('handedness test', () => {
  const all = HANDEDNESS_TEST_FRAMES;

  it('counts only frames with exactly one hand', () => {
    expect(countHand(EMPTY_COUNT, [])).toEqual(EMPTY_COUNT);
    expect(countHand(EMPTY_COUNT, [hand('Left'), hand('Right')])).toEqual(EMPTY_COUNT);
    expect(countHand(EMPTY_COUNT, [hand('Left')])).toEqual({ Left: 1, Right: 0 });
  });

  it('waits for both hands', () => {
    expect(handednessVerdict({ Right: { Left: 0, Right: all }, Left: null })).toBeNull();
    expect(handednessVerdict({ Right: { Left: 0, Right: all }, Left: { Left: all - 1, Right: 0 } })).toBeNull();
  });

  it('tells correct from reversed, and refuses mixed answers', () => {
    expect(handednessVerdict({ Right: { Left: 0, Right: all }, Left: { Left: all, Right: 0 } })).toBe('correct');
    expect(handednessVerdict({ Right: { Left: all, Right: 0 }, Left: { Left: 0, Right: all } })).toBe('reversed');
    expect(handednessVerdict({ Right: { Left: all / 2, Right: all / 2 }, Left: { Left: all, Right: 0 } })).toBe('unclear');
    // One label for every hand says nothing about which is which.
    expect(handednessVerdict({ Right: { Left: 0, Right: all }, Left: { Left: 0, Right: all } })).toBe('unclear');
  });
});

describe('recording', () => {
  it('is full after the time limit, whatever the frame rate', () => {
    expect(isFull([])).toBe(false);
    expect(isFull([frame(5000), frame(5000 + MAX_RECORDING_MS - 1)])).toBe(false);
    expect(isFull([frame(5000), frame(5000 + MAX_RECORDING_MS)])).toBe(true);
  });

  it('keeps points and settings only', () => {
    const file = toRecording([frame(1, hand('Left'))], ' Huruf A ', 'GPU');

    expect(Object.keys(file).sort()).toEqual(['delegate', 'format', 'frames', 'handednessSwap', 'modelSha256', 'note', 'version']);
    expect(Object.keys(file.frames[0]!).sort()).toEqual(['hands', 'imageHeight', 'imageWidth', 'tMs']);
    expect(file.note).toBe('Huruf A');
  });

  it('names the file after the note and the time', () => {
    const date = new Date(2026, 11, 4, 9, 5, 3);
    expect(recordingFileName('Huruf A / terang', date)).toBe('frames-huruf-a-terang-20261204-090503.json');
    expect(recordingFileName('', date)).toBe('frames-20261204-090503.json');
  });
});

describe('lab numbers', () => {
  const sample = (atMs: number): Sample => ({ atMs, detectMs: 16, totalMs: 20, drawMs: 1 });

  it('measures the rate over the last detections', () => {
    expect(summarize([])).toBeNull();
    expect(summarize([sample(0)])).toBeNull();
    let samples: Sample[] = [];
    for (let index = 0; index < 100; index += 1) samples = addSample(samples, sample(index * 50));
    expect(samples).toHaveLength(LAB_STATS_FRAMES);
    expect(summarize(samples)).toEqual({ fps: 20, detectMs: 16, totalMs: 20, drawMs: 1 });
  });
});

describe('CameraLab', () => {
  beforeEach(() => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  });

  const send = (tMs: number, ...hands: Hand[]) =>
    act(() => camera.onDetection({ frame: frame(tMs, ...hands), detectMs: 16, totalMs: 20 } satisfies Detection));
  const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

  it('asks to set HANDEDNESS_SWAP when both hands come out reversed', () => {
    render(<CameraLab />);
    click('Tes tangan kanan');
    for (let index = 0; index < HANDEDNESS_TEST_FRAMES; index += 1) send(index, hand('Left'));
    click('Tes tangan kiri');
    for (let index = 0; index < HANDEDNESS_TEST_FRAMES; index += 1) send(1000 + index, hand('Right'));

    expect(screen.getByText(/^Label terbalik\./)).toBeDefined();
  });

  it('saves only the frames between start and stop', async () => {
    const blobs: Blob[] = [];
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: (blob: Blob) => (blobs.push(blob), 'blob:uji'), revokeObjectURL: vi.fn() }));
    const saved = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    render(<CameraLab />);
    expect(screen.queryByRole('button', { name: 'Simpan berkas' })).toBeNull();
    send(1);
    click('Mulai merekam');
    send(2, hand('Left'));
    send(3);
    click('Berhenti merekam');
    send(4);
    click('Simpan berkas');

    expect(saved).toHaveBeenCalledOnce();
    const file = JSON.parse(await blobs[0]!.text()) as { frames: FrameResult[] };
    expect(file.frames.map(({ tMs }) => tMs)).toEqual([2, 3]);
  });

  it('stops recording when another camera is chosen', () => {
    render(<CameraLab />);
    click('Mulai merekam');
    fireEvent.change(screen.getByRole('combobox', { name: 'Pilih kamera' }), { target: { value: 'b' } });

    expect(camera.start).toHaveBeenCalledWith('b');
    expect(screen.getByRole('button', { name: 'Mulai merekam' })).toBeDefined();
  });
});
