"""Cut square head-and-shoulders avatars from the supplied portraits."""
from __future__ import annotations

from pathlib import Path

from PIL import Image

from .catalog import PORTRAIT_CROPS


def build_portraits(src_dir: Path, out_dir: Path, size: int = 240) -> list[str]:
    out_dir.mkdir(parents=True, exist_ok=True)
    made = []
    for pid, (left, top, side) in PORTRAIT_CROPS.items():
        im = Image.open(src_dir / f"{pid}.png").convert("RGB")
        side = min(side, im.width - left, im.height - top)
        im = im.crop((left, top, left + side, top + side)).resize((size, size), Image.LANCZOS)
        dest = out_dir / f"{pid}.jpg"
        im.save(dest, "JPEG", quality=88, optimize=True)
        made.append(dest.name)
    return made
