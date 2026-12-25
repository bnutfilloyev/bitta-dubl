"""Finale, the centre of the ring. An empty director's chair in one pool of light.

The chair stood behind the camera for the whole film. It faces -y, the arriving camera. The site
draws the picture on the monitor and the steam over the tea.
"""

import math
import sys
from pathlib import Path
from random import Random

from bpy.types import Object

# Blender does not look for modules beside the script
sys.path.insert(0, str(Path(__file__).parent))

from finale.chair import SEAT_HEIGHT, chair
from stage.camera import CameraKey, CameraPath
from stage.command import wants_bake
from stage.curves import tube
from stage.export import Part, bake_set
from stage.lights import area_light, point_light, spot_light
from stage.materials import flat, metal, paint, paper
from stage.mesh import move
from stage.preview import render_preview
from stage.props import apple_box
from stage.scene import new_scene
from stage.scenery import uneven_floor
from stage.shapes import beam, box, cylinder, lathe, torus

CUP = (0.66, -0.10, 0.302)
MONITOR = (-1.15, -0.05, 1.30)
TOP_LIGHT = (0.35, 1.1, 7.4)

CAMERA = CameraPath(
    CameraKey(0, pos=(0, -9, 1.5), look=(0, 0, 1.0), fov=34),
    CameraKey(0.4, pos=(0.55, -2.7, 1.25), look=(0, 0, 0.95), fov=34),
    CameraKey(0.7, pos=(-1.5, 1.9, 1.35), look=(0, 0, 0.98), fov=36),
    CameraKey(1, pos=(0, 0.8, 9), look=(0, 0, 0), fov=40),
)


def crate_with_tea_and_script() -> list[Object]:
    pencil = paint("pencil", (0.55, 0.05, 0.03), 0.4)
    return [
        apple_box((0.72, -0.05, 0), 12, height=0.30),
        *cup_of_tea(),
        *script_pages(),
        cylinder(
            "pencil",
            0.0036,
            0.17,
            pencil,
            (0.79, -0.06, 0.322),
            rotation=(90, 0, 65),
            segments=6,
            bevel=0,
        ),
    ]


def cup_of_tea() -> list[Object]:
    """Tea in a piyola, the Uzbek bowl without a handle."""
    glaze = paint("glaze", (0.035, 0.09, 0.24), 0.12, wear=0.15, under=(0.8, 0.78, 0.7), dirt=0.1)
    gold = metal("gold", (0.75, 0.52, 0.2), 0.25, wear=0.3)
    tea = flat("tea", (0.20, 0.075, 0.012), 0.08)
    outside = [(0, 0), (0.022, 0), (0.024, 0.006), (0.030, 0.012), (0.046, 0.030), (0.055, 0.058)]
    inside = [(0.053, 0.058), (0.044, 0.032), (0.028, 0.017), (0, 0.015)]
    x, y, z = CUP
    return [
        lathe("piyola", outside + inside, glaze, CUP),
        torus("gold rim", 0.054, 0.0013, gold, (x, y, z + 0.058)),
        cylinder("tea", 0.049, 0.002, tea, (x, y, z + 0.044), segments=40, bevel=0),
    ]


def script_pages() -> list[Object]:
    sheet = paper("script", (0.80, 0.75, 0.64))
    chance = Random(11)
    pages = []
    for i in range(9):
        location = (0.80 + chance.uniform(-0.006, 0.006), -0.04, 0.302 + i * 0.0018)
        turn = 24 + chance.uniform(-5, 5)
        pages.append(
            box(
                "page",
                (0.21, 0.297, 0.0015),
                sheet,
                location,
                rotation=(0, 0, turn),
                bevel=0.0004,
                bevel_segments=1,
            )
        )
    return pages


def megaphone() -> Object:
    red = paint("megaphone", (0.42, 0.035, 0.02), 0.38, wear=0.6, under=(0.55, 0.55, 0.55))
    outside = [(0.022, 0), (0.026, 0.02), (0.045, 0.13), (0.085, 0.27), (0.125, 0.34)]
    inside = [(0.128, 0.345), (0.121, 0.34), (0.08, 0.27), (0.04, 0.13), (0.018, 0.02)]
    return lathe("megaphone", outside + inside, red, (-0.62, -0.28, 0.128), rotation=(0, 97, 35))


def monitor() -> list[Object]:
    """Field monitor with a sun hood on a stand."""
    steel = metal("steel", (0.42, 0.43, 0.45), 0.32, wear=0.6)
    black = paint("black", (0.02, 0.02, 0.022), 0.4, under=(0.3, 0.3, 0.3), dirt=0.4)
    x, y, _ = MONITOR
    stand = [cylinder("pole", 0.016, 1.1, steel, (x, y, 0.62), segments=20)]
    for angle in (0.4, 2.5, 4.6):
        foot = (x + 0.36 * math.cos(angle), y + 0.36 * math.sin(angle), 0.015)
        stand.append(beam("leg", (x, y, 0.34), foot, (0.018, 0.010), steel, up="X", bevel=0.005))
    bezel = flat("bezel", (0.004, 0.004, 0.005), 0.25)
    side = (0.008, 0.15, 0.27)
    screen = [
        box("monitor", (0.44, 0.055, 0.27), black, bevel=0.012, bevel_segments=3),
        box("hood", (0.46, 0.15, 0.008), black, (0, -0.09, 0.137), bevel=0.002),
        box("hood", side, black, (-0.225, -0.09, 0), bevel=0.002),
        box("hood", side, black, (0.225, -0.09, 0), bevel=0.002),
        box("bezel", (0.40, 0.004, 0.235), bezel, (0, -0.0285, 0), bevel=0.001),
    ]
    return [*stand, *move(screen, MONITOR, (-4, 0, -26))]


def cables() -> list[Object]:
    """Seven cables wind out of the light in every direction and end in the dark."""
    rubber = flat("cable", (0.008, 0.008, 0.009), 0.55)
    parts = []
    for i in range(7):
        start = i / 7 * math.tau + 0.3
        points = []
        for step in range(9):
            distance = 0.5 + step * 0.42
            swing = 0.10 * math.sin(step * 0.5 + i) + 0.02 * step * math.sin(i * 2.1)
            angle = start + swing
            points.append((distance * math.cos(angle), distance * math.sin(angle), 0.010))
        parts.append(tube("cable", points, 0.0085, rubber))
    return parts


def floor_marks() -> list[Object]:
    """Yellow tape crosses where the front feet of the chair belong."""
    tape = flat("yellow tape", (0.62, 0.56, 0.10), 0.7)
    parts = []
    for side in (-1, 1):
        for size, height in (((0.24, 0.048, 0.0012), 0.0016), ((0.048, 0.24, 0.0012), 0.0026)):
            center, turn = (side * 0.42, -0.5, height), (0, 0, -side * 20)
            parts.append(
                box("tape", size, tape, center, rotation=turn, bevel=0.0004, bevel_segments=1)
            )
    return parts


def light_the_set() -> None:
    # one hard light from above, a little behind the chair
    spot_light(TOP_LIGHT, (0, -0.02, 0.5), 2100, (1, 0.84, 0.62), angle=23, blend=0.6, radius=0.10)
    # warm light from the sets around and a cold edge
    spot_light(
        (-1.4, 4.6, 3.2), (0, 0.2, 1.3), 170, (1, 0.80, 0.58), angle=26, blend=0.8, radius=0.25
    )
    spot_light(
        (1.6, -5.2, 3.0), (0, 0, 0.95), 130, (1, 0.86, 0.70), angle=24, blend=0.9, radius=0.3
    )
    area_light((-3.2, 3.0, 2.6), (0, 0, 0.9), 40, (0.8, 1.8), (0.42, 0.60, 1.0))
    area_light((3.0, -4.5, 1.8), (0, 0, 0.8), 14, (1.6, 1.0), (1, 0.72, 0.45))
    # the glow of the monitor
    point_light((-1.03, -0.40, 1.24), 1.6, (0.75, 0.86, 1.0), radius=0.12)


def main() -> None:
    new_scene(world=(0.002, 0.0024, 0.004))
    hero = chair()
    things_in_reach = [
        *crate_with_tea_and_script(),
        megaphone(),
        *monitor(),
        *cables(),
        *floor_marks(),
    ]
    ground = [uneven_floor((34, 34), (140, 140), height=0.0025, frequency=0.7)]
    light_the_set()

    if wants_bake():
        x, y, z = CUP
        bake_set(
            "finale",
            CAMERA,
            {
                "hero": Part(hero, 2048),
                "props": Part(things_in_reach, 2048),
                "stage": Part(ground, 2048),
            },
            anchors={
                "seat": (0, 0, SEAT_HEIGHT - 0.012),
                "monitor": MONITOR,
                "tea": (x, y, z + 0.058),
                "lamp": TOP_LIGHT,
            },
            samples=128,
            camera_time=0.4,
        )
    else:
        render_preview("finale", CAMERA, (0.4, 0.7), samples=48)


if __name__ == "__main__":
    main()
