"""The empty Blender scene that a set is built in."""

import sys

import bpy
from bpy.types import Scene

from stage.surface import Color


def new_scene(world: Color) -> None:
    """Empties Blender and sets up Cycles. Call it first: it deletes materials made before."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.max_bounces = 6
    scene.cycles.glossy_bounces = 3
    scene.cycles.sample_clamp_indirect = 6
    scene.view_settings.look = "AgX - Medium High Contrast"
    scene.world = bpy.data.worlds.new("World")
    background = scene.world.node_tree.nodes["Background"]
    background.inputs["Color"].default_value = (*world, 1)
    if sys.platform == "darwin":
        use_apple_gpu(scene)


def use_apple_gpu(scene: Scene) -> None:
    cycles = bpy.context.preferences.addons["cycles"].preferences
    cycles.compute_device_type = "METAL"
    cycles.get_devices()
    for device in cycles.devices:
        device.use = device.type == "METAL"
    scene.cycles.device = "GPU"
