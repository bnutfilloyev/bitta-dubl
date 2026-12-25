"""The weights that drive the clock, on chains that end above the picture."""

import math

from bpy.types import Material, Object

from clockwork.materials import black_iron, brass, dark_brass, light_iron
from clockwork.train import Depth
from stage.mesh import Vec3, grid_faces, mesh_object
from stage.shapes import ALONG_Y, lathe, torus

CHAIN_TOP = 8.6
LINK_SPACING = 0.069


def driving_weights() -> list[Object]:
    return [
        *_weight((-3.98, Depth.WEIGHTS, 3.55), 0.155, 0.80, black_iron()),
        *_weight((3.02, Depth.WEIGHTS, 3.95), 0.125, 0.62, dark_brass()),
    ]


def _weight(center: Vec3, radius: float, height: float, metal: Material) -> list[Object]:
    x, y, z = center
    top = height / 2
    body = [
        (0, -top),
        (radius * 0.5, -top),
        (radius * 0.86, -top + 0.02),
        (radius, -top + 0.05),
        (radius, top - 0.07),
        (radius * 0.9, top - 0.035),
        (radius * 0.45, top - 0.005),
        (radius * 0.28, top + 0.03),
        (radius * 0.2, top + 0.06),
        (0, top + 0.065),
    ]
    bands = [
        torus(
            "weight band",
            radius + 0.002,
            0.010,
            brass(),
            (x, y, z + side * (top - 0.10)),
            segments=48,
            tube_segments=8,
        )
        for side in (1, -1)
    ]
    hook = torus(
        "hook",
        0.032,
        0.010,
        light_iron(),
        (x, y, z + top + 0.09),
        rotation=ALONG_Y,
        segments=24,
        tube_segments=8,
    )
    chain = _chain((x, y, z + top + 0.13))
    return [lathe("weight", body, metal, center, segments=48), *bands, hook, chain]


def _chain(bottom: Vec3) -> Object:
    x, y, z = bottom
    vertices, faces = [], []
    for i in range(math.ceil((CHAIN_TOP - z) / LINK_SPACING)):
        link, link_faces = _link(crosswise=i % 2 == 1)
        first = len(vertices)
        vertices += [
            (x + across, y + depth, z + i * LINK_SPACING + up) for across, depth, up in link
        ]
        faces += [tuple(first + corner for corner in face) for face in link_faces]
    return mesh_object("chain", vertices, faces, light_iron(), smooth_angle=180)


def _link(crosswise: bool) -> tuple[list[Vec3], list[tuple[int, ...]]]:
    """Oval ring: two half circles, moved apart up and down."""
    sides, wire_sides = 8, 4
    vertices = []
    for i in range(sides):
        across, up = math.cos(math.tau * i / sides), math.sin(math.tau * i / sides)
        stretch = 0.023 if up > 0 else -0.023
        for corner in range(wire_sides):
            wire = math.tau * corner / wire_sides
            reach = 0.022 + 0.0090 * math.cos(wire)
            x, y, z = reach * across, 0.0090 * math.sin(wire), reach * up + stretch
            vertices.append((-y, x, z) if crosswise else (x, y, z))
    faces = grid_faces(sides, wire_sides, closed_rows=True, closed_columns=True, flipped=True)
    return vertices, faces
