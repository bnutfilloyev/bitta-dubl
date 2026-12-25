"""The shell of the classroom: walls with peeling paint, skirting and floorboards."""

import math
from functools import cache
from typing import NamedTuple

from bmesh.types import BMFace
from bpy.types import Material, Object

from stage.mesh import remove_faces
from stage.noise import fractal_noise
from stage.scenery import Rectangle, flat_wall
from stage.shapes import ALONG_Y, box, grid
from stage.surface import Surface, Value
from studio.layout import (
    ROOM_CENTER,
    WALL_HEIGHT,
    WALL_WIDTH,
    WALL_Y,
    WINDOW_BOTTOM,
    WINDOW_LEFT,
    WINDOW_RIGHT,
    WINDOW_TOP,
)
from studio.materials import old_wood, world_noise

# where the green paint ends and the cream one begins
DADO_HEIGHT = 1.42
FLOORBOARD_WIDTH = 0.135

# Areas of the back wall as (left, bottom, right, top). The painted face is cut into pieces for
# two textures, so that the wall around the monitors gets enough pixels. The far pieces reach one
# cell behind the near ones, otherwise hairline cracks would show between the two meshes.
ENDLESS = math.inf
BEHIND_BLACKBOARD = (-2.34, 1.82, 0.22, 2.90)
AROUND_WINDOW = (WINDOW_LEFT - 0.02, WINDOW_BOTTOM - 0.02, WINDOW_RIGHT + 0.02, WINDOW_TOP + 0.02)
NEAR_AREAS = (
    ((0.24, 0.48, ENDLESS, 3.55), None),
    ((-2.62, 0.48, 0.24, 1.82), None),
    ((-2.62, 1.82, 0.24, 2.90), BEHIND_BLACKBOARD),
)
FAR_AREAS = (
    ((-2.56, 2.84, 0.30, ENDLESS), None),
    ((0.30, 3.49, ENDLESS, ENDLESS), None),
    ((-2.56, -ENDLESS, ENDLESS, 0.54), None),
    ((-ENDLESS, -ENDLESS, -2.56, ENDLESS), AROUND_WINDOW),
)
FAR_AREAS_BEHIND = 0.004


class Walls(NamedTuple):
    """`near` is what the camera sees around the desk."""

    near: list[Object]
    far: list[Object]


def walls() -> Walls:
    window = (
        WINDOW_LEFT - ROOM_CENTER,
        WINDOW_BOTTOM,
        WINDOW_RIGHT - ROOM_CENTER,
        WINDOW_TOP,
    )
    back = flat_wall(
        "back wall", (WALL_WIDTH, WALL_HEIGHT), (ROOM_CENTER, WALL_Y, 0), holes=[window]
    )
    left = flat_wall("left wall", (4.9, WALL_HEIGHT), (-4.72, 5.6, 0), 82, face=_wall_paint())
    right = flat_wall("right wall", (1.7, WALL_HEIGHT), (4.10, 7.10, 0), -84, face=_wall_paint())
    return Walls(
        near=[*right.face, *(_back_wall_face(*area) for area in NEAR_AREAS)],
        far=[
            *back.frame,
            *left.face,
            *left.frame,
            *right.frame,
            *(_back_wall_face(*area, behind=FAR_AREAS_BEHIND) for area in FAR_AREAS),
        ],
    )


def _back_wall_face(area: Rectangle, hole: Rectangle | None, behind: float = 0) -> Object:
    """Painted plaster in front of the back wall, slightly uneven."""
    center = (ROOM_CENTER, WALL_Y - 0.018 + behind, WALL_HEIGHT / 2)
    face = grid(
        "back wall face",
        (WALL_WIDTH, WALL_HEIGHT),
        _wall_paint(),
        center,
        cells=(150, 70),
        height=lambda x, y: 0.010 + 0.008 * fractal_noise((x * 0.7, y * 0.7, 3), 3),
        rotation=ALONG_Y,
    )

    def is_outside(cell: BMFace) -> bool:
        middle = cell.calc_center_median()
        x, z = middle.x + center[0], middle.y + center[2]
        return not _contains(area, x, z) or (hole is not None and _contains(hole, x, z))

    remove_faces(face, is_outside)
    return face


def _contains(area: Rectangle, x: float, z: float) -> bool:
    left, bottom, right, top = area
    return left < x < right and bottom < z < top


def skirting() -> Object:
    wood = old_wood("skirting", (0.12, 0.05, 0.028), "x", 0.5, wear=0.7)
    center = (ROOM_CENTER, WALL_Y - 0.035, 0.085)
    return box("skirting", (WALL_WIDTH, 0.03, 0.13), wood, center, bevel=0.006)


def floorboards() -> Object:
    return box(
        "floorboards", (9.0, 5.3, 0.03), _painted_boards(), (ROOM_CENTER, 5.36, 0.015), bevel=0
    )


@cache
def _wall_paint() -> Material:
    """Green oil paint below and cream distemper above, peeling down to old paint and plaster."""
    surface = Surface("classroom wall")
    height = surface.component(surface.world_position(), "Z")
    clouds = world_noise(surface, 0.8, 10, 0.62)
    patches = world_noise(surface, 3.2, 12, 0.68)
    grains = world_noise(surface, 34, 8, 0.72)

    paint, is_upper = _two_tones(surface, height, clouds)
    paint = _stained(surface, paint, height, clouds, grains)
    old_paint = surface.ramp(patches, [(0.3, (0.13, 0.20, 0.235)), (0.7, (0.21, 0.29, 0.32))])
    plaster = surface.ramp(grains, [(0.3, (0.26, 0.235, 0.19)), (0.7, (0.50, 0.46, 0.38))])

    looseness = _looseness(surface, height, clouds, patches)
    paint_is_off = surface.smooth_range(looseness, 0.600, 0.612)
    old_paint_is_off = surface.smooth_range(looseness, 0.640, 0.652)
    color = surface.mix(paint_is_off, paint, old_paint)
    color = surface.mix(old_paint_is_off, color, plaster)
    # the paint curls up around the holes and shows its pale section
    curl = surface.smooth_range(looseness, 0.588, 0.600) * (1 - paint_is_off) * 0.5
    color = surface.mix(curl, color, (0.70, 0.66, 0.54))
    cracks = surface.cracks(1.35, width=0.0055, cover=0.40)
    color = surface.mix(cracks * 0.75, color, (0.05, 0.045, 0.035))

    # only the oil paint is glossy
    surface.set(color=color, roughness=0.92 - (1 - is_upper) * (1 - paint_is_off) * 0.46)
    holes = paint_is_off * 0.55 + old_paint_is_off * 0.55 + cracks * 0.5
    surface.bump(patches * 0.35 + grains * 0.12 - holes, 0.75, 0.010)
    return surface.material


def _two_tones(surface: Surface, height: Value, clouds: Value) -> tuple[Value, Value]:
    """The paint with a brown line between its two colours, and a mask of the upper one."""
    unsteady_hand = (world_noise(surface, 9, 3, 0.5) - 0.5) * 0.016
    edge = height + unsteady_hand
    is_upper = surface.math("GREATER_THAN", edge, DADO_HEIGHT)
    cream = surface.ramp(
        clouds, [(0.28, (0.34, 0.30, 0.20)), (0.55, (0.52, 0.47, 0.34)), (0.8, (0.60, 0.55, 0.42))]
    )
    green = surface.ramp(
        clouds,
        [(0.25, (0.060, 0.118, 0.092)), (0.55, (0.105, 0.200, 0.155)), (0.8, (0.15, 0.255, 0.20))],
    )
    is_line = surface.math("LESS_THAN", abs(edge - DADO_HEIGHT), 0.011)
    paint = surface.mix(is_line, surface.mix(is_upper, green, cream), (0.10, 0.045, 0.03))
    return paint, is_upper


def _stained(surface: Surface, paint: Value, height: Value, clouds: Value, grains: Value) -> Value:
    """Water that ran down, dirt over the floor and soot under the ceiling."""
    streaks = world_noise(surface, 1, 8, 0.65, stretch=(7, 7, 0.55))
    runs = surface.smooth_range(streaks, 0.50, 0.72) * 0.45
    color = surface.mix(runs, paint, (0.10, 0.085, 0.055))
    speckles = surface.ramp(grains, [(0.3, (0.10, 0.09, 0.07)), (0.7, (0.75, 0.70, 0.58))])
    color = surface.mix(0.16, color, speckles)
    dirt = surface.smooth_range(height, 0.55, 0) * 0.7
    color = surface.mix(dirt, color, (0.035, 0.034, 0.028))
    soot = surface.smooth_range(height, 2.8, 4.3) * clouds * 0.85
    return surface.mix(soot, color, (0.09, 0.075, 0.05))


def _looseness(surface: Surface, height: Value, clouds: Value, patches: Value) -> Value:
    """The paint peels where this is high: along the dado and at both ends of the wall."""
    x = surface.component(surface.world_position(), "X")
    dado = surface.smooth_range(abs(height - 1.25), 0.75, 0) * 0.055
    right_end = surface.smooth_range(x, 1.8, 4.2) * 0.07
    window_end = surface.smooth_range(x, -2.4, -4.2) * 0.06
    return patches * 0.62 + clouds * 0.38 + (dado + (right_end + window_end))


def _painted_boards() -> Material:
    """Floorboards in red-brown paint, worn to the wood where people walk."""
    surface = Surface("floorboards")
    across = surface.component(surface.world_position(), "X") * (1 / FLOORBOARD_WIDTH)
    board_number = surface.node("CombineXYZ", {"X": surface.math("FLOOR", across)})
    shade = surface.node("TexWhiteNoise", {"Vector": board_number}, output="Value")
    # 1 on a board, 0 in the gap between two
    is_board = surface.math("LESS_THAN", abs(surface.math("FRACT", across) - 0.5), 0.478)

    grain = world_noise(surface, 1.4, 10, 0.66, stretch=(13, 0.9, 1), distortion=1.2)
    clouds = world_noise(surface, 0.75, 9, 0.66)
    patches = world_noise(surface, 5, 12, 0.76, stretch=(1.9, 1.0, 1))
    paint = surface.ramp(shade, [(0, (0.105, 0.036, 0.018)), (1, (0.17, 0.062, 0.030))])
    paint = surface.mix(clouds * 0.6, paint, (0.05, 0.020, 0.012))
    wood = surface.ramp(
        grain,
        [
            (0.25, (0.075, 0.048, 0.028)),
            (0.5, (0.150, 0.096, 0.054)),
            (0.78, (0.225, 0.150, 0.086)),
        ],
    )
    worn = surface.smooth_range(patches * 0.55 + clouds * 0.45, 0.51, 0.57)
    color = surface.mix(is_board, (0.008, 0.006, 0.005), surface.mix(worn, paint, wood))

    surface.set(color=color, roughness=worn * 0.32 + (patches * 0.22 + 0.20))
    surface.bump(is_board + (grain * 0.15 + shade * 0.25), 0.6, 0.006)
    return surface.material
