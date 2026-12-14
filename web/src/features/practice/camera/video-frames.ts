/**
 * Calls `onFrame` for each new camera frame until the returned function is called (brief §14 "Loop frame").
 * Browsers without requestVideoFrameCallback check the video's time on every paint instead.
 */
export function watchFrames(video: HTMLVideoElement, onFrame: (now: number) => void): () => void {
  let stopped = false;
  if ('requestVideoFrameCallback' in video) {
    const next = (now: number) => {
      if (stopped) return;
      video.requestVideoFrameCallback(next);
      onFrame(now);
    };
    video.requestVideoFrameCallback(next);
  } else {
    const element = video as HTMLVideoElement;
    let lastTime = -1;
    const next = (now: number) => {
      if (stopped) return;
      requestAnimationFrame(next);
      if (element.currentTime === lastTime) return;
      lastTime = element.currentTime;
      onFrame(now);
    };
    requestAnimationFrame(next);
  }
  return () => {
    stopped = true;
  };
}
