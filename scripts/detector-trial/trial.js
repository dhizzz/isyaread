import { createDetector } from '/detector.js';

const WARMUP_MS = 5000;
const video = document.getElementById('video');
const overlay = document.getElementById('overlay').getContext('2d');

/** One request at a time: the loop below never sends a frame while another is being processed. */
async function workerDetector(delegate, useModule) {
  const worker = new Worker('/worker.js', { type: 'module' });
  const ask = (message, transfer = []) =>
    new Promise((resolve, reject) => {
      worker.onmessage = ({ data }) => (data.type === 'error' ? reject(new Error(data.message)) : resolve(data));
      worker.onerror = (event) => reject(new Error(event.message || 'worker gagal dimuat'));
      worker.postMessage(message, transfer);
    });
  const { loadMs } = await ask({ type: 'load', delegate, useModule });
  return {
    loadMs,
    async detect(frame, timestamp) {
      const bitmap = await createImageBitmap(frame);
      return ask({ type: 'frame', bitmap, timestamp }, [bitmap]);
    },
    async close() {
      const { blocked } = await ask({ type: 'close' });
      worker.terminate();
      return blocked;
    },
  };
}

function stats(values) {
  const sorted = values.toSorted((a, b) => a - b);
  const at = (share) => sorted[Math.min(sorted.length - 1, Math.floor(share * sorted.length))] ?? 0;
  const round = (value) => Math.round(value * 10) / 10;
  return { mean: round(values.reduce((sum, value) => sum + value, 0) / (values.length || 1)), p95: round(at(0.95)), max: round(at(1)) };
}

function draw(landmarks) {
  overlay.clearRect(0, 0, 640, 480);
  overlay.fillStyle = '#3df58b';
  for (const hand of landmarks) for (const { x, y } of hand) overlay.fillRect(x * 640 - 2, y * 480 - 2, 4, 4);
}

export async function measure({ mode, delegate, seconds, useModule = mode === 'worker' }) {
  const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480, frameRate: 30 }, audio: false });
  const ticker = new Worker('/ticker.js');
  let detector;
  let report;
  const blocked = [];
  const onViolation = (event) => blocked.push(event.blockedURI);
  document.addEventListener('securitypolicyviolation', onViolation);
  try {
    video.srcObject = stream;
    await video.play();
    detector = await (mode === 'worker' ? workerDetector(delegate, useModule) : createDetector(delegate, useModule));

    const detectMs = [];
    const latencyMs = [];
    const blockedMs = [];
    const paintGapMs = [];
    let cameraFrames = 0;
    let withHand = 0;
    let busy = false;
    let failure = null;
    let firstDetectMs = null;
    // Counting starts after the first detection, which compiles shaders and is far slower than the rest.
    let measureFrom = Infinity;
    const measuring = () => performance.now() > measureFrom;

    ticker.onmessage = ({ data }) => measuring() && blockedMs.push(performance.timeOrigin + performance.now() - data);
    let running = true;
    let lastPaint = performance.now();
    const onPaint = () => {
      const now = performance.now();
      if (measuring()) paintGapMs.push(now - lastPaint);
      lastPaint = now;
      if (running) requestAnimationFrame(onPaint);
    };
    requestAnimationFrame(onPaint);

    const onFrame = async (now) => {
      if (!running) return;
      video.requestVideoFrameCallback(onFrame);
      if (measuring()) cameraFrames += 1;
      if (busy) return;
      busy = true;
      try {
        const result = await detector.detect(video, now);
        if (firstDetectMs === null) {
          firstDetectMs = result.detectMs;
          measureFrom = performance.now() + WARMUP_MS;
        }
        draw(result.landmarks);
        if (measuring()) {
          detectMs.push(result.detectMs);
          latencyMs.push(performance.now() - now);
          if (result.landmarks.length > 0) withHand += 1;
        }
      } catch (error) {
        failure = String(error);
        running = false;
      }
      busy = false;
    };
    video.requestVideoFrameCallback(onFrame);
    while (running && performance.now() < measureFrom + seconds * 1000) await new Promise((resolve) => setTimeout(resolve, 20));
    running = false;
    while (busy) await new Promise((resolve) => setTimeout(resolve, 5));

    const settings = stream.getVideoTracks()[0].getSettings();
    report = {
      mode, delegate, seconds, failure,
      camera: `${settings.width}x${settings.height}@${settings.frameRate}`,
      cameraFps: Math.round((cameraFrames / seconds) * 10) / 10,
      detectFps: Math.round((detectMs.length / seconds) * 10) / 10,
      handShare: Math.round((withHand / (detectMs.length || 1)) * 100) / 100,
      loadMs: Math.round(detector.loadMs),
      firstDetectMs: Math.round(firstDetectMs ?? 0),
      detectMs: stats(detectMs), latencyMs: stats(latencyMs), blockedMs: stats(blockedMs), paintGapMs: stats(paintGapMs),
    };
  } finally {
    ticker.terminate();
    for (const track of stream.getTracks()) track.stop();
    video.srcObject = null;
    blocked.push(...((await detector?.close()) ?? []));
    // The library sends its metrics when it closes; give the policy a moment to report them.
    await new Promise((resolve) => setTimeout(resolve, 300));
    document.removeEventListener('securitypolicyviolation', onViolation);
  }
  return { ...report, blocked };
}

window.measure = measure;
document.getElementById('form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const result = document.getElementById('result');
  const button = event.target.querySelector('button');
  button.disabled = true;
  result.textContent = 'Mengukur…';
  try {
    const report = await measure({
      mode: document.getElementById('mode').value,
      delegate: document.getElementById('delegate').value,
      seconds: Number(document.getElementById('seconds').value),
    });
    result.textContent = JSON.stringify(report, null, 2);
  } catch (error) {
    result.textContent = `Gagal: ${error}`;
  }
  button.disabled = false;
});
