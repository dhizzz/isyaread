import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';
import {
  HANDEDNESS_SWAP,
  HAND_MODEL_PATH,
  HAND_MODEL_SHA256,
  MIN_DETECTION,
  MIN_PRESENCE,
  MIN_TRACKING,
  NUM_HANDS,
  WASM_PATH,
} from '@/features/practice/config';
import type { Delegate, DetectorErrorCode, DetectorRequest, DetectorResponse } from '@/features/practice/detector/protocol';

// Runs MediaPipe away from the page, so buttons keep answering while it loads and detects (U49). Frames arrive as
// bitmaps, are read once, and are closed; nothing here stores or sends them. MediaPipe tries to send usage metrics to
// Google, which connect-src in security-headers.ts blocks.

class LoadError extends Error {
  readonly code: DetectorErrorCode;

  constructor(code: DetectorErrorCode, reason: string) {
    super(reason);
    this.code = code;
  }
}

let landmarker: HandLandmarker | null = null;

const reply = (message: DetectorResponse) => self.postMessage(message);

async function fetchModel(cache: RequestCache): Promise<Uint8Array> {
  const response = await fetch(HAND_MODEL_PATH, { cache });
  if (!response.ok) throw new Error(`model: HTTP ${response.status}`);
  const bytes = new Uint8Array(await response.arrayBuffer());
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  const hash = Array.from(digest, (byte) => byte.toString(16).padStart(2, '0')).join('');
  if (hash !== HAND_MODEL_SHA256) throw new LoadError('MODEL_MISMATCH', hash);
  return bytes;
}

async function create(model: Uint8Array, delegate: Delegate): Promise<HandLandmarker> {
  // `false`: Turbopack runs this worker as a classic script, which cannot load the module build (U49).
  const fileset = await FilesetResolver.forVisionTasks(WASM_PATH, false);
  const created = await HandLandmarker.createFromOptions(fileset, {
    // MediaPipe may take over the buffer, so each attempt gets its own copy.
    baseOptions: { modelAssetBuffer: model.slice(), delegate },
    runningMode: 'VIDEO',
    numHands: NUM_HANDS,
    minHandDetectionConfidence: MIN_DETECTION,
    minHandPresenceConfidence: MIN_PRESENCE,
    minTrackingConfidence: MIN_TRACKING,
  });
  try {
    // The first detection compiles the shaders and shows whether this delegate really works.
    const blank = new OffscreenCanvas(64, 64);
    blank.getContext('2d');
    created.detectForVideo(blank, 0);
  } catch (error) {
    created.close();
    throw error;
  }
  return created;
}

/** MediaPipe passes every frame through WebGL, with the CPU delegate too. */
function hasWebGl(): boolean {
  const canvas = new OffscreenCanvas(1, 1);
  return (canvas.getContext('webgl2') ?? canvas.getContext('webgl')) !== null;
}

async function load(): Promise<Delegate> {
  // Asked first, so a browser that cannot run the detector does not download it.
  if (!hasWebGl()) throw new LoadError('GPU_UNAVAILABLE', 'no WebGL');
  const model = await fetchModel('default').catch((error: unknown) => {
    if (!(error instanceof LoadError)) throw error;
    // The file is cached for good, so a damaged copy would survive a reload. Ask the server once more.
    return fetchModel('reload');
  });
  try {
    landmarker = await create(model, 'GPU');
    return 'GPU';
  } catch (error) {
    // Not shown to the visitor (brief §13). If the CPU fails too, the files are the problem.
    console.info('GPU_UNAVAILABLE', error);
    landmarker = await create(model, 'CPU');
    return 'CPU';
  }
}

function detect(detector: HandLandmarker, bitmap: ImageBitmap, tMs: number): DetectorResponse {
  try {
    const { width: imageWidth, height: imageHeight } = bitmap;
    const startedAt = performance.now();
    const { landmarks, handedness } = detector.detectForVideo(bitmap, tMs);
    const detectMs = performance.now() - startedAt;
    const hands = landmarks.map((points, index) => {
      const side = handedness[index]?.[0];
      return {
        landmarks: points.map(({ x, y, z }) => ({ x, y, z })),
        handedness: (side?.categoryName === 'Left') !== HANDEDNESS_SWAP ? ('Left' as const) : ('Right' as const),
        handednessScore: side?.score ?? 0,
      };
    });
    return { type: 'detected', frame: { tMs, imageWidth, imageHeight, hands }, detectMs };
  } finally {
    bitmap.close();
  }
}

self.onmessage = async ({ data }: MessageEvent<DetectorRequest>) => {
  try {
    if (data.type === 'load') reply({ type: 'loaded', delegate: await load() });
    else if (landmarker) reply(detect(landmarker, data.bitmap, data.tMs));
  } catch (error) {
    reply({ type: 'failed', code: error instanceof LoadError ? error.code : 'ASSET_FAILED', reason: String(error) });
  }
};
