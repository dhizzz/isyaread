// Every threshold of the webcam practice lives here (brief §8 "Konstanta awal"). Values are starting points, tuned
// during phase 4. Constants are added by the ticket that first uses them.

export const CAMERA_WIDTH = 640;
export const CAMERA_HEIGHT = 480;
export const CAMERA_FPS = 30;

export const NUM_HANDS = 2;
export const MIN_DETECTION = 0.5;
export const MIN_PRESENCE = 0.5;
export const MIN_TRACKING = 0.5;
/**
 * Whether MediaPipe names the hands the wrong way round on the raw frame (brief §14). The worker applies it, so the
 * rest of the app always sees the hand of the person. Not decided yet: the value waits for the test in /lab/kamera.
 */
export const HANDEDNESS_SWAP = false;

/** Below this many detections per second, for TOO_SLOW_AFTER_MS, the visitor gets a warning (brief §13 TOO_SLOW). */
export const MIN_ACCEPTABLE_FPS = 15;
export const TOO_SLOW_AFTER_MS = 5000;
/** The detection rate after TOO_SLOW, which leaves the rest of the computer more time. */
export const REDUCED_DETECT_FPS = 10;

/** Narrower screens get the "use a laptop" message (brief §13 SMALL_SCREEN). */
export const MIN_SCREEN_WIDTH = 1024;

/** Waits before a failed download of the detector is tried again by itself (brief §13 ASSET_FAILED). */
export const ASSET_RETRY_DELAYS_MS: readonly number[] = [1000, 3000];

// Both paths carry a version, so the files are cached forever (next.config.ts). The folder name must match the
// installed @mediapipe/tasks-vision; a unit test checks that.
export const WASM_PATH = '/mediapipe/wasm-1.3.0';
export const HAND_MODEL_PATH = '/mediapipe/hand_landmarker-float16-1.task';
/** The same file and checksum the Python pipeline uses (ml/src/isyarat_ml/assets.py). */
export const HAND_MODEL_SHA256 = 'fbc2a30080c3c557093b5ddfc334698132eb341044ccee322ccf8bcf3607cde1';

// The camera lab, /lab/kamera.
/** Detections averaged into the numbers on screen, about one second at full speed. */
export const LAB_STATS_FRAMES = 30;
/** Frames with one hand that each half of the handedness test counts. */
export const HANDEDNESS_TEST_FRAMES = 60;
/** The share of those frames that must agree before the test gives an answer. */
export const HANDEDNESS_TEST_AGREEMENT = 0.9;
export const MAX_RECORDING_MS = 60_000;
