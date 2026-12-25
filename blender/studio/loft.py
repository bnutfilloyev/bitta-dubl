"""Cases of plastic devices: rounded rectangles of different size, joined to one skin."""

import math
from collections.abc import Sequence
from typing import NamedTuple

import bmesh
from bpy.types import Material, Object

from stage.mesh import Vec3, editable, grid_faces, mesh_object, smooth


class Ring(NamedTuple):
    """A rounded rectangle upright across the y axis, with its middle at (x, z)."""

    y: float
    width: float
    height: float
    radius: float
    z: float = 0
    x: float = 0


def loft(
    name: str,
    rings: Sequence[Ring],
    material: Material,
    *,
    corner_steps: int,
    close_start: bool = False,
    close_end: bool = False,
) -> Object:
    """Skin over the rings in their order. Closing puts a flat lid on the first or last ring."""
    vertices = [vertex for ring in rings for vertex in _outline(ring, corner_steps)]
    around = 4 * (corner_steps + 1)
    faces: list[tuple[int, ...]] = [*grid_faces(len(rings), around, closed_columns=True)]
    if close_start:
        faces.append(tuple(range(around)))
    if close_end:
        faces.append(tuple(reversed(range(len(vertices) - around, len(vertices)))))
    skin = mesh_object(name, vertices, faces, material)
    with editable(skin) as shape:
        # rings may run to the front or to the back, so the winding alone does not tell the outside
        bmesh.ops.recalc_face_normals(shape, faces=shape.faces)
    smooth(skin, 32)
    return skin


def _outline(ring: Ring, corner_steps: int) -> list[Vec3]:
    # two corners never meet in one point, which would make faces without area
    radius = min(ring.radius, ring.width / 2 - 1e-4, ring.height / 2 - 1e-4)
    right, top = ring.width / 2 - radius, ring.height / 2 - radius
    points = []
    for corner, (x, z) in enumerate(((right, top), (-right, top), (-right, -top), (right, -top))):
        for step in range(corner_steps + 1):
            angle = math.radians(90 * (corner + step / corner_steps))
            points.append(
                (
                    ring.x + x + radius * math.cos(angle),
                    ring.y,
                    ring.z + z + radius * math.sin(angle),
                )
            )
    return points
