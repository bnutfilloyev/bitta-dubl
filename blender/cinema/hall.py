"""The hall: a masked screen between curtains, cloth for walls and rows of seats on steps."""

from functools import cache
from itertools import product

from bpy.types import Material, Object

from cinema.materials import black_metal, brass
from stage.lights import point_light
from stage.materials import emissive, fabric, wood
from stage.mesh import Vec3, move
from stage.shapes import box, curtain, lathe, sphere

SCREEN = (0, 14.6, 3.55)
SCREEN_WIDTH, SCREEN_HEIGHT = 8.2, 4.1
# the side of the hall and y
WALL_LAMPS = tuple(product((-1, 1), (6.4, 9.2, 12.0)))


@cache
def _velvet() -> Material:
    return fabric("velvet", (0.20, 0.012, 0.016), 0.8, weave=240, sheen=0.9)


@cache
def _dark_velvet() -> Material:
    return fabric("dark velvet", (0.085, 0.006, 0.010), 0.85, weave=240, sheen=0.8)


@cache
def _dark_wood() -> Material:
    return wood("dark wood", (0.13, 0.062, 0.028), 0.38, wear=0.6, scale=1.2)


def screen_frame() -> list[Object]:
    """Black masking around the screen. The screen itself belongs to the site."""
    masking = fabric("masking", (0.01, 0.01, 0.011))
    x, y, z = SCREEN
    side, top = SCREEN_WIDTH / 2 + 0.19, SCREEN_HEIGHT / 2 + 0.19
    horizontal = (SCREEN_WIDTH + 1.2, 0.10, 0.42)
    vertical = (0.42, 0.10, SCREEN_HEIGHT + 0.8)
    return [
        box("masking", horizontal, masking, (x, y + 0.02, z + top)),
        box("masking", horizontal, masking, (x, y + 0.02, z - top)),
        box("masking", vertical, masking, (x - side, y + 0.02, z)),
        box("masking", vertical, masking, (x + side, y + 0.02, z)),
    ]


def screen_curtains() -> list[Object]:
    _, y, _ = SCREEN
    curtains = [
        curtain(
            "curtain",
            (2.7, 6.6),
            _velvet(),
            (side * 5.45, y - 0.35, 0.55),
            folds=7,
            fold_depth=0.17,
            seed=5 + side * 3,
            cells=(200, 40),
        )
        for side in (-1, 1)
    ]
    pelmet = curtain(
        "pelmet",
        (13.4, 0.95),
        _dark_velvet(),
        (0, y - 0.55, 6.25),
        folds=26,
        fold_depth=0.10,
        seed=11,
        cells=(420, 12),
    )
    apron = box("apron", (13.6, 2.0, 0.56), _dark_wood(), (0, y - 0.6, 0.28), bevel=0.02)
    return [*curtains, pelmet, apron]


def side_walls() -> list[Object]:
    """The hall has no walls, only cloth."""
    return [
        curtain(
            "side wall",
            (9.4, 6.9),
            _dark_velvet(),
            (side * 7.1, 10.2, 0),
            rotation=(0, 0, 90),
            folds=22,
            fold_depth=0.14,
            seed=30 + side,
            cells=(420, 24),
        )
        for side in (-1, 1)
    ]


def wall_lamps() -> list[Object]:
    foot = [(0, 0), (0.062, 0), (0.0744, 0.0216), (0.031, 0.0432), (0.0279, 0.144)]
    bowl = [(0.062, 0.1872), (0.093, 0.2592), (0.0961, 0.3168), (0.0744, 0.36), (0, 0.36)]
    glow = emissive("bulb", (1, 0.60, 0.28), 26)
    parts = []
    for side, y in WALL_LAMPS:
        parts.append(lathe("lamp", foot + bowl, brass(), (side * 6.72, y, 2.35), segments=32))
        parts.append(sphere("bulb", 0.06, glow, (side * 6.66, y, 2.78), subdivisions=3))
    return parts


def wall_lamp_lights() -> None:
    for side, y in WALL_LAMPS:
        point_light((side * 6.45, y, 2.86), 16, (1, 0.55, 0.25), radius=0.06)


def raked_seats() -> tuple[list[Object], list[Object]]:
    """Seven steps that go down to the screen, and the seats on them."""
    carpet = fabric("carpet", (0.045, 0.010, 0.012))
    right_half = [0.85 + i * 0.60 for i in range(8)]
    row = [-x for x in reversed(right_half)] + right_half
    steps, seats = [], []
    for i in range(7):
        y, height = 4.7 + i * 1.12, 0.56 - i * 0.085
        steps.append(box("step", (12.6, 1.14, height), carpet, (0, y, height / 2), bevel=0.01))
        for x in row:
            seats += _seat((x, y, height), turn=-1.2 * x)
    return steps, seats


def _seat(location: Vec3, turn: float) -> list[Object]:
    """Cinema seat with its cushion folded up."""
    parts = [
        box(name, size, material, center, rotation=(tilt, 0, 0), bevel=bevel, bevel_segments=3)
        for name, size, material, center, tilt, bevel in (
            ("backrest", (0.50, 0.11, 0.62), _velvet(), (0, -0.20, 0.74), -9, 0.05),
            ("back shell", (0.53, 0.03, 0.66), _dark_wood(), (0, -0.275, 0.74), -9, 0.02),
            ("cushion", (0.48, 0.15, 0.42), _velvet(), (0, -0.08, 0.60), 74, 0.05),
            ("armrest", (0.055, 0.40, 0.05), _dark_wood(), (0.29, 0, 0.66), 0, 0.015),
            ("leg", (0.045, 0.30, 0.62), black_metal(), (0.29, -0.04, 0.32), 0, 0.01),
        )
    ]
    return move(parts, location, (0, 0, turn))
