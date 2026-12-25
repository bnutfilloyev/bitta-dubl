"""The long desk of the editor, made of two tops on steel legs."""

from random import Random

from bpy.types import Object

from stage.shapes import box
from studio.layout import DESK_BACK, DESK_FRONT, DESK_HEIGHT, DESK_LEFT, DESK_RIGHT
from studio.materials import dark_steel, desk_varnish, old_wood, yellowed_paper

LENGTH, DEPTH = DESK_RIGHT - DESK_LEFT, DESK_BACK - DESK_FRONT
CENTER_X, CENTER_Y = (DESK_LEFT + DESK_RIGHT) / 2, (DESK_FRONT + DESK_BACK) / 2

# (x, y, turn) of the script pages; the site writes on the top one of each pile
SHEETS = ((-1.17, 6.02, 9), (0.33, 6.00, -11), (1.33, 5.99, 7))
SHEETS_IN_PILE = 6
SHEET_TOP = DESK_HEIGHT + 0.0092


def desk_top() -> list[Object]:
    size = (LENGTH / 2 - 0.003, DEPTH, 0.036)
    # the two tops do not meet quite straight
    halves = [
        box(
            "desk top",
            size,
            desk_varnish(),
            (CENTER_X + side * LENGTH / 4, CENTER_Y, DESK_HEIGHT - 0.018),
            rotation=(0, 0, side * 0.12),
            bevel=0.006,
            bevel_segments=3,
        )
        for side in (-1, 1)
    ]
    front = (CENTER_X, DESK_FRONT + 0.06, DESK_HEIGHT - 0.092)
    apron = box("apron", (LENGTH - 0.16, 0.022, 0.11), desk_varnish(), front, bevel=0.004)
    return [*halves, apron]


def desk_frame() -> list[Object]:
    wood = old_wood("back panel", (0.13, 0.068, 0.034), "x", 0.5, wear=0.5)
    panel = (CENTER_X, DESK_BACK - 0.22, 0.47)
    parts = [box("back panel", (LENGTH - 0.2, 0.016, 0.42), wood, panel, bevel=0.003)]
    leg_height = DESK_HEIGHT - 0.04
    for x in (DESK_LEFT + 0.07, CENTER_X - 0.06, CENTER_X + 0.06, DESK_RIGHT - 0.07):
        for y in (DESK_FRONT + 0.09, DESK_BACK - 0.07):
            center = (x, y, leg_height / 2 + 0.02)
            parts.append(box("leg", (0.036, 0.036, leg_height), dark_steel(), center, bevel=0.004))
        rail = (0.028, DEPTH - 0.16, 0.028)
        parts.append(box("rail", rail, dark_steel(), (x, CENTER_Y, 0.16), bevel=0.003))
    return parts


def script_sheets() -> list[Object]:
    chance = Random(11)
    parts = []
    for x, y, turn in SHEETS:
        for i in range(SHEETS_IN_PILE):
            center = (
                x + chance.uniform(-0.012, 0.012),
                y + chance.uniform(-0.01, 0.01),
                DESK_HEIGHT + 0.0012 + i * 0.0013,
            )
            skew = chance.uniform(-6, 6)
            if i == SHEETS_IN_PILE - 1:
                # the site draws its page at the exact angle
                skew = 0
            parts.append(
                box(
                    "script sheet",
                    (0.21, 0.285, 0.0012),
                    yellowed_paper(),
                    center,
                    rotation=(0, 0, turn + skew),
                    bevel=0,
                )
            )
    return parts
