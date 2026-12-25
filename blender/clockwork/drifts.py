"""Snow that the wind blew in through the broken pane: on the gallery and on the floor."""

import math
from functools import cache
from itertools import pairwise
from typing import NamedTuple

import numpy as np
from bpy.types import Object
from mathutils import Vector, noise

from clockwork.gallery import DECK_TOP
from clockwork.materials import snow
from stage.easing import smoothstep
from stage.mesh import grid_faces, mesh_object, remove_faces
from stage.noise import fractal_noise
from stage.shapes import grid

# somebody walked from the front of the set to the stairs
WALK = ((3.9, 1.9), (3.1, 2.7), (2.2, 3.3), (1.45, 4.1), (1.0, 4.9), (0.72, 5.45))
STRIDE = 0.36


def snow_on_deck() -> Object:
    middle = (0.1, 7.76, DECK_TOP)
    drift = grid(
        "deck snow",
        (9.2, 2.24),
        snow(),
        middle,
        cells=(230, 60),
        height=lambda x, y: deck_snow_height(x + middle[0], y + middle[1]),
    )
    # deeper down it lies inside the planks and would only waste texture
    remove_faces(drift, lambda face: max(vertex.co.z for vertex in face.verts) < -0.012)
    return drift


def deck_snow_height(x: float, y: float) -> float:
    """Above the planks. Below 0 there is no snow."""
    cone = math.exp(-(((x - 0.55) / 1.35) ** 2) - ((y - 7.35) / 0.85) ** 2)
    along_back = math.exp(-(((y - 8.8) / 0.35) ** 2)) * 0.6
    lumps = 0.5 + 0.5 * fractal_noise((x * 1.3, y * 1.6, 4), 5)
    height = 0.34 * cone * (0.55 + 0.6 * lumps) + 0.11 * along_back * lumps
    height += 0.10 * (lumps - 0.56) + 0.012 * fractal_noise((x * 9, y * 9, 2), 3)
    # it runs out in a wavy line before the front edge
    inside = smoothstep((y - 6.64 - 0.05 * noise.noise((x * 3, 1, 0))) / 0.34)
    return max(-0.03, height * inside - 0.02 * (1 - inside))


def snow_on_floor() -> list[Object]:
    """Fine mesh in front of the gallery, where the footprints are, and a coarse one behind."""
    x_lines = _grid_lines(196, -6.4, 6.4, finest=1.6, evenness=0.36)
    y_lines = _grid_lines(108, 1.6, 6.75, finest=4.2, evenness=0.75)
    vertices = [(x, y, _floor_snow_height(x, y)) for y in y_lines for x in x_lines]
    faces = [
        face
        for face in grid_faces(len(y_lines), len(x_lines))
        if any(vertices[corner][2] > -0.018 for corner in face)
    ]
    front = mesh_object("floor snow", vertices, faces, snow(), smooth_angle=180)
    back = grid(
        "floor snow",
        (12.8, 5.2),
        snow(),
        (0, 9.4, 0),
        cells=(90, 36),
        height=lambda x, y: 0.02 + 0.08 * (1 + fractal_noise((x * 0.7, y * 0.7, 3), 4)),
    )
    return [front, back]


def _grid_lines(
    count: int, start: float, end: float, *, finest: float, evenness: float
) -> list[float]:
    """Lines that lie closest around `finest`. An evenness of 1 spaces them equally."""
    even = np.linspace(-1, 1, count + 1)
    share = (1 - evenness) * even**3 + evenness * even
    reach = np.where(share > 0, end - finest, finest - start)
    return (finest + reach * share).tolist()


def _floor_snow_height(x: float, y: float) -> float:
    lumps = 0.5 + 0.5 * fractal_noise((x * 0.55, y * 0.55, 9), 5)
    # high against the gallery, but not on the way to the stairs
    toward_gallery = max(0, (y - 4.6) / 2.1)
    path = math.exp(-(((x - 0.7) / 0.75) ** 2))
    height = 0.035 + 0.13 * lumps
    height += 0.40 * toward_gallery**2 * (0.35 + 0.8 * lumps) * (1 - 0.72 * path)
    height += 0.05 * max(0, abs(x) - 3.4) * lumps
    # wavy edges at the front and at the sides, where the bare stage begins
    height -= 0.30 * max(0, 2.75 - y + 0.5 * noise.noise((x * 0.9, 5, 0)))
    height -= 0.22 * max(0, abs(x) - 5.7 + 0.4 * noise.noise((y, 2, 0)))
    height += 0.010 * fractal_noise((x * 7, y * 7, 1), 3)
    if height > 0.02:
        height += sum(footprint.depth_at(x, y) for footprint in _footprints())
    return max(-0.03, height)


class Footprint(NamedTuple):
    center: Vector
    forward: Vector
    sideways: Vector

    def depth_at(self, x: float, y: float) -> float:
        """Negative in the print, positive on the small wall that it pushes up."""
        offset = Vector((x, y)) - self.center
        if offset.length_squared >= 0.05:
            return 0
        along = offset.dot(self.forward) / 0.125
        # the ball of the foot is wider than the heel
        across = offset.dot(self.sideways) / (0.050 + 0.010 * along)
        distance = along * along + across * across
        pressed = min(1, max(0, (1.12 - distance) / 0.35))
        return 0.014 * math.exp(-(((distance - 1.6) / 0.5) ** 2)) - 0.050 * pressed


@cache
def _footprints() -> list[Footprint]:
    prints = []
    walked, side = 0, 1
    for start, end in pairwise(Vector(point) for point in WALK):
        length = (end - start).length
        forward = (end - start) / length
        sideways = Vector((-forward.y, forward.x))
        while walked < length:
            center = start + forward * walked + sideways * side * 0.075
            prints.append(Footprint(center, forward, sideways))
            walked += STRIDE
            side = -side
        walked -= length
    return prints
