/** Speeds offered to learners (brief US-03). Anything the player reports outside this list is shown as is. */
export const PLAYBACK_SPEEDS = [0.5, 0.75, 1] as const;

/** How often the playing position is compared with the clip end. Lower stops closer to the cut, at more work. */
export const CLIP_POLL_MS = 50;

/**
 * A paused position this far before the clip start still counts as inside the clip, so pressing play continues
 * instead of jumping. seekTo lands on the keyframe before the requested time when the video is not buffered yet.
 */
export const CLIP_START_TOLERANCE_SEC = 0.5;

/** The YouTube script and the player each get this long before the error state is shown. */
export const PLAYER_LOAD_TIMEOUT_MS = 15_000;

/** Documented script URL of the IFrame Player API. */
export const YOUTUBE_API_SRC = 'https://www.youtube.com/iframe_api';

/** Privacy-enhanced embed host named in the brief (§5 and the CSP draft in §18). */
export const YOUTUBE_EMBED_HOST = 'https://www.youtube-nocookie.com';

/** onError codes the IFrame API reference describes as removed, private, or not embeddable. */
export const UNAVAILABLE_ERROR_CODES: readonly number[] = [100, 101, 150];
