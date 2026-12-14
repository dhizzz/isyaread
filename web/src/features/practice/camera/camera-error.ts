import type { PracticeErrorCode } from '@/features/practice/errors';

/**
 * The practice error for a failed getUserMedia call, by DOMException name (brief §13). Failures the brief does not
 * name, such as AbortError, count as a busy camera: the device exists and was allowed but did not open.
 */
export function cameraErrorCode(error: unknown): PracticeErrorCode {
  const name = typeof error === 'object' && error !== null && 'name' in error ? error.name : null;
  switch (name) {
    case 'NotAllowedError':
    case 'SecurityError':
      return 'PERMISSION_DENIED';
    case 'NotFoundError':
      return 'NO_CAMERA';
    case 'OverconstrainedError':
      return 'CONSTRAINT_FAILED';
    default:
      return 'CAMERA_BUSY';
  }
}
