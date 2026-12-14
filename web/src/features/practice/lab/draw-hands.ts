import type { FrameResult, Handedness } from '@/features/practice/detector/protocol';

/** The 21 points (brief §14 "Peta 21 titik"), joined along each finger and around the palm. */
const LINES: readonly (readonly number[])[] = [
  [0, 1, 2, 3, 4],
  [5, 6, 7, 8],
  [9, 10, 11, 12],
  [13, 14, 15, 16],
  [17, 18, 19, 20],
  [0, 5, 9, 13, 17, 0],
];

export const HAND_LABELS: Record<Handedness, string> = { Left: 'Kiri', Right: 'Kanan' };

/** Draws the hands at the raw frame's size. The canvas is mirrored with the picture, so the text is turned back. */
export function drawHands(canvas: HTMLCanvasElement, { hands, imageWidth, imageHeight }: FrameResult): void {
  const context = canvas.getContext('2d');
  if (!context) return;
  if (canvas.width !== imageWidth) canvas.width = imageWidth;
  if (canvas.height !== imageHeight) canvas.height = imageHeight;
  context.clearRect(0, 0, imageWidth, imageHeight);
  context.lineJoin = 'round';

  for (const { landmarks, handedness } of hands) {
    const path = new Path2D();
    for (const line of LINES) {
      line.forEach((index, step) => {
        const point = landmarks[index];
        if (!point) return;
        if (step === 0) path.moveTo(point.x * imageWidth, point.y * imageHeight);
        else path.lineTo(point.x * imageWidth, point.y * imageHeight);
      });
    }
    // White on a dark edge, readable on any background the camera sees.
    context.strokeStyle = 'black';
    context.lineWidth = 5;
    context.stroke(path);
    context.strokeStyle = 'white';
    context.lineWidth = 2;
    context.stroke(path);

    const wrist = landmarks[0];
    if (!wrist) continue;
    context.save();
    context.translate(wrist.x * imageWidth, Math.min(wrist.y * imageHeight + 24, imageHeight - 8));
    context.scale(-1, 1);
    context.font = 'bold 20px sans-serif';
    context.textAlign = 'center';
    context.lineWidth = 4;
    context.strokeStyle = 'black';
    context.strokeText(HAND_LABELS[handedness], 0, 0);
    context.fillStyle = 'white';
    context.fillText(HAND_LABELS[handedness], 0, 0);
    context.restore();
  }
}
