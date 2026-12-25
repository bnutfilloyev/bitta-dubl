"""Signs of many nights in the room: cartons of tapes, crumpled drafts and loose sheets."""

import math
from functools import cache
from random import Random

from bpy.types import Material, Object
from mathutils import Vector, noise

from stage.materials import paint
from stage.mesh import Vec3, displace, move, smooth
from stage.shapes import box, lathe, sphere
from studio.layout import FLOOR
from studio.materials import dark_steel, yellowed_paper
from studio.tapes import vhs

BIN = (1.10, 5.72)

# (x, y, radius)
DRAFTS = (
    (-0.05, 5.42, 0.045),
    (0.42, 5.18, 0.038),
    (0.98, 5.50, 0.050),
    (-1.35, 5.36, 0.042),
    (0.15, 4.72, 0.036),
    (1.75, 5.12, 0.044),
    (1.25, 5.70, 0.04),
    (1.06, 5.80, 0.035),
)


def cartons_of_tapes() -> list[Object]:
    chance = Random(11)
    return [
        *_carton_of_tapes(chance, (1.42, 6.32, FLOOR), 11),
        *_carton_of_tapes(chance, (-1.72, 6.42, FLOOR), -9, size=(0.40, 0.30, 0.24)),
        *_carton_of_tapes(chance, (2.62, 5.55, FLOOR), 24),
    ]


def _carton_of_tapes(
    chance: Random, location: Vec3, turn: float, size: Vec3 = (0.42, 0.32, 0.27)
) -> list[Object]:
    """Open carton, two of its flaps hang outside."""
    width, depth, height = size
    middle = height / 2
    front_flap, side_flap = (
        (0, -depth / 2 - 0.055, height - 0.035),
        (width / 2 + 0.05, 0, height - 0.04),
    )
    parts = [
        box(name, panel, _cardboard(), center, rotation=rotation, bevel=bevel)
        for name, panel, center, rotation, bevel in (
            ("carton side", (width, 0.006, height), (0, -depth / 2, middle), (0, 0, 0), 0.001),
            ("carton side", (width, 0.006, height), (0, depth / 2, middle), (0, 0, 0), 0.001),
            ("carton side", (0.006, depth, height), (-width / 2, 0, middle), (0, 0, 0), 0.001),
            ("carton side", (0.006, depth, height), (width / 2, 0, middle), (0, 0, 0), 0.001),
            ("carton bottom", (width, depth, 0.006), (0, 0, 0.004), (0, 0, 0), 0),
            ("carton flap", (width, 0.13, 0.005), front_flap, (-28, 0, 0), 0.001),
            ("carton flap", (0.12, depth, 0.005), side_flap, (0, 32, 0), 0.001),
        )
    ]
    for i in range(12):
        y, z = chance.uniform(-0.02, 0.02), 0.02 + chance.uniform(0, 0.05)
        x = -width / 2 + 0.03 + i * 0.031
        parts += vhs(chance, (x, y, z), chance.uniform(-2, 2), upright=True)
    return move(parts, location, (0, 0, turn))


@cache
def _cardboard() -> Material:
    return paint("cardboard", (0.33, 0.22, 0.12), 0.9, under=(0.42, 0.31, 0.19), dirt=0.8, scale=2)


def drafts_and_bin() -> list[Object]:
    """Paper balls on the floor, and a bin that is full of them."""
    chance = Random(11)
    parts = [
        _paper_ball(chance, (x, y, FLOOR + radius * 0.7), radius, seed=i * 7.3)
        for i, (x, y, radius) in enumerate(DRAFTS)
    ]
    x, y = BIN
    outside = [(0, 0.005), (0.115, 0.005), (0.145, 0.30), (0.150, 0.30), (0.150, 0.312)]
    inside = [(0.140, 0.312), (0.110, 0.014), (0, 0.014)]
    parts.append(lathe("bin", outside + inside, dark_steel(), (x, y, FLOOR), segments=40))
    for i in range(6):
        center = (
            x + math.cos(i * 2.1) * 0.06,
            y + math.sin(i * 2.1) * 0.06,
            0.27 + 0.035 * (i % 3),
        )
        parts.append(_paper_ball(chance, center, 0.046, seed=60 + i))
    return parts


def _paper_ball(chance: Random, location: Vec3, radius: float, seed: float) -> Object:
    def crease(point: Vector) -> Vector:
        position = point / radius
        dents = noise.noise(position * 1.5 + Vector((seed, 0, 0)))
        folds = abs(noise.noise(position * 3.4 + Vector((0, seed, 0))))
        return point.normalized() * radius * (0.55 * dents + 0.30 * folds)

    turn = (chance.uniform(0, 90), chance.uniform(0, 90), 0)
    ball = sphere(
        "paper ball",
        radius,
        yellowed_paper(),
        location,
        rotation=turn,
        scale=(1, 0.9, 0.8),
        subdivisions=3,
    )
    displace(ball, crease)
    # flat facets with hard creases between them
    smooth(ball, 22)
    return ball


def sheets_on_floor() -> list[Object]:
    return [
        box(
            "loose sheet",
            (0.21, 0.297, 0.0012),
            yellowed_paper(),
            (x, y, 0.0315),
            rotation=(0, 0, turn),
            bevel=0,
        )
        for x, y, turn in ((-0.28, 4.98, 34), (0.52, 5.44, -52), (0.96, 5.20, -20))
    ]
