"""Shapes that wheels are made of. They stand around the y axis and face -y, the camera.

Outlines are points (x, z).
"""

import math
from collections.abc import Sequence

import numpy as np
from bpy.types import Material, Object

from stage.mesh import Vec3, grid_faces, mesh_object
from stage.shapes import ALONG_Y, cylinder, lathe

type Point = tuple[float, float]


def polar(radius: float, angle: float) -> Point:
    return radius * math.cos(angle), radius * math.sin(angle)


def turned(angle: float) -> Vec3:
    """Rotation that points a part, built along +x, at an angle."""
    return 0, -math.degrees(angle), 0


def ring(
    name: str,
    radii: tuple[float, float],
    thickness: float,
    material: Material,
    *,
    bevel: float,
    segments: int,
) -> Object:
    radius, hole_radius = radii
    outline = [polar(radius, math.tau * i / segments) for i in range(segments)]
    return cut_ring(name, outline, hole_radius, thickness, material, bevel=bevel)


def cut_ring(
    name: str,
    outline: Sequence[Point],
    hole_radius: float,
    thickness: float,
    material: Material,
    *,
    bevel: float,
) -> Object:
    """Flat ring with any outer outline. It has no back: the camera never goes behind the clock."""
    outer = np.array(outline)
    tangents = np.roll(outer, -1, axis=0) - np.roll(outer, 1, axis=0)
    tangents /= np.linalg.norm(tangents, axis=1, keepdims=True)
    outward = np.column_stack([tangents[:, 1], -tangents[:, 0]])
    rays = outer / np.linalg.norm(outer, axis=1, keepdims=True)
    front, back = -thickness / 2, thickness / 2
    loops = [
        (outer, back),
        (outer, front + bevel),
        (outer - outward * bevel, front),
        (rays * (hole_radius + bevel), front),
        (rays * hole_radius, front + bevel),
        (rays * hole_radius, back),
    ]
    vertices = [(x, y, z) for points, y in loops for x, z in points]
    faces = grid_faces(len(loops), len(outline), closed_columns=True)
    return mesh_object(name, vertices, faces, material, smooth_angle=32)


def spoke_outline(
    start: float,
    end: float,
    widths: tuple[float, float],
    flare: float,
    *,
    bend: float = 0,
    steps: int = 12,
) -> list[Point]:
    """Tapered spoke along +x whose two feet widen by `flare`. A bend swings it into an S."""
    lower, upper = [], []
    length = end - start
    for i in range(steps + 1):
        t = i / steps
        feet = flare * (math.exp(-9 * t) + math.exp(-9 * (1 - t)))
        half_width = (widths[0] + (widths[1] - widths[0]) * t + feet) / 2
        middle = bend * (length / 4 * math.sin(math.tau * t) + 0.35 * math.sin(math.pi * t))
        lower.append((start + length * t, middle - half_width))
        upper.append((start + length * t, middle + half_width))
    return lower + upper[::-1]


def hub(
    name: str, profile: Sequence[Point], material: Material, *, y: float = 0, segments: int = 40
) -> Object:
    """Turned part. The profile is (radius, height), and the height points at the camera."""
    return lathe(name, profile, material, (0, y, 0), rotation=ALONG_Y, segments=segments)


def bolts(
    radius: float, count: int, y: float, material: Material, *, size: float, start: float = 0
) -> list[Object]:
    """Circle of hexagonal heads, the first one at the angle `start`."""
    heads = []
    for i in range(count):
        x, z = polar(radius, start + math.tau * i / count)
        heads.append(
            cylinder(
                "bolt",
                size,
                size * 0.9,
                material,
                (x, y, z),
                rotation=ALONG_Y,
                segments=6,
                bevel=size * 0.15,
            )
        )
    return heads
