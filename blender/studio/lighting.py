"""The light of the night: moon, desk lamp and the film lamps that help them."""

from bpy.types import Object
from mathutils import Matrix, Vector

from stage.lights import area_light, point_light, spot_light
from stage.materials import flat
from stage.mesh import transform
from stage.shapes import box
from studio.desk_lamp import BULB, DIRECTION
from studio.layout import WALL_Y, WINDOW_CENTER
from studio.stage_around import KEY_LAMP

MOON = (-8.2, 13.5, 6.2)
WINDOW = (WINDOW_CENTER, WALL_Y, 2.2)

# The classroom has a second window that is only light: a hard lamp behind a gobo, a frame with
# bars, throws cold panes over the wall, the pages and the large monitor.
GOBO_LAMP = (-6.6, 0.3, 5.3)
GOBO_AIM = (1.15, 7.9, 1.95)
GOBO_DISTANCE = 2.2
GOBO_TILT = 0.12
# half the width and half the height of the opening
GOBO_OPENING = (0.150, 0.270)


def _gobo_place() -> Matrix:
    """x is the right of the gobo, y the direction of the light, z the upper side."""
    direction = (Vector(GOBO_AIM) - Vector(GOBO_LAMP)).normalized()
    turn = direction.to_track_quat("Y", "Z").to_matrix() @ Matrix.Rotation(-GOBO_TILT, 3, "Y")
    center = Vector(GOBO_LAMP) + direction * GOBO_DISTANCE
    return Matrix.Translation(center) @ turn.to_4x4()


GOBO_PLACE = _gobo_place()


def gobo() -> list[Object]:
    half_width, half_height = GOBO_OPENING
    panels = [
        *((side * (half_width + 0.5), 0, 1.0, 2.4) for side in (-1, 1)),
        *((0, side * (half_height + 0.5), 2 * half_width + 0.02, 1.0) for side in (-1, 1)),
    ]
    bars = [
        (0, 0, 0.022, 2 * half_height),
        *((0, z, 2 * half_width, 0.012) for z in (-0.135, 0, 0.135)),
    ]
    black = flat("gobo", (0.01, 0.01, 0.01), 0.9)
    parts = [
        box("gobo", (width, 0.004, height), black, (x, 0, z), bevel=0)
        for x, z, width, height in panels + bars
    ]
    return transform(parts, GOBO_PLACE)


def gobo_site_data() -> dict[str, object]:
    """The site repeats the shadow of the gobo on the moving pages."""
    right, direction, up = GOBO_PLACE.to_3x3().col
    return {
        "center": GOBO_PLACE.translation,
        "right": right,
        "up": up,
        "direction": direction,
        "half_size": GOBO_OPENING,
    }


def light_the_night() -> list[Object]:
    pale_blue, teal = (0.42, 0.62, 1), (0.38, 0.78, 0.82)
    return [
        # through the window over the desk and the floor
        spot_light(MOON, WINDOW, 10500, (0.42, 0.64, 1), angle=22, blend=0.1, radius=0.09),
        spot_light(GOBO_LAMP, GOBO_AIM, 4300, (0.44, 0.68, 1), angle=24, blend=0.2, radius=0.011),
        # the desk lamp and what its light throws back from the wall
        spot_light(
            BULB,
            BULB + DIRECTION,
            46,
            (1, 0.53, 0.20),
            angle=128,
            blend=0.5,
            radius=0.028,
        ),
        point_light((-1.95, 6.9, 1.02), 13, (1, 0.54, 0.22), radius=0.10),
        # wide and cold from above
        area_light((-0.8, 2.6, 6.2), (0.1, 7.6, 1.5), 112, (6, 2.6), teal),
        # from behind: bright edges on the monitors and the pages
        spot_light(
            (1.7, 7.35, 4.7),
            (0.6, 6.35, 1.3),
            560,
            (0.48, 0.74, 1),
            angle=62,
            blend=0.9,
            radius=0.30,
        ),
        # the lamp on the stand in front of the desk
        spot_light(
            KEY_LAMP, (0.7, 6.3, 1.0), 95, (0.56, 0.84, 0.95), angle=40, blend=0.9, radius=0.22
        ),
        # the glow of the window on its frame and on the rack
        area_light((-3.4, 8.6, 2.3), (-2.9, 6, 1.6), 70, (1.1, 2.2), pale_blue),
        # a cold edge on the ladder and the cases outside the room
        spot_light(
            (9.5, 9.5, 4.2),
            (6.2, 5.2, 0.5),
            260,
            (0.40, 0.62, 1),
            angle=34,
            blend=0.6,
            radius=0.25,
        ),
    ]
