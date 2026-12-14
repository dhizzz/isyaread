'use client';

import { useRef, useState } from 'react';
import { CameraPanel } from '@/features/practice/ui/camera-panel';
import { useHandCamera } from '@/features/practice/ui/use-hand-camera';

/** Turns the camera on and says how many hands it reads. */
export function CameraCheck() {
  const [hands, setHands] = useState(0);
  const videoRef = useRef<HTMLVideoElement>(null);
  const camera = useHandCamera(videoRef, ({ frame }) => setHands(frame.hands.length));

  return (
    <CameraPanel camera={camera} videoRef={videoRef}>
      <p>{hands === 0 ? 'Tangan belum terlihat. Masukkan seluruh telapak ke bingkai.' : `Tangan terbaca: ${hands}`}</p>
    </CameraPanel>
  );
}
