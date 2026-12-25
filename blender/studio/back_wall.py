"""Things on the back wall: blackboard, clock, sockets and notes."""

import math
from random import Random

from bpy.types import Material, Object

from stage.curves import tube
from stage.materials import fabric, flat, paper
from stage.mesh import Vec3
from stage.shapes import ALONG_Y, box, cylinder
from stage.surface import Surface
from studio.layout import WALL_Y
from studio.materials import (
    beige_plastic,
    brown_wood,
    cable_rubber,
    dark_steel,
    matt_black,
    world_noise,
)

BOARD_LEFT, BOARD_RIGHT = -2.42, 0.30
BOARD_BOTTOM, BOARD_TOP = 1.74, 2.98
BOARD_WIDTH, BOARD_HEIGHT = BOARD_RIGHT - BOARD_LEFT, BOARD_TOP - BOARD_BOTTOM
BOARD_CENTER = (
    (BOARD_LEFT + BOARD_RIGHT) / 2,
    WALL_Y - 0.062,
    (BOARD_BOTTOM + BOARD_TOP) / 2,
)
# where the site draws the chalk
BOARD_SURFACE = (BOARD_CENTER[0], BOARD_CENTER[1] - 0.0165, BOARD_CENTER[2])

CLOCK = (2.05, WALL_Y - 0.06, 2.72)

# (x, z, width, height, tilt in degrees)
NOTES = (
    (2.62, 1.92, 0.21, 0.30, 3),
    (2.90, 1.86, 0.15, 0.21, -5),
    (2.70, 1.58, 0.15, 0.10, 6),
    (2.96, 1.60, 0.13, 0.18, 2),
    (-2.60, 1.62, 0.15, 0.21, -4),
)
NOTE_COLORS = ((0.62, 0.57, 0.42), (0.55, 0.55, 0.50), (0.58, 0.46, 0.20))


def blackboard() -> list[Object]:
    """The board with its frame and tray. The chalk drawings on it belong to the site."""
    x, y, z = BOARD_CENTER
    parts = [
        box(
            "blackboard",
            (BOARD_WIDTH, 0.03, BOARD_HEIGHT),
            _wiped_board(),
            BOARD_CENTER,
            bevel=0.002,
        )
    ]
    upright, level = (0.055, 0.05, BOARD_HEIGHT + 0.11), (BOARD_WIDTH, 0.05, 0.055)
    for side in (BOARD_LEFT - 0.027, BOARD_RIGHT + 0.027):
        parts.append(box("board frame", upright, brown_wood("z"), (side, y, z)))
    for edge in (BOARD_BOTTOM - 0.027, BOARD_TOP + 0.027):
        parts.append(box("board frame", level, brown_wood("x"), (x, y, edge)))
    tray = (x, y - 0.06, BOARD_BOTTOM - 0.05)
    parts.append(box("chalk tray", (1.5, 0.09, 0.018), brown_wood("x"), tray, bevel=0.005))
    return [*parts, *_chalk_and_rag()]


def _chalk_and_rag() -> list[Object]:
    chance = Random(11)
    x, y, _ = BOARD_CENTER
    chalk = flat("chalk", (0.7, 0.7, 0.66), 0.9)
    parts = []
    for _ in range(6):
        length = chance.uniform(0.03, 0.07)
        center = (x + chance.uniform(-0.6, 0.6), y - 0.07, BOARD_BOTTOM - 0.034)
        turn = chance.uniform(-25, 25)
        parts.append(
            cylinder(
                "chalk", 0.006, length, chalk, center, rotation=(0, 90, turn), segments=10, bevel=0
            )
        )
    cloth = fabric("rag", (0.16, 0.15, 0.12))
    center = (x + 0.45, y - 0.065, BOARD_BOTTOM - 0.022)
    rag = box(
        "rag",
        (0.14, 0.06, 0.035),
        cloth,
        center,
        rotation=(0, 0, 6),
        bevel=0.012,
        bevel_segments=3,
    )
    return [*parts, rag]


def _wiped_board() -> Material:
    """Dark green with clouds of old chalk, most of it at the lower edge."""
    surface = Surface("blackboard")
    height = surface.component(surface.world_position(), "Z")
    smears = world_noise(surface, 1.5, 9, 0.62, stretch=(1, 1, 2.2), distortion=2.2)
    strokes = world_noise(surface, 1.2, 8, 0.7, stretch=(3, 1, 12), distortion=1.0)
    grains = world_noise(surface, 40, 6, 0.7)
    base = surface.ramp(
        world_noise(surface, 0.9, 8, 0.6),
        [(0.3, (0.010, 0.020, 0.016)), (0.7, (0.020, 0.036, 0.029))],
    )
    wiped = surface.smooth_range(strokes, 0.52, 0.76) * 0.16
    settled = surface.smooth_range(height, BOARD_BOTTOM + 0.30, BOARD_BOTTOM) * 0.16
    chalk = surface.smooth_range(smears, 0.46, 0.74) * 0.26 + (wiped + settled)
    surface.set(
        color=surface.mix(chalk * (grains + 0.35), base, (0.42, 0.44, 0.40)), roughness=0.72
    )
    surface.bump(grains, 0.08, 0.001)
    return surface.material


def wall_clock() -> list[Object]:
    """Clock without numerals."""
    x, y, z = CLOCK
    white = flat("dial", (0.52, 0.50, 0.42), 0.6)
    dial = (x, y - 0.025, z)
    parts = [
        cylinder(
            "clock", 0.17, 0.05, dark_steel(), CLOCK, rotation=ALONG_Y, segments=56, bevel=0.012
        ),
        cylinder("dial", 0.150, 0.01, white, dial, rotation=ALONG_Y, segments=56, bevel=0),
    ]
    for hour in range(12):
        size = (0.006, 0.003, 0.022 if hour % 3 else 0.034)
        parts.append(_on_dial("hour mark", size, 30 * hour, distance=0.125, height=0.031))
    for angle, length, width in ((68, 0.075, 0.009), (228, 0.115, 0.006)):
        size = (width, 0.003, length)
        parts.append(_on_dial("hand", size, angle, distance=length * 0.42, height=0.034))
    return parts


def _on_dial(name: str, size: Vec3, angle: float, *, distance: float, height: float) -> Object:
    """Black bar that points away from the middle, the angle clockwise from 12 o'clock."""
    x, y, z = CLOCK
    around = math.radians(angle)
    center = (x + math.sin(around) * distance, y - height, z + math.cos(around) * distance)
    return box(name, size, matt_black(), center, rotation=(0, angle, 0), bevel=0)


def sockets() -> list[Object]:
    parts = [
        box("socket", (0.085, 0.03, 0.085), beige_plastic(), (x, WALL_Y - 0.045, 0.98), bevel=0.01)
        for x in (1.9, 2.02, -2.45)
    ]
    wire = [
        (2.02, WALL_Y - 0.06, 0.95),
        (2.06, WALL_Y - 0.12, 0.6),
        (1.9, WALL_Y - 0.2, 0.2),
        (1.4, WALL_Y - 0.5, 0.03),
    ]
    return [*parts, tube("socket wire", wire, 0.006, cable_rubber(), roundness=2)]


def pinned_notes() -> list[Object]:
    chance = Random(11)
    red = flat("pin", (0.45, 0.03, 0.02), 0.3)
    parts = []
    for x, z, width, height, tilt in NOTES:
        # the lower edge stands off the wall a little
        turn = (chance.uniform(1, 4), tilt, 0)
        sheet = paper("note", chance.choice(NOTE_COLORS))
        center, pin = (x, WALL_Y - 0.040, z), (x, WALL_Y - 0.046, z + height * 0.43)
        parts += [
            box("note", (width, 0.0012, height), sheet, center, rotation=turn, bevel=0),
            cylinder("pin", 0.005, 0.008, red, pin, rotation=ALONG_Y, segments=12),
        ]
    return parts
