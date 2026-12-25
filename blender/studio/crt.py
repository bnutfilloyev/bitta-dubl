"""A CRT monitor in general: case, bezel, vents and the glass of its screen."""

import math
from collections.abc import Sequence
from dataclasses import dataclass
from functools import cache
from typing import NamedTuple

from bpy.types import Material, Object
from mathutils import Matrix, Vector

from stage.materials import flat
from stage.mesh import Vec3, move
from stage.shapes import box, grid
from studio.loft import Ring, loft
from studio.materials import matt_black

# how far the edge of the glass lies behind the front of the case
GLASS_DEPTH = 0.027


@dataclass(frozen=True)
class Case:
    """Measures of a monitor. It is built with the front of its case at y = 0, facing -y."""

    width: float
    height: float
    depth: float
    screen_width: float
    screen_height: float
    # height of the middle of the screen
    screen_z: float


class Screen(NamedTuple):
    """The glass of a monitor after it was put on the desk."""

    center: Vec3
    right: Vec3
    facing: Vec3
    width: float
    height: float
    bulge: float


class Monitor(NamedTuple):
    """`glass` stands in for the live picture during the bake and is not exported."""

    parts: list[Object]
    screen: Screen
    glass: Object


def crt_monitor(
    case: Case,
    location: Vec3,
    turn: float,
    *,
    front: Material,
    back: Material,
    details: Sequence[Object],
    base: Sequence[Object] = (),
    bulge: float = 0.024,
) -> Monitor:
    """`details` are built on the case at the origin, `base` already stands on the desk."""
    parts = move(
        [*_case(case, front, back), *_vents(case), *_feet(case), *details], location, (0, 0, turn)
    )
    rotation = Matrix.Rotation(math.radians(turn), 3, "Z")
    screen = Screen(
        center=Vector(location) + rotation @ Vector((0, GLASS_DEPTH, case.screen_z)),
        right=rotation @ Vector((1, 0, 0)),
        facing=rotation @ Vector((0, -1, 0)),
        width=case.screen_width,
        height=case.screen_height,
        bulge=bulge,
    )
    return Monitor([*base, *parts], screen, _glass(screen, turn))


def _case(case: Case, front: Material, back: Material) -> list[Object]:
    """Housing that gets narrow towards the neck of the tube, bezel and black funnel."""
    width, height, depth = case.width, case.height, case.depth
    middle, neck = height / 2, height * 0.52
    housing = [
        Ring(depth, width * 0.40, height * 0.448, 0.05, neck),
        Ring(depth * 0.975, width * 0.50, height * 0.56, 0.06, neck),
        Ring(depth * 0.60, width * 0.60, height * 0.66, 0.06, neck),
        Ring(depth * 0.33, width * 0.93, height * 0.90, 0.035, middle),
        Ring(depth * 0.27, width * 0.968, height * 0.955, 0.028, middle),
        # a groove where the back is screwed to the front
        Ring(0.052, width * 0.968, height * 0.955, 0.028, middle),
        Ring(0.050, width * 0.945, height * 0.93, 0.025, middle),
        Ring(0.042, width * 0.945, height * 0.93, 0.025, middle),
    ]
    screen_width, screen_height, screen_z = case.screen_width, case.screen_height, case.screen_z
    bezel = [
        Ring(0.044, width * 0.945, height * 0.93, 0.025, middle),
        Ring(0.040, width, height, 0.026, middle),
        Ring(0.012, width, height, 0.026, middle),
        Ring(0.004, width - 0.006, height - 0.006, 0.024, middle),
        Ring(0, width - 0.020, height - 0.020, 0.020, middle),
        Ring(0, screen_width + 0.064, screen_height + 0.058, 0.040, screen_z),
        Ring(-0.004, screen_width + 0.052, screen_height + 0.046, 0.036, screen_z),
        Ring(-0.003, screen_width + 0.040, screen_height + 0.034, 0.032, screen_z),
    ]
    funnel = [
        Ring(-0.003, screen_width + 0.040, screen_height + 0.034, 0.032, screen_z),
        Ring(0.006, screen_width + 0.022, screen_height + 0.018, 0.028, screen_z),
        Ring(0.031, screen_width - 0.004, screen_height - 0.004, 0.026, screen_z),
    ]
    return [
        loft("housing", housing, back, corner_steps=6, close_start=True),
        loft("bezel", bezel, front, corner_steps=6),
        loft("funnel", funnel, matt_black(), corner_steps=6),
    ]


def _vents(case: Case) -> list[Object]:
    """Slots in the back and on the top."""
    width, height, depth = case.width, case.height, case.depth
    parts = []
    for i in range(9):
        center = (0, depth * 0.985, height * (0.68 - i * 0.035))
        parts.append(box("vent", (width * 0.40, 0.004, 0.006), matt_black(), center, bevel=0))
    for i in range(12):
        center = (width * (-0.33 + i * 0.06), depth * 0.165, height * 0.9775)
        size = (width * 0.035, depth * 0.16, 0.002)
        parts.append(box("top vent", size, matt_black(), center, bevel=0))
    return parts


def _feet(case: Case) -> list[Object]:
    return [
        box(
            "foot",
            (0.05, 0.05, 0.02),
            matt_black(),
            (side * case.width * 0.36, y, -0.008),
            bevel=0.004,
        )
        for side in (-1, 1)
        for y in (0.08, case.depth * 0.5)
    ]


def _glass(screen: Screen, turn: float) -> Object:
    def bulge(x: float, y: float) -> float:
        across, up = x / (screen.width / 2), y / (screen.height / 2)
        return screen.bulge * (1 - across**2 * 0.5 - up**2 * 0.5)

    return grid(
        "glass",
        (screen.width + 0.02, screen.height + 0.02),
        _dark_glass(),
        screen.center,
        cells=(16, 12),
        height=bulge,
        rotation=(90, 0, turn),
    )


@cache
def _dark_glass() -> Material:
    return flat("dark glass", (0.012, 0.016, 0.016), 0.10)
