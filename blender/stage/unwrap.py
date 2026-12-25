"""UV layout for a baked texture: what the camera sees from close by gets more pixels."""

import math
from collections.abc import Iterator
from contextlib import contextmanager

import bpy
import numpy as np
from bpy.types import Mesh, Object
from bpy_extras.mesh_utils import mesh_linked_uv_islands

from stage.camera import CameraKey, CameraPath
from stage.mesh import select_only

# a mesh with this point attribute keeps it as its layout; UV layers get lost in the merge
FIXED_LAYOUT = "paintuv"

# scale of a face on the texture
UNSEEN, FAR, CLOSE = 0.10, 0.22, 3.2
FULL_SIZE_DISTANCE = 4.2
CAMERA_STEPS = 26
# from the centre of a 16:9 picture to its corner, in half heights
CORNER_DISTANCE = 2.04


def unwrap(obj: Object, margin: float, camera: CameraPath | None) -> None:
    """Without a camera path all faces get the same number of pixels per metre."""
    mesh = obj.data
    if FIXED_LAYOUT in mesh.attributes:
        _use_fixed_layout(mesh)
        return
    mesh.uv_layers.new(name="UVMap")
    with _edit_mode(obj):
        bpy.ops.uv.smart_project()
        bpy.ops.uv.select_all(action="SELECT")
        bpy.ops.uv.average_islands_scale()
    if camera:
        _scale_islands(mesh, _face_scales(mesh, camera))
    with _edit_mode(obj):
        bpy.ops.uv.select_all(action="SELECT")
        bpy.ops.uv.pack_islands(margin_method="FRACTION", margin=margin, shape_method="AABB")


@contextmanager
def _edit_mode(obj: Object) -> Iterator[None]:
    select_only([obj])
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    yield
    bpy.ops.object.mode_set(mode="OBJECT")


def _use_fixed_layout(mesh: Mesh) -> None:
    layout = _read(mesh.attributes[FIXED_LAYOUT].data, "vector", 3)[:, :2]
    corners = _read(mesh.loops, "vertex_index", 1, np.int32).ravel()
    # the border keeps the edge of the painting inside the texture
    uv = layout[corners] * 0.996 + 0.002
    mesh.uv_layers.new(name="UVMap").data.foreach_set("uv", uv.ravel())


def _face_scales(mesh: Mesh, camera: CameraPath) -> np.ndarray:
    """How large each face should be, from its nearest visible moment on the camera path."""
    centers = _read(mesh.polygons, "center", 3)
    normals = _read(mesh.polygons, "normal", 3)
    scales = np.full(len(centers), UNSEEN, np.float32)
    for t in np.linspace(0, 1, CAMERA_STEPS):
        key = camera.at(float(t))
        distances, visible = _view(key, centers, normals)
        nearness = np.clip(FULL_SIZE_DISTANCE / np.maximum(distances, 0.5), FAR, CLOSE)
        scales = np.maximum(scales, np.where(visible, nearness, UNSEEN))
    return scales


def _view(
    key: CameraKey, centers: np.ndarray, normals: np.ndarray
) -> tuple[np.ndarray, np.ndarray]:
    """Distance of every face from the camera, and whether it is in the picture."""
    position = np.array(key.pos, np.float32)
    forward = np.array(key.look, np.float32) - position
    forward /= np.linalg.norm(forward)
    rays = centers - position
    distances = np.linalg.norm(rays, axis=1) + 1e-6
    to_corner = math.atan(math.tan(math.radians(key.fov) / 2) * CORNER_DISTANCE)
    in_picture = (rays @ forward) / distances > math.cos(min(1.45, to_corner + 0.12))
    faces_camera = -(rays * normals).sum(axis=1) / distances > -0.05
    return distances, in_picture & faces_camera


def _scale_islands(mesh: Mesh, face_scales: np.ndarray) -> None:
    """Grows and shrinks the UV islands in place; packing them comes after."""
    layer = mesh.uv_layers.active.data
    uv = _read(layer, "uv", 2)
    starts = _read(mesh.polygons, "loop_start", 1, np.int32).ravel()
    counts = _read(mesh.polygons, "loop_total", 1, np.int32).ravel()
    for faces in mesh_linked_uv_islands(mesh):
        corners = np.concatenate([np.arange(starts[i], starts[i] + counts[i]) for i in faces])
        center = uv[corners].mean(axis=0)
        scale = float(np.percentile(face_scales[faces], 85))
        uv[corners] = center + (uv[corners] - center) * scale
    layer.foreach_set("uv", uv.ravel())


def _read(
    items: bpy.types.bpy_prop_collection, field: str, width: int, kind: type = np.float32
) -> np.ndarray:
    values = np.empty(len(items) * width, kind)
    items.foreach_get(field, values)
    return values.reshape(-1, width)
