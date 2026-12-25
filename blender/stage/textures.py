"""Baked light as image files: a brightness range for each texture and the root of the light, so
that dark rooms keep their gradations in 8 bits. The shader of the site turns it back."""

from pathlib import Path

import bpy
import numpy as np

DARKEST_RANGE = 0.35
BRIGHTEST_RANGE = 14


def light_range(light: np.ndarray) -> float:
    """The light that becomes white: a little above all but the brightest thousandth."""
    brightness = light.max(axis=2)
    lit = brightness[brightness > 1e-4]
    white = np.percentile(lit, 99.9) * 1.15 if lit.size else 1
    return float(np.clip(white, DARKEST_RANGE, BRIGHTEST_RANGE))


def write_light(light: np.ndarray, white: float, path: Path) -> None:
    save_png(np.sqrt(np.clip(light, 0, white) / white), path)


def save_png(colors: np.ndarray, path: Path) -> None:
    """Saves values from 0 to 1 as they are, in rows from the bottom up with 3 channels."""
    size = len(colors)
    opaque = np.ones((size, size, 4), np.float32)
    opaque[..., :3] = colors
    image = bpy.data.images.new(path.stem, size, size)
    image.colorspace_settings.name = "Non-Color"
    image.pixels.foreach_set(opaque.ravel())
    image.filepath_raw = str(path)
    image.file_format = "PNG"
    image.save()
    bpy.data.images.remove(image)
