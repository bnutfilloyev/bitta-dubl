"""What the editor needs within reach: tea, books, pencils, jog controller, headphones."""

import math
from random import Random

from bpy.types import Object

from stage.curves import arch, tube
from stage.materials import flat, metal, paint
from stage.mesh import Vec3, move
from stage.shapes import ALONG_X, ALONG_Y, box, cylinder, lathe, torus
from studio.layout import DESK_HEIGHT
from studio.loft import Ring, loft
from studio.materials import (
    black_plastic,
    chrome,
    dark_steel,
    foam,
    grey_plastic,
    matt_black,
    silver_plastic,
)

TEA = (-1.56, 6.00, DESK_HEIGHT)
TEA_GLASS_RADIUS = 0.0373


def glass_of_tea() -> list[Object]:
    """Tea in a metal glass holder, and a saucer with three lumps of sugar."""
    tea = flat(
        "tea",
        (0.30, 0.070, 0.010),
        0.05,
        coat=0.6,
        emission=(0.55, 0.12, 0.015),
        emission_strength=0.10,
    )
    glass = flat("glass", (0.42, 0.40, 0.34), 0.06, coat=1.0)
    x, y, z = TEA
    spoon = [(x - 0.018, y + 0.008, z + 0.04), (x + 0.026, y + 0.012, z + 0.150)]
    return [
        lathe(
            "tea",
            [(0, 0.012), (0.031, 0.012), (0.0325, 0.088), (0, 0.088)],
            tea,
            TEA,
            segments=48,
        ),
        lathe(
            "glass",
            [(0.0335, 0.086), (0.0350, 0.115), (0.0362, 0.115), (0.0350, 0.086)],
            glass,
            TEA,
            segments=48,
        ),
        *_glass_holder(),
        tube("spoon", spoon, 0.0022, chrome(), roundness=2, curved=False),
        *_saucer_with_sugar(),
    ]


def _glass_holder() -> list[Object]:
    """Foot, upper ring, handle and a net of crossed wires between them."""
    silver = metal("glass holder", (0.60, 0.57, 0.50), 0.24, wear=0.8)
    x, y, z = TEA
    foot = [(0, 0), (0.037, 0), (0.040, 0.004), (0.036, 0.010), (0.0375, 0.014), (0.0375, 0.024)]
    handle = [
        (x + 0.036, y - 0.010, z + 0.062),
        (x + 0.070, y - 0.020, z + 0.060),
        (x + 0.070, y - 0.020, z + 0.026),
        (x + 0.036, y - 0.010, z + 0.022),
    ]
    parts = [
        lathe("holder foot", [*foot, (0.0365, 0.026)], silver, TEA, segments=48),
        torus(
            "holder ring",
            0.0372,
            0.0022,
            silver,
            (x, y, z + 0.066),
            segments=48,
            tube_segments=8,
        ),
        tube("holder handle", handle, 0.0032, silver, roundness=3),
    ]

    def on_glass(angle: float, height: float) -> Vec3:
        across, along = TEA_GLASS_RADIUS * math.cos(angle), TEA_GLASS_RADIUS * math.sin(angle)
        return x + across, y + along, z + height

    for i in range(16):
        start = math.radians(i * 22.5)
        for twist in (0.39, -0.39):
            wire = [on_glass(start, 0.025), on_glass(start + twist, 0.066)]
            parts.append(tube("holder wire", wire, 0.0014, silver, roundness=1, curved=False))
    return parts


def _saucer_with_sugar() -> list[Object]:
    porcelain = paint("porcelain", (0.55, 0.56, 0.52), 0.2, wear=0.2)
    sugar = flat("sugar", (0.8, 0.78, 0.72), 0.8)
    x, y, z = TEA[0] - 0.15, TEA[1] + 0.05, DESK_HEIGHT
    outside = [(0, 0), (0.03, 0), (0.055, 0.010), (0.058, 0.012)]
    inside = [(0.054, 0.013), (0.03, 0.004), (0, 0.004)]
    parts = [lathe("saucer", outside + inside, porcelain, (x, y, z), segments=48)]
    for offset_x, offset_y, turn in ((0.01, 0, 20), (-0.012, 0.012, 50), (-0.004, -0.016, 5)):
        size, center = (0.017, 0.017, 0.012), (x + offset_x, y + offset_y, z + 0.011)
        parts.append(box("sugar", size, sugar, center, rotation=(0, 0, turn), bevel=0.002))
    return parts


def books_and_pencils() -> list[Object]:
    chance = Random(11)
    return [*_books(chance), *_mug_of_pencils(chance), *_pens()]


def _books(chance: Random) -> list[Object]:
    parts = []
    for i, color in enumerate(
        ((0.10, 0.035, 0.03), (0.05, 0.085, 0.10), (0.20, 0.15, 0.06), (0.05, 0.07, 0.05))
    ):
        cover = paint("book", color, 0.7, wear=0.7, under=(0.5, 0.44, 0.32), dirt=0.8)
        center = (-2.30, 6.22, DESK_HEIGHT + 0.013 + i * 0.027)
        turn = (0, 0, 14 + chance.uniform(-9, 9))
        parts.append(box("book", (0.23, 0.16, 0.026), cover, center, rotation=turn, bevel=0.004))
    return parts


def _mug_of_pencils(chance: Random) -> list[Object]:
    enamel = paint("mug", (0.40, 0.38, 0.32), 0.3)
    mug = [(0, 0), (0.036, 0), (0.038, 0.095), (0.035, 0.095), (0.034, 0.01), (0, 0.008)]
    parts = [lathe("mug", mug, enamel, (-2.36, 6.55, DESK_HEIGHT), segments=40)]
    for color in (
        (0.45, 0.10, 0.03),
        (0.08, 0.12, 0.05),
        (0.5, 0.38, 0.06),
        (0.04, 0.04, 0.05),
        (0.10, 0.14, 0.28),
    ):
        center = (
            -2.36 + chance.uniform(-0.012, 0.012),
            6.55 + chance.uniform(-0.012, 0.012),
            DESK_HEIGHT + 0.115,
        )
        lean = (chance.uniform(-9, 9), chance.uniform(-9, 9), 0)
        lacquer = flat("pencil", color, 0.5)
        parts.append(
            cylinder("pencil", 0.0035, 0.17, lacquer, center, rotation=lean, segments=6, bevel=0)
        )
    return parts


def _pens() -> list[Object]:
    parts = []
    for x, y, turn, color in (
        (-1.36, 5.90, 24, (0.05, 0.07, 0.20)),
        (0.12, 5.92, -38, (0.30, 0.04, 0.03)),
    ):
        center = (x, y, DESK_HEIGHT + 0.0045)
        ink = flat("pen", color, 0.35)
        parts.append(
            cylinder(
                "pen", 0.004, 0.14, ink, center, rotation=(0, 90, turn), segments=10, bevel=0.001
            )
        )
    return parts


def jog_controller() -> list[Object]:
    """Box with a wheel to wind the tape, built upright with its face to -y and laid down."""
    red = flat("record button", (0.35, 0.03, 0.02), 0.4)
    rings = [
        Ring(0.03, 0.20, 0.125, 0.014),
        Ring(0.012, 0.20, 0.125, 0.014),
        Ring(0, 0.19, 0.115, 0.012),
    ]
    parts = [
        loft("controller", rings, grey_plastic(), corner_steps=4, close_start=True, close_end=True),
        cylinder("wheel", 0.040, 0.016, dark_steel(), (0.035, -0.006, 0.004), rotation=ALONG_Y),
        cylinder(
            "finger dimple",
            0.009,
            0.002,
            matt_black(),
            (0.052, -0.0145, 0.018),
            rotation=ALONG_Y,
            segments=20,
            bevel=0,
        ),
    ]
    for i in range(12):
        row, column = divmod(i, 3)
        center = (-0.075 + column * 0.024, -0.002, 0.030 - row * 0.021)
        material = silver_plastic() if i % 4 else red
        parts.append(box("button", (0.017, 0.008, 0.011), material, center, bevel=0.0025))
    return move(parts, (0.03, 6.03, DESK_HEIGHT + 0.032), (-84, 0, 8))


def headphones() -> list[Object]:
    """Built upright, as on a head, and laid down on the desk."""
    half_band = [(0.075, 0, 0.02), (0.082, 0, 0.10), (0.045, 0, 0.165)]
    half_pad = [(0.06, 0, 0.13), (0.03, 0, 0.160)]
    parts = [
        tube("band", arch(half_band), 0.0075, black_plastic(), roundness=3),
        tube("band pad", arch(half_pad), 0.012, foam(), roundness=3),
    ]
    for side in (-1, 1):
        center = (side * 0.076, 0, 0.02)
        parts.append(
            cylinder(
                "ear cup",
                0.040,
                0.026,
                black_plastic(),
                center,
                rotation=ALONG_X,
                segments=40,
                bevel=0.007,
            )
        )
    for side in (-1, 1):
        center = (side * 0.058, 0, 0.02)
        parts.append(
            torus(
                "ear pad",
                0.029,
                0.012,
                foam(),
                center,
                rotation=ALONG_X,
                segments=40,
                tube_segments=12,
            )
        )
    return move(parts, (-0.36, 6.08, DESK_HEIGHT + 0.040), (-82, 0, 24))
