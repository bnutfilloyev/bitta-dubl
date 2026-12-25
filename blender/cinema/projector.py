"""35 mm projector on a cast pedestal, its two reels and a stack of film cans."""

import math
from functools import cache

from bpy.types import Material, Object

from cinema.materials import black_metal, brass
from stage.curves import tube
from stage.materials import emissive, flat, metal, paint
from stage.mesh import Vec3, move
from stage.shapes import ALONG_X, ALONG_Y, box, cylinder, lathe, torus

PROJECTOR = (-1.15, 2.2, 0)
# the light leaves the lens at this height and goes along +y
OPTICAL_AXIS = 1.62
LENS = (-1.15, 2.72, OPTICAL_AXIS)
UPPER_REEL = (-1.12, 2.5, 2.36)
LOWER_REEL = (-1.12, 2.54, 0.84)


@cache
def _green_paint() -> Material:
    return paint(
        "green", (0.055, 0.085, 0.075), 0.38, wear=0.7, under=(0.32, 0.32, 0.31), dirt=0.6, scale=3
    )


@cache
def _steel() -> Material:
    return metal("steel", (0.50, 0.50, 0.51), 0.25, wear=0.6)


@cache
def _reel_metal() -> Material:
    return metal("reel", (0.58, 0.58, 0.60), 0.24, wear=0.7)


@cache
def _film() -> Material:
    return flat("film", (0.018, 0.012, 0.010), 0.22)


def projector() -> list[Object]:
    body = [*_pedestal(), *_projector_head(), *_lamp_house(), *_lens()]
    details = [*_controls(), _film_strip()]
    return [*move(body, PROJECTOR), *_reel_arms(), *move(details, PROJECTOR)]


def _reel_arms() -> list[Object]:
    x, y, _ = PROJECTOR
    upper = [(x, y + 0.12, 1.82), (x, y + 0.16, 2.15), (x, y + 0.30, 2.35)]
    lower = [(x, y + 0.12, 1.22), (x, y + 0.16, 1.15), (x, y + 0.32, 0.95)]
    return [tube("reel arm", line, 0.022, black_metal(), roundness=5) for line in (upper, lower)]


def _pedestal() -> list[Object]:
    foot = [(0, 0), (0.36, 0), (0.37, 0.03), (0.30, 0.07), (0.13, 0.13), (0.095, 0.30)]
    column = [(0.09, 0.75), (0.12, 0.95), (0.17, 1.0), (0.17, 1.06), (0, 1.06)]
    return [
        lathe("pedestal", foot + column, _green_paint(), (0, -0.05, 0), segments=56),
        box(
            "table",
            (0.36, 0.92, 0.06),
            black_metal(),
            (0, -0.05, 1.09),
            bevel=0.015,
            bevel_segments=3,
        ),
    ]


def _projector_head() -> list[Object]:
    window = flat("door window", (0.02, 0.03, 0.04), 0.05)
    door = (0.012, 0.27, 0.50)
    return [
        box(
            "head",
            (0.24, 0.34, 0.66),
            _green_paint(),
            (0, 0.12, 1.52),
            bevel=0.03,
            bevel_segments=4,
        ),
        box("door", door, black_metal(), (0.126, 0.12, 1.54), bevel=0.012, bevel_segments=3),
        cylinder(
            "door window",
            0.055,
            0.016,
            window,
            (0.134, 0.14, 1.64),
            rotation=ALONG_X,
            segments=40,
        ),
    ]


def _lamp_house() -> list[Object]:
    """Ribbed drum behind the head, with a chimney for the heat of the arc."""
    drum, lid = (0, -0.36, 1.58), (0, -0.645, 1.58)
    ribs = [
        torus(
            "rib",
            0.192,
            0.007,
            black_metal(),
            (0, y, 1.58),
            rotation=ALONG_Y,
            segments=56,
            tube_segments=8,
        )
        for y in (-0.56 + i * 0.05 for i in range(9))
    ]
    return [
        cylinder(
            "drum", 0.19, 0.52, _green_paint(), drum, rotation=ALONG_Y, segments=56, bevel=0.03
        ),
        cylinder("drum lid", 0.165, 0.06, black_metal(), lid, rotation=ALONG_Y, bevel=0.012),
        *ribs,
        cylinder("chimney", 0.07, 0.34, black_metal(), (0, -0.36, 1.90), segments=32),
        cylinder("chimney cap", 0.095, 0.025, black_metal(), (0, -0.36, 2.085), segments=32),
    ]


def _lens() -> list[Object]:
    glow = emissive("lens", (1, 0.90, 0.74), 60)
    return [
        cylinder(
            name, radius, length, material, (0, y, OPTICAL_AXIS), rotation=ALONG_Y, bevel=bevel
        )
        for name, radius, length, material, y, bevel in (
            ("lens barrel", 0.062, 0.20, brass(), 0.38, 0.008),
            ("lens ring", 0.075, 0.07, black_metal(), 0.47, 0.008),
            ("lens glass", 0.055, 0.01, glow, 0.508, 0),
        )
    ]


def _controls() -> list[Object]:
    """Knobs on the door and the four sprockets that pull the film."""
    knobs = [(0.02, 1.36), (0.105, 1.36), (0.19, 1.36), (0.02, 1.43), (0.105, 1.43)]
    parts = []
    for i, (y, z) in enumerate(knobs):
        radius = 0.022 if i % 2 else 0.016
        parts.append(
            cylinder("knob", radius, 0.03, _steel(), (0.145, y, z), rotation=ALONG_X, segments=24)
        )
    for z in (1.74, 1.66, 1.50, 1.44):
        center = (0.15, 0.19, z)
        parts.append(
            cylinder("sprocket", 0.026, 0.05, _steel(), center, rotation=ALONG_X, segments=28)
        )
    return parts


def _film_strip() -> Object:
    """Runs from the upper reel past the lens to the lower one."""
    line = [
        (0.03, 0.52, 2.30),
        (0.10, 0.36, 2.02),
        (0.15, 0.20, 1.78),
        (0.15, 0.165, 1.60),
        (0.15, 0.20, 1.42),
        (0.10, 0.36, 1.20),
        (0.03, 0.55, 0.92),
    ]
    return tube("film strip", line, 0.004, _film(), roundness=2)


def reel(location: Vec3) -> list[Object]:
    """Reel of film that turns around the x axis: two spoked discs with the film between them."""
    parts = []
    for x in (-0.022, 0.022):
        parts.append(_ring("rim", 0.30, 0.006, (x, 0, 0), segments=72))
        parts.append(_ring("inner ring", 0.108, 0.005, (x, 0, 0), segments=48))
        for angle in range(0, 360, 72):
            spoke, hole = _on_disc(x, angle, 0.201), _on_disc(x, angle + 36, 0.198)
            size = (0.004, 0.039, 0.198)
            turn = (-angle, 0, 0)
            parts.append(box("spoke", size, _reel_metal(), spoke, rotation=turn, bevel=0.001))
            parts.append(_ring("hole", 0.048, 0.004, hole, segments=28, tube_segments=6))
    parts.append(cylinder("hub", 0.035, 0.07, _steel(), rotation=ALONG_X, segments=28))
    parts.append(cylinder("wound film", 0.222, 0.036, _film(), rotation=ALONG_X, segments=72))
    return move(parts, location)


def _ring(
    name: str,
    radius: float,
    thickness: float,
    center: Vec3,
    *,
    segments: int,
    tube_segments: int = 8,
) -> Object:
    return torus(
        name,
        radius,
        thickness,
        _reel_metal(),
        center,
        rotation=ALONG_X,
        segments=segments,
        tube_segments=tube_segments,
    )


def _on_disc(x: float, angle: float, distance: float) -> Vec3:
    """Point of a reel disc, the angle in degrees from the top."""
    return x, math.sin(math.radians(angle)) * distance, math.cos(math.radians(angle)) * distance


def film_cans() -> list[Object]:
    """Four cans stacked beside the pedestal, none of them quite straight."""
    tin = metal("film can", (0.46, 0.46, 0.47), 0.3, wear=0.8)
    parts = []
    stack = ((-2.05, 2.1), (-2.03, 2.08), (-2.08, 2.13), (-2.05, 2.1))
    for i, (x, y) in enumerate(stack):
        z = 0.055 * i
        parts += [
            cylinder("can", 0.19, 0.045, tin, (x, y, z + 0.024), segments=56, bevel=0.006),
            cylinder("lid", 0.193, 0.018, tin, (x, y, z + 0.040), segments=56, bevel=0.005),
        ]
    return parts
