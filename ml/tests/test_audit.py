from pathlib import PurePosixPath as P

import numpy as np
from PIL import Image

from isyarat_ml.audit import (
    NEAR_DUPLICATE_BITS,
    cluster_near_duplicates,
    dhash,
    pick_sample,
    repeats_earlier,
    representatives,
)
from isyarat_ml.datasets import Sample


def gradient(width: int, height: int, flip: bool = False) -> Image.Image:
    row = np.linspace(0, 255, width, dtype=np.uint8)
    pixels = np.tile(row[::-1] if flip else row, (height, 1))
    return Image.fromarray(pixels)


def test_dhash_survives_resizing_but_not_a_mirror_image() -> None:
    original = dhash(gradient(640, 480))
    resized = dhash(gradient(640, 480).resize((900, 900)))
    mirrored = dhash(gradient(640, 480, flip=True))
    assert (original ^ resized).bit_count() <= NEAR_DUPLICATE_BITS
    assert (original ^ mirrored).bit_count() > NEAR_DUPLICATE_BITS


def test_clusters_chain_through_close_neighbours_only() -> None:
    a = 0
    b = 0b111  # 3 bits from a
    c = 0b111111  # 3 bits from b, 6 from a
    far = (1 << 64) - 1
    ids = cluster_near_duplicates([a, b, c, far], max_bits=3)
    assert ids[0] == ids[1] == ids[2]
    assert ids[3] != ids[0]


def test_clusters_of_an_empty_list_are_empty() -> None:
    assert cluster_near_duplicates([]) == []


def test_repeats_match_earlier_hashes_directly_without_chaining() -> None:
    earlier = [0, (1 << 64) - 1]
    hashes = [0b11, 0b111111, (1 << 64) - 2]
    assert repeats_earlier(hashes, earlier, max_bits=3) == [True, False, True]
    assert repeats_earlier(hashes, [], max_bits=3) == [False, False, False]


def sample(rel: str, source: str, original: bool) -> Sample:
    return Sample(P(rel), "A", source, original, "")


def test_representative_prefers_the_original_over_earlier_copies() -> None:
    copy = sample("a/A_0_jpg.rf.1.jpg", "A_0", original=False)
    photo = sample("z/A_0.jpg", "A_0", original=True)
    other = sample("b/A_1_jpg.rf.2.jpg", "A_1", original=False)
    reps = representatives([copy, photo, other])
    assert reps[("A", "A_0")] == photo
    assert reps[("A", "A_1")] == other


def test_pick_sample_is_repeatable_and_capped() -> None:
    items = list(range(100))
    assert pick_sample(items, 50, "42/x/A") == pick_sample(items, 50, "42/x/A")
    assert pick_sample(items, 50, "42/x/A") != pick_sample(items, 50, "42/x/B")
    assert sorted(pick_sample(items[:7], 50, "s")) == items[:7]
