"""What has gathered in the tower over the years: a broken wheel, rope, a ladder and crates."""

import math
from itertools import product

from bpy.types import Object

from clockwork.gallery import RAIL_Y
from clockwork.materials import frosty_iron, snow, snowy_wood
from clockwork.train import involute_outline
from clockwork.wheel_shapes import cut_ring, hub, spoke_outline, turned
from stage.materials import wood
from stage.mesh import Vec3, move
from stage.noise import fractal_noise
from stage.shapes import ALONG_X, beam, box, cylinder, extrude, grid, torus


def leftovers() -> list[Object]:
    return [*_broken_wheel(), *_coil_of_rope(), *_ladder(), *_crates()]


def _broken_wheel() -> list[Object]:
    """Lies half buried in the drift. One of its five spokes is gone."""
    teeth = involute_outline(26, 0.085, flank_points=5)
    profile = [(0, 0.16), (0.09, 0.16), (0.10, 0.14), (0.10, 0.09), (0.20, 0.07)]
    profile += [(0.22, 0.05), (0.22, -0.06)]
    outline = spoke_outline(0.14, 0.81, (0.11, 0.08), 0.05)
    parts = [
        cut_ring("broken wheel", teeth, 0.80, 0.13, frosty_iron(), bevel=0.012),
        hub("broken wheel hub", profile, frosty_iron()),
        *(
            extrude(
                "broken wheel spoke",
                outline,
                0.07,
                frosty_iron(),
                rotation=turned(math.tau * i / 5),
                bevel=0.008,
            )
            for i in (0, 2, 3, 4)
        ),
    ]
    return move(parts, (-3.55, 5.15, 0.36), (-30, 9, 28))


def _coil_of_rope() -> list[Object]:
    """Hangs on the railing."""
    hemp = wood("rope", (0.26, 0.20, 0.13), 0.9, wear=0.2, scale=6)
    return [
        torus(
            "rope",
            0.115 + 0.012 * (i % 3),
            0.014,
            hemp,
            (2.5 + 0.01 * i, RAIL_Y - 0.075 - 0.012 * (i % 2), 1.62 - 0.012 * i),
            rotation=(86, 0, 6 * (i % 3) - 6),
            segments=40,
            tube_segments=8,
        )
        for i in range(5)
    ]


def _ladder() -> list[Object]:
    x, y, z = -5.55, 7.4, 0.1
    depth, height = 3.8, 6.3
    parts = [
        beam(
            "ladder side",
            (x + side, y, z),
            (x + side, y + depth, z + height),
            (0.05, 0.075),
            snowy_wood("z"),
        )
        for side in (-0.21, 0.21)
    ]
    for i in range(15):
        share = (i + 0.7) / 15.4
        rung = (x, y + depth * share, z + height * share)
        parts.append(
            cylinder(
                "rung",
                0.018,
                0.44,
                snowy_wood("x"),
                rung,
                rotation=ALONG_X,
                segments=12,
                bevel=0,
            )
        )
    return parts


def _crates() -> list[Object]:
    return [
        *_crate((3.05, 5.35, 0.10), 0.56, turn=24),
        *_crate((3.75, 5.75, 0.14), 0.46, turn=-12),
    ]


def _crate(location: Vec3, size: float, turn: float) -> list[Object]:
    """Open crate of slats, filled with snow."""
    parts = []
    slat = size * 0.235
    for i in range(4):
        z = size * (0.13 + 0.25 * i)
        for y in (-size * 0.40, size * 0.40):
            board = (size, 0.02, slat)
            parts.append(box("slat", board, snowy_wood("x"), (0, y, z), bevel=0.004))
        for x in (-size * 0.49, size * 0.49):
            board = (0.02, size * 0.80, slat)
            parts.append(box("slat", board, snowy_wood("y"), (x, 0, z), bevel=0.004))
    for x, y in product((-size * 0.46, size * 0.46), (-size * 0.37, size * 0.37)):
        post = (0.05, 0.05, size)
        parts.append(box("crate post", post, snowy_wood("z"), (x, y, size / 2), bevel=0.004))
    filling = grid(
        "crate snow",
        (size * 0.96, size * 0.78),
        snow(),
        (0, 0, size * 0.93),
        cells=(16, 14),
        height=lambda x, y: 0.05 * (0.6 + fractal_noise((x * 6, y * 6, 3), 3)),
    )
    return move([*parts, filling], location, (0, 0, turn))
