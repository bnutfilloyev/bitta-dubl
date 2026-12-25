"""Walls, floor and painted cloths that are built for a set."""

import math
from collections.abc import Sequence
from functools import cache
from itertools import pairwise, product
from typing import NamedTuple

import bpy
from bpy.types import Material, Object
from mathutils import noise

from stage.materials import concrete, wood
from stage.mesh import Vec3, grid_faces, mesh_object, move, place
from stage.paths import TEXTURES
from stage.props import sandbag
from stage.shapes import box, grid
from stage.surface import Color, Surface, Value
from stage.unwrap import FIXED_LAYOUT

type Rectangle = tuple[float, float, float, float]

PANEL_THICKNESS = 0.018


class FlatWall(NamedTuple):
    face: list[Object]
    frame: list[Object]


@cache
def _timber(axis: str) -> Material:
    return wood(f"timber {axis}", (0.46, 0.31, 0.17), 0.7, wear=0.2, axis=axis)


@cache
def _plywood() -> Material:
    return wood("plywood", (0.52, 0.36, 0.20), 0.7, wear=0.2, scale=0.8)


def stage_floor() -> Object:
    """Floor under one set. Neighbours touch, which the crane shot at the end shows."""
    material = concrete("stage floor", (0.055, 0.053, 0.05), 0.42)
    return box("stage floor", (26, 22, 0.04), material, (0, 6, -0.02), bevel=0)


def uneven_floor(
    size: tuple[float, float], cells: tuple[int, int], *, height: float, frequency: float
) -> Object:
    """Dark concrete whose slight waves break up the reflections of the lamps."""

    def wave(x: float, y: float) -> float:
        return height * noise.noise((x * frequency, y * frequency, 0))

    material = concrete("floor", (0.050, 0.048, 0.047), 0.36)
    return grid("floor", size, material, cells=cells, height=wave)


def flat_wall(
    name: str,
    size: tuple[float, float],
    location: Vec3,
    turn: float = 0,
    *,
    face: Material | None = None,
    holes: Sequence[Rectangle] = (),
) -> FlatWall:
    """Scenic flat: a painted face towards -y, plywood and timber behind it.

    A hole is (left, bottom, right, top), measured from the middle of the lower edge. It goes
    through the face and the plywood, but the timber runs on behind it. Without a face material
    only the frame is built.
    """
    panels = _panels_around(holes, size)
    face_parts = []
    if face:
        face_parts = [_panel(f"{name} face", area, PANEL_THICKNESS, face, y=0) for area in panels]
    frame = [_panel(f"{name} back", area, 0.012, _plywood(), y=PANEL_THICKNESS) for area in panels]
    frame += _timber_frame(name, size)
    turned = (0, 0, turn)
    return FlatWall(move(face_parts, location, turned), move(frame, location, turned))


def _panels_around(holes: Sequence[Rectangle], size: tuple[float, float]) -> list[Rectangle]:
    """Cuts a wall along the edges of its holes and drops the pieces inside them."""
    width, height = size
    edges_x, edges_z = {-width / 2, width / 2}, {0, height}
    for left, bottom, right, top in holes:
        edges_x |= {left, right}
        edges_z |= {bottom, top}
    panels = []
    for (x0, x1), (z0, z1) in product(pairwise(sorted(edges_x)), pairwise(sorted(edges_z))):
        x, z = (x0 + x1) / 2, (z0 + z1) / 2
        if not any(left < x < right and bottom < z < top for left, bottom, right, top in holes):
            panels.append((x0, z0, x1, z1))
    return panels


def _panel(name: str, area: Rectangle, thickness: float, material: Material, y: float) -> Object:
    left, bottom, right, top = area
    size = (right - left, thickness, top - bottom)
    return box(name, size, material, ((left + right) / 2, y, (bottom + top) / 2), bevel=0)


def _timber_frame(name: str, size: tuple[float, float]) -> list[Object]:
    width, height = size
    upright, level = _timber("z"), _timber("x")
    y = PANEL_THICKNESS + 0.05
    parts = []

    gaps = max(2, round(width / 1.2))
    for i in range(gaps + 1):
        center = (-width / 2 + 0.03 + i * (width - 0.06) / gaps, y, height / 2)
        parts.append(box(f"{name} stud", (0.045, 0.09, height), upright, center, bevel=0.003))
    for z in (0.05, height * 0.5, height - 0.05):
        parts.append(box(f"{name} rail", (width, 0.09, 0.045), level, (0, y, z), bevel=0.003))

    y += 0.05
    brace = (0.045, math.hypot(height * 0.42, height * 0.72), 0.045)
    for x in (-width * 0.32, width * 0.32):
        center = (x, y + height * 0.21, height * 0.36)
        parts.append(
            box(f"{name} brace", brace, upright, center, rotation=(-59.7, 0, 0), bevel=0.003)
        )
        parts.append(sandbag((x, y + height * 0.40, 0.06), 10))
    return parts


def backdrop(
    painting: str,
    size: tuple[float, float],
    location: Vec3,
    *,
    brightness: float,
    tint: Color,
    glow: float,
) -> Object:
    """Painted cloth. `painting` is a file in blender/textures.

    Bake it as a part of its own: the texture then keeps the layout of the painting.
    """
    width, height = size
    columns, rows = 96, 40
    vertices, layout = [], []
    for j in range(rows + 1):
        for i in range(columns + 1):
            u, v = i / columns, j / rows
            wrinkle = 0.04 * noise.noise((u * 10 - 5, v * 1.2, 3))
            vertices.append(((u - 0.5) * width, wrinkle, v * height))
            layout += (u, v, 0)
    faces = grid_faces(rows + 1, columns + 1)
    material = _painted_cloth(painting, brightness, tint, glow)
    cloth = mesh_object("backdrop", vertices, faces, material, smooth_angle=180)
    attribute = cloth.data.attributes.new(FIXED_LAYOUT, "FLOAT_VECTOR", "POINT")
    attribute.data.foreach_set("vector", layout)
    return place(cloth, location)


def _painted_cloth(painting: str, brightness: float, tint: Color, glow: float) -> Material:
    """Glows by itself and throws no shadow, so that a lamp behind it can shine into the set."""
    surface = Surface("painted cloth")
    layout = surface.node("Attribute", output="Vector", attribute_name=FIXED_LAYOUT)
    image = bpy.data.images.load(str(TEXTURES / painting))
    color = surface.node("TexImage", {"Vector": layout}, image=image, extension="EXTEND")
    color = surface.node("VectorMath", {0: color, "Scale": brightness}, operation="SCALE")
    color = surface.node("VectorMath", {0: color, 1: tint}, operation="MULTIPLY")
    surface.set(color=color, roughness=0.95, specular=0.1, emission=color, emission_strength=glow)

    is_shadow_ray = surface.node("LightPath", output="Is Shadow Ray")
    paint = Value(surface, surface.shader.outputs["BSDF"])
    nothing = surface.node("BsdfTransparent")
    cloth = surface.node("MixShader", {0: is_shadow_ray, 1: paint, 2: nothing})
    surface.connect(cloth, surface.tree.nodes["Material Output"].inputs["Surface"])
    return surface.material
