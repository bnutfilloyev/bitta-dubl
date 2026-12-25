"""Basic shapes. Each is made of one material and stands around the origin until it gets a
location; rotations are degrees around x, y and z."""

import math
from collections.abc import Callable, Sequence
from typing import Literal

import bmesh
from bpy.types import Material, Object
from mathutils import Matrix, Vector, noise

from stage.mesh import (
    ORIGIN,
    Vec3,
    add_bevel,
    bmesh_object,
    editable,
    grid_faces,
    mesh_object,
    place,
    smooth,
)

# turns for cylinders and rings, which are made around z
ALONG_X: Vec3 = (0, 90, 0)
ALONG_Y: Vec3 = (90, 0, 0)


def box(
    name: str,
    size: Vec3,
    material: Material,
    location: Vec3 = ORIGIN,
    *,
    rotation: Vec3 = ORIGIN,
    bevel: float = 0.008,
    bevel_segments: int = 2,
) -> Object:
    shape = bmesh.new()
    bmesh.ops.create_cube(shape, size=1)
    bmesh.ops.scale(shape, vec=size, verts=shape.verts)
    obj = bmesh_object(name, shape, material)
    if bevel:
        add_bevel(obj, bevel, bevel_segments)
    smooth(obj, 40)
    return place(obj, location, rotation)


def beam(
    name: str,
    start: Vec3,
    end: Vec3,
    section: tuple[float, float],
    material: Material,
    *,
    up: Literal["X", "Y"] = "Y",
    bevel: float = 0.008,
) -> Object:
    """Straight bar between two points. The section is (x, y), `up` the side that is upright."""
    first, last = Vector(start), Vector(end)
    direction = last - first
    bar = box(name, (*section, direction.length), material, bevel=bevel)
    bar.data.transform(direction.to_track_quat("Z", up).to_matrix().to_4x4())
    bar.data.transform(Matrix.Translation((first + last) / 2))
    return bar


def cylinder(
    name: str,
    radius: float,
    height: float,
    material: Material,
    location: Vec3 = ORIGIN,
    *,
    rotation: Vec3 = ORIGIN,
    segments: int = 48,
    bevel: float = 0.004,
    top_radius: float | None = None,
) -> Object:
    """Stands along z. With a top radius it becomes a cone."""
    shape = bmesh.new()
    bmesh.ops.create_cone(
        shape,
        cap_ends=True,
        segments=segments,
        radius1=radius,
        radius2=radius if top_radius is None else top_radius,
        depth=height,
    )
    obj = bmesh_object(name, shape, material)
    if bevel:
        add_bevel(obj, bevel)
    smooth(obj, 40)
    return place(obj, location, rotation)


def sphere(
    name: str,
    radius: float,
    material: Material,
    location: Vec3 = ORIGIN,
    *,
    rotation: Vec3 = ORIGIN,
    scale: Vec3 = (1, 1, 1),
    subdivisions: int = 4,
) -> Object:
    shape = bmesh.new()
    bmesh.ops.create_icosphere(shape, subdivisions=subdivisions, radius=radius)
    obj = bmesh_object(name, shape, material)
    smooth(obj)
    return place(obj, location, rotation, scale)


def torus(
    name: str,
    radius: float,
    tube_radius: float,
    material: Material,
    location: Vec3 = ORIGIN,
    *,
    rotation: Vec3 = ORIGIN,
    segments: int = 64,
    tube_segments: int = 14,
) -> Object:
    """Ring around the z axis."""
    vertices = []
    for i in range(segments):
        around = math.tau * i / segments
        for j in range(tube_segments):
            across = math.tau * j / tube_segments
            reach = radius + tube_radius * math.cos(across)
            height = tube_radius * math.sin(across)
            vertices.append((reach * math.cos(around), reach * math.sin(around), height))
    faces = grid_faces(segments, tube_segments, closed_rows=True, closed_columns=True, flipped=True)
    ring = mesh_object(name, vertices, faces, material, smooth_angle=180)
    return place(ring, location, rotation)


def lathe(
    name: str,
    profile: Sequence[tuple[float, float]],
    material: Material,
    location: Vec3 = ORIGIN,
    *,
    rotation: Vec3 = ORIGIN,
    segments: int = 64,
    smooth_angle: float = 40,
) -> Object:
    """Turns a profile of (radius, z) points around the z axis."""
    vertices = []
    for i in range(segments):
        angle = math.tau * i / segments
        vertices += [(r * math.cos(angle), r * math.sin(angle), z) for r, z in profile]
    faces = grid_faces(segments, len(profile), closed_rows=True, flipped=True)
    obj = mesh_object(name, vertices, faces, material)
    with editable(obj) as shape:
        # points on the axis were made once per segment
        bmesh.ops.remove_doubles(shape, verts=shape.verts, dist=1e-5)
        bmesh.ops.recalc_face_normals(shape, faces=shape.faces)
    smooth(obj, smooth_angle)
    return place(obj, location, rotation)


def extrude(
    name: str,
    outline: Sequence[tuple[float, float]],
    depth: float,
    material: Material,
    location: Vec3 = ORIGIN,
    *,
    rotation: Vec3 = ORIGIN,
    bevel: float,
) -> Object:
    """Plate cut along an outline of (x, z) points. The depth goes along y, half to each side."""
    shape = bmesh.new()
    front = shape.faces.new([shape.verts.new((x, -depth / 2, z)) for x, z in outline])
    extruded = bmesh.ops.extrude_face_region(shape, geom=[front])["geom"]
    back = [part for part in extruded if isinstance(part, bmesh.types.BMVert)]
    bmesh.ops.translate(shape, vec=(0, depth, 0), verts=back)
    bmesh.ops.recalc_face_normals(shape, faces=shape.faces)
    obj = bmesh_object(name, shape, material)
    add_bevel(obj, bevel)
    smooth(obj, 35)
    return place(obj, location, rotation)


def grid(
    name: str,
    size: tuple[float, float],
    material: Material,
    location: Vec3 = ORIGIN,
    *,
    cells: tuple[int, int],
    height: Callable[[float, float], float],
    rotation: Vec3 = ORIGIN,
) -> Object:
    """Rectangle in the xy plane, each point lifted by height(x, y)."""
    width, depth = size
    columns, rows = cells
    vertices = []
    for j in range(rows + 1):
        for i in range(columns + 1):
            x, y = (i / columns - 0.5) * width, (j / rows - 0.5) * depth
            vertices.append((x, y, height(x, y)))
    faces = grid_faces(rows + 1, columns + 1)
    surface = mesh_object(name, vertices, faces, material, smooth_angle=180)
    return place(surface, location, rotation)


def curtain(
    name: str,
    size: tuple[float, float],
    material: Material,
    location: Vec3,
    *,
    folds: float,
    fold_depth: float,
    seed: float,
    cells: tuple[int, int],
    rotation: Vec3 = ORIGIN,
) -> Object:
    """Cloth hanging in the xz plane. The location is the middle of its lower edge."""
    width, height = size
    columns, rows = cells
    vertices = []
    for j in range(rows + 1):
        v = j / rows
        # deeper folds at the bottom, where nothing holds the cloth
        depth = fold_depth * (0.55 + 0.45 * (1 - v))
        for i in range(columns + 1):
            u = i / columns
            drift = noise.noise((u * 6, v * 1.5, seed))
            phase = u * folds * math.tau + 0.9 * drift
            wave = math.sin(phase) + 0.35 * math.sin(2.3 * phase + 1.3)
            vertices.append(((u - 0.5) * width, depth * wave, v * height))
    faces = grid_faces(rows + 1, columns + 1)
    cloth = mesh_object(name, vertices, faces, material, smooth_angle=180)
    return place(cloth, location, rotation)
