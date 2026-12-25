"""The clock room: stone walls, the round opening for the dial and the roof timbers."""

import math
from random import Random

from bpy.types import Object

from clockwork.masonry import Masonry, Opening
from clockwork.materials import mortar, snowy_wood, stones
from clockwork.train import DIAL
from clockwork.wheel_shapes import polar
from stage.mesh import grid_faces, mesh_object, place
from stage.scenery import flat_wall
from stage.shapes import beam, box, extrude

DIAL_WALL_Y = 12.0
WALL_WIDTH = 13.5
WALL_HEIGHT = 7.5
SIDE_WALL_DEPTH = 6.4

BEAM_BOTTOM = 7.28
BEAM_TOP = BEAM_BOTTOM + 0.32
# y and width
ROOF_BEAMS = ((6.9, 0.24), (8.72, 0.28), (10.95, 0.30))


def dial_wall() -> list[Object]:
    x, _, z = DIAL
    masonry = Masonry(seed=3, opening=Opening(x, z, 3.05))
    masonry.lay_courses(WALL_WIDTH, WALL_HEIGHT)
    wall = place(masonry.build("dial wall"), (0, DIAL_WALL_Y, 0))
    return [wall, _mortar_around_opening(), *_arch_stones()]


def _mortar_around_opening() -> Object:
    """Closes the gaps between the blocks from behind."""
    x, _, z = DIAL
    y = DIAL_WALL_Y + 0.01
    steps = 120
    vertices = []
    for i in range(steps):
        angle = math.tau * i / steps
        for radius in (2.62, _distance_to_wall_edge(angle)):
            across, up = polar(radius, angle)
            vertices.append((x + across, y, z + up))
    faces = grid_faces(steps, 2, closed_rows=True)
    return mesh_object("mortar", vertices, faces, mortar())


def _distance_to_wall_edge(angle: float) -> float:
    """From the middle of the dial."""
    across, up = polar(1, angle)
    _, _, z = DIAL
    room_above_or_below = WALL_HEIGHT - z if up > 0 else z
    return min(WALL_WIDTH / 2 / max(abs(across), 1e-6), room_above_or_below / max(abs(up), 1e-6))


def _arch_stones() -> list[Object]:
    """Ring of thirty wedges around the opening."""
    x, _, z = DIAL
    count, steps, gap = 30, 6, 0.012
    chance = Random(14)
    parts = []
    for i in range(count):
        start, end = math.tau * i / count + gap, math.tau * (i + 1) / count - gap
        angles = [start + (end - start) * step / steps for step in range(steps + 1)]
        outer_radius = 3.12 + 0.05 * (i % 2)
        outline = [polar(2.64, angle) for angle in angles]
        outline += [polar(outer_radius, angle) for angle in reversed(angles)]
        depth = 0.20 + chance.uniform(-0.03, 0.03)
        center = (x, DIAL_WALL_Y - depth / 2, z)
        parts.append(extrude("arch stone", outline, depth, stones()[i % 3], center, bevel=0.022))
    return parts


def side_walls() -> tuple[list[Object], list[Object]]:
    """The stone faces and the scenic flats behind them, which the camera sees from outside."""
    faces, flats = [], []
    for side in (-1, 1):
        turn = -90 * side
        flat = flat_wall(
            "side wall",
            (SIDE_WALL_DEPTH, WALL_HEIGHT),
            (side * 6.78, 8.75, 0),
            turn,
            face=mortar(),
        )
        flats += [*flat.face, *flat.frame]
        masonry = Masonry(seed=9 + side)
        masonry.lay_courses(SIDE_WALL_DEPTH, WALL_HEIGHT)
        faces.append(place(masonry.build("side wall"), (side * 6.76, 8.75, 0), (0, 0, turn)))
    return faces, flats


def roof_timbers() -> list[Object]:
    chance = Random(5)
    parts = []
    for y, width in ROOF_BEAMS:
        center = (0, y, (BEAM_BOTTOM + BEAM_TOP) / 2)
        turn = (chance.uniform(-1, 1), 0, 0)
        size = (13.3, width, BEAM_TOP - BEAM_BOTTOM)
        parts.append(
            box(
                "roof beam",
                size,
                snowy_wood("x"),
                center,
                rotation=turn,
                bevel=0.02,
                bevel_segments=3,
            )
        )
    for x in (-5.4, -3.2, -1.05, 1.1, 3.3, 5.6):
        center = (x + chance.uniform(-0.05, 0.05), 9.1, BEAM_BOTTOM + 0.42)
        turn = (0, 0, chance.uniform(-1.2, 1.2))
        parts.append(
            box(
                "joist",
                (0.17, 5.6, 0.20),
                snowy_wood("y"),
                center,
                rotation=turn,
                bevel=0.014,
                bevel_segments=3,
            )
        )
    for side in (-1, 1):
        parts += _side_frame(side)
    return parts


def _side_frame(side: int) -> list[Object]:
    """Two posts with their braces and the belt between them."""
    parts = []
    for y in (6.9, 10.95):
        post, center = (0.28, 0.28, BEAM_BOTTOM), (side * 6.42, y, BEAM_BOTTOM / 2)
        foot, head = (side * 6.40, y, 5.5), (side * 4.9, y, BEAM_BOTTOM + 0.02)
        parts += [
            box("post", post, snowy_wood("z"), center, bevel=0.02, bevel_segments=3),
            beam("brace", foot, head, (0.17, 0.15), snowy_wood("z")),
        ]
    belt = (side * 6.52, 8.9, 3.9)
    return [*parts, box("belt", (0.16, 5.4, 0.24), snowy_wood("y"), belt, bevel=0.015)]
