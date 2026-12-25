"""The tall window and everything around it: heating, curtain, a plant and the city outside."""

import math
from random import Random

from bpy.types import Object

from stage.curves import tube
from stage.materials import fabric, flat, plaster
from stage.scenery import backdrop
from stage.shapes import ALONG_X, box, curtain, cylinder, lathe, sphere
from studio.layout import (
    WALL_Y,
    WINDOW_BOTTOM,
    WINDOW_CENTER,
    WINDOW_LEFT,
    WINDOW_RIGHT,
    WINDOW_TOP,
)
from studio.materials import dark_steel, window_paint

WIDTH, HEIGHT = WINDOW_RIGHT - WINDOW_LEFT, WINDOW_TOP - WINDOW_BOTTOM
MIDDLE = (WINDOW_BOTTOM + WINDOW_TOP) / 2


def window_joinery() -> list[Object]:
    return [*_reveal(), *_casing(), *_sashes(), _window_sill()]


def _reveal() -> list[Object]:
    """Boards that line the opening through the depth of the wall."""
    y = WALL_Y + 0.13
    upright, level = (0.05, 0.30, HEIGHT + 0.1), (WIDTH + 0.1, 0.30, 0.05)
    parts = []
    for x in (WINDOW_LEFT - 0.03, WINDOW_RIGHT + 0.03):
        parts.append(box("reveal", upright, window_paint(), (x, y, MIDDLE), bevel=0.004))
    for z in (WINDOW_BOTTOM - 0.02, WINDOW_TOP + 0.02):
        parts.append(box("reveal", level, window_paint(), (WINDOW_CENTER, y, z), bevel=0.004))
    return parts


def _casing() -> list[Object]:
    """Flat boards on the wall that cover the joint."""
    y = WALL_Y - 0.045
    parts = []
    for x in (WINDOW_LEFT - 0.05, WINDOW_RIGHT + 0.05):
        parts.append(box("casing", (0.10, 0.035, HEIGHT + 0.24), window_paint(), (x, y, MIDDLE)))
    top = (WINDOW_CENTER, y, WINDOW_TOP + 0.06)
    parts.append(box("casing", (WIDTH + 0.22, 0.035, 0.11), window_paint(), top))
    return parts


def _sashes() -> list[Object]:
    """Two casements that meet in the middle, with a fanlight above and thin glazing bars."""
    y = WALL_Y + 0.12
    stiles = (WINDOW_LEFT + 0.03, WINDOW_CENTER - 0.032, WINDOW_CENTER + 0.032, WINDOW_RIGHT - 0.03)
    rails = (WINDOW_BOTTOM + 0.03, 2.62, WINDOW_TOP - 0.03)
    parts = []
    for x in stiles:
        parts.append(
            box("stile", (0.055, 0.05, HEIGHT), window_paint(), (x, y, MIDDLE), bevel=0.006)
        )
    for z in rails:
        parts.append(
            box("rail", (WIDTH, 0.05, 0.06), window_paint(), (WINDOW_CENTER, y, z), bevel=0.006)
        )
    for z in (1.50, 2.06, 3.04):
        center = (WINDOW_CENTER, y, z)
        parts.append(box("glazing bar", (WIDTH, 0.03, 0.028), window_paint(), center, bevel=0.004))
    return parts


def _window_sill() -> Object:
    center = (WINDOW_CENTER, WALL_Y - 0.12, WINDOW_BOTTOM - 0.03)
    size = (WIDTH + 0.30, 0.30, 0.045)
    return box("window sill", size, window_paint(), center, bevel=0.014, bevel_segments=3)


def radiator() -> list[Object]:
    """Cast-iron ribs under the window, two pipes through them and the riser beside them."""
    y = WALL_Y - 0.15
    parts = []
    for i in range(11):
        center = (WINDOW_CENTER - 0.42 + i * 0.084, y, 0.46)
        parts.append(
            box("rib", (0.062, 0.13, 0.56), window_paint(), center, bevel=0.028, bevel_segments=3)
        )
    for z in (0.24, 0.68):
        center = (WINDOW_CENTER + 0.02, y, z)
        parts.append(
            cylinder("pipe", 0.017, 1.5, window_paint(), center, rotation=ALONG_X, segments=14)
        )
    riser = (WINDOW_LEFT - 0.40, WALL_Y - 0.10, 1.3)
    parts.append(cylinder("riser", 0.017, 2.6, window_paint(), riser, segments=14))
    return parts


def curtain_on_rod() -> list[Object]:
    cloth = fabric("curtain", (0.34, 0.34, 0.27), 0.9, weave=500, sheen=0.4)
    rod = (WINDOW_CENTER, WALL_Y - 0.13, 3.60)
    return [
        curtain(
            "curtain",
            (0.52, 2.75),
            cloth,
            (WINDOW_LEFT - 0.10, WALL_Y - 0.14, 0.82),
            folds=5,
            fold_depth=0.055,
            seed=5,
            cells=(70, 24),
        ),
        cylinder("curtain rod", 0.012, 2.1, dark_steel(), rod, rotation=ALONG_X, segments=12),
    ]


def potted_plant() -> list[Object]:
    """Stands on the window sill."""
    chance = Random(11)
    terracotta = plaster("terracotta", (0.40, 0.19, 0.10), 0.8, scale=4, cracks=0.2)
    green = flat("leaf", (0.03, 0.075, 0.035), 0.5)
    x, y, z = WINDOW_RIGHT - 0.28, WALL_Y - 0.10, WINDOW_BOTTOM + 0.14
    outside = [(0, 0), (0.07, 0), (0.095, 0.15), (0.105, 0.15), (0.105, 0.175)]
    inside = [(0.09, 0.175), (0.085, 0.15), (0, 0.145)]
    pot = (x, y, WINDOW_BOTTOM - 0.006)
    parts = [lathe("pot", outside + inside, terracotta, pot, segments=32)]

    for _ in range(16):
        angle, length = chance.uniform(0, math.tau), chance.uniform(0.16, 0.42)
        reach_x, reach_y = math.cos(angle) * length, math.sin(angle) * length
        bend = (x + reach_x * 0.2, y + reach_y * 0.1, z + length * 0.6)
        tip = (x + reach_x * 0.55, y + reach_y * 0.28 - 0.03, z + length * 0.75)
        turn = (chance.uniform(-50, 50), chance.uniform(-40, 40), math.degrees(angle))
        parts += [
            tube("stem", [(x, y, z), bend, tip], 0.004, green, roundness=1),
            sphere("leaf", 0.05, green, tip, rotation=turn, scale=(1, 0.55, 0.12), subdivisions=2),
        ]
    return parts


def night_city() -> Object:
    """Painted cloth behind the window."""
    return backdrop(
        "nightcity.png",
        (9.6, 3.2),
        (-5.75, 10.5, 0.95),
        brightness=0.42,
        tint=(0.62, 0.86, 1.15),
        glow=0.85,
    )
