"""Things that stand around on every film stage."""

import math
from collections.abc import Sequence
from functools import cache

from bpy.types import Material, Object
from mathutils import Matrix, Vector, noise

from stage.curves import arch, text, tube
from stage.materials import emissive, fabric, flat, metal, wood
from stage.mesh import Vec3, displace, look_along, transform
from stage.paths import SLATE_FONT
from stage.shapes import box, cylinder, sphere
from stage.surface import Color


@cache
def _black_metal() -> Material:
    return metal("stand black", (0.05, 0.05, 0.052), 0.45, wear=0.8)


@cache
def _chrome() -> Material:
    return metal("stand chrome", (0.62, 0.62, 0.64), 0.22)


@cache
def _sandbag_cloth() -> Material:
    return fabric("sandbag", (0.10, 0.085, 0.05))


@cache
def _box_wood() -> Material:
    return wood("apple box", (0.40, 0.24, 0.11), 0.5, wear=0.5, scale=1.2)


def sandbag(location: Vec3, turn: float) -> Object:
    bag = sphere(
        "sandbag",
        0.2,
        _sandbag_cloth(),
        location,
        rotation=(0, 0, turn),
        scale=(1.25, 0.75, 0.42),
        subdivisions=3,
    )
    displace(bag, lambda point: Vector((0, 0, 0.03 * noise.noise(point * 9))))
    return bag


def apple_box(location: Vec3, turn: float, height: float = 0.2) -> Object:
    """Wooden box to stand things on. The location is the middle of its bottom."""
    x, y, z = location
    center = (x, y, z + height / 2)
    return box("apple box", (0.5, 0.3, height), _box_wood(), center, rotation=(0, 0, turn))


def cable(
    points: Sequence[tuple[float, float]], radius: float = 0.012, roundness: int = 4
) -> Object:
    """Power cable lying on the floor."""
    line = [(x, y, 0.02) for x, y in points]
    rubber = flat("cable", (0.01, 0.01, 0.01), 0.5)
    return tube("cable", line, radius, rubber, roundness=roundness)


def tape_mark(location: tuple[float, float], label: str) -> list[Object]:
    """T of white tape where the actor stands, with the number of the scene."""
    x, y = location
    tape = flat("tape", (0.85, 0.83, 0.78), 0.8)
    return [
        box("tape", (0.42, 0.05, 0.002), tape, (x, y, 0.002), bevel=0),
        box("tape", (0.05, 0.3, 0.002), tape, (x, y - 0.17, 0.0021), bevel=0),
        text("tape label", label, 0.22, tape, (x, y - 0.55, 0.003), font=SLATE_FONT),
    ]


def light_stand(
    location: Vec3,
    height: float,
    aim: Vec3,
    *,
    size: float,
    turn: float = 0,
    color: Color = (1, 0.86, 0.68),
) -> list[Object]:
    """Fresnel lamp on a tripod, switched off. The light itself is a spot_light beside it."""
    top = Vector(location) + Vector((0, 0, height))
    head = look_along(Vector(aim) - top).to_matrix().to_4x4()
    return [
        *_tripod(Vector(location), height, turn),
        *transform(_fresnel_head(size, color), Matrix.Translation(top) @ head),
    ]


def _tripod(base: Vector, height: float, turn: float) -> list[Object]:
    black, chrome = _black_metal(), _chrome()
    hub = _around(base, 0, 0, 0.75)
    parts = []
    for i in range(3):
        foot = _around(base, 0.55, turn + 120 * i + 30, 0.02)
        leg = [hub, hub.lerp(foot, 0.5), foot]
        brace = [_around(base, 0, 0, 0.32), hub.lerp(foot, 0.6)]
        parts.append(tube("leg", leg, 0.013, black, roundness=3, curved=False))
        parts.append(tube("brace", brace, 0.007, black, roundness=2, curved=False))
    riser = height - 0.3
    middle, collar = _around(base, 0, 0, 0.3 + riser / 2), _around(base, 0, 0, height * 0.55)
    parts.append(cylinder("riser", 0.017, riser, chrome, middle, segments=16))
    parts.append(cylinder("collar", 0.03, 0.07, black, collar, segments=16))
    return parts


def _around(base: Vector, distance: float, angle: float, height: float) -> Vector:
    """Point beside a base, the angle in degrees from the x axis."""
    x, y = math.cos(math.radians(angle)), math.sin(math.radians(angle))
    return base + Vector((x * distance, y * distance, height))


def _fresnel_head(size: float, color: Color) -> list[Object]:
    """Lamp head that shines along -z, about as wide as `size`."""
    black = _black_metal()
    lens = emissive("lens", color, 0.02)
    # the numbers below describe a head of 35 cm
    s = size / 0.35
    parts = [
        cylinder("can", 0.19 * s, 0.34 * s, black, (0, 0, 0.05 * s), segments=40),
        cylinder("rim", 0.205 * s, 0.05 * s, black, (0, 0, -0.125 * s), segments=40),
        cylinder("lens", 0.168 * s, 0.012, lens, (0, 0, -0.142 * s), segments=40, bevel=0),
    ]
    reach, drop, tilt = 0.245 * s, -0.24 * s, 24
    for side in (1, -1):
        door, center = (0.012, 0.30 * s, 0.24 * s), (side * reach, 0, drop)
        parts.append(
            box("barn door", door, black, center, rotation=(0, -side * tilt, 0), bevel=0.002)
        )
    for side in (1, -1):
        door, center = (0.30 * s, 0.012, 0.24 * s), (0, side * reach, drop)
        parts.append(
            box("barn door", door, black, center, rotation=(side * tilt, 0, 0), bevel=0.002)
        )
    half_yoke = [(0.23 * s, 0, 0), (0.25 * s, 0, 0), (0.25 * s, 0, 0.28 * s)]
    return [*parts, tube("yoke", arch(half_yoke), 0.012, black, roundness=3, curved=False)]


def c_stand(
    location: Vec3, height: float, turn: float, flag: tuple[float, float] | None = None
) -> list[Object]:
    """Stand with an arm, and at the end of the arm a black flag of the given size."""
    base, chrome = Vector(location), _chrome()
    parts = []
    for i in range(3):
        angle = turn + 120 * i
        leg = [
            _around(base, 0, angle, 0.30),
            _around(base, 0.18, angle, 0.25),
            _around(base, 0.42, angle, 0.015),
        ]
        parts.append(tube("leg", leg, 0.013, chrome, roundness=3))
    middle = _around(base, 0, 0, height / 2 + 0.1)
    parts.append(cylinder("pole", 0.016, height, chrome, middle, segments=16))
    arm = [_around(base, -0.15, turn, height + 0.05), _around(base, 0.9, turn, height + 0.05)]
    parts.append(tube("arm", arm, 0.009, chrome, roundness=3, curved=False))
    if flag:
        width, length = flag
        cloth = fabric("flag", (0.012, 0.012, 0.013), 0.98)
        center = arm[1] - Vector((0, 0, length * 0.35))
        size = (width, 0.012, length)
        parts.append(box("flag", size, cloth, center, rotation=(0, 0, turn), bevel=0.002))
    x, y, _ = location
    return [*parts, sandbag((x + 0.2, y + 0.1, 0.1), turn)]
