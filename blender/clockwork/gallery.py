"""The wooden gallery in front of the wheels, with its railing and three steps up from the floor."""

from itertools import pairwise
from random import Random

from bpy.types import Object

from clockwork.materials import snowy_wood
from stage.mesh import Vec3
from stage.shapes import beam, box

DECK_TOP = 0.86
DECK_FRONT, DECK_BACK = 6.62, 8.92
DECK_LEFT, DECK_RIGHT = -4.55, 4.75

RAIL_Y = DECK_FRONT + 0.10
POST_HEIGHT = 1.955
POSTS = (-3.5, -2.3, -1.1, 0.10, 1.30, 2.5, 3.7)
# left and right end of each piece of the railing, the one at GATE is left open
SPANS = tuple(pairwise((-4.5, *POSTS, 4.7)))
GATE = (0.10, 1.30)

STAIRS_LEFT, STAIRS_RIGHT = 0.16, 1.24


def gallery() -> tuple[list[Object], list[Object]]:
    """The structure, and the posts and rails that the camera passes closely."""
    chance = Random(14)
    planks, railing = _deck(chance), _railing(chance)
    return [*planks, *_railing_braces(), *_stairs(chance), *_deck_legs()], railing


def _deck(chance: Random) -> list[Object]:
    parts = []
    depth = DECK_BACK - DECK_FRONT
    left = DECK_LEFT
    while left < DECK_RIGHT:
        width = chance.uniform(0.17, 0.24)
        size = (width - 0.010, depth + chance.uniform(-0.05, 0.06), 0.045)
        height = DECK_TOP - 0.022 + chance.uniform(-0.005, 0.005)
        center = (left + width / 2, DECK_FRONT + depth / 2, height)
        turn = (chance.uniform(-0.25, 0.25), chance.uniform(-0.7, 0.7), chance.uniform(-0.3, 0.3))
        parts.append(box("plank", size, snowy_wood("y"), center, rotation=turn, bevel=0.006))
        left += width
    for y in (DECK_FRONT + 0.07, DECK_BACK - 0.10):
        center = (0.1, y, DECK_TOP - 0.13)
        parts.append(box("sill", (9.3, 0.10, 0.17), snowy_wood("x"), center, bevel=0.01))
    return parts


def _railing(chance: Random) -> list[Object]:
    """Crooked posts, each with a cap for a lantern, and two rails between them."""
    parts = []
    height = POST_HEIGHT - 0.02
    for x in POSTS:
        turn = (chance.uniform(-0.5, 0.5), chance.uniform(-0.6, 0.6), chance.uniform(-3, 3))
        parts += [
            box(
                "rail post",
                (0.095, 0.095, height),
                snowy_wood("z"),
                (x, RAIL_Y, height / 2),
                rotation=turn,
                bevel=0.010,
                bevel_segments=3,
            ),
            box(
                "post cap",
                (0.17, 0.17, 0.035),
                snowy_wood("x"),
                (x, RAIL_Y, POST_HEIGHT - 0.018),
                rotation=(0, 0, chance.uniform(-4, 4)),
            ),
        ]
    for left, right in SPANS:
        if (left, right) == GATE:
            continue
        for z, thickness in ((1.80, 0.085), (1.36, 0.065)):
            size = (right - left - 0.02, 0.045, thickness)
            center = ((left + right) / 2, RAIL_Y - 0.01, z + chance.uniform(-0.008, 0.008))
            turn = (chance.uniform(-2, 2), chance.uniform(-0.5, 0.5), 0)
            parts.append(box("rail", size, snowy_wood("x"), center, rotation=turn))
    return parts


def _railing_braces() -> list[Object]:
    y = RAIL_Y + 0.03
    return [
        beam(
            "rail brace",
            (left + 0.06, y, 0.95),
            (right - 0.06, y, 1.76),
            (0.05, 0.022),
            snowy_wood("z"),
        )
        for left, right in (SPANS[1], SPANS[6])
    ]


def step_center(step: int) -> Vec3:
    """Steps are counted from the top."""
    x = (STAIRS_LEFT + STAIRS_RIGHT) / 2
    return x, DECK_FRONT - 0.16 - 0.29 * step, DECK_TOP - 0.22 - 0.215 * step


def _stairs(chance: Random) -> list[Object]:
    size = (STAIRS_RIGHT - STAIRS_LEFT - 0.04, 0.30, 0.05)
    parts = []
    for step in range(3):
        turn = (chance.uniform(-1, 1), 0, chance.uniform(-0.7, 0.7))
        parts.append(
            box("step", size, snowy_wood("x"), step_center(step), rotation=turn, bevel=0.010)
        )
    for x in (STAIRS_LEFT + 0.02, STAIRS_RIGHT - 0.02):
        foot, head = (x, DECK_FRONT - 1.02, 0.02), (x, DECK_FRONT + 0.02, DECK_TOP - 0.06)
        parts.append(beam("stringer", foot, head, (0.20, 0.045), snowy_wood("z")))
    return parts


def _deck_legs() -> list[Object]:
    parts = []
    height = DECK_TOP - 0.2
    y = DECK_FRONT + 0.1
    for x in (-4.3, -2.9, -0.5, 1.9, 3.1, 4.4):
        lean = 0.9 if x < 3 else -0.9
        center = (x, y + 0.02, height / 2)
        parts += [
            box("deck leg", (0.12, 0.12, height), snowy_wood("z"), center, bevel=0.01),
            beam("strut", (x, y, 0.05), (x + lean, y, height), (0.09, 0.03), snowy_wood("z")),
        ]
    return parts
