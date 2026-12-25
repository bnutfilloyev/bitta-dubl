"""Bakes a finished set and writes the files that the site loads."""

import json
from collections.abc import Callable, Collection, Iterable, Mapping
from dataclasses import asdict, dataclass
from pathlib import Path

import bmesh
import bpy
import numpy as np
from bpy.types import Object
from mathutils import Matrix, Vector

from stage.bake import bake_light
from stage.camera import CameraPath
from stage.mesh import Vec3, add_object, select_only
from stage.paths import OUTPUT
from stage.textures import light_range, write_light
from stage.unwrap import unwrap


@dataclass(frozen=True)
class Part:
    """Objects that are merged into one mesh with one texture.

    A part with a pivot is moved by the site and turns around that point.
    """

    objects: list[Object]
    texture_size: int
    pivot: Vec3 | None = None


@dataclass(frozen=True)
class BakedPart:
    """A merged part with its light, ready to be saved to `path`."""

    name: str
    object: Object
    light: np.ndarray
    path: Path


def save_texture(part: BakedPart) -> float:
    """Returns the light that is white in the texture; the shader of the site needs it."""
    white = light_range(part.light)
    write_light(part.light, white, part.path)
    return white


def bake_set(
    name: str,
    camera: CameraPath,
    parts: Mapping[str, Part],
    *,
    anchors: Mapping[str, Vec3] | None = None,
    extra: Mapping[str, object] | None = None,
    samples: int,
    camera_time: float,
    save: Callable[[BakedPart], float] = save_texture,
) -> None:
    """Writes out/<name>/ with scene.glb, set.json and a texture for each part.

    On the site a part is called bake_<name>, or dyn_<name> if it has a pivot. Anchors are named
    points for its scene code, `extra` is any other data for it. Reflections are frozen as the
    camera sees them at `camera_time`, the most important moment of the shot.
    """
    folder = OUTPUT / name
    folder.mkdir(parents=True, exist_ok=True)
    # pack-set takes every texture in the folder, also that of a part that is gone
    for texture in folder.glob("tex_*.png"):
        texture.unlink()
    camera.place_camera(camera_time)
    meshes = _merge_parts(parts)

    nodes = {}
    for node, (obj, part) in meshes.items():
        # the camera path says nothing about a part that moves
        unwrap(obj, 3 / part.texture_size, None if part.pivot else camera)
        light = bake_light(obj, part.texture_size, samples)
        nodes[node] = {"range": save(BakedPart(node, obj, light, folder / f"tex_{node}.png"))}
        if part.pivot:
            nodes[node]["pivot"] = part.pivot
        print("Baked", node, flush=True)
    _write_glb(meshes.values(), folder / "scene.glb")
    info = {
        "camera": [asdict(key) for key in camera.keys],
        "anchors": anchors or {},
        "nodes": nodes,
        "extra": extra or {},
    }
    (folder / "set.json").write_text(json.dumps(info, indent=1, default=tuple))
    print("Exported", folder, flush=True)


def _merge_parts(parts: Mapping[str, Part]) -> dict[str, tuple[Object, Part]]:
    """Replaces the objects of all parts by one mesh each, named like the node on the site."""
    bpy.context.view_layer.update()
    meshes = {}
    for name, part in parts.items():
        node = f"dyn_{name}" if part.pivot else f"bake_{name}"
        meshes[node] = _merge(part.objects, node), part
    for part in parts.values():
        for obj in part.objects:
            bpy.data.objects.remove(obj)
    return meshes


def _merge(objects: Iterable[Object], name: str) -> Object:
    graph = bpy.context.evaluated_depsgraph_get()
    merged = bmesh.new()
    materials = []
    for obj in objects:
        mesh = bpy.data.meshes.new_from_object(obj.evaluated_get(graph))
        mesh.transform(obj.matrix_world)
        materials += [material for material in mesh.materials if material not in materials]
        slots = [materials.index(material) for material in mesh.materials]
        for polygon in mesh.polygons:
            polygon.material_index = slots[polygon.material_index]
        # tubes and letters bring UV layers of their own
        while mesh.uv_layers:
            mesh.uv_layers.remove(mesh.uv_layers[0])
        merged.from_mesh(mesh)
        bpy.data.meshes.remove(mesh)
    result = bpy.data.meshes.new(name)
    merged.to_mesh(result)
    merged.free()
    for material in materials:
        result.materials.append(material)
    return add_object(name, result)


def _write_glb(meshes: Collection[tuple[Object, Part]], path: Path) -> None:
    for obj, part in meshes:
        # the site has its own material for baked light
        obj.data.materials.clear()
        if part.pivot:
            obj.data.transform(Matrix.Translation(-Vector(part.pivot)))
            obj.location = part.pivot
    select_only([obj for obj, _ in meshes])
    bpy.ops.export_scene.gltf(
        filepath=str(path),
        export_format="GLB",
        use_selection=True,
        export_animations=False,
        export_image_format="NONE",
    )
