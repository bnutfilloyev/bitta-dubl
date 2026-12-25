"""Calculating the light of a set and writing it into textures."""

import bpy
import numpy as np
from bpy.types import Object

from stage.mesh import select_only

# pixels by which the light runs over the edges of the UV islands
MARGIN = 6


def bake_light(obj: Object, size: int, samples: int) -> np.ndarray:
    """All light on an unwrapped object, reflections as the scene camera sees them.

    Returns linear values in rows from the bottom up, with 3 channels.
    """
    scene = bpy.context.scene
    scene.cycles.samples = samples
    scene.render.bake.margin = MARGIN
    scene.render.bake.view_from = "ACTIVE_CAMERA"

    image = bpy.data.images.new(obj.name, size, size, float_buffer=True)
    image.colorspace_settings.name = "Linear Rec.709"
    targets = []
    for material in obj.data.materials:
        nodes = material.node_tree.nodes
        target = nodes.new("ShaderNodeTexImage")
        target.image = image
        # Cycles bakes into the active image node of each material
        nodes.active = target
        targets.append((nodes, target))
    select_only([obj])
    bpy.ops.object.bake(type="COMBINED")

    pixels = np.empty(size * size * 4, np.float32)
    image.pixels.foreach_get(pixels)
    for nodes, target in targets:
        nodes.remove(target)
    bpy.data.images.remove(image)
    return pixels.reshape(size, size, 4)[..., :3]
