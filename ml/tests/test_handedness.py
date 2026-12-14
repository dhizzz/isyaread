from collections import Counter

import pytest

from isyarat_ml.handedness import TEST_FRAMES, verdict


@pytest.mark.parametrize(
    ("labels", "expected"),
    [
        ({"Right": TEST_FRAMES}, "correct"),
        ({"Left": TEST_FRAMES}, "reversed"),
        ({"Right": TEST_FRAMES // 2, "Left": TEST_FRAMES // 2}, "unclear"),
        ({"Right": TEST_FRAMES - 1}, "unfinished"),
    ],
)
def test_verdict_for_a_raised_right_hand(labels: dict[str, int], expected: str) -> None:
    assert verdict(Counter(labels), "Right") == expected
