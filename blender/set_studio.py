"""Studio. A night in an old classroom where a film is cut: moonlight through a tall window,
four monitors on a long desk, a desk lamp, script pages on a wire.

The site draws the pictures on the monitors, the pages, the chalk on the blackboard and the fire.
"""

import sys
from pathlib import Path

from bpy.types import Object

# Blender does not look for modules beside the script
sys.path.insert(0, str(Path(__file__).parent))

from stage.camera import CameraKey, CameraPath
from stage.command import wants_bake
from stage.export import Part, bake_set
from stage.preview import render_preview
from stage.scene import new_scene
from studio.back_wall import (
    BOARD_HEIGHT,
    BOARD_SURFACE,
    BOARD_WIDTH,
    blackboard,
    pinned_notes,
    sockets,
    wall_clock,
)
from studio.cables import power_strip, studio_cables
from studio.camcorder import CAMCORDER, camcorder_on_tripod
from studio.chair import chair_with_jacket
from studio.classroom import easel, rack, stool_with_brushes
from studio.clutter import cartons_of_tapes, drafts_and_bin, sheets_on_floor
from studio.crt import Monitor
from studio.desk import SHEET_TOP, SHEETS, desk_frame, desk_top, script_sheets
from studio.desk_lamp import BULB, DIRECTION, desk_lamp
from studio.desk_things import books_and_pencils, glass_of_tea, headphones, jog_controller
from studio.layout import DESK_BACK, DESK_FRONT, DESK_HEIGHT, DESK_LEFT, DESK_RIGHT
from studio.lighting import GOBO_LAMP, MOON, WINDOW, gobo, gobo_site_data, light_the_night
from studio.live_light import LiveLight
from studio.monitors import monitor_row, spare_recorders
from studio.page_wire import PageWire, page_wire
from studio.room import floorboards, skirting, walls
from studio.stage_around import stage_around
from studio.tapes import tapes_on_desk, tapes_on_monitors
from studio.window import curtain_on_rod, night_city, potted_plant, radiator, window_joinery

CAMERA = CameraPath(
    CameraKey(0, pos=(-7.4, -4.6, 2.3), look=(-1.5, 6, 1.6), fov=40),
    CameraKey(0.22, pos=(-2.35, 0.55, 1.72), look=(-0.35, 6.5, 1.36), fov=38),
    CameraKey(0.36, pos=(-0.75, 2.75, 1.52), look=(0.30, 6.4, 1.27), fov=36),
    CameraKey(0.49, pos=(0.10, 3.05, 1.46), look=(0.80, 6.4, 1.28), fov=35),
    CameraKey(0.60, pos=(0.90, 3.45, 1.42), look=(1.62, 6.4, 1.33), fov=34),
    CameraKey(0.73, pos=(1.12, 3.30, 1.34), look=(1.74, 6.4, 1.52), fov=37),
    CameraKey(0.87, pos=(2.75, 1.45, 1.58), look=(3.15, 6.4, 1.64), fov=40),
    CameraKey(1, pos=(5.6, -2.6, 2.1), look=(6.4, 7, 1.5), fov=42),
)

ANCHORS = {
    "bulb": BULB,
    "bulb_aim": BULB + DIRECTION,
    "moon": MOON,
    "window": WINDOW,
    "board": BOARD_SURFACE,
    "camcorder": CAMCORDER,
    "gobo_lamp": GOBO_LAMP,
}


def build_parts(monitors: list[Monitor], pages: PageWire) -> dict[str, Part]:
    room = walls()
    return {
        "env": Part([*room.far, *shell()], 2048),
        "props": Part([*room.near, *furniture(pages)], 2048),
        "hero": Part(desk_and_monitors(monitors), 2048),
        "stage": Part(stage_around(), 1024),
        "cable": Part(studio_cables(), 512),
        "drop": Part([night_city()], 2048),
    }


def shell() -> list[Object]:
    return [
        skirting(),
        floorboards(),
        *radiator(),
        *curtain_on_rod(),
        *potted_plant(),
        *rack(),
    ]


def furniture(pages: PageWire) -> list[Object]:
    return [
        *window_joinery(),
        *blackboard(),
        *wall_clock(),
        *sockets(),
        *desk_frame(),
        *pages.parts,
        power_strip(),
        *chair_with_jacket(),
        *camcorder_on_tripod(),
        *easel(),
        *stool_with_brushes(),
        *cartons_of_tapes(),
        *drafts_and_bin(),
        *sheets_on_floor(),
        *pinned_notes(),
    ]


def desk_and_monitors(monitors: list[Monitor]) -> list[Object]:
    return [
        *desk_top(),
        *(part for monitor in monitors for part in monitor.parts),
        *spare_recorders(),
        *tapes_on_desk(),
        *desk_lamp(),
        *glass_of_tea(),
        *books_and_pencils(),
        *script_sheets(),
        *jog_controller(),
        *headphones(),
        *tapes_on_monitors(),
    ]


def site_data(monitors: list[Monitor], pages: PageWire) -> dict[str, object]:
    """Where the site draws its own things."""
    return {
        "gobo": gobo_site_data(),
        "screens": [monitor.screen._asdict() for monitor in monitors],
        "pages": pages.site_pages,
        "sheets": [(x, y, SHEET_TOP, turn) for x, y, turn in SHEETS],
        "board_size": (BOARD_WIDTH, BOARD_HEIGHT),
        "desk": (DESK_LEFT, DESK_RIGHT, DESK_FRONT, DESK_BACK, DESK_HEIGHT),
    }


def main() -> None:
    new_scene(world=(0.002, 0.003, 0.0045))
    monitors = monitor_row()
    pages = page_wire()
    parts = build_parts(monitors, pages)
    gobo()
    live_light = LiveLight(monitors, pages.stand_ins, light_the_night())

    if wants_bake():
        bake_set(
            "studio",
            CAMERA,
            parts,
            anchors=ANCHORS,
            # the ranges are filled in while the parts are saved, before this is written
            extra={"light_ranges": live_light.ranges, **site_data(monitors, pages)},
            samples=80,
            camera_time=0.5,
            save=live_light.save,
        )
    else:
        render_preview("studio", CAMERA, (0, 0.24, 0.52, 0.70), samples=40)


if __name__ == "__main__":
    main()
