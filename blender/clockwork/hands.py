"""The two hands. They are only ever seen against the light, so their outline has to be clear."""

import math
from functools import cache

from bpy.types import Material, Object

from clockwork.materials import aged_metal, brass
from clockwork.train import DIAL, Depth
from clockwork.wheel_shapes import Point, hub, turned
from stage.mesh import move
from stage.shapes import ALONG_Y, extrude, torus


def dial_angle(hours: float) -> float:
    """Where a number stands. Seen from inside, the clock runs counter-clockwise."""
    return math.pi / 2 + hours * math.pi / 6


def minute_hand() -> list[Object]:
    """Points at twelve, with a ring as counterweight at the other end."""
    tail = [(-0.52, -0.05), (-0.60, 0), (-0.52, 0.05), (-0.38, 0.022), (0, 0.030)]
    tail += [(0, -0.030), (-0.38, -0.022)]
    cap = [(0, 0.03), (0.07, 0.03), (0.085, 0.02), (0.085, -0.02)]
    parts = [
        extrude(
            "minute hand",
            _blade(2.20, width=0.100, start=0.08, spade=0.225),
            0.032,
            _hand_metal(),
            bevel=0.005,
        ),
        extrude("minute hand tail", tail, 0.022, _hand_metal(), bevel=0.004),
        torus(
            "minute hand ring",
            0.085,
            0.016,
            _hand_metal(),
            (-0.50, 0, 0),
            rotation=ALONG_Y,
            segments=36,
            tube_segments=8,
        ),
        hub("minute hand cap", cap, brass()),
    ]
    return _on_dial(parts, Depth.MINUTE_HAND, hours=12)


def hour_hand() -> list[Object]:
    """Points at ten."""
    tail = [(-0.24, -0.035), (-0.30, 0), (-0.24, 0.035), (0, 0.035), (0, -0.035)]
    cap = [(0, 0.02), (0.12, 0.02), (0.135, 0.012), (0.135, -0.02)]
    parts = [
        extrude(
            "hour hand",
            _blade(1.50, width=0.150, start=0.10, spade=0.370),
            0.034,
            _hand_metal(),
            bevel=0.005,
        ),
        extrude("hour hand tail", tail, 0.026, _hand_metal(), bevel=0.004),
        hub("hour hand cap", cap, _hand_metal()),
    ]
    return _on_dial(parts, Depth.HOUR_HAND, hours=10)


def _blade(length: float, width: float, start: float, spade: float) -> list[Point]:
    """Outline along +x: a blade that swells outwards, a collar and a pointed spade."""
    collar = length * 0.60
    neck = width * 0.42
    upper = [
        (start, width * 0.30),
        (collar - 0.16, width * 0.5),
        (collar - 0.10, width * 0.80),
        (collar - 0.06, width * 0.80),
        (collar - 0.03, neck),
        (collar + 0.02, neck),
    ]
    steps = 14
    for i in range(1, steps):
        t = i / steps
        leaf = spade / 2 * math.sin(math.pi * t**0.62) ** 0.8
        x = collar + 0.02 + (length - collar - 0.02) * t
        upper.append((x, max(neck * (1 - t), leaf)))
    lower = [(x, -z) for x, z in reversed(upper)]
    return [*upper, (length, 0), *lower]


@cache
def _hand_metal() -> Material:
    color, grime, rust = (0.13, 0.13, 0.125), (0.035, 0.04, 0.042), (0.14, 0.07, 0.035)
    return aged_metal("hand metal", color, grime, rust, 0.42, metallic=0.75, rusting=0.25)


def _on_dial(parts: list[Object], y: float, hours: float) -> list[Object]:
    x, _, z = DIAL
    return move(parts, (x, y, z), turned(dial_angle(hours)))
