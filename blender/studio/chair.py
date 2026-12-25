"""Wooden classroom chair with a jacket over its back."""

import math

from bpy.types import Object
from mathutils import noise

from stage.materials import fabric
from stage.mesh import Vec3, grid_faces, mesh_object, move, thicken
from stage.shapes import box
from studio.layout import FLOOR
from studio.materials import brown_wood

JACKET_COLUMNS, JACKET_ROWS = 60, 80


def chair_with_jacket() -> list[Object]:
    """Built around the origin with the back rest towards the camera."""
    return move([*_chair(), _jacket()], (-0.62, 5.16, FLOOR), (0, 0, -13))


def _chair() -> list[Object]:
    seat = (0.40, 0.39, 0.022)
    parts = [box("seat", seat, brown_wood("x"), (0, 0.02, 0.45), bevel_segments=3)]
    for x in (-0.17, 0.17):
        for y, lean in ((-0.15, -2.1), (0.18, 2.52)):
            parts.append(
                box(
                    "leg",
                    (0.032, 0.032, 0.45),
                    brown_wood("z"),
                    (x, y, 0.225),
                    rotation=(lean, 0, 0),
                    bevel=0.005,
                )
            )
    for x in (-0.175, 0.175):
        parts.append(
            box(
                "back post",
                (0.030, 0.030, 0.46),
                brown_wood("z"),
                (x, -0.185, 0.67),
                rotation=(8, 0, 0),
                bevel=0.006,
            )
        )
    for name, size, center, lean, bevel in (
        ("back rail", (0.38, 0.018, 0.085), (0, -0.21, 0.85), 8, 0.008),
        ("back rail", (0.36, 0.015, 0.05), (0, -0.180, 0.67), 8, 0.006),
        ("stretcher", (0.32, 0.02, 0.025), (0, -0.15, 0.20), 0, 0.004),
        ("stretcher", (0.32, 0.02, 0.025), (0, 0.18, 0.24), 0, 0.004),
    ):
        parts.append(box(name, size, brown_wood("x"), center, rotation=(lean, 0, 0), bevel=bevel))
    return parts


def _jacket() -> Object:
    cloth = fabric("jacket", (0.060, 0.070, 0.060), weave=420, sheen=0.5)
    vertices = [
        _jacket_point(column / JACKET_COLUMNS * 2 - 1, row / JACKET_ROWS * 2 - 1)
        for row in range(JACKET_ROWS + 1)
        for column in range(JACKET_COLUMNS + 1)
    ]
    faces = grid_faces(JACKET_ROWS + 1, JACKET_COLUMNS + 1)
    jacket = mesh_object("jacket", vertices, faces, cloth, smooth_angle=180)
    thicken(jacket, 0.006)
    return jacket


def _jacket_point(u: float, v: float) -> Vec3:
    """u goes along the shoulders. v < 0 hangs down outside, towards the camera, v > 0 inside."""
    side, length = (-1, 0.62) if v < 0 else (1, 0.34)
    drop = abs(v) * length
    ripple = math.sin(u * 13 + 2.2 * noise.noise((u * 2, v * 2, 1)))
    folds = ripple * 0.5 + 0.8 * noise.noise((u * 5, v * 2.2, 7))
    half_width = 0.235 * (1 + 0.10 * abs(v) + 0.05 * noise.noise((v * 3, 0, 5)))

    x = u * half_width + 0.02 * noise.noise((v * 4, u, 9))
    # folds begin a little below the rail, over which the cloth is tight
    distance = 0.036 + min(drop, 0.05) * 0.35 + 0.026 * folds * min(1, drop * 6)
    z = 0.905 - drop - 0.016 * u * u
    if drop <= 0.03:
        z += 0.004
    if drop > 0.2:
        # the front edges hang lower than the back
        z -= 0.035 * abs(u) ** 3
    return x, -0.215 + side * distance, z
