"""Dolly rail. One twelfth of the track that the camera rides on; the site repeats it 12 times.

The track is a circle around the director's chair. The middle of this piece lies at the origin.
"""

import math
import sys
from functools import cache
from pathlib import Path
from random import Random

from bpy.types import Material, Object
from mathutils import Vector

# Blender does not look for modules beside the script
sys.path.insert(0, str(Path(__file__).parent))

from stage.camera import CameraKey, CameraPath
from stage.command import wants_bake
from stage.curves import tube
from stage.export import Part, bake_set
from stage.lights import area_light
from stage.materials import flat, metal, paint, wood
from stage.preview import render_preview
from stage.scene import new_scene
from stage.scenery import uneven_floor
from stage.shapes import box, cylinder

TRACK_RADIUS = 36
RAIL_RADII = (35.69, 36.31)
RAIL_HEIGHT = 0.105
ARC = math.radians(30)
TIES = 24

CAMERA = CameraPath(
    CameraKey(0, pos=(-3, -2.3, 1.55), look=(0.8, 0.3, 0.1), fov=40),
    CameraKey(0.5, pos=(0, -2.3, 1.55), look=(0, 0.3, 0.1), fov=40),
    CameraKey(1, pos=(3, -2.3, 1.55), look=(-0.8, 0.3, 0.1), fov=40),
)


@cache
def steel() -> Material:
    return metal("rail steel", (0.50, 0.51, 0.53), 0.24, wear=0.7)


@cache
def timber() -> Material:
    return wood("tie", (0.24, 0.15, 0.08), 0.7, wear=0.7, scale=1.6, axis="y")


@cache
def rubber() -> Material:
    return flat("rubber", (0.012, 0.012, 0.013), 0.7)


@cache
def red_paint() -> Material:
    return paint("red", (0.42, 0.05, 0.03), 0.5, wear=0.7)


def on_track(angle: float, radius: float, height: float) -> Vector:
    """The angle is in radians from the middle of this piece."""
    x, y = radius * math.sin(angle), radius * math.cos(angle) - TRACK_RADIUS
    return Vector((x, y, height))


def rails() -> list[Object]:
    steps = 72
    angles = [ARC * (i / steps - 0.5) for i in range(steps + 1)]
    return [
        tube(
            "rail",
            [on_track(angle, radius, RAIL_HEIGHT) for angle in angles],
            0.021,
            steel(),
            roundness=5,
        )
        for radius in RAIL_RADII
    ]


def ties() -> list[Object]:
    """Wooden ties with what holds the rails on them, laid by hand and so a bit uneven."""
    chance = Random(4)
    parts = []
    for i in range(TIES):
        angle = ARC * ((i + 0.5) / TIES - 0.5)
        turn = -math.degrees(angle)
        center = on_track(angle, TRACK_RADIUS + chance.uniform(-0.02, 0.02), 0.045)
        size = (0.095, 0.92 + chance.uniform(-0.04, 0.04), 0.042)
        tie_turn = (0, 0, turn + chance.uniform(-1.2, 1.2))
        parts.append(box("tie", size, timber(), center, rotation=tie_turn, bevel=0.006))
        for radius in RAIL_RADII:
            parts.append(clip(angle, radius))
            if i % 3 == 0:
                parts.append(wedge(angle, radius, chance))
        if i % 8 == 3:
            parts += [joint(angle, radius) for radius in RAIL_RADII]
    return parts


def clip(angle: float, radius: float) -> Object:
    turn = (0, 0, -math.degrees(angle))
    center = on_track(angle, radius, 0.078)
    size = (0.07, 0.055, 0.030)
    return box("clip", size, rubber(), center, rotation=turn, bevel=0.004, bevel_segments=1)


def wedge(angle: float, radius: float, chance: Random) -> Object:
    """Levels the track where the floor is uneven."""
    center = on_track(angle + 0.0016, radius + chance.uniform(-0.05, 0.05), 0.012)
    tilt = chance.uniform(-3, 3)
    turn = (tilt, 4, -math.degrees(angle) + chance.uniform(-20, 20))
    size = (0.11, 0.09, 0.022)
    return box("wedge", size, timber(), center, rotation=turn, bevel=0.003, bevel_segments=1)


def joint(angle: float, radius: float) -> Object:
    """Red sleeve beside a tie, where two lengths of rail meet."""
    turn = (0, 90, -math.degrees(angle))
    center = on_track(angle + 0.010, radius, RAIL_HEIGHT)
    return cylinder("joint", 0.030, 0.10, red_paint(), center, rotation=turn, segments=20)


def main() -> None:
    new_scene(world=(0.004, 0.0045, 0.006))
    track = [*rails(), *ties()]
    # only takes part in the light: the site has a floor of its own
    uneven_floor((21, 3.4), (120, 24), height=0.002, frequency=0.8)
    area_light((0, 5.5, 3.2), (0, 0, 0), 230, (14, 1.4), (1, 0.80, 0.56))
    area_light((-3, -6, 4.0), (0, 0, 0), 60, (14, 2), (0.46, 0.62, 1.0))

    if wants_bake():
        bake_set("rail", CAMERA, {"hero": Part(track, 2048)}, samples=96, camera_time=0.5)
    else:
        render_preview("rail", CAMERA, (0,), samples=40)


if __name__ == "__main__":
    main()
