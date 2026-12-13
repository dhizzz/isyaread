/** Report reasons of brief §12 "Kamus", in the order the form lists them. */
export const REPORT_REASONS = ['wrong_shape', 'wrong_region', 'broken_video', 'other'] as const;
export type ReportReason = (typeof REPORT_REASONS)[number];

export const REASON_LABEL: Record<ReportReason, string> = {
  wrong_shape: 'Bentuk isyarat keliru',
  wrong_region: 'Daerah atau variasinya salah',
  broken_video: 'Video rusak atau tidak bisa diputar',
  other: 'Lainnya',
};

/** Brief §12: the note is 500 characters at most. */
export const NOTE_MAX = 500;

/** Brief §17 `reportSign`: 5 reports per hour per account. */
export const USER_REPORTS_PER_HOUR = 5;

/**
 * Q11: guests share one limit per hour, so no IP address has to be stored. The brief gives no number; 20 is a choice
 * recorded in U47, small enough that a flood stops quickly and large enough for ordinary guest use.
 */
export const GUEST_REPORTS_PER_HOUR = 20;

/** The address fragment that opens the report form with "video rusak" chosen, used by the player's error panel. */
export const BROKEN_VIDEO_HASH = 'lapor-video-rusak';
