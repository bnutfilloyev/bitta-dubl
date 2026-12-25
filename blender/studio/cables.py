"""Cables behind the monitors, down to the floor and in loops under the desk."""

import math
from random import Random

from bpy.types import Material, Object
from mathutils import Vector

from stage.curves import tube
from stage.materials import flat
from stage.mesh import Vec3
from stage.shapes import box
from studio.layout import DESK_BACK, DESK_FRONT, DESK_HEIGHT, MONITORS
from studio.materials import beige_plastic, cable_rubber

SIGNAL_COLORS = (
    (0.30, 0.02, 0.02),
    (0.32, 0.26, 0.03),
    (0.40, 0.40, 0.38),
    (0.008, 0.008, 0.009),
    (0.03, 0.05, 0.12),
)
# height of the middle of a cable that lies on the floorboards
ON_FLOOR = 0.038


def studio_cables() -> list[Object]:
    chance = Random(6)
    return [
        *_monitor_cables(chance),
        *_signal_cables(chance),
        *_loops_on_floor(chance),
        _power_cable(),
        _headphone_cable(),
    ]


def _monitor_cables(chance: Random) -> list[Object]:
    """Three from each monitor to the floor behind the desk, one of them thicker."""
    parts = []
    for x in MONITORS:
        for i in range(3):
            start = (x + chance.uniform(-0.1, 0.1), 6.80, DESK_HEIGHT + chance.uniform(0.1, 0.3))
            end = (x + chance.uniform(-0.5, 0.5), 7.25 + chance.uniform(-0.1, 0.2), 0.05)
            parts.append(
                _hanging_cable(
                    chance,
                    start,
                    end,
                    cable_rubber(),
                    sag=0.12,
                    radius=0.0050 if i else 0.0070,
                    unrest=0.06,
                    bends=7,
                )
            )
    return parts


def _signal_cables(chance: Random) -> list[Object]:
    """Thin coloured ones between the recorders, and from the desk to the floor."""
    parts = []
    for i, color in enumerate(SIGNAL_COLORS):
        rubber = flat("signal cable", color, 0.4)
        parts += [
            _hanging_cable(
                chance,
                (1.62 + 0.03 * i, 6.62, DESK_HEIGHT + 0.05),
                (2.18 + 0.05 * i, 6.72, DESK_HEIGHT + 0.22),
                rubber,
                sag=-0.06 - 0.02 * i,
                radius=0.0036,
                unrest=0.035,
                bends=6,
            ),
            _hanging_cable(
                chance,
                (0.9 + i * 0.1, 6.96, DESK_HEIGHT + 0.02),
                (-0.3 + i * 0.45, 7.30, 0.06),
                rubber,
                sag=0.30,
                radius=0.0042,
                unrest=0.07,
                bends=8,
            ),
        ]
    return parts


def _hanging_cable(
    chance: Random,
    start: Vec3,
    end: Vec3,
    material: Material,
    *,
    sag: float,
    radius: float,
    unrest: float,
    bends: int,
) -> Object:
    """`unrest` is how far a bend may lie from the clean curve. A negative sag makes an arch."""
    first, last = Vector(start), Vector(end)
    points = [first]
    for i in range(1, bends):
        u = i / bends
        x, y, z = first.lerp(last, u)
        x += chance.uniform(-unrest, unrest)
        y += chance.uniform(-unrest, unrest)
        z += chance.uniform(-unrest, unrest) * 0.4 - sag * 4 * u * (1 - u)
        points.append((x, y, max(0.036, z)))
    return tube("cable", [*points, last], radius, material, roundness=2)


def _loops_on_floor(chance: Random) -> list[Object]:
    parts = []
    for _ in range(7):
        x, y = chance.uniform(-0.4, 1.9), chance.uniform(6.1, 6.8)
        radius = chance.uniform(0.10, 0.20)
        loop = []
        for step in range(24):
            angle, distance = step * 0.9, radius * (1 + 0.03 * step)
            # the turns lie over each other
            z = 0.040 + 0.006 * (step % 3)
            loop.append((x + math.cos(angle) * distance, y + math.sin(angle) * radius * 0.8, z))
        parts.append(tube("loop", loop, 0.0055, cable_rubber(), roundness=2))
    return parts


def _power_cable() -> Object:
    """Over the front edge of the desk and along the floor to the stage."""
    line = [
        (0.78, DESK_BACK - 0.55, DESK_HEIGHT + 0.008),
        (0.80, DESK_FRONT + 0.06, DESK_HEIGHT + 0.008),
        (0.80, DESK_FRONT - 0.008, DESK_HEIGHT - 0.01),
        (0.76, DESK_FRONT - 0.03, 0.45),
        (0.62, DESK_FRONT - 0.16, 0.06),
        (0.10, 5.45, ON_FLOOR),
        (-0.9, 5.3, ON_FLOOR),
        (-2.0, 4.6, ON_FLOOR),
        (-2.75, 3.85, ON_FLOOR),
    ]
    return tube("power cable", line, 0.0055, cable_rubber(), roundness=2)


def _headphone_cable() -> Object:
    on_desk = DESK_HEIGHT + 0.005
    line = [
        (-0.30, 6.02, DESK_HEIGHT + 0.008),
        (-0.18, 5.93, on_desk),
        (-0.06, 5.98, on_desk),
        (-0.10, 6.12, on_desk),
        (0.06, 6.20, on_desk),
        (0.20, 6.12, on_desk),
        (0.22, 6.32, DESK_HEIGHT + 0.06),
    ]
    return tube("headphone cable", line, 0.0025, cable_rubber(), roundness=2)


def power_strip() -> Object:
    center = (0.55, 5.62, 0.052)
    return box("power strip", (0.34, 0.055, 0.035), beige_plastic(), center, rotation=(0, 0, 14))
