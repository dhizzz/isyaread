"""Contact sheets for audit step 7 (brief section 15): 5 examples per letter per dataset, to compare by eye
with the lesson video.

Run from ml/:  .venv/bin/python -m isyarat_ml.audit_sheets --system bisindo
Sheets go to ml/data/audit_sheets/<system>/<letter>.png, which git ignores. They are for a local look
only and are never committed or shown on the web (brief section 15, "Kredit dan etika data").
"""

import argparse
import sys
from collections import defaultdict
from collections.abc import Sequence

from PIL import Image, ImageDraw, ImageOps

from isyarat_ml.assets import ML_ROOT
from isyarat_ml.audit import LETTERS_IN_SCOPE, pick_sample, representatives
from isyarat_ml.datasets import IMAGE_SUFFIXES, Sample, System, datasets_for, iter_files

SHEETS_DIR = ML_ROOT / "data" / "audit_sheets"
EXAMPLES_PER_DATASET = 5
# Not the detection seed, so the eye check sees other images than the MediaPipe sample.
SEED = 7
THUMB = 280
LABEL_HEIGHT = 18


def thumbnail(path_label: str, image: Image.Image) -> Image.Image:
    image = ImageOps.exif_transpose(image).convert("RGB")
    image.thumbnail((THUMB, THUMB))
    tile = Image.new("RGB", (THUMB, THUMB + LABEL_HEIGHT), "white")
    tile.paste(image, ((THUMB - image.width) // 2, LABEL_HEIGHT))
    ImageDraw.Draw(tile).text((2, 2), path_label[:40], fill="black")
    return tile


def build_sheets(system: System) -> list[str]:
    datasets = datasets_for(system)
    picks: dict[str, dict[str, list[Sample]]] = {}
    for dataset in datasets:
        samples = (dataset.parse(rel) for rel in iter_files(dataset.root) if rel.suffix.lower() in IMAGE_SUFFIXES)
        by_letter: defaultdict[str, list[Sample]] = defaultdict(list)
        for sample in sorted(representatives(s for s in samples if s is not None).values(), key=lambda s: s.rel):
            by_letter[sample.label].append(sample)
        picks[dataset.key] = {
            letter: pick_sample(items, EXAMPLES_PER_DATASET, f"{SEED}/{dataset.key}/{letter}")
            for letter, items in by_letter.items()
        }

    out_dir = SHEETS_DIR / system
    out_dir.mkdir(parents=True, exist_ok=True)
    written = []
    for letter in LETTERS_IN_SCOPE[system]:
        sheet = Image.new("RGB", (EXAMPLES_PER_DATASET * THUMB, len(datasets) * (THUMB + LABEL_HEIGHT)), "white")
        for row, dataset in enumerate(datasets):
            for column, sample in enumerate(picks[dataset.key].get(letter, [])):
                with Image.open(dataset.root / sample.rel) as image:
                    tile = thumbnail(f"{dataset.key} {sample.rel.name}", image)
                sheet.paste(tile, (column * THUMB, row * (THUMB + LABEL_HEIGHT)))
        target = out_dir / f"{letter}.png"
        sheet.save(target)
        written.append(str(target))
    return written


def main(argv: Sequence[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Lembar contoh per huruf untuk dibandingkan dengan video pelajaran.")
    parser.add_argument("--system", choices=["sibi", "bisindo"], required=True)
    args = parser.parse_args(argv)
    missing = [d.root for d in datasets_for(args.system) if not d.root.is_dir()]
    if missing:
        print(f"Folder dataset tidak ada: {', '.join(map(str, missing))}", file=sys.stderr)
        return 1
    written = build_sheets(args.system)
    print(f"{len(written)} lembar di {SHEETS_DIR / args.system}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
