"""The film stage around the room: lamps, ladder, cases and rolls of cloth."""

from collections.abc import Sequence
from functools import cache
from itertools import product

from bpy.types import Material, Object

from stage.curves import tube
from stage.materials import fabric, flat, paint
from stage.mesh import Vec3, move
from stage.props import apple_box, c_stand, cable, light_stand, sandbag, tape_mark
from stage.scenery import stage_floor
from stage.shapes import box, sphere, torus
from studio.materials import chrome, dark_steel, old_wood, steel

LADDER_HEIGHT = 2.3
KEY_LAMP = (3.75, 2.75, 2.75)

# how the turns of a coiled cable lean, in degrees around x and y
COIL_TILTS = (
    (1.3, 0.4),
    (2.2, -1.9),
    (-2.1, -2.9),
    (0, -0.4),
    (-0.3, -1.4),
)


def stage_around() -> list[Object]:
    x, y, height = KEY_LAMP
    return [
        stage_floor(),
        *light_stand(
            (x, y, 0), height, aim=(0.6, 6.4, 1.0), size=0.44, turn=20, color=(0.62, 0.86, 1)
        ),
        *light_stand((-5.35, 3.0, 0), 2.35, aim=(-1.0, 6.4, 1.0), size=0.36, color=(1, 0.72, 0.42)),
        *c_stand((4.75, 5.3, 0), 2.5, 75),
        apple_box((4.35, 4.1, 0), 14),
        apple_box((4.38, 4.08, 0.2), -5),
        apple_box((-4.1, 2.35, 0), 32, 0.1),
        sandbag((3.9, 2.55, 0.09), 40),
        sandbag((-5.2, 3.25, 0.09), 10),
        sandbag((4.9, 5.25, 0.09), 70),
        *_lamp_cables(),
        *tape_mark((-0.55, 2.75), "SC 02"),
        *_ladder(),
        *_road_cases(),
        *_coiled_cable(),
        *_rolls_of_cloth(),
    ]


def _lamp_cables() -> list[Object]:
    between_lamps = [
        (3.75, 2.75),
        (3.2, 2.1),
        (1.9, 2.45),
        (0.3, 1.9),
        (-1.8, 2.3),
        (-4.2, 1.7),
        (-5.35, 3.0),
    ]
    to_next_set = [(3.8, 2.8), (4.6, 2.0), (6.2, 2.6), (8.4, 1.6)]
    return [cable(line, roundness=2) for line in (between_lamps, to_next_set)]


def _ladder() -> list[Object]:
    """Step ladder. The climbing side has treads, the other one two thin stretchers."""
    top = (0, 0, LADDER_HEIGHT + 0.01)
    parts = [
        *_ladder_side(-1, 0.30, 0.07, [i / 8 for i in range(1, 8)]),
        *_ladder_side(1, 0.26, 0.03, [0.3, 0.6]),
        box("ladder top", (0.48, 0.20, 0.03), _ladder_wood(), top, bevel=0.005),
    ]
    for x in (-0.25, 0.25):
        spreader = (0.012, 0.5, 0.02)
        parts.append(box("spreader", spreader, dark_steel(), (x, 0, 0.82), bevel=0.002))
    return move(parts, (5.75, 6.1, 0), (0, 0, 24))


def _ladder_side(
    side: int, half_width: float, step_depth: float, steps: Sequence[float]
) -> list[Object]:
    """`steps` are heights from 0 at the floor to 1 at the top."""
    parts = []
    for x in (-1, 1):
        foot = (x * half_width, side * 0.52, 0.02)
        head = (x * 0.20, side * 0.03, LADDER_HEIGHT)
        parts.append(tube("rail", [foot, head], 0.021, _ladder_wood(), roundness=2, curved=False))
    for step in steps:
        size = (2 * half_width - 0.20 * step, step_depth, 0.022)
        center = (0, side * (0.52 - 0.49 * step), LADDER_HEIGHT * step)
        parts.append(box("step", size, _ladder_wood(), center, bevel=0.003))
    return parts


@cache
def _ladder_wood() -> Material:
    return old_wood("ladder", (0.30, 0.20, 0.10), "z", 0.6, wear=0.6)


def _road_cases() -> list[Object]:
    return [
        *_road_case((7.0, 5.2, 0), -14, (0.95, 0.58, 0.60)),
        *_road_case((6.93, 5.24, 0.605), -4, (0.62, 0.44, 0.34)),
        *_road_case((5.0, 3.6, 0), 31, (0.60, 0.42, 0.38)),
    ]


def _road_case(location: Vec3, turn: float, size: Vec3) -> list[Object]:
    """Flight case with steel edges, ball corners, two latches and a handle."""
    width, depth, height = size
    lid = height * 0.62
    parts = [
        box("road case", size, _case_laminate(), (0, 0, height / 2), bevel=0.004),
        *_case_edges(size, lid),
    ]
    for x, y, z in product(
        (-width / 2, width / 2), (-depth / 2, depth / 2), (0.012, height - 0.012)
    ):
        parts.append(sphere("ball corner", 0.026, chrome(), (x, y, z), subdivisions=2))
    for x in (-width * 0.3, width * 0.3):
        center = (x, -depth / 2 - 0.005, lid + 0.013)
        parts.append(box("latch", (0.07, 0.008, 0.085), steel(), center, bevel=0.004))
    center = (0, -depth / 2 - 0.004, height * 0.30)
    parts.append(box("handle", (0.13, 0.008, 0.075), dark_steel(), center, bevel=0.004))
    return move(parts, location, (0, 0, turn))


def _case_edges(size: Vec3, lid: float) -> list[Object]:
    """Steel profiles along all edges and on both sides of the joint under the lid."""
    width, depth, height = size
    profile = 0.022
    x, y = width / 2 - profile / 2 + 0.003, depth / 2 - profile / 2 + 0.003
    levels = (profile / 2, lid, lid + 0.026, height - profile / 2)
    along_x, along_y = (width + 0.006, profile, profile), (profile, depth, profile)
    upright = (profile, profile, height)
    places = [
        *((along_x, (0, side, z)) for side in (-y, y) for z in levels),
        *((along_y, (side, 0, z)) for side in (-x, x) for z in levels),
        *((upright, (a, b, height / 2)) for a in (-x, x) for b in (-y, y)),
    ]
    return [box("case edge", edge, steel(), center, bevel=0.003) for edge, center in places]


@cache
def _case_laminate() -> Material:
    return paint(
        "case laminate",
        (0.030, 0.042, 0.050),
        0.45,
        wear=0.8,
        under=(0.22, 0.18, 0.12),
        dirt=0.7,
        scale=2,
    )


def _coiled_cable() -> list[Object]:
    rubber = flat("coiled cable", (0.01, 0.01, 0.01), 0.5)
    return [
        torus(
            "coil",
            0.20 - 0.012 * i,
            0.014,
            rubber,
            (6.15, 4.55, 0.018 + 0.022 * i),
            rotation=(tilt_x, tilt_y, 0),
            segments=48,
            tube_segments=8,
        )
        for i, (tilt_x, tilt_y) in enumerate(COIL_TILTS)
    ]


def _rolls_of_cloth() -> list[Object]:
    """Three rolls that lean on the back of the right wall."""
    parts = []
    for i, color in enumerate(((0.30, 0.27, 0.20), (0.10, 0.15, 0.17), (0.24, 0.12, 0.07))):
        foot = (4.45 + i * 0.17, 6.75 + 0.05 * i, 0.03)
        head = (4.33 + i * 0.13, 7.25, 3.3 - i * 0.35)
        cloth = fabric("rolled cloth", color, 0.9)
        parts.append(
            tube("roll", [foot, head], 0.055 - 0.008 * i, cloth, roundness=5, curved=False)
        )
    return parts
