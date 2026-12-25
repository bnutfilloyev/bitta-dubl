"""The path of the camera through a set.

In a scene the site uses the same keys with a smoother curve (src/engine/keyframe-track.ts), so the
two cameras agree exactly only at the keys. The finale and the rail have a path for Blender alone.
"""

import math
from dataclasses import dataclass
from itertools import pairwise

import bpy
from bpy.types import Object
from mathutils import Vector

from stage.easing import smoothstep
from stage.mesh import Vec3, add_object, look_along


@dataclass(frozen=True)
class CameraKey:
    """`t` runs from 0 to 1 through the set. `fov` is the vertical angle of view in degrees."""

    t: float
    pos: Vec3
    look: Vec3
    fov: float


class CameraPath:
    def __init__(self, *keys: CameraKey) -> None:
        self.keys = keys

    def at(self, t: float) -> CameraKey:
        """The camera at a moment, easing in and out of every key."""
        for start, end in pairwise(self.keys):
            if t <= end.t:
                share = smoothstep((t - start.t) / (end.t - start.t))
                return _blend(start, end, share, t)
        return self.keys[-1]

    def place_camera(self, t: float) -> None:
        key = self.at(t)
        camera = bpy.context.scene.camera or _new_camera()
        camera.location = key.pos
        direction = Vector(key.look) - Vector(key.pos)
        camera.rotation_euler = look_along(direction).to_euler()
        camera.data.angle = math.radians(key.fov)


def _blend(start: CameraKey, end: CameraKey, share: float, t: float) -> CameraKey:
    def mix(a: float, b: float) -> float:
        return a + (b - a) * share

    return CameraKey(
        t,
        tuple(map(mix, start.pos, end.pos)),
        tuple(map(mix, start.look, end.look)),
        mix(start.fov, end.fov),
    )


def _new_camera() -> Object:
    data = bpy.data.cameras.new("camera")
    data.sensor_fit = "VERTICAL"
    data.clip_start = 0.02
    data.clip_end = 400
    camera = add_object("camera", data)
    bpy.context.scene.camera = camera
    return camera
