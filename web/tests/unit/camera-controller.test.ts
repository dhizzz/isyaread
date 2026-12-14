import { describe, expect, it, vi } from 'vitest';
import { CameraController } from '@/features/practice/camera/camera-controller';
import { cameraErrorCode } from '@/features/practice/camera/camera-error';

class FakeTrack extends EventTarget {
  stop = vi.fn();
  getSettings = () => ({ deviceId: 'cam-1' });
}

function fakeStream() {
  const track = new FakeTrack();
  return { track, stream: { getTracks: () => [track], getVideoTracks: () => [track] } as unknown as MediaStream };
}

const failure = (name: string) => new DOMException('uji', name);

function devices(getUserMedia: (constraints?: MediaStreamConstraints) => Promise<MediaStream>) {
  return { getUserMedia: vi.fn(getUserMedia), enumerateDevices: vi.fn(async () => [] as MediaDeviceInfo[]) };
}

describe('cameraErrorCode', () => {
  it.each([
    ['NotAllowedError', 'PERMISSION_DENIED'],
    ['SecurityError', 'PERMISSION_DENIED'],
    ['NotFoundError', 'NO_CAMERA'],
    ['NotReadableError', 'CAMERA_BUSY'],
    ['AbortError', 'CAMERA_BUSY'],
    ['OverconstrainedError', 'CONSTRAINT_FAILED'],
  ])('%s becomes %s', (name, code) => expect(cameraErrorCode(failure(name))).toBe(code));

  it('copes with values that are not errors', () => expect(cameraErrorCode(undefined)).toBe('CAMERA_BUSY'));
});

describe('CameraController', () => {
  it('asks for a small front camera picture and never for sound', async () => {
    const { stream } = fakeStream();
    const media = devices(async () => stream);
    const result = await new CameraController(media, vi.fn()).open();

    expect(result).toEqual({ ok: true, stream, deviceId: 'cam-1' });
    expect(media.getUserMedia).toHaveBeenCalledWith({
      audio: false,
      video: { width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30 }, facingMode: 'user' },
    });
  });

  it('opens the chosen camera', async () => {
    const media = devices(async () => fakeStream().stream);
    await new CameraController(media, vi.fn()).open('cam-2');

    expect(media.getUserMedia.mock.calls[0]?.[0]?.video).toMatchObject({ deviceId: { exact: 'cam-2' } });
  });

  it('reports a missing camera API as an insecure page', async () => {
    expect(await new CameraController(undefined, vi.fn()).open()).toEqual({ ok: false, code: 'INSECURE_CONTEXT' });
  });

  it('tries once more without limits when the limits cannot be met', async () => {
    const { stream } = fakeStream();
    const media = devices(async (constraints) => {
      if (constraints?.video !== true) throw failure('OverconstrainedError');
      return stream;
    });

    expect((await new CameraController(media, vi.fn()).open()).ok).toBe(true);
    expect(media.getUserMedia).toHaveBeenCalledTimes(2);
    expect(media.getUserMedia).toHaveBeenLastCalledWith({ audio: false, video: true });
  });

  it('says there is no camera when even that fails, after a single retry', async () => {
    const media = devices(async () => Promise.reject(failure('OverconstrainedError')));

    expect(await new CameraController(media, vi.fn()).open()).toEqual({ ok: false, code: 'NO_CAMERA' });
    expect(media.getUserMedia).toHaveBeenCalledTimes(2);
  });

  it('turns every track off on stop', async () => {
    const { stream, track } = fakeStream();
    const controller = new CameraController(devices(async () => stream), vi.fn());
    await controller.open();
    controller.stop();

    expect(track.stop).toHaveBeenCalledOnce();
  });

  it('turns the camera off again when permission arrives after the visitor left', async () => {
    const { stream, track } = fakeStream();
    let allow: (stream: MediaStream) => void = () => {};
    const controller = new CameraController(devices(() => new Promise((resolve) => (allow = resolve))), vi.fn());
    const opening = controller.open();
    controller.stop();
    allow(stream);

    expect(await opening).toEqual({ ok: false, code: null });
    expect(track.stop).toHaveBeenCalledOnce();
  });

  it('reports a camera that stops by itself, but not one it stopped', async () => {
    const onLost = vi.fn();
    const first = fakeStream();
    const controller = new CameraController(devices(async () => first.stream), onLost);
    await controller.open();
    first.track.dispatchEvent(new Event('ended'));
    expect(onLost).toHaveBeenCalledOnce();

    await controller.open();
    controller.stop();
    first.track.dispatchEvent(new Event('ended'));
    expect(onLost).toHaveBeenCalledOnce();
  });

  it('lists cameras only, and names those without a label', async () => {
    const media = devices(async () => fakeStream().stream);
    media.enumerateDevices.mockResolvedValue([
      { kind: 'audioinput', deviceId: 'mic', label: 'Mikrofon' },
      { kind: 'videoinput', deviceId: 'a', label: 'Kamera USB' },
      { kind: 'videoinput', deviceId: 'b', label: '' },
    ] as MediaDeviceInfo[]);

    expect(await new CameraController(media, vi.fn()).list()).toEqual([
      { id: 'a', label: 'Kamera USB' },
      { id: 'b', label: 'Kamera 2' },
    ]);
  });
});
