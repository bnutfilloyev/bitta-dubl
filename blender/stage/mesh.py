"""Mesh objects: making them from vertices, smoothing, bevelling, placing and moving them."""

import math
from collections.abc import Callable, Iterable, Iterator, Sequence
from contextlib import contextmanager

import bmesh
import bpy
from bmesh.types import BMesh, BMFace
from bpy.types import ID, Material, Object
from mathutils import Euler, Matrix, Quaternion, Vector

type Vec3 = tuple[float, float, float] | Vector

ORIGIN: Vec3 = (0, 0, 0)


def add_object(name: str, data: ID) -> Object:
    """Puts a mesh, curve, lamp or camera into the scene."""
    obj = bpy.data.objects.new(name, data)
    bpy.context.scene.collection.objects.link(obj)
    return obj


def mesh_object(
    name: str,
    vertices: Sequence[Vec3],
    faces: Sequence[tuple[int, ...]],
    material: Material,
    *,
    smooth_angle: float | None = None,
) -> Object:
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    mesh.materials.append(material)
    obj = add_object(name, mesh)
    if smooth_angle is not None:
        smooth(obj, smooth_angle)
    return obj


def bmesh_object(name: str, shape: BMesh, material: Material) -> Object:
    """Turns a bmesh into an object and frees it."""
    mesh = bpy.data.meshes.new(name)
    shape.to_mesh(mesh)
    shape.free()
    mesh.materials.append(material)
    return add_object(name, mesh)


def grid_faces(
    rows: int,
    columns: int,
    *,
    closed_rows: bool = False,
    closed_columns: bool = False,
    flipped: bool = False,
) -> list[tuple[int, int, int, int]]:
    """Quads between the vertices of a grid that is stored row by row. Closed: the last row or
    column is joined to the first."""
    faces = []
    for row in range(rows if closed_rows else rows - 1):
        this, following = row * columns, (row + 1) % rows * columns
        for column in range(columns if closed_columns else columns - 1):
            right = (column + 1) % columns
            corners = this + column, this + right, following + right, following + column
            faces.append((corners[0], *corners[:0:-1]) if flipped else corners)
    return faces


@contextmanager
def editable(obj: Object) -> Iterator[BMesh]:
    """The mesh of an object as a bmesh. Changes are written back at the end."""
    shape = bmesh.new()
    shape.from_mesh(obj.data)
    yield shape
    shape.to_mesh(obj.data)
    shape.free()


def remove_faces(obj: Object, is_unwanted: Callable[[BMFace], bool]) -> None:
    with editable(obj) as shape:
        unwanted = [face for face in shape.faces if is_unwanted(face)]
        bmesh.ops.delete(shape, geom=unwanted, context="FACES")


def smooth(obj: Object, angle: float = 180) -> None:
    """Smooth shading; edges sharper than the angle (degrees) stay sharp."""
    obj.data.shade_smooth()
    if angle == 180:
        return
    with editable(obj) as shape:
        # Mesh.set_sharp_from_angle would also smooth the edges of collapsed faces without area
        for edge in shape.edges:
            edge.smooth = edge.is_manifold and edge.calc_face_angle() < math.radians(angle)


def add_bevel(obj: Object, width: float, segments: int = 2) -> None:
    modifier = obj.modifiers.new("Bevel", "BEVEL")
    modifier.width = width
    modifier.segments = segments
    modifier.limit_method = "ANGLE"
    modifier.angle_limit = math.radians(40)


def thicken(obj: Object, thickness: float) -> None:
    """Gives a surface of cloth or leather its thickness."""
    obj.modifiers.new("Thickness", "SOLIDIFY").thickness = thickness


def displace(obj: Object, offset: Callable[[Vector], Vector]) -> None:
    """Moves every vertex by what `offset` returns for its position."""
    for vertex in obj.data.vertices:
        vertex.co += offset(vertex.co)


def place(obj: Object, location: Vec3, rotation: Vec3 = ORIGIN, scale: Vec3 = (1, 1, 1)) -> Object:
    """Rotation is in degrees around x, y and z."""
    obj.location = location
    obj.rotation_euler = [math.radians(angle) for angle in rotation]
    obj.scale = scale
    return obj


def transform(objects: Iterable[Object], matrix: Matrix) -> list[Object]:
    """Moves parts together, in addition to where each of them already is."""
    bpy.context.view_layer.update()
    objects = list(objects)
    for obj in objects:
        obj.matrix_world = matrix @ obj.matrix_world
    return objects


def move(objects: Iterable[Object], location: Vec3, rotation: Vec3 = ORIGIN) -> list[Object]:
    """Puts parts that were built around the origin at a place. Rotation is in degrees."""
    turn = Euler([math.radians(angle) for angle in rotation])
    return transform(objects, Matrix.LocRotScale(Vector(location), turn, None))


def look_along(direction: Vector) -> Quaternion:
    """Turns -z, the way cameras and lamps look, along a direction."""
    return direction.to_track_quat("-Z", "Y")


def select_only(objects: list[Object]) -> None:
    """Most operators of Blender work on what is selected."""
    bpy.ops.object.select_all(action="DESELECT")
    for obj in objects:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]
