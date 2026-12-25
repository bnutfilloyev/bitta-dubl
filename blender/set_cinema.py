"""Cinema. A dark hall with rows of seats and a 35 mm projector, built on the stage.

The site draws the picture on the screen and the beam, and turns the reels.
"""

import sys
from pathlib import Path

from bpy.types import Object

# Blender does not look for modules beside the script
sys.path.insert(0, str(Path(__file__).parent))

from cinema.hall import (
    SCREEN,
    SCREEN_HEIGHT,
    SCREEN_WIDTH,
    raked_seats,
    screen_curtains,
    screen_frame,
    side_walls,
    wall_lamp_lights,
    wall_lamps,
)
from cinema.projector import LENS, LOWER_REEL, UPPER_REEL, film_cans, projector, reel
from stage.camera import CameraKey, CameraPath
from stage.command import wants_bake
from stage.export import Part, bake_set
from stage.lights import area_light, spot_light
from stage.materials import emissive
from stage.preview import render_preview
from stage.props import apple_box, cable, light_stand, tape_mark
from stage.scene import new_scene
from stage.scenery import stage_floor
from stage.shapes import box

CAMERA = CameraPath(
    CameraKey(0, pos=(-1.13, 4.3, 1.70), look=(-1.15, 2.2, 1.66), fov=40),
    CameraKey(0.24, pos=(0.60, 3.75, 1.95), look=(-1.17, 2.25, 1.74), fov=42),
    CameraKey(0.50, pos=(0.75, 0.5, 2.05), look=(-0.4, 8.0, 2.35), fov=42),
    CameraKey(0.76, pos=(0.25, 3.2, 2.5), look=(0.05, 14.6, 3.45), fov=37),
    CameraKey(1, pos=(4.2, -2.4, 2.2), look=(5.2, 7, 1.7), fov=42),
)


def stage_around() -> list[Object]:
    return [
        stage_floor(),
        *light_stand((4.6, 1.7, 0), 2.9, aim=(0, 9, 1), size=0.44, turn=10),
        apple_box((2.7, 1.9, 0), 24),
        apple_box((2.72, 1.9, 0.2), 4),
        cable([(-1.15, 1.9), (0.4, 1.6), (2.1, 1.2), (5.6, 1.5), (8.4, 1.2)], radius=0.013),
        *tape_mark((1.0, 1.35), "SC 01"),
    ]


def light_the_set() -> None:
    warm_white, blue = (1, 0.88, 0.70), (0.40, 0.58, 1)
    # the beam of the projector and the light that the screen throws back on the seats
    spot_light(LENS, SCREEN, 260, warm_white, angle=30, blend=0.5, radius=0.03)
    x, y, z = SCREEN
    screen_size = (SCREEN_WIDTH, SCREEN_HEIGHT)
    area_light((x, y - 0.5, z), (0, 5, 0.6), 420, screen_size, (1, 0.84, 0.66))
    wall_lamp_lights()
    # the projector: warm from the right, blue from the left, a little fill from behind
    spot_light(
        (1.65, 0.6, 3.4), (-1.15, 2.2, 1.5), 150, (1, 0.68, 0.40), angle=26, blend=0.8, radius=0.12
    )
    spot_light((-4.15, 3.6, 3.6), (-1.15, 2.1, 1.6), 190, blue, angle=30, blend=0.8, radius=0.15)
    area_light((-1.15, -0.4, 2.6), (-1.15, 2.2, 1.4), 9, (1.2, 1.2), (0.7, 0.8, 1))


def main() -> None:
    new_scene(world=(0.0015, 0.002, 0.004))
    steps, seats = raked_seats()
    hall = [*screen_frame(), *screen_curtains(), *side_walls(), *steps]
    furniture = [*wall_lamps(), *seats]
    projection = [*projector(), *film_cans()]
    upper_reel, lower_reel = reel(UPPER_REEL), reel(LOWER_REEL)
    surroundings = stage_around()
    light_the_set()

    if wants_bake():
        bake_set(
            "cinema",
            CAMERA,
            {
                "env": Part(hall, 2048),
                "props": Part(furniture, 2048),
                "hero": Part(projection, 2048),
                "stage": Part(surroundings, 1024),
                "reelA": Part(upper_reel, 512, pivot=UPPER_REEL),
                "reelB": Part(lower_reel, 512, pivot=LOWER_REEL),
            },
            anchors={"lens": LENS, "screen": SCREEN},
            extra={"screen_size": (SCREEN_WIDTH, SCREEN_HEIGHT)},
            samples=96,
            camera_time=0.3,
        )
    else:
        picture = emissive("picture", (1, 0.88, 0.72), 0.55)
        box("picture", (SCREEN_WIDTH, 0.02, SCREEN_HEIGHT), picture, SCREEN, bevel=0)
        render_preview("cinema", CAMERA, (0.02, 0.24, 0.5, 0.76), resolution=(800, 450), samples=32)


if __name__ == "__main__":
    main()
