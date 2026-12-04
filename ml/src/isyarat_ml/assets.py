"""Pinned external model files, downloaded on demand and verified by SHA-256."""

import hashlib
import shutil
import sys
import urllib.request
from collections.abc import Callable
from contextlib import AbstractContextManager
from dataclasses import dataclass
from pathlib import Path
from typing import IO

# Valid for the editable install this repo uses: ml/src/isyarat_ml/assets.py -> ml/.
ML_ROOT = Path(__file__).resolve().parents[2]
# Under ml/data/, which git ignores: model files are downloaded, never committed.
MODELS_DIR = ML_ROOT / "data" / "models"
DOWNLOAD_TIMEOUT_S = 60

Opener = Callable[..., AbstractContextManager[IO[bytes]]]


@dataclass(frozen=True)
class Asset:
    name: str
    url: str
    sha256: str


# The versioned path from the brief never changes. On 2026-12-04 the "latest" link in the official
# docs (Hugging Face) served the same bytes, so both sources agree on this hash.
HAND_LANDMARKER = Asset(
    name="hand_landmarker.task",
    url="https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task",
    sha256="fbc2a30080c3c557093b5ddfc334698132eb341044ccee322ccf8bcf3607cde1",
)


class AssetError(Exception):
    pass


def ensure_asset(asset: Asset, directory: Path = MODELS_DIR, opener: Opener = urllib.request.urlopen) -> Path:
    """Return the verified local copy of an asset, downloading it first if it is missing."""
    target = directory / asset.name
    if target.exists():
        verify_sha256(target, asset.sha256)
        return target

    directory.mkdir(parents=True, exist_ok=True)
    # Download next to the target and rename only after the hash matches, so a broken or
    # interrupted download never sits where the pipeline expects a good file.
    partial = target.with_name(f"{target.name}.part")
    try:
        with opener(asset.url, timeout=DOWNLOAD_TIMEOUT_S) as response, partial.open("wb") as file:
            shutil.copyfileobj(response, file)
        verify_sha256(partial, asset.sha256)
    except BaseException:
        partial.unlink(missing_ok=True)
        raise
    partial.replace(target)
    return target


def verify_sha256(path: Path, expected: str) -> None:
    actual = sha256_of(path)
    if actual != expected:
        raise AssetError(
            f"SHA-256 {path.name} tidak cocok: dapat {actual}, seharusnya {expected}. "
            "Hapus berkasnya lalu jalankan ulang untuk mengunduh lagi."
        )


def sha256_of(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as file:
        for chunk in iter(lambda: file.read(1 << 20), b""):
            digest.update(chunk)
    return digest.hexdigest()


def main() -> int:
    try:
        path = ensure_asset(HAND_LANDMARKER)
    except (AssetError, OSError) as error:
        print(f"Gagal menyiapkan {HAND_LANDMARKER.name}: {error}", file=sys.stderr)
        return 1
    print(f"Siap: {path} (SHA-256 cocok)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
