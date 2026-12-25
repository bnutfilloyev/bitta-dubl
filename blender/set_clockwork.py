"""Clockwork. The works of a tower clock in winter, seen from behind its frosted dial.

Every wheel really drives the next one. The site turns them with the scroll, swings the pendulum,
lets the snow fall and lights seven lanterns. The parts of the set are built in clockwork/.
"""

import sys
from pathlib import Path

# Blender does not look for modules beside the script
sys.path.insert(0, str(Path(__file__).parent))

from clockwork.dial import dial_ironwork
from clockwork.drifts import snow_on_deck, snow_on_floor
from clockwork.escapement import PENDULUM_PIVOT
from clockwork.frame import iron_frame
from clockwork.gallery import gallery
from clockwork.hat import hat
from clockwork.lanterns import WICKS, lanterns
from clockwork.leftovers import leftovers
from clockwork.lever import KNOB, setting_lever
from clockwork.lighting import BROKEN_PANE, light_the_set
from clockwork.mechanism import moving_parts
from clockwork.satchel import satchel
from clockwork.snow import (
    icicles_on_beams,
    icicles_on_girder,
    icicles_on_rails,
    snow_on_beams,
    snow_on_girder,
    snow_on_rails,
    snow_on_stairs,
)
from clockwork.stage_around import LEFT_LAMP, RIGHT_LAMP, stage_around
from clockwork.tower import dial_wall, roof_timbers, side_walls
from clockwork.train import DIAL, DIAL_RADIUS
from stage.camera import CameraKey, CameraPath
from stage.command import wants_bake
from stage.export import Part, bake_set
from stage.preview import render_preview
from stage.scene import new_scene

CAMERA = CameraPath(
    CameraKey(0, pos=(-7.4, -4.6, 2.3), look=(-1.4, 6, 2.0), fov=40),
    CameraKey(0.24, pos=(-1.5, -1.2, 1.95), look=(-0.35, 10, 3.05), fov=43),
    CameraKey(0.50, pos=(0.06, 4.75, 1.72), look=(0.50, 7.4, 1.80), fov=37),
    CameraKey(0.68, pos=(-0.70, 3.1, 1.95), look=(-0.05, 9.4, 3.00), fov=43),
    CameraKey(0.89, pos=(-0.15, -1.3, 2.15), look=(0.05, 10, 3.0), fov=43),
    CameraKey(1, pos=(5.6, -2.6, 2.1), look=(6.4, 7, 1.5), fov=42),
)


def still_parts() -> dict[str, Part]:
    side_faces, side_flats = side_walls()
    gallery_structure, railing = gallery()
    room = [
        *dial_wall(),
        *side_faces,
        *dial_ironwork(),
        *roof_timbers(),
        *snow_on_beams(),
        *snow_on_floor(),
        *icicles_on_beams(),
    ]
    works = [
        *iron_frame(),
        *gallery_structure,
        snow_on_girder(),
        *snow_on_stairs(),
        snow_on_deck(),
        *icicles_on_girder(),
        *leftovers(),
    ]
    foreground = [
        *railing,
        *snow_on_rails(),
        *icicles_on_rails(),
        *lanterns(),
        *setting_lever(),
        *hat(KNOB),
        *satchel(),
    ]
    return {
        "env": Part(room, 2048),
        "props": Part(works, 2048),
        "hero": Part(foreground, 2048),
        "stage": Part([*side_flats, *stage_around()], 1024),
    }


def main() -> None:
    new_scene(world=(0.0035, 0.0060, 0.0080))
    parts = still_parts()
    clock = moving_parts()
    parts |= {name: Part(part.objects, 1024, part.pivot) for name, part in clock.items()}
    light_the_set()

    if wants_bake():
        bake_set(
            "clockwork",
            CAMERA,
            parts,
            anchors={
                "dial": DIAL,
                "broken_pane": BROKEN_PANE,
                # the shaft of light from the broken pane ends here
                "shaft_end": (0.62, 5.9, 0),
                "hat": KNOB,
                "pendulum": PENDULUM_PIVOT,
                "left_lamp": LEFT_LAMP,
                "right_lamp": RIGHT_LAMP,
                **{f"wick_{i}": wick for i, wick in enumerate(WICKS)},
            },
            extra={
                "dial_radius": DIAL_RADIUS,
                "parts": {f"dyn_{name}": part.pieces for name, part in clock.items()},
            },
            samples=80,
            camera_time=0.86,
        )
    else:
        render_preview("clockwork", CAMERA, (0, 0.25, 0.5, 0.68, 0.88), samples=40)


if __name__ == "__main__":
    main()
