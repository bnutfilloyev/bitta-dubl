"""The director's chair: oak, black canvas and the lettering on its back. It faces -y."""

import math
from functools import cache

from bpy.types import Material, Object
from mathutils import noise

from stage.curves import text
from stage.materials import fabric, flat, metal, wood
from stage.mesh import place, thicken
from stage.paths import LETTERING_FONT
from stage.shapes import ALONG_Y, beam, box, cylinder, grid, sphere

SEAT_HEIGHT = 0.74
HALF_WIDTH, HALF_DEPTH = 0.30, 0.23
BACK = (0, HALF_DEPTH - 0.012, SEAT_HEIGHT + 0.60)
BACK_TILT = (85, 0, 0)


@cache
def _oak(axis: str) -> Material:
    return wood(f"oak {axis}", (0.33, 0.185, 0.085), 0.42, wear=0.55, scale=2.2, axis=axis)


def chair() -> list[Object]:
    return [*_crossed_legs(), *_side_frames(), *_footrest(), *_canvas(), *_lettering()]


def _crossed_legs() -> list[Object]:
    """An X in front and one behind, each turning on a brass pin."""
    brass = metal("brass", (0.62, 0.42, 0.16), 0.28, wear=0.6)
    bottom, top = 0.06, SEAT_HEIGHT - 0.03
    section = (0.040, 0.020)
    parts = []
    for y in (-HALF_DEPTH, HALF_DEPTH):
        for side, depth in ((1, y), (-1, y + 0.024)):
            foot, head = (-side * HALF_WIDTH, depth, bottom), (side * HALF_WIDTH, depth, top)
            parts.append(beam("leg", foot, head, section, _oak("z"), up="X", bevel=0.005))
        crossing = (0, y + 0.012, (SEAT_HEIGHT + 0.03) / 2)
        parts.append(
            cylinder(
                "pin", 0.011, 0.075, brass, crossing, rotation=ALONG_Y, segments=16, bevel=0.002
            )
        )
        for x in (-HALF_WIDTH, HALF_WIDTH):
            nut = (x * 0.985, y - 0.016, SEAT_HEIGHT - 0.06)
            parts.append(sphere("nut", 0.009, brass, nut, subdivisions=2))
    return parts


def _side_frames() -> list[Object]:
    depth = 2 * HALF_DEPTH
    parts = []
    for x in (-HALF_WIDTH, HALF_WIDTH):
        front_post = (x, -HALF_DEPTH + 0.03, SEAT_HEIGHT + 0.13)
        back_post = (x, HALF_DEPTH + 0.02, SEAT_HEIGHT + 0.36)
        armrest = (x * 1.02, 0, SEAT_HEIGHT + 0.29)
        parts += [
            box("foot", (0.036, depth + 0.15, 0.045), _oak("y"), (x, 0.012, 0.035)),
            box(
                "rail",
                (0.036, depth + 0.10, 0.036),
                _oak("y"),
                (x, 0.012, SEAT_HEIGHT - 0.012),
                bevel=0.007,
            ),
            box("post", (0.030, 0.040, 0.30), _oak("z"), front_post, bevel=0.006),
            box(
                "post", (0.030, 0.044, 0.80), _oak("z"), back_post, rotation=(-5, 0, 0), bevel=0.006
            ),
            box(
                "armrest",
                (0.062, depth + 0.17, 0.022),
                _oak("y"),
                armrest,
                bevel=0.009,
                bevel_segments=3,
            ),
        ]
    return parts


def _footrest() -> list[Object]:
    front = -HALF_DEPTH - 0.02
    step = (0, -HALF_DEPTH - 0.055, 0.27)
    parts = [box("step", (2 * HALF_WIDTH, 0.11, 0.022), _oak("x"), step, bevel=0.006)]
    for x in (-HALF_WIDTH * 0.93, HALF_WIDTH * 0.93):
        start, end = (x, front, 0.27), (x, front + 0.04, 0.10)
        parts.append(beam("step bracket", start, end, (0.03, 0.02), _oak("z"), up="X", bevel=0.005))
    return parts


def _canvas() -> list[Object]:
    black_canvas = fabric("canvas", (0.028, 0.027, 0.027), weave=300, sheen=0.35)
    seat = grid(
        "seat",
        (2 * HALF_WIDTH + 0.03, 2 * HALF_DEPTH + 0.02),
        black_canvas,
        (0, 0.012, SEAT_HEIGHT + 0.008),
        cells=(90, 70),
        height=_seat_sag,
    )
    back = grid(
        "back",
        (2 * HALF_WIDTH + 0.05, 0.235),
        black_canvas,
        BACK,
        cells=(100, 50),
        height=_back_sag,
        rotation=BACK_TILT,
    )
    for cloth in (seat, back):
        thicken(cloth, 0.004)
    hems = [
        cylinder(
            "hem",
            0.026,
            0.235,
            black_canvas,
            (x, HALF_DEPTH - 0.008, SEAT_HEIGHT + 0.60),
            rotation=(-5, 0, 0),
            segments=24,
        )
        for x in (-HALF_WIDTH, HALF_WIDTH)
    ]
    return [seat, back, *hems]


def _seat_sag(x: float, y: float) -> float:
    wrinkles = 0.004 * noise.noise((x * 9, y * 9, 1))
    return -0.032 * math.cos(x / HALF_WIDTH * 1.5) - wrinkles


def _back_sag(x: float, y: float) -> float:
    wrinkles = 0.003 * noise.noise((x * 8, y * 8, 5))
    return 0.026 * math.cos(x / HALF_WIDTH * 1.5) + wrinkles


def _lettering() -> list[Object]:
    """The name of the film on the rear of the back, seen with the sets behind it, and the job on
    the front."""
    ink = flat("ink", (0.80, 0.74, 0.62), 0.8)
    rear = text("lettering", "BITTA DUBL", 0.092, ink, font=LETTERING_FONT, spacing=1.06)
    front = text("lettering", "REJISSYOR", 0.118, ink, font=LETTERING_FONT, spacing=1.06)
    # the rear lies behind the thickness of the canvas and is read from the other side
    _paint_on_back(rear, direction=-1, distance=-0.0062)
    _paint_on_back(front, direction=1, distance=0.0016)
    return [rear, front]


def _paint_on_back(letters: Object, direction: int, distance: float) -> None:
    """Bends flat letters to the sag of the canvas."""
    vertices = letters.data.vertices
    heights = [vertex.co.y for vertex in vertices]
    middle = (min(heights) + max(heights)) / 2
    for vertex in vertices:
        x, y = direction * vertex.co.x, vertex.co.y - middle
        vertex.co = (x, y, _back_sag(x, y) + distance)
    place(letters, BACK, BACK_TILT)
