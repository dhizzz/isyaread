"""Check which label MediaPipe gives a raised hand, the Python half of the test in /lab/kamera.

Reads the webcam on this computer. Frames stay in memory and are never saved (CLAUDE.md rule 1).

    .venv/bin/python -m isyarat_ml.handedness --hand right
"""

import argparse
import sys
from collections import Counter

import cv2
import mediapipe as mp

from isyarat_ml.landmarker import open_hand_landmarker

# Mirror HANDEDNESS_TEST_FRAMES and HANDEDNESS_TEST_AGREEMENT from the web practice config.
TEST_FRAMES = 60
AGREEMENT = 0.9
# About 20 seconds of camera at 30 fps, so the test ends by itself when no hand is found.
MAX_FRAMES = 600


def verdict(labels: Counter[str], hand: str) -> str:
    """Compare the labels of one raised hand ("Left" or "Right") with the truth."""
    total = labels.total()
    if total < TEST_FRAMES:
        return "unfinished"
    share = labels[hand] / total
    if share >= AGREEMENT:
        return "correct"
    return "reversed" if share <= 1 - AGREEMENT else "unclear"


def count_labels(camera_index: int) -> Counter[str]:
    labels: Counter[str] = Counter()
    camera = cv2.VideoCapture(camera_index)
    try:
        if not camera.isOpened():
            raise RuntimeError(f"kamera {camera_index} tidak bisa dibuka; cek izin kamera untuk terminal")
        with open_hand_landmarker() as landmarker:
            for _ in range(MAX_FRAMES):
                ok, frame = camera.read()
                if not ok:
                    raise RuntimeError("kamera berhenti mengirim gambar")
                image = mp.Image(image_format=mp.ImageFormat.SRGB, data=cv2.cvtColor(frame, cv2.COLOR_BGR2RGB))
                handedness = landmarker.detect(image).handedness
                # Two hands do not say which label belongs to the raised one.
                if len(handedness) == 1:
                    labels[handedness[0][0].category_name] += 1
                if labels.total() >= TEST_FRAMES:
                    break
    finally:
        camera.release()
    return labels


MESSAGES = {
    "correct": "Label MediaPipe sesuai dengan tangan yang diangkat.",
    "reversed": "Label MediaPipe terbalik.",
    "unclear": "Hasilnya campur. Ulangi dengan satu tangan terbuka di tempat terang.",
    "unfinished": "Tangan terlalu jarang terbaca. Ulangi dengan satu tangan terbuka di tempat terang.",
}


def main() -> int:
    parser = argparse.ArgumentParser(description="Cek label tangan kiri dan kanan MediaPipe lewat webcam.")
    parser.add_argument("--hand", choices=["left", "right"], required=True, help="tangan yang diangkat")
    parser.add_argument("--camera", type=int, default=0, help="nomor kamera (bawaan 0)")
    args = parser.parse_args()

    print("Kamera menyala. Angkat satu tangan dan tahan. Gambar tidak disimpan.")
    try:
        labels = count_labels(args.camera)
    except RuntimeError as error:
        print(f"Gagal: {error}", file=sys.stderr)
        return 2
    result = verdict(labels, args.hand.capitalize())
    print(f"{labels.total()} frame: Right {labels['Right']}, Left {labels['Left']}")
    print(MESSAGES[result])
    return 0 if result in ("correct", "reversed") else 1


if __name__ == "__main__":
    raise SystemExit(main())
