"""MediaPipe Hand Landmarker for still images, configured like the web app."""

from collections.abc import Iterator
from contextlib import contextmanager
from pathlib import Path

import mediapipe as mp

from isyarat_ml.assets import HAND_LANDMARKER, ensure_asset

# Mirror NUM_HANDS and MIN_DETECTION/MIN_PRESENCE/MIN_TRACKING from the web practice config (brief
# section 8), so training landmarks come from the same settings as the browser. MediaPipe defaults
# num_hands to 1, which would drop the second hand of two-handed BISINDO letters.
NUM_HANDS = 2
MIN_DETECTION = 0.5
MIN_PRESENCE = 0.5
# Only used by MediaPipe in video and live-stream modes; kept to mirror the web config.
MIN_TRACKING = 0.5


@contextmanager
def open_hand_landmarker(model_path: Path | None = None) -> Iterator[mp.tasks.vision.HandLandmarker]:
    options = mp.tasks.vision.HandLandmarkerOptions(
        base_options=mp.tasks.BaseOptions(model_asset_path=str(model_path or ensure_asset(HAND_LANDMARKER))),
        running_mode=mp.tasks.vision.RunningMode.IMAGE,
        num_hands=NUM_HANDS,
        min_hand_detection_confidence=MIN_DETECTION,
        min_hand_presence_confidence=MIN_PRESENCE,
        min_tracking_confidence=MIN_TRACKING,
    )
    with mp.tasks.vision.HandLandmarker.create_from_options(options) as landmarker:
        yield landmarker
