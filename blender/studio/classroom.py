"""What is left of the art classroom: a rack along the left wall, an easel and a stool."""

from functools import cache
from random import Random

from bpy.types import Material, Object

from stage.curves import tube
from stage.materials import paint, plaster
from stage.mesh import Vec3, move
from stage.shapes import box, cylinder, lathe, sphere
from studio.layout import FLOOR
from studio.materials import brown_wood, dark_steel, steel, yellowed_paper
from studio.tapes import vhs

STOOL = (3.05, 6.55)

SHELVES = (0.12, 0.62, 1.12, 1.62)
BOOK_COLORS = (
    (0.12, 0.04, 0.03),
    (0.05, 0.08, 0.10),
    (0.22, 0.17, 0.08),
    (0.05, 0.07, 0.05),
    (0.28, 0.26, 0.20),
    (0.03, 0.03, 0.035),
)


def rack() -> list[Object]:
    chance = Random(11)
    parts = [
        *_rack_frame(),
        *_film_cans(),
        *_row_of_books(chance),
        *_third_shelf(chance),
        *_drawing_models(),
    ]
    return move(parts, (-4.32, 5.35, FLOOR), (0, 0, 84))


def _rack_frame() -> list[Object]:
    shelf = (1.35, 0.36, 0.025)
    parts = [box("shelf", shelf, brown_wood("x"), (0, 0, z), bevel=0.004) for z in SHELVES]
    for x in (-0.66, 0.66):
        for y in (-0.16, 0.16):
            post = (0.032, 0.032, 1.72)
            parts.append(box("post", post, dark_steel(), (x, y, 0.86), bevel=0.003))
    return parts


def _film_cans() -> list[Object]:
    """Two stacks of cans and a cardboard box on the lowest shelf."""
    cardboard = paint("small carton", (0.36, 0.25, 0.14), 0.9, wear=0.4, under=(0.45, 0.34, 0.2))
    parts = []
    for x, y, bottom, radius, height, step, count in (
        (-0.42, 0, 0.155, 0.15, 0.038, 0.040, 6),
        (-0.05, -0.02, 0.152, 0.12, 0.034, 0.036, 4),
    ):
        for i in range(count):
            center = (x, y, bottom + i * step)
            parts.append(
                cylinder("film can", radius, height, steel(), center, segments=44, bevel=0.005)
            )
    center = (0.40, 0, 0.265)
    size = (0.36, 0.28, 0.26)
    parts.append(box("small carton", size, cardboard, center, rotation=(0, 0, 4), bevel=0.006))
    return parts


def _row_of_books(chance: Random) -> list[Object]:
    parts = []
    x = -0.60
    while x < 0.52:
        width, height = chance.uniform(0.018, 0.040), chance.uniform(0.17, 0.27)
        y = -0.02 + chance.uniform(-0.02, 0.02)
        lean = chance.uniform(-2, 2)
        cover = paint(
            "book",
            chance.choice(BOOK_COLORS),
            0.7,
            wear=0.6,
            under=(0.45, 0.4, 0.3),
            dirt=0.8,
        )
        center = (x + width / 2, y, 0.633 + height / 2)
        parts.append(
            box("book", (width, 0.19, height), cover, center, rotation=(0, lean, 0), bevel=0.003)
        )
        x += width + 0.002
    return parts


def _third_shelf(chance: Random) -> list[Object]:
    """Cassettes, a wooden box and a jar of brushes."""
    z = 1.133
    enamel = paint("jar", (0.20, 0.30, 0.28), 0.2, wear=0.2)
    parts = []
    for i in range(7):
        parts += vhs(chance, (-0.50 + i * 0.029, -0.02, z), 0, upright=True)
    chest = (0.16, 0, 1.230)
    parts.append(
        box(
            "wooden box",
            (0.30, 0.26, 0.19),
            brown_wood("x"),
            chest,
            rotation=(0, 0, -5),
            bevel=0.005,
        )
    )
    outside = [(0, 0), (0.05, 0), (0.052, 0.12), (0.04, 0.15), (0.044, 0.16)]
    profile = [*outside, (0.036, 0.16), (0, 0.02)]
    parts.append(lathe("jar", profile, enamel, (0.50, 0, z), segments=36))
    for _ in range(8):
        bottom = (0.50 + chance.uniform(-0.01, 0.01), chance.uniform(-0.01, 0.01), 1.16)
        top = (0.50 + chance.uniform(-0.07, 0.07), chance.uniform(-0.06, 0.06), 1.42)
        parts.append(_brush(bottom, top))
    return parts


def _brush(bottom: Vec3, top: Vec3) -> Object:
    return tube("brush", [bottom, top], 0.004, brown_wood("z"), roundness=2, curved=False)


def _drawing_models() -> list[Object]:
    """Plaster solids for drawing lessons on the top shelf, and two rolls of paper beside it."""
    white = _plaster_of_models()
    parts = [
        cylinder(
            "cone", 0.13, 0.32, white, (-0.42, 0, 1.795), segments=56, bevel=0, top_radius=0.001
        ),
        sphere("ball", 0.11, white, (-0.08, -0.02, 1.745)),
        box(
            "cube",
            (0.20, 0.20, 0.20),
            white,
            (0.26, 0.02, 1.735),
            rotation=(0, 0, 28),
            bevel=0.004,
        ),
    ]
    for x, z, lean in ((0.60, 1.10, 7), (0.645, 1.12, 11)):
        parts.append(
            cylinder(
                "paper roll",
                0.025,
                0.95,
                yellowed_paper(),
                (x, 0.04, z),
                rotation=(0, lean, 0),
                segments=20,
                bevel=0,
            )
        )
    return parts


@cache
def _plaster_of_models() -> Material:
    return plaster("plaster model", (0.56, 0.54, 0.48), 0.8, scale=3, cracks=0.15)


def easel() -> list[Object]:
    canvas = paint(
        "canvas",
        (0.30, 0.25, 0.17),
        0.9,
        under=(0.12, 0.16, 0.17),
        dirt=1.0,
        scale=2.5,
    )
    parts = [
        box(name, size, material, center, rotation=rotation, bevel=bevel)
        for name, size, material, center, rotation, bevel in (
            ("leg", (0.035, 0.025, 1.85), brown_wood("z"), (-0.24, 0, 0.92), (-9, 7, 0), 0.004),
            ("leg", (0.035, 0.025, 1.85), brown_wood("z"), (0.24, 0, 0.92), (-9, -7, 0), 0.004),
            ("rear leg", (0.03, 0.025, 1.8), brown_wood("z"), (0, 0.45, 0.88), (17, 0, 0), 0.004),
            ("ledge", (0.60, 0.05, 0.03), brown_wood("x"), (0, -0.06, 0.72), (-9, 0, 0), 0.004),
            ("canvas", (0.62, 0.022, 0.82), canvas, (0, 0.02, 1.15), (-9, 0, 0), 0.003),
        )
    ]
    return move(parts, (3.42, 7.18, FLOOR), (0, 0, -26))


def stool_with_brushes() -> list[Object]:
    chance = Random(11)
    x, y = STOOL
    turn = 22
    seat = (0.32, 0.32, 0.03)
    parts = [box("seat", seat, brown_wood("x"), (x, y, 0.47), rotation=(0, 0, turn), bevel=0.006)]
    for side_x in (-1, 1):
        for side_y in (-1, 1):
            parts.append(
                box(
                    "leg",
                    (0.03, 0.03, 0.44),
                    brown_wood("z"),
                    (x + side_x * 0.12, y + side_y * 0.12, 0.25),
                    rotation=(side_y * 6, -side_x * 6, turn),
                    bevel=0.004,
                )
            )
    parts.append(cylinder("tin", 0.05, 0.11, steel(), (x, y, 0.54), segments=32))
    for _ in range(6):
        top = (x + chance.uniform(-0.06, 0.06), y + chance.uniform(-0.06, 0.06), 0.76)
        parts.append(_brush((x, y, 0.52), top))
    return parts
