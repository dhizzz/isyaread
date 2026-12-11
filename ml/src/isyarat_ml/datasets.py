"""Public datasets downloaded for the webcam audit (brief section 15) and how to read their file names.

Each dataset sits unchanged under ml/data/raw/<key>/, which git ignores. Only names and checksums are
recorded in the repo; the images never are.
"""

import hashlib
import re
from collections.abc import Callable, Iterable, Iterator
from dataclasses import dataclass
from pathlib import Path, PurePosixPath
from typing import Literal

from isyarat_ml.assets import ML_ROOT

RAW_DIR = ML_ROOT / "data" / "raw"
IMAGE_SUFFIXES = frozenset({".jpg", ".jpeg", ".png"})
# Added by macOS Finder, not part of any dataset, so left out of file counts and checksums.
IGNORED_NAMES = frozenset({".DS_Store"})

System = Literal["sibi", "bisindo"]


@dataclass(frozen=True)
class Sample:
    """One image file, the photo it derives from, and the grouping its path reveals."""

    rel: PurePosixPath
    label: str
    # Copies of one photo (Roboflow augmentations, background composites) share a source, so
    # counting sources instead of files keeps augmented copies from passing as new photos.
    source: str
    # True when the file is the photo as taken: not augmented, not composited, not re-exported.
    original: bool
    # Session or background hint from the path, "" when the path has none.
    group: str


# Called for image files only; None means the path does not fit the dataset's layout.
Parser = Callable[[PurePosixPath], Sample | None]


@dataclass(frozen=True)
class Dataset:
    # "<Mendeley id>-v<version>", also the folder name under data/raw/.
    key: str
    system: System
    title: str
    url: str
    parse: Parser
    # SHA-256 of the manifest built by content_digest, recorded after the first audit so a later run
    # notices files that changed, went missing, or came from another version.
    content_sha256: str | None = None

    @property
    def root(self) -> Path:
        return RAW_DIR / self.key


_ROBOFLOW_SUFFIX = re.compile(r"_(?:jpe?g|png)\.rf\.[0-9A-Za-z]+$")


def roboflow_stem(stem: str) -> str:
    """Strip the suffix Roboflow adds to every exported copy: 'A_0_jpg.rf.<hash>' -> 'A_0'."""
    return _ROBOFLOW_SUFFIX.sub("", stem)


_LETTER = re.compile(r"[A-Z]")
_SIBI_MONO = re.compile(r"(?P<letter>[A-Z])_\d+")
_SIBI_LABELED = re.compile(r"(?:(?P<bg>bg_\d+)__)?(?P<source>(?P<letter>[A-Z])_\d+)")
_BISINDO_UM = re.compile(r"(?P<letter>[A-Z])_\d+(?:_(?P<tag>[0-9A-Za-z]+))?")
_SIBI_LABELED_ORIGINALS = "sibi_alphabet_mono_bg_no_augmentation"


def parse_sibi_mono(rel: PurePosixPath) -> Sample | None:
    """xdn2gj38xf: .../Mono_Background/<L>/<L>_<n>.jpg, one file per photo."""
    match = _SIBI_MONO.fullmatch(rel.stem)
    if match is None or match["letter"] != rel.parent.name:
        return None
    return Sample(rel, match["letter"], rel.stem, original=True, group="")


def parse_sibi_labeled(rel: PurePosixPath) -> Sample | None:
    """yhsgmynccf: <category>/images/<split>/[<L>/]<name>, where the name carries letter and photo.

    Four categories hold the same photos: as taken, augmented, pasted onto backgrounds
    ('bg_NN__<L>_<n>'), and both. Only the first category counts as original.
    """
    category = next((part for part in rel.parts if part.startswith("sibi_alphabet_")), None)
    match = _SIBI_LABELED.fullmatch(roboflow_stem(rel.stem))
    if category is None or match is None:
        return None
    letter = match["letter"]
    if _LETTER.fullmatch(rel.parent.name) and rel.parent.name != letter:
        return None
    return Sample(rel, letter, match["source"], category == _SIBI_LABELED_ORIGINALS, match["bg"] or "")


def parse_bisindo_um(rel: PurePosixPath) -> Sample | None:
    """4xnkvr88tk: .../<L>/<L>_<nnnn>[_<tag>].jpg. The tag (AR, 2, 3, or none) marks a capture batch."""
    match = _BISINDO_UM.fullmatch(rel.stem)
    if match is None or match["letter"] != rel.parent.name:
        return None
    return Sample(rel, match["letter"], rel.stem, original=True, group=match["tag"] or "")


def parse_bisindo_corpus(rel: PurePosixPath) -> Sample | None:
    """235c78xbmk: .../(Train|Test)/<L>/<frame name>.jpg, frames cut from video.

    The letter comes only from the folder. A frame can appear as itself and as Roboflow copies.
    """
    if not _LETTER.fullmatch(rel.parent.name) or rel.parent.parent.name not in ("Train", "Test"):
        return None
    source = roboflow_stem(rel.stem)
    return Sample(rel, rel.parent.name, source, original=source == rel.stem, group="")


DATASETS: tuple[Dataset, ...] = (
    Dataset(
        key="xdn2gj38xf-v1",
        system="sibi",
        title="SIBI Indonesian Sign Language Alphabet Image Dataset for Hand Gesture Recognition",
        url="https://data.mendeley.com/datasets/xdn2gj38xf/1",
        parse=parse_sibi_mono,
        content_sha256="6f2514822ffa7dcf81abf3cc29f015bd142f882ec1b92095db0c599ea90c517d",
    ),
    Dataset(
        key="yhsgmynccf-v1",
        system="sibi",
        title="Labeled Official Indonesian Sign Language (SIBI) Alphabet",
        url="https://data.mendeley.com/datasets/yhsgmynccf/1",
        parse=parse_sibi_labeled,
        content_sha256="05522f2d2a6984646be0c5d0c11078d7f8f7d22ef9c704dc085e5548cd6ab91e",
    ),
    Dataset(
        key="4xnkvr88tk-v1",
        system="bisindo",
        title="BISINDO DATASET",
        url="https://data.mendeley.com/datasets/4xnkvr88tk/1",
        parse=parse_bisindo_um,
        content_sha256="d75c6714c83bebd3b1ac6d05d650daaa6c129ce227be1bc2779af65c600973d0",
    ),
    Dataset(
        key="235c78xbmk-v2",
        system="bisindo",
        title="A Multimodal BISINDO Corpus: Annotated Images and Videos for Indonesian Sign Language Hand "
        "Gesture Recognition",
        url="https://data.mendeley.com/datasets/235c78xbmk/2",
        parse=parse_bisindo_corpus,
        content_sha256="aaad21cf8518431546eb502cb7b37b3eb924f607337aca52089a0d3c441f4533",
    ),
)


def datasets_for(system: System) -> list[Dataset]:
    return [dataset for dataset in DATASETS if dataset.system == system]


def iter_files(root: Path) -> Iterator[PurePosixPath]:
    """Every dataset file under root, relative and sorted, so runs visit files in the same order."""
    paths = (path for path in root.rglob("*") if path.is_file() and path.name not in IGNORED_NAMES)
    yield from sorted(PurePosixPath(path.relative_to(root).as_posix()) for path in paths)


def content_digest(entries: Iterable[tuple[PurePosixPath, str]]) -> str:
    """SHA-256 of a `shasum -a 256` style manifest, one '<sha256>  <path>' line per file, sorted by path."""
    manifest = "".join(f"{sha256}  {rel}\n" for rel, sha256 in sorted(entries))
    return hashlib.sha256(manifest.encode()).hexdigest()
