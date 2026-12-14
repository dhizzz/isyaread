import { cameraErrorCode } from '@/features/practice/camera/camera-error';
import { CAMERA_FPS, CAMERA_HEIGHT, CAMERA_WIDTH } from '@/features/practice/config';
import type { PracticeErrorCode } from '@/features/practice/errors';

export type CameraDevice = { id: string; label: string };
export type CameraResult =
  | { ok: true; stream: MediaStream; deviceId: string | null }
  | { ok: false; code: PracticeErrorCode }
  /** stop() or a newer open() came first; there is nothing to show. */
  | { ok: false; code: null };

type MediaDevicesLike = Pick<MediaDevices, 'getUserMedia' | 'enumerateDevices'>;

const FACING_USER: MediaTrackConstraints = { facingMode: 'user' };

function constraints(deviceId: string | null): MediaTrackConstraints {
  return {
    width: { ideal: CAMERA_WIDTH },
    height: { ideal: CAMERA_HEIGHT },
    frameRate: { ideal: CAMERA_FPS },
    ...(deviceId === null ? FACING_USER : { deviceId: { exact: deviceId } }),
  };
}

/**
 * Opens one camera at a time and makes sure it goes off again (brief §13 "Penyiapan kamera"). Never asks for sound.
 * `onLost` runs when the camera stops by itself, such as when it is unplugged or its permission is withdrawn.
 */
export class CameraController {
  #stream: MediaStream | null = null;
  /** Goes up with every open and stop, so an answer to an earlier request is recognised and switched off. */
  #request = 0;
  readonly #devices: MediaDevicesLike | undefined;
  readonly #onLost: () => void;

  constructor(devices: MediaDevicesLike | undefined, onLost: () => void) {
    this.#devices = devices;
    this.#onLost = onLost;
  }

  async open(deviceId: string | null = null): Promise<CameraResult> {
    this.stop();
    const devices = this.#devices;
    if (!devices) return { ok: false, code: 'INSECURE_CONTEXT' };
    const request = this.#request;
    let stream: MediaStream;
    try {
      stream = await this.#openStream(devices, deviceId, () => request === this.#request);
    } catch (error) {
      if (request !== this.#request) return { ok: false, code: null };
      const code = cameraErrorCode(error);
      // Even without limits no camera fits, so there is no usable one.
      return { ok: false, code: code === 'CONSTRAINT_FAILED' ? 'NO_CAMERA' : code };
    }
    if (request !== this.#request) {
      // The visitor left while the permission dialog was open.
      stopTracks(stream);
      return { ok: false, code: null };
    }
    this.#stream = stream;
    const track = stream.getVideoTracks()[0];
    track?.addEventListener('ended', () => {
      if (this.#stream !== stream) return;
      this.stop();
      this.#onLost();
    });
    return { ok: true, stream, deviceId: track?.getSettings().deviceId ?? null };
  }

  async #openStream(devices: MediaDevicesLike, deviceId: string | null, current: () => boolean): Promise<MediaStream> {
    try {
      return await devices.getUserMedia({ audio: false, video: constraints(deviceId) });
    } catch (error) {
      if (cameraErrorCode(error) !== 'CONSTRAINT_FAILED' || !current()) throw error;
      return devices.getUserMedia({ audio: false, video: true });
    }
  }

  /** The cameras to choose from. Browsers only name them once permission was given. */
  async list(): Promise<CameraDevice[]> {
    const found = (await this.#devices?.enumerateDevices()) ?? [];
    return found
      .filter(({ kind, deviceId }) => kind === 'videoinput' && deviceId !== '')
      .map(({ deviceId, label }, index) => ({ id: deviceId, label: label || `Kamera ${index + 1}` }));
  }

  stop(): void {
    this.#request += 1;
    const stream = this.#stream;
    this.#stream = null;
    if (stream) stopTracks(stream);
  }
}

function stopTracks(stream: MediaStream): void {
  for (const track of stream.getTracks()) track.stop();
}
