"""The part that ticks: a pointed wheel, the anchor over it and the pendulum on the anchor.

The teeth just clear the anchor over its whole swing. Change the outline of one only with the other.
"""

import math

from bpy.types import Object

from clockwork.materials import brass, dark_brass, light_iron, snowy_wood
from clockwork.train import THIRD_WHEEL, Depth
from clockwork.wheel_shapes import Point, bolts, cut_ring, hub, polar, spoke_outline, turned
from stage.mesh import move
from stage.shapes import ALONG_Y, box, cylinder, extrude, lathe, sphere

TEETH = 20
# the anchor spans five and a half teeth: half of that to each side
HALF_SPAN = math.radians(49.5)
# from the arbor to the points where the pallets touch
PALLET_RADIUS = 0.74

ARBOR_X, ARBOR_Z = THIRD_WHEEL.center
PENDULUM_PIVOT = (ARBOR_X, Depth.PENDULUM, ARBOR_Z + PALLET_RADIUS / math.cos(HALF_SPAN))
# middle of the bob
BOB_HEIGHT = 1.58


def escape_wheel() -> list[Object]:
    spoke = spoke_outline(0.08, PALLET_RADIUS - 0.208, (0.060, 0.036), 0.035)
    profile = [(0, 0.10), (0.035, 0.10), (0.045, 0.09), (0.045, 0.055)]
    profile += [(0.11, 0.05), (0.125, 0.035), (0.125, -0.02)]
    parts = [
        cut_ring(
            "escape wheel", _pointed_teeth(), PALLET_RADIUS - 0.215, 0.055, brass(), bevel=0.004
        ),
        *(
            extrude(
                "escape wheel spoke",
                spoke,
                0.045,
                brass(),
                rotation=turned(math.tau * i / 5),
                bevel=0.004,
            )
            for i in range(5)
        ),
        hub("escape wheel hub", profile, dark_brass()),
        *bolts(0.09, 5, -0.05, light_iron(), size=0.010, start=0.3),
    ]
    # half a tooth back, so that one stands at the right pallet while the left one is free
    turn = turned(-math.pi / TEETH)
    return move(parts, (ARBOR_X, Depth.ESCAPEMENT, ARBOR_Z), turn)


def _pointed_teeth() -> list[Point]:
    """Steep on the side that meets the pallets, with a hollow back."""
    outline = []
    for tooth in range(TEETH):
        tip = math.pi / 2 + HALF_SPAN + math.tau * tooth / TEETH
        for behind in (15.5, 11.5, 8, 5.5, 4.2, 3.2, 1.8, 1.0, 0):
            radius = 0.606 + 0.094 * (1 - behind / 15.5) ** 2.4
            outline.append(polar(radius, tip - math.radians(behind)))
    return outline


def pendulum() -> list[Object]:
    """The anchor and everything below it, in one stiff piece."""
    return move([*_anchor(), *_rod(), *_bob()], PENDULUM_PIVOT)


def _anchor() -> list[Object]:
    y = Depth.ESCAPEMENT - Depth.PENDULUM
    # the left pallet, seen from the pivot
    x, z = polar(PALLET_RADIUS, math.pi / 2 + HALF_SPAN)
    z -= PALLET_RADIUS / math.cos(HALF_SPAN)
    outer = [(x - 0.035, z - 0.012), (x - 0.085, z + 0.06), (x - 0.10, z + 0.22)]
    outer += [(x + 0.02, z + 0.42), (-0.30, -0.055), (-0.13, 0.055), (0, 0.085)]
    inner = [(0, -0.085), (-0.17, -0.12), (x + 0.13, z + 0.30), (x + 0.045, z + 0.15)]
    inner += [(x + 0.055, z + 0.06)]
    outline = [*outer, *_mirrored(outer[-2::-1]), *_mirrored(inner[::-1]), *inner[1:]]
    profile = [(0, 0.10), (0.045, 0.10), (0.055, 0.085), (0.055, 0.05)]
    profile += [(0.115, 0.045), (0.125, 0.03), (0.125, -0.03)]
    return [
        extrude("anchor", outline[::-1], 0.085, light_iron(), (0, y, 0), bevel=0.008),
        hub("anchor hub", profile, brass(), y=y - 0.02),
    ]


def _mirrored(points: list[Point]) -> list[Point]:
    return [(-x, z) for x, z in points]


def _rod() -> list[Object]:
    length = PENDULUM_PIVOT[2] - BOB_HEIGHT
    wood = length - 0.36
    clasp = (0.066, 0.030, 0.16)
    lower_clasp = (0.066, 0.030, 0.22)
    middle = (0, 0, -wood / 2 - 0.02)
    return [
        box("rod", (0.050, 0.022, wood), snowy_wood("z"), middle, bevel=0.005),
        box("rod clasp", clasp, brass(), (0, 0, -0.12), bevel=0.006),
        box("rod clasp", lower_clasp, brass(), (0, 0, -length + 0.52), bevel=0.006),
    ]


def _bob() -> list[Object]:
    """Brass disc with an engraved star. The nut below it sets the pace of the clock."""
    height = BOB_HEIGHT - PENDULUM_PIVOT[2]
    profile = [(0, 0.105), (0.05, 0.105), (0.055, 0.085), (0.115, 0.083), (0.125, 0.098)]
    profile += [(0.145, 0.098), (0.155, 0.080), (0.27, 0.062), (0.285, 0.074), (0.305, 0.074)]
    profile += [(0.32, 0.054), (0.385, 0.020), (0.405, 0), (0.385, -0.02)]
    nut = (0, 0, height - 0.46)
    return [
        lathe("bob", profile, brass(), (0, 0, height), rotation=ALONG_Y, segments=88),
        cylinder("nut", 0.040, 0.06, dark_brass(), nut, segments=10, bevel=0.006),
        cylinder("screw", 0.013, 0.24, light_iron(), nut, segments=14),
        sphere("finial", 0.030, brass(), (0, 0, height - 0.59), subdivisions=3),
        *_star(height),
    ]


def _star(height: float) -> list[Object]:
    """Twelve strips, each from one point of a circle to the fourth point after it."""
    strips = []
    for i in range(12):
        start_x, start_z = polar(0.265, math.tau * i / 12)
        end_x, end_z = polar(0.265, math.tau * (i + 4) / 12)
        size = (math.dist((start_x, start_z), (end_x, end_z)), 0.012, 0.008)
        middle = ((start_x + end_x) / 2, -0.070, height + (start_z + end_z) / 2)
        turn = turned(math.atan2(end_z - start_z, end_x - start_x))
        strips.append(box("star", size, dark_brass(), middle, rotation=turn, bevel=0.002))
    return strips
