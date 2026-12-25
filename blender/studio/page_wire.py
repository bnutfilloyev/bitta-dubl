"""Wire over the monitors with nine script pages. The pages are live cloth on the site."""

from random import Random
from typing import NamedTuple

from bpy.types import Object
from mathutils import Vector

from stage.curves import tube
from stage.materials import flat
from stage.mesh import Vec3, move
from stage.shapes import ALONG_X, ALONG_Y, box, cylinder, grid
from studio.layout import WALL_Y
from studio.materials import brown_wood, dark_steel, steel

START, END = Vector((0.02, 7.02, 2.10)), Vector((3.02, 6.86, 2.16))
SAG = 0.085

# (place along the wire from 0 to 1, width, height)
PAGE_SIZES = (
    (0.055, 0.235, 0.33),
    (0.160, 0.21, 0.30),
    (0.262, 0.25, 0.35),
    (0.366, 0.22, 0.31),
    (0.470, 0.24, 0.34),
    (0.572, 0.21, 0.30),
    (0.676, 0.25, 0.35),
    (0.780, 0.23, 0.32),
    (0.884, 0.22, 0.31),
)
DRAWINGS = 6


class PageWire(NamedTuple):
    """`stand_ins` lie where the pages will hang, `site_pages` tells the site about them."""

    parts: list[Object]
    stand_ins: list[Object]
    site_pages: list[dict[str, object]]


def page_wire() -> PageWire:
    chance = Random(11)
    wire = [_on_wire(i / 14) for i in range(15)]
    to_wall = [START, (0.02, WALL_Y - 0.03, 2.16)]
    parts = [
        tube("wire", wire, 0.0018, dark_steel(), roundness=2),
        cylinder("nail", 0.006, 0.10, steel(), (0.02, 7.06, 2.10), rotation=ALONG_Y, segments=10),
        tube("wire", to_wall, 0.0018, dark_steel(), roundness=2, curved=False),
    ]
    stand_ins, site_pages = [], []
    for i, (u, width, height) in enumerate(PAGE_SIZES):
        x, y, z = _on_wire(u)
        tilt = chance.uniform(-2.2, 2.2)
        top = (x, y - 0.006, z - 0.008)
        site_pages.append(
            {"top": top, "width": width, "height": height, "tilt": tilt, "drawing": i % DRAWINGS}
        )
        for side in (-1, 1):
            offset = side * width * 0.34
            clip = (x + offset, y - 0.002, _on_wire(u + offset / 3).z - 0.008)
            parts += move(_clothes_peg(), clip, (0, 0, chance.uniform(-5, 5)))
        stand_ins.append(
            _page_stand_in((x, y - 0.006, z - 0.012 - height / 2), width, height, tilt)
        )
    return PageWire(parts, stand_ins, site_pages)


def _on_wire(u: float) -> Vector:
    return START.lerp(END, u) - Vector((0, 0, SAG * 4 * u * (1 - u)))


def _clothes_peg() -> list[Object]:
    halves = [
        box(
            "peg",
            (0.0095, 0.0055, 0.058),
            brown_wood("z"),
            (0, side * 0.0040, 0),
            rotation=(side * 5, 0, 0),
            bevel=0.0015,
        )
        for side in (-1, 1)
    ]
    spring = cylinder(
        "peg spring",
        0.0042,
        0.012,
        steel(),
        (0, 0, 0.004),
        rotation=ALONG_X,
        segments=10,
        bevel=0,
    )
    return [*halves, spring]


def _page_stand_in(center: Vec3, width: float, height: float, tilt: float) -> Object:
    """Throws light back on the wall. The site draws the shadow of the moving page."""
    page = grid(
        "page",
        (width, height),
        flat("page", (0.6, 0.56, 0.45), 0.9),
        center,
        cells=(1, 1),
        height=lambda x, y: 0,
        rotation=(90, tilt, 0),
    )
    page.visible_shadow = False
    return page
