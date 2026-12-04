"""Dataset audit for the webcam gate (brief section 15): counts, duplicates, and MediaPipe detection.

Run from ml/:  .venv/bin/python -m isyarat_ml.audit --system bisindo
Writes ml/reports/audit/<system>.md with numbers only. Images are read one at a time and nothing
derived from their pixels except a 64-bit perceptual hash and the detection counts is kept.
"""

import argparse
import hashlib
import io
import random
import sys
import time
from collections import Counter, defaultdict
from collections.abc import Iterable, Sequence
from dataclasses import dataclass, field
from datetime import date
from pathlib import Path, PurePosixPath
from typing import TypeVar

import mediapipe as mp
import numpy as np
from PIL import ExifTags, Image, ImageOps

from isyarat_ml.assets import HAND_LANDMARKER, ML_ROOT
from isyarat_ml.datasets import IMAGE_SUFFIXES, Dataset, Sample, System, content_digest, datasets_for, iter_files
from isyarat_ml.landmarker import open_hand_landmarker

REPORTS_DIR = ML_ROOT / "reports" / "audit"

# Letters trained in version 1 (brief section 15); the others need movement.
LETTERS_IN_SCOPE: dict[System, str] = {
    "sibi": "ABCDEFGHIKLMNOPQRSTUVWXY",
    "bisindo": "ABCDEFGHIKLMNOPQSTUVWXYZ",
}
# Gate thresholds proposed in brief section 15.
MIN_ORIGINALS_PER_LETTER = 150
MIN_DETECTION_RATE = 0.8
DETECTION_SAMPLE_PER_LETTER = 50
SEED = 42
# dHash distance (out of 64 bits) at or below which two images look the same at 9x8 pixels. On 2026-12-04
# the same SIBI photo saved by two datasets (900 and 640 px) differed by at most 4 bits, and random pairs
# by a median of 28.5, so 6 sits just above re-encoding noise. Used twice:
# - a source within this distance of a source in an earlier dataset of the system is not counted again;
# - chained within one dataset, it groups scenes. A 9x8 hash mostly sees the background when the hand is
#   small in the frame, so a chain is a session or setting, not a single photo, and is never counted as
#   the number of original images.
NEAR_DUPLICATE_BITS = 6

# What Pillow raises for files it cannot read or decode.
IMAGE_ERRORS = (OSError, SyntaxError, ValueError, Image.DecompressionBombError)

T = TypeVar("T")


@dataclass
class DatasetScan:
    dataset: Dataset
    files: int = 0
    non_images: int = 0
    unrecognized: list[PurePosixPath] = field(default_factory=list)
    corrupt: list[str] = field(default_factory=list)
    # Files with an EXIF orientation other than 1, which a viewer would rotate.
    rotated: int = 0
    # Image files whose bytes repeat an earlier file.
    exact_duplicates: int = 0
    sizes: Counter[str] = field(default_factory=Counter)
    digest: str = ""
    samples: list[Sample] = field(default_factory=list)
    hashes: dict[PurePosixPath, int] = field(default_factory=dict)


@dataclass
class Detection:
    sampled: int = 0
    detected: int = 0
    hands: Counter[int] = field(default_factory=Counter)
    # Raw MediaPipe handedness per image, e.g. "Left", "Right", "Left+Right".
    handedness: Counter[str] = field(default_factory=Counter)
    misses: list[PurePosixPath] = field(default_factory=list)


def dhash(image: Image.Image) -> int:
    """64-bit difference hash: whether each pixel is brighter than its right neighbour, at 9x8 gray."""
    gray = np.asarray(image.convert("L").resize((9, 8), Image.Resampling.LANCZOS), dtype=np.int16)
    bits = (gray[:, 1:] > gray[:, :-1]).flatten()
    return int.from_bytes(np.packbits(bits).tobytes(), "big")


def repeats_earlier(hashes: Sequence[int], earlier: Sequence[int], max_bits: int = NEAR_DUPLICATE_BITS) -> list[bool]:
    """Per hash, whether some earlier hash lies within max_bits. Direct matches only, never chained."""
    if not earlier:
        return [False] * len(hashes)
    pool = np.array(earlier, dtype=np.uint64)
    return [bool(np.bitwise_count(pool ^ np.uint64(h)).min() <= max_bits) for h in hashes]


def cluster_near_duplicates(hashes: Sequence[int], max_bits: int = NEAR_DUPLICATE_BITS) -> list[int]:
    """Cluster id per hash. Clusters chain, so images that drift slowly within one scene stay together."""
    values = np.array(hashes, dtype=np.uint64)
    parent = list(range(len(values)))

    def find(i: int) -> int:
        while parent[i] != i:
            parent[i] = parent[parent[i]]
            i = parent[i]
        return i

    for i in range(len(values) - 1):
        close = np.nonzero(np.bitwise_count(values[i + 1 :] ^ values[i]) <= max_bits)[0] + i + 1
        for j in close.tolist():
            parent[find(j)] = find(i)
    return [find(i) for i in range(len(values))]


def representatives(samples: Iterable[Sample]) -> dict[tuple[str, str], Sample]:
    """One file per (letter, source): the original when there is one, otherwise the first path."""
    best: dict[tuple[str, str], Sample] = {}
    for sample in samples:
        key = (sample.label, sample.source)
        current = best.get(key)
        if current is None or (not sample.original, sample.rel) < (not current.original, current.rel):
            best[key] = sample
    return best


def pick_sample(items: Sequence[T], k: int, seed: str) -> list[T]:
    """Up to k items, the same ones on every run for the same seed and input order."""
    return random.Random(seed).sample(list(items), min(k, len(items)))


def scan_dataset(dataset: Dataset) -> DatasetScan:
    scan = DatasetScan(dataset)
    entries: list[tuple[PurePosixPath, str]] = []
    seen: set[str] = set()
    for rel in iter_files(dataset.root):
        data = (dataset.root / rel).read_bytes()
        sha256 = hashlib.sha256(data).hexdigest()
        entries.append((rel, sha256))
        scan.files += 1
        if rel.suffix.lower() not in IMAGE_SUFFIXES:
            scan.non_images += 1
            continue
        scan.exact_duplicates += sha256 in seen
        seen.add(sha256)
        sample = dataset.parse(rel)
        if sample is None:
            scan.unrecognized.append(rel)
            continue
        try:
            with Image.open(io.BytesIO(data)) as image:
                scan.sizes[f"{image.width}x{image.height}"] += 1
                scan.rotated += image.getexif().get(ExifTags.Base.Orientation, 1) != 1
                # A full decode, unlike Image.verify, also catches truncated pixel data.
                scan.hashes[rel] = dhash(ImageOps.exif_transpose(image))
        except IMAGE_ERRORS as error:
            scan.corrupt.append(f"{rel}: {error}")
            continue
        scan.samples.append(sample)
    scan.digest = content_digest(entries)
    return scan


def load_rgb(path: Path) -> np.ndarray:
    with Image.open(path) as image:
        return np.asarray(ImageOps.exif_transpose(image).convert("RGB"))


def detect_hands(
    landmarker: mp.tasks.vision.HandLandmarker, dataset: Dataset, samples: Sequence[Sample]
) -> Detection:
    detection = Detection()
    for sample in samples:
        pixels = np.ascontiguousarray(load_rgb(dataset.root / sample.rel))
        result = landmarker.detect(mp.Image(image_format=mp.ImageFormat.SRGB, data=pixels))
        hands = len(result.hand_landmarks)
        detection.sampled += 1
        detection.hands[hands] += 1
        if hands:
            detection.detected += 1
            detection.handedness["+".join(sorted(h[0].category_name for h in result.handedness))] += 1
        else:
            detection.misses.append(sample.rel)
    return detection


@dataclass
class LetterRow:
    letter: str
    in_scope: bool
    files: dict[str, int]
    sources: dict[str, int]
    scenes: dict[str, int]
    # Sources of a dataset that already appear in an earlier dataset of the system.
    repeated: dict[str, int]
    # Original images for the gate: sources over all datasets of the system, each repeat counted once.
    originals: int
    detections: dict[str, Detection]

    @property
    def detection_rate(self) -> float | None:
        sampled = sum(d.sampled for d in self.detections.values())
        return sum(d.detected for d in self.detections.values()) / sampled if sampled else None


def letter_rows(
    system: System, scans: Sequence[DatasetScan], detections: dict[tuple[str, str], Detection]
) -> list[LetterRow]:
    reps = {scan.dataset.key: representatives(scan.samples) for scan in scans}
    letters = sorted({sample.label for scan in scans for sample in scan.samples} | set(LETTERS_IN_SCOPE[system]))
    rows = []
    for letter in letters:
        files, sources, scenes, repeated = {}, {}, {}, {}
        earlier: list[int] = []
        for scan in scans:
            key = scan.dataset.key
            hashes = [scan.hashes[s.rel] for (label, _), s in reps[key].items() if label == letter]
            files[key] = sum(s.label == letter for s in scan.samples)
            sources[key] = len(hashes)
            scenes[key] = len(set(cluster_near_duplicates(hashes)))
            repeated[key] = sum(repeats_earlier(hashes, earlier))
            earlier.extend(hashes)
        rows.append(
            LetterRow(
                letter=letter,
                in_scope=letter in LETTERS_IN_SCOPE[system],
                files=files,
                sources=sources,
                scenes=scenes,
                repeated=repeated,
                originals=sum(sources.values()) - sum(repeated.values()),
                detections={scan.dataset.key: detections.get((scan.dataset.key, letter), Detection()) for scan in scans},
            )
        )
    return rows


def _percent(value: float | None) -> str:
    return "-" if value is None else f"{value:.0%}"


def _rate(detected: int, sampled: int) -> float | None:
    return detected / sampled if sampled else None


def render_report(system: System, scans: Sequence[DatasetScan], rows: Sequence[LetterRow], today: str) -> str:
    keys = [scan.dataset.key for scan in scans]
    scope = [row for row in rows if row.in_scope]
    lines = [
        f"# Audit dataset {system.upper()}",
        "",
        f"Dibuat oleh `python -m isyarat_ml.audit --system {system}` pada {today}. Angka di sini hasil hitungan "
        "skrip, bukan isian tangan. Keputusan audit ada di `ml/reports/data_audit.md`.",
        "",
        f"- Huruf dalam cakupan versi 1: {' '.join(LETTERS_IN_SCOPE[system])}",
        "- Sumber: foto atau frame unik menurut nama berkas. Salinan augmentasi, salinan Roboflow, dan tempelan "
        "latar dihitung sebagai sumbernya",
        f"- Terulang: sumber yang dHash-nya berjarak paling banyak {NEAR_DUPLICATE_BITS} dari 64 bit dari sumber "
        "di dataset sebelumnya dalam tabel ini",
        f"- Adegan: sumber yang dirangkai berantai dengan jarak dHash yang sama di dalam satu dataset. Kalau tangan "
        "kecil di gambar, hash ini didominasi latar, jadi adegan berarti sesi atau tempat, bukan foto",
        f"- Sampel MediaPipe: {DETECTION_SAMPLE_PER_LETTER} gambar per huruf per dataset dari wakil tiap sumber, "
        f"seed {SEED}, model `{HAND_LANDMARKER.name}` SHA-256 `{HAND_LANDMARKER.sha256[:12]}…`, num_hands 2. "
        "Label tangan adalah keluaran mentah MediaPipe",
        "",
        "## Berkas",
        "",
        "| Dataset | Berkas | Bukan gambar | Tak dikenali | Rusak | EXIF diputar | Duplikat persis | Ukuran terbanyak |",
        "| --- | --- | --- | --- | --- | --- | --- | --- |",
    ]
    for scan in scans:
        sizes = ", ".join(f"{size} ({n})" for size, n in scan.sizes.most_common(3))
        lines.append(
            f"| [{scan.dataset.key}]({scan.dataset.url}) | {scan.files} | {scan.non_images} | {len(scan.unrecognized)} "
            f"| {len(scan.corrupt)} | {scan.rotated} | {scan.exact_duplicates} | {sizes} |"
        )
    lines += ["", "Sidik isi (SHA-256 manifest semua berkas, U19):", ""]
    for scan in scans:
        recorded = scan.dataset.content_sha256
        status = "belum dicatat" if recorded is None else ("cocok dengan catatan" if recorded == scan.digest else "**BEDA dari catatan**")
        lines.append(f"- {scan.dataset.key}: `{scan.digest}`, {status}")
    for scan in scans:
        problems = [str(p) for p in scan.unrecognized[:5]] + scan.corrupt[:5]
        if problems:
            lines += ["", f"Contoh masalah di {scan.dataset.key}:", *(f"- `{p}`" for p in problems)]

    lines += ["", "## Kelompok dari nama berkas", ""]
    for scan in scans:
        groups = Counter(sample.group or "(tanpa tanda)" for sample in scan.samples)
        originals = sum(sample.original for sample in scan.samples)
        lines.append(
            f"- {scan.dataset.key}: {len(scan.samples)} gambar, {originals} bukan augmentasi atau salinan. Kelompok: "
            + ", ".join(f"{group} {n}" for group, n in sorted(groups.items()))
        )

    lines += [
        "",
        "## Per huruf",
        "",
        "Tiap sel dataset berisi berkas / sumber / terulang / adegan.",
        "",
        "| Huruf | Cakupan | " + " | ".join(keys) + " | Gambar asli | "
        + " | ".join(f"Deteksi {key}" for key in keys)
        + " | Deteksi gabungan | Tangan 0/1/2 | Label tangan |",
        "| --- | --- | " + " | ".join("---" for _ in keys) + " | --- | "
        + " | ".join("---" for _ in keys)
        + " | --- | --- | --- |",
    ]
    for row in rows:
        hands: Counter[int] = Counter()
        handedness: Counter[str] = Counter()
        for detection in row.detections.values():
            hands.update(detection.hands)
            handedness.update(detection.handedness)
        lines.append(
            f"| {row.letter} | {'ya' if row.in_scope else 'tidak'} | "
            + " | ".join(f"{row.files[k]} / {row.sources[k]} / {row.repeated[k]} / {row.scenes[k]}" for k in keys)
            + f" | {row.originals} | "
            + " | ".join(f"{row.detections[k].detected}/{row.detections[k].sampled}" for k in keys)
            + f" | {_percent(row.detection_rate)} | {hands[0]}/{hands[1]}/{hands[2]} | "
            + ", ".join(f"{label} {n}" for label, n in handedness.most_common())
            + " |"
        )

    available = [row.letter for row in scope if sum(row.files.values())]
    few = [f"{row.letter} ({row.originals})" for row in scope if row.originals < MIN_ORIGINALS_PER_LETTER]
    weak = [
        f"{row.letter} ({_percent(row.detection_rate)})"
        for row in scope
        if row.detection_rate is None or row.detection_rate < MIN_DETECTION_RATE
    ]
    lowest_per_dataset = []
    for key in keys:
        rates = [(_rate(r.detections[key].detected, r.detections[key].sampled), r.letter) for r in scope]
        measured = [(rate, letter) for rate, letter in rates if rate is not None]
        if measured:
            rate, letter = min(measured)
            below = sum(rate_ < MIN_DETECTION_RATE for rate_, _ in measured)
            lowest_per_dataset.append(f"{key} terendah {_percent(rate)} ({letter}), {below} huruf di bawah ambang")
    lines += [
        "",
        "## Syarat gerbang yang bisa dihitung",
        "",
        "| Syarat | Ambang | Hasil | Status |",
        "| --- | --- | --- | --- |",
        f"| Huruf statis tersedia | {len(scope)} dari {len(scope)} | {len(available)} dari {len(scope)} "
        f"| {'lolos' if len(available) == len(scope) else 'gagal'} |",
        f"| Gambar asli per huruf | minimal {MIN_ORIGINALS_PER_LETTER} "
        f"| terkecil {min(row.originals for row in scope)}"
        + (f"; kurang: {', '.join(few)}" if few else "")
        + f" | {'gagal' if few else 'lolos'} |",
        f"| Deteksi MediaPipe per huruf, gabungan | minimal {MIN_DETECTION_RATE:.0%} "
        f"| terendah {_percent(min((r.detection_rate or 0.0) for r in scope))}"
        + (f"; kurang: {', '.join(weak)}" if weak else "")
        + f" | {'gagal' if weak else 'lolos'} |",
        f"| Deteksi MediaPipe per dataset | sebagai rincian | {'; '.join(lowest_per_dataset)} | - |",
        "| Keragaman peraga | 5 peraga atau 2 dataset independen | perlu dicek manual | - |",
        "| Cocok dengan video pelajaran | 22 dari 24 | perlu dicek manual | - |",
        "",
        "Gambar asli dari frame video atau foto beruntun saling berkorelasi, jadi keragamannya dinilai dari kolom "
        "adegan dan pemeriksaan manual, bukan dari jumlahnya.",
        "",
        "## Contoh gambar tanpa tangan terdeteksi",
        "",
    ]
    for row in scope:
        for key, detection in row.detections.items():
            if detection.misses:
                examples = ", ".join(f"`{p.name}`" for p in detection.misses[:3])
                lines.append(f"- {row.letter}, {key}: {len(detection.misses)} gagal, misalnya {examples}")
    return "\n".join(lines) + "\n"


def audit(system: System) -> tuple[str, bool]:
    """Report text and whether every recorded content checksum still matches."""
    scans = []
    for dataset in datasets_for(system):
        if not dataset.root.is_dir():
            raise FileNotFoundError(f"Folder {dataset.root} tidak ada. Unduh {dataset.url} dan taruh isinya di sana.")
        started = time.monotonic()
        scans.append(scan_dataset(dataset))
        print(f"{dataset.key}: {scans[-1].files} berkas dipindai, {time.monotonic() - started:.0f} dtk", file=sys.stderr)

    detections: dict[tuple[str, str], Detection] = {}
    started = time.monotonic()
    with open_hand_landmarker() as landmarker:
        for scan in scans:
            by_letter: defaultdict[str, list[Sample]] = defaultdict(list)
            for sample in sorted(representatives(scan.samples).values(), key=lambda s: s.rel):
                by_letter[sample.label].append(sample)
            for letter, samples in sorted(by_letter.items()):
                chosen = pick_sample(samples, DETECTION_SAMPLE_PER_LETTER, f"{SEED}/{scan.dataset.key}/{letter}")
                detections[(scan.dataset.key, letter)] = detect_hands(landmarker, scan.dataset, chosen)
    print(f"MediaPipe: {sum(d.sampled for d in detections.values())} gambar, {time.monotonic() - started:.0f} dtk", file=sys.stderr)

    rows = letter_rows(system, scans, detections)
    checksums_ok = all(s.dataset.content_sha256 in (None, s.digest) for s in scans)
    return render_report(system, scans, rows, date.today().isoformat()), checksums_ok


def main(argv: Sequence[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Audit dataset huruf isyarat (brief bagian 15).")
    parser.add_argument("--system", choices=["sibi", "bisindo"], required=True)
    args = parser.parse_args(argv)
    try:
        report, checksums_ok = audit(args.system)
    except FileNotFoundError as error:
        print(error, file=sys.stderr)
        return 1
    REPORTS_DIR.mkdir(parents=True, exist_ok=True)
    target = REPORTS_DIR / f"{args.system}.md"
    target.write_text(report, encoding="utf-8")
    print(f"Laporan: {target}")
    if not checksums_ok:
        print("Sidik isi dataset berbeda dari yang dicatat. Lihat kolom sidik isi di laporan.", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
