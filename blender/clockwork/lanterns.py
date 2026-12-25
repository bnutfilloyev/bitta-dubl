"""Seven tin lanterns on the posts of the gallery. They are out: the site lights them."""

from itertools import product
from random import Random

from bpy.types import Material, Object

from clockwork.gallery import POST_HEIGHT, POSTS, RAIL_Y
from clockwork.materials import aged_metal, black_iron
from clockwork.snow import snow_ridge
from stage.materials import flat
from stage.mesh import move
from stage.shapes import box, cylinder, lathe, torus

WICKS = [(x, RAIL_Y, POST_HEIGHT + 0.128) for x in POSTS]


def lanterns() -> list[Object]:
    color, grime, rust = (0.17, 0.185, 0.19), (0.05, 0.055, 0.06), (0.20, 0.095, 0.045)
    tin = aged_metal("tin", color, grime, rust, 0.42, metallic=0.7, rusting=0.4, scale=3)
    chance = Random(2)
    wax = flat("wax", (0.80, 0.74, 0.60), 0.5, subsurface=0.1)
    parts = []
    for i, x in enumerate(POSTS):
        turn = (0, 0, chance.uniform(-20, 20))
        lantern = _lantern(tin, wax, snow_seed=i + 71)
        parts += move(lantern, (x, RAIL_Y, POST_HEIGHT), turn)
    return parts


def _lantern(tin: Material, wax: Material, snow_seed: int) -> list[Object]:
    roof = [(0.098, 0.238), (0.092, 0.246), (0.050, 0.285), (0.040, 0.288)]
    chimney = [(0.040, 0.306), (0.052, 0.310), (0.020, 0.332), (0, 0.336)]
    ridge = (-0.055, 0, 0.262), (0.055, 0, 0.262)
    return [
        box("lantern base", (0.135, 0.135, 0.022), tin, (0, 0, 0.011), bevel=0.004),
        box("lantern base", (0.115, 0.115, 0.012), tin, (0, 0, 0.030), bevel=0.002),
        box("lantern top", (0.135, 0.135, 0.014), tin, (0, 0, 0.232), bevel=0.003),
        lathe(
            "lantern roof", roof + chimney, tin, rotation=(0, 0, 45), segments=4, smooth_angle=20
        ),
        torus(
            "lantern ring",
            0.036,
            0.005,
            tin,
            (0, 0, 0.368),
            rotation=(90, 0, 20),
            segments=24,
            tube_segments=6,
        ),
        cylinder("candle", 0.024, 0.075, wax, (0, 0, 0.072), segments=20),
        cylinder("wick", 0.0025, 0.016, black_iron(), (0, 0, 0.116), segments=6, bevel=0),
        *(
            box("lantern post", (0.009, 0.009, 0.20), tin, (x, y, 0.132), bevel=0.001)
            for x, y in product((-0.056, 0.056), repeat=2)
        ),
        snow_ridge(*ridge, 0.11, 0.045, seed=snow_seed, cover=0.7, columns=10),
    ]
