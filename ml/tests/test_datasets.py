import hashlib
from pathlib import PurePosixPath as P

from isyarat_ml.datasets import (
    content_digest,
    parse_bisindo_corpus,
    parse_bisindo_um,
    parse_sibi_labeled,
    parse_sibi_mono,
    roboflow_stem,
)

# Paths below copy the real layouts found in the downloads on 2026-12-04.
SIBI_MONO = "SIBI Indonesian Sign Language Alphabet Image Datas/SIBI/Mono_Background"
SIBI_LABELED = "Labeled Official Indonesian Sign Language (SIBI) Alphabet"
BISINDO_UM = "BISINDO DATASET/Mendeley BISINDO"
CORPUS = "A Multimodal BISINDO Corpus Annotated Images and V"


def test_roboflow_stem_strips_only_the_export_suffix() -> None:
    assert roboflow_stem("A_0_jpg.rf.0a1b2c3d4e5f") == "A_0"
    assert roboflow_stem("bg_01__A_0_png.rf.ABCdef123") == "bg_01__A_0"
    assert roboflow_stem("frame_34079") == "frame_34079"


def test_sibi_mono_reads_letter_and_photo() -> None:
    sample = parse_sibi_mono(P(f"{SIBI_MONO}/X/X_36.jpg"))
    assert sample is not None
    assert (sample.label, sample.source, sample.original, sample.group) == ("X", "X_36", True, "")


def test_sibi_mono_rejects_a_letter_that_disagrees_with_its_folder() -> None:
    assert parse_sibi_mono(P(f"{SIBI_MONO}/X/Y_36.jpg")) is None


def test_sibi_labeled_links_every_copy_to_its_photo() -> None:
    plain = parse_sibi_labeled(P(f"{SIBI_LABELED}/sibi_alphabet_mono_bg_no_augmentation/images/train/A_0_jpg.rf.aa.jpg"))
    augmented = parse_sibi_labeled(
        P(f"{SIBI_LABELED}/sibi_alphabet_mono_bg_with_augmentation/images/val/A_0_jpg.rf.bb.jpg")
    )
    composite = parse_sibi_labeled(
        P(f"{SIBI_LABELED}/sibi_alphabet_multi_bg_with_augmentation/images/train/A/bg_03__A_0_png.rf.cc.jpg")
    )
    assert plain is not None and augmented is not None and composite is not None
    assert {plain.source, augmented.source, composite.source} == {"A_0"}
    assert [plain.original, augmented.original, composite.original] == [True, False, False]
    assert composite.group == "bg_03"


def test_sibi_labeled_rejects_a_file_in_another_letters_folder() -> None:
    rel = P(f"{SIBI_LABELED}/sibi_alphabet_multi_bg_with_augmentation/images/train/B/bg_03__A_0_png.rf.cc.jpg")
    assert parse_sibi_labeled(rel) is None


def test_bisindo_um_keeps_the_batch_tag() -> None:
    tagged = parse_bisindo_um(P(f"{BISINDO_UM}/R/R_0012_AR.jpg"))
    untagged = parse_bisindo_um(P(f"{BISINDO_UM}/A/A_0001.jpg"))
    assert tagged is not None and untagged is not None
    assert (tagged.label, tagged.source, tagged.group) == ("R", "R_0012_AR", "AR")
    assert untagged.group == ""


def test_bisindo_corpus_groups_a_frame_with_its_roboflow_copies() -> None:
    frame = parse_bisindo_corpus(P(f"{CORPUS}/Train/V/frame_34079.jpg"))
    copy = parse_bisindo_corpus(P(f"{CORPUS}/Test/V/frame_34079_jpg.rf.a0295b67.jpg"))
    assert frame is not None and copy is not None
    assert frame.source == copy.source == "frame_34079"
    assert (frame.original, copy.original) == (True, False)


def test_bisindo_corpus_ignores_files_outside_letter_folders() -> None:
    assert parse_bisindo_corpus(P(f"{CORPUS}/Video/A.jpg")) is None


def test_content_digest_hashes_a_sorted_shasum_manifest() -> None:
    entries = [(P("b.jpg"), "22"), (P("a.jpg"), "11")]
    expected = hashlib.sha256(b"11  a.jpg\n22  b.jpg\n").hexdigest()
    assert content_digest(entries) == expected
    assert content_digest(reversed(entries)) == expected
