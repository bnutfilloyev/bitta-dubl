"""Light that changes on the site: the four monitors, the flames and the embers.

Every source is baked alone, with its real shadows, into one colour channel of two more textures.
The site gives each channel its colour and strength of the moment and adds it to the night.
"""

from collections.abc import Sequence
from pathlib import Path

import bpy
import numpy as np
from bpy.types import NodeSocket, Object
from mathutils import Vector

from stage.bake import bake_light
from stage.export import BakedPart
from stage.lights import area_light, point_light
from stage.surface import Color, Surface
from stage.textures import light_range, save_png
from studio.crt import Monitor, Screen
from studio.materials import desk_varnish

SAMPLES = 56

# Brightest light that a texture has to hold. A small hot spot, such as the window sill, burns out
# instead of taking the gradations from the whole wall.
CEILINGS = {"bake_env": 1.5, "bake_props": 1.5, "bake_hero": 2.4}
LAYER_SIZES = {"bake_env": 1024, "bake_props": 1024, "bake_hero": 1024, "bake_stage": 512}

# how the colour of a source counts for its brightness: pictures on the monitors, then fire
PICTURE_WEIGHTS = (0.30, 0.59, 0.11)
FIRE_WEIGHTS = (0.68, 0.28, 0.04)
# after three calm monitors come the burning one, its flames and the embers
FIRST_BURNING_SOURCE = 3

# (offset from the glass of the large monitor, power)
FLAMES = (((0, 0, 0.22), 5), ((0.10, 0, 0.52), 6), ((0.24, 0, 0.84), 4))
# lamps along the way on which the embers leave the room
EMBER_RIVER = (
    (1.30, 5.75, 1.55),
    (2.35, 5.15, 1.98),
    (3.70, 4.70, 1.62),
    (5.40, 4.35, 1.88),
    (7.40, 4.05, 1.60),
)

WHITE: Color = (1, 1, 1)


class LiveLight:
    """Bakes the live sources after the light of the night and keeps the ranges of the layers.

    Create it after all objects of the set, because it remembers which materials glow.
    """

    def __init__(
        self, monitors: Sequence[Monitor], pages: Sequence[Object], night_lamps: Sequence[Object]
    ) -> None:
        self.ranges: dict[str, list[float]] = {}
        self._glasses = [monitor.glass for monitor in monitors]
        self._pages = pages
        self._night_lamps = night_lamps
        self._sources = [
            *([_screen_light(monitor.screen)] for monitor in monitors),
            _flames(monitors[-1].screen),
            [point_light(place, 4, WHITE, radius=0.12) for place in EMBER_RIVER],
        ]
        self._glowing = _emission_strengths()
        self._show(None)

    def save(self, part: BakedPart) -> float:
        """Writes the textures of a part and returns the range of its night light."""
        white = min(CEILINGS.get(part.name, np.inf), light_range(part.light))
        _write_dithered(part.light / white, part.path)
        if part.name in LAYER_SIZES:
            self._save_layers(part)
        return white

    def _save_layers(self, part: BakedPart) -> None:
        layers, ranges = [], []
        for source in range(len(self._sources)):
            self._show(source)
            weights = PICTURE_WEIGHTS if source < FIRST_BURNING_SOURCE else FIRE_WEIGHTS
            light = bake_light(part.object, LAYER_SIZES[part.name], SAMPLES)
            brightness = light @ np.array(weights, np.float32)
            white = _layer_range(brightness)
            layers.append(brightness / white)
            ranges.append(round(white, 6))
        self._show(None)
        self.ranges[part.name] = ranges
        for suffix, first in (("a", 0), ("b", FIRST_BURNING_SOURCE)):
            channels = np.stack(layers[first : first + 3], axis=2)
            _write_dithered(channels, part.path.with_name(f"{part.path.stem}_{suffix}.png"))

    def _show(self, source: int | None) -> None:
        """Lights the room by one live source alone, or by the night without any (None)."""
        is_night = source is None
        for lamp in self._night_lamps:
            lamp.hide_render = not is_night
        for i, lamps in enumerate(self._sources):
            for lamp in lamps:
                lamp.hide_render = i != source
        for socket, strength in self._glowing:
            socket.default_value = strength if is_night else 0
        world = bpy.context.scene.world.node_tree.nodes["Background"]
        world.inputs["Strength"].default_value = 1 if is_night else 0
        # the light of a monitor starts behind its glass
        for glass in self._glasses:
            glass.hide_render = not is_night
        for page in self._pages:
            page.visible_shadow = not is_night
        # the site itself mirrors the pictures in the varnish
        Surface(desk_varnish()).set(specular=0.5 if is_night else 0)


def _screen_light(screen: Screen) -> Object:
    center, facing = Vector(screen.center), Vector(screen.facing)
    size = (screen.width * 0.98, screen.height * 0.98)
    return area_light(center + facing * 0.012, center + facing, 10, size)


def _flames(screen: Screen) -> list[Object]:
    base = Vector(screen.center) + Vector(screen.facing) * 0.24
    return [
        point_light(base + Vector(offset), power, WHITE, radius=0.15) for offset, power in FLAMES
    ]


def _emission_strengths() -> list[tuple[NodeSocket, float]]:
    """The strength of everything in the set that glows by itself."""
    sockets = [
        node.inputs["Emission Strength"]
        for material in bpy.data.materials
        for node in material.node_tree.nodes
        if node.type == "BSDF_PRINCIPLED"
    ]
    return [(socket, socket.default_value) for socket in sockets if socket.default_value > 0]


def _layer_range(brightness: np.ndarray) -> float:
    lit = brightness[brightness > 1e-6]
    return max(1e-4, float(np.percentile(lit, 99.7) * 1.1)) if lit.size else 1e-4


def _write_dithered(light: np.ndarray, path: Path) -> None:
    """The root of the light, with noise of one step of brightness against banding.

    The live light multiplies dark layers, where 8 bits alone would show steps.
    """
    size = len(light)
    noise = np.random.default_rng(5)
    dither = (
        noise.random((size, size, 1), np.float32) + noise.random((size, size, 1), np.float32) - 1
    )
    is_lit = light.max(axis=2, keepdims=True) > 1e-6
    save_png(np.clip(np.sqrt(np.clip(light, 0, 1)) + dither * is_lit / 255, 0, 1), path)
