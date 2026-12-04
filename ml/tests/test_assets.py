import hashlib
import io
from pathlib import Path

import pytest

from isyarat_ml.assets import Asset, AssetError, ensure_asset

PAYLOAD = b"fake model bytes"
ASSET = Asset(name="model.task", url="https://example.com/model.task", sha256=hashlib.sha256(PAYLOAD).hexdigest())


class FakeOpener:
    """Stands in for urlopen so these tests never touch the network."""

    def __init__(self, payload: bytes) -> None:
        self.payload = payload
        self.urls: list[str] = []

    def __call__(self, url: str, timeout: float) -> io.BytesIO:
        self.urls.append(url)
        return io.BytesIO(self.payload)


def test_downloads_and_verifies_a_missing_asset(tmp_path: Path) -> None:
    opener = FakeOpener(PAYLOAD)
    path = ensure_asset(ASSET, tmp_path, opener)
    assert path.read_bytes() == PAYLOAD
    assert opener.urls == [ASSET.url]


def test_reuses_a_verified_file_without_downloading(tmp_path: Path) -> None:
    (tmp_path / ASSET.name).write_bytes(PAYLOAD)
    opener = FakeOpener(b"unused")
    assert ensure_asset(ASSET, tmp_path, opener).read_bytes() == PAYLOAD
    assert opener.urls == []


def test_rejects_a_download_with_the_wrong_hash_and_leaves_nothing_behind(tmp_path: Path) -> None:
    with pytest.raises(AssetError, match="tidak cocok"):
        ensure_asset(ASSET, tmp_path, FakeOpener(b"tampered"))
    assert list(tmp_path.iterdir()) == []


def test_rejects_a_local_file_that_changed(tmp_path: Path) -> None:
    (tmp_path / ASSET.name).write_bytes(b"edited")
    opener = FakeOpener(PAYLOAD)
    with pytest.raises(AssetError, match="tidak cocok"):
        ensure_asset(ASSET, tmp_path, opener)
    assert opener.urls == []
