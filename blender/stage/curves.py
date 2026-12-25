"""Shapes that follow a line: tubes and lettering. Both are drawn as curves and become meshes."""

from collections.abc import Sequence
from pathlib import Path

import bpy
from bpy.types import Curve, Material, Object

from stage.mesh import ORIGIN, Vec3, add_object, place


def tube(
    name: str,
    points: Sequence[Vec3],
    radius: float,
    material: Material,
    *,
    roundness: int = 4,
    curved: bool = True,
) -> Object:
    """Cable or pipe along points: in one smooth bend, or straight from point to point."""
    curve = bpy.data.curves.new(name, "CURVE")
    curve.dimensions = "3D"
    curve.bevel_depth = radius
    curve.bevel_resolution = roundness
    curve.resolution_u = 8
    curve.use_fill_caps = True
    curve.materials.append(material)
    spline = curve.splines.new("NURBS" if curved else "POLY")
    spline.points.add(len(points) - 1)
    for control, point in zip(spline.points, points, strict=True):
        control.co = (*point, 1)
    if curved:
        spline.use_endpoint_u = True
        spline.order_u = 3
    return _mesh_from_curve(name, curve)


def text(
    name: str,
    body: str,
    size: float,
    material: Material,
    location: Vec3 = ORIGIN,
    *,
    font: Path,
    rotation: Vec3 = ORIGIN,
    depth: float = 0,
    spacing: float = 1,
) -> Object:
    """Centred lettering that lies on the floor until it is rotated."""
    curve = bpy.data.curves.new(name, "FONT")
    curve.body = body
    curve.font = bpy.data.fonts.load(str(font), check_existing=True)
    curve.size = size
    curve.space_character = spacing
    curve.align_x = curve.align_y = "CENTER"
    if depth:
        curve.extrude = depth
        curve.bevel_depth = min(0.004, depth * 0.25)
        curve.bevel_resolution = 1
    curve.materials.append(material)
    return place(_mesh_from_curve(name, curve), location, rotation)


def arch(right_half: Sequence[Vec3]) -> list[Vec3]:
    """Mirrors a line from the right foot to the top, so that it comes down on the left."""
    left_half = [(-x, y, z) for x, y, z in right_half]
    return [*left_half, *reversed(right_half)]


def _mesh_from_curve(name: str, curve: Curve) -> Object:
    original = bpy.data.objects.new(name, curve)
    mesh = bpy.data.meshes.new_from_object(original)
    bpy.data.objects.remove(original)
    return add_object(name, mesh)
