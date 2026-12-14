// Shared by the page and the worker, so both run the detector with the same settings (brief §14).
import { FilesetResolver, HandLandmarker } from '/vendor/vision_bundle.mjs';

export async function createDetector(delegate, useModule) {
  const start = performance.now();
  const fileset = await FilesetResolver.forVisionTasks('/vendor/wasm', useModule);
  const landmarker = await HandLandmarker.createFromOptions(fileset, {
    baseOptions: { modelAssetPath: '/vendor/hand_landmarker.task', delegate },
    runningMode: 'VIDEO',
    numHands: 2,
    minHandDetectionConfidence: 0.5,
    minHandPresenceConfidence: 0.5,
    minTrackingConfidence: 0.5,
  });
  const loadMs = performance.now() - start;
  return {
    loadMs,
    detect(frame, timestamp) {
      const before = performance.now();
      const { landmarks } = landmarker.detectForVideo(frame, timestamp);
      return { landmarks, detectMs: performance.now() - before };
    },
    close: () => landmarker.close(),
  };
}
