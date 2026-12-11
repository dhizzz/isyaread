import mediapipe as mp
import numpy as np
import pytest

from isyarat_ml.assets import HAND_LANDMARKER, MODELS_DIR
from isyarat_ml.landmarker import open_hand_landmarker

# Needs the real model file; skipped (with this reason shown by -ra) rather than downloading in a test.
pytestmark = pytest.mark.skipif(
    not (MODELS_DIR / HAND_LANDMARKER.name).exists(),
    reason="model belum diunduh: jalankan python -m isyarat_ml.assets",
)


def test_loads_the_model_and_finds_no_hand_in_a_blank_image() -> None:
    blank = np.zeros((480, 640, 3), dtype=np.uint8)
    with open_hand_landmarker() as landmarker:
        result = landmarker.detect(mp.Image(image_format=mp.ImageFormat.SRGB, data=blank))
    assert result.hand_landmarks == []
    assert result.handedness == []
