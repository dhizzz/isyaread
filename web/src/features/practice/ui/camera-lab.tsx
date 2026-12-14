'use client';

import { useRef, useState } from 'react';
import { HANDEDNESS_SWAP, HANDEDNESS_TEST_FRAMES, MAX_RECORDING_MS } from '@/features/practice/config';
import type { Detection } from '@/features/practice/detector/hand-detector';
import type { Delegate, FrameResult, Hand, Handedness } from '@/features/practice/detector/protocol';
import { drawHands, HAND_LABELS } from '@/features/practice/lab/draw-hands';
import {
  countedFrames,
  countHand,
  EMPTY_COUNT,
  handednessVerdict,
  isComplete,
  type HandednessCounts,
  type HandednessVerdict,
} from '@/features/practice/lab/handedness-test';
import { isFull, recordedMs, recordingFileName, toRecording } from '@/features/practice/lab/recording';
import { addSample, summarize, type Sample, type Stats } from '@/features/practice/lab/stats';
import { CameraPanel } from '@/features/practice/ui/camera-panel';
import { useHandCamera, type HandCamera } from '@/features/practice/ui/use-hand-camera';

/** Numbers that change with every frame cannot be read, so the screen follows at this pace. */
const REFRESH_MS = 250;

const BUTTON = 'inline-flex min-h-11 w-fit items-center justify-center rounded-control border border-muted/60 px-5 font-semibold';
const HANDS: readonly Handedness[] = ['Right', 'Left'];

const VERDICTS: Record<HandednessVerdict, string> = {
  correct: `Label sudah sesuai. HANDEDNESS_SWAP tetap ${HANDEDNESS_SWAP}.`,
  reversed: `Label terbalik. Ubah HANDEDNESS_SWAP di features/practice/config.ts menjadi ${!HANDEDNESS_SWAP}, lalu ulangi tes ini.`,
  unclear: 'Hasilnya campur, jadi belum bisa disimpulkan. Ulangi dengan satu tangan terbuka di tempat terang.',
};

type Readout = { stats: Stats | null; hands: Hand[]; size: string };

/** The tool behind /lab/kamera (brief §14 "Anggaran waktu per frame"): what the detector sees, and how fast. */
export function CameraLab() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const samplesRef = useRef<Sample[]>([]);
  const refreshedRef = useRef(0);
  const framesRef = useRef<FrameResult[]>([]);

  const [readout, setReadout] = useState<Readout | null>(null);
  const [counts, setCounts] = useState<HandednessCounts>({ Left: null, Right: null });
  const [testing, setTesting] = useState<Handedness | null>(null);
  const [recording, setRecording] = useState(false);
  const [recorded, setRecorded] = useState({ frames: 0, ms: 0 });
  const [note, setNote] = useState('');

  const onDetection = ({ frame, detectMs, totalMs }: Detection) => {
    const startedAt = performance.now();
    if (canvasRef.current) drawHands(canvasRef.current, frame);
    const now = performance.now();
    samplesRef.current = addSample(samplesRef.current, { atMs: now, detectMs, totalMs, drawMs: now - startedAt });

    if (testing) {
      const count = countHand(counts[testing] ?? EMPTY_COUNT, frame.hands);
      setCounts({ ...counts, [testing]: count });
      if (isComplete(count)) setTesting(null);
    }
    if (recording) {
      framesRef.current.push(frame);
      if (isFull(framesRef.current)) setRecording(false);
    }
    if (now - refreshedRef.current >= REFRESH_MS) {
      refreshedRef.current = now;
      setReadout({ stats: summarize(samplesRef.current), hands: frame.hands, size: `${frame.imageWidth} x ${frame.imageHeight}` });
      setRecorded({ frames: framesRef.current.length, ms: recordedMs(framesRef.current) });
    }
  };
  const handCamera = useHandCamera(videoRef, onDetection);
  const camera: HandCamera = {
    ...handCamera,
    start(deviceId) {
      // A test or recording must not continue on another camera, or after a gap.
      setTesting(null);
      setRecording(false);
      samplesRef.current = [];
      return handCamera.start(deviceId);
    },
  };

  const toggleRecording = () => {
    if (!recording) framesRef.current = [];
    setRecorded({ frames: framesRef.current.length, ms: recordedMs(framesRef.current) });
    setRecording(!recording);
  };

  const save = (delegate: Delegate) => {
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(toRecording(framesRef.current, note, delegate))], { type: 'application/json' }),
    );
    const link = document.createElement('a');
    link.href = url;
    link.download = recordingFileName(note, new Date());
    link.click();
    // Some browsers read the address only after the click has finished.
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const verdict = handednessVerdict(counts);
  const { status } = handCamera;

  return (
    <CameraPanel
      camera={camera}
      videoRef={videoRef}
      overlay={<canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 h-full w-full" />}
    >
      {status.kind === 'running' && (
        <div className="flex flex-col gap-8">
          <LiveNumbers readout={readout} delegate={status.delegate} />

          <section aria-labelledby="tes-label" className="flex flex-col gap-3">
            <h2 id="tes-label" className="text-xl font-semibold">
              Tes label tangan
            </h2>
            <p>
              Tunjukkan tulisan ke kamera dulu: di layar tulisannya harus terbalik seperti di cermin. Kalau terbaca normal,
              kameranya sudah membalik gambar sendiri dan hasil tes ini tidak berlaku.
            </p>
            <p>Lalu angkat satu tangan saja, tekan tombolnya, dan tahan sampai hitungannya selesai. Tes kedua tangan.</p>
            <div className="flex flex-wrap gap-3">
              {HANDS.map((hand) => (
                <button
                  key={hand}
                  type="button"
                  disabled={testing !== null}
                  onClick={() => {
                    setCounts({ ...counts, [hand]: EMPTY_COUNT });
                    setTesting(hand);
                  }}
                  className={`${BUTTON} disabled:opacity-60`}
                >
                  Tes tangan {HAND_LABELS[hand].toLowerCase()}
                </button>
              ))}
            </div>
            <ul className="font-mono">
              {HANDS.map((hand) => {
                const count = counts[hand];
                return (
                  <li key={hand}>
                    Tangan {HAND_LABELS[hand].toLowerCase()}:{' '}
                    {count
                      ? `${countedFrames(count)}/${HANDEDNESS_TEST_FRAMES} frame, terbaca Kanan ${count.Right}, Kiri ${count.Left}`
                      : 'belum dites'}
                  </li>
                );
              })}
            </ul>
            <p role="status" className="font-medium">
              {verdict && VERDICTS[verdict]}
            </p>
          </section>

          <section aria-labelledby="rekam" className="flex flex-col gap-3">
            <h2 id="rekam" className="text-xl font-semibold">
              Rekam titik tangan
            </h2>
            <p>
              Yang disimpan hanya titik tangan dan waktunya, tanpa gambar, ke berkas di komputer ini. Maksimal{' '}
              {MAX_RECORDING_MS / 1000} detik.
            </p>
            <label className="flex w-fit flex-col gap-1">
              Catatan (tidak wajib)
              <input
                type="text"
                value={note}
                maxLength={100}
                onChange={(event) => setNote(event.target.value)}
                className="min-h-11 rounded-control border border-muted/60 bg-surface px-3"
              />
            </label>
            <div className="flex flex-wrap gap-3">
              <button type="button" onClick={toggleRecording} className={BUTTON}>
                {recording ? 'Berhenti merekam' : 'Mulai merekam'}
              </button>
              {!recording && recorded.frames > 0 && (
                <button type="button" onClick={() => save(status.delegate)} className={BUTTON}>
                  Simpan berkas
                </button>
              )}
            </div>
            <p className="font-mono">
              {recorded.frames} frame, {(recorded.ms / 1000).toFixed(1)} detik
            </p>
          </section>
        </div>
      )}
    </CameraPanel>
  );
}

function LiveNumbers({ readout, delegate }: { readout: Readout | null; delegate: Delegate }) {
  const stats = readout?.stats;
  const ms = (value: number | undefined) => (value === undefined ? '-' : `${value.toFixed(1)} ms`);
  const rows: [string, string][] = [
    ['Laju', stats ? `${stats.fps.toFixed(1)} fps` : '-'],
    ['Deteksi', ms(stats?.detectMs)],
    ['Frame sampai hasil', ms(stats?.totalMs)],
    ['Gambar titik', ms(stats?.drawMs)],
    ['Delegate', delegate],
    ['Ukuran frame', readout?.size ?? '-'],
    [
      'Tangan',
      readout?.hands.length
        ? readout.hands.map((hand) => `${HAND_LABELS[hand.handedness]} ${hand.handednessScore.toFixed(2)}`).join(', ')
        : 'tidak ada',
    ],
  ];
  return (
    <dl aria-label="Pengukuran" className="grid w-fit grid-cols-[auto_auto] gap-x-6 gap-y-1 font-mono">
      {rows.map(([name, value]) => (
        <div key={name} className="contents">
          <dt className="text-muted">{name}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
