"""Cold light through the dial, one hard shaft through its broken pane, warm lamps in front."""

import math

from bpy.types import Material, Object
from mathutils import Matrix

from clockwork.train import DIAL
from stage.lights import area_light, spot_light
from stage.mesh import Vec3
from stage.shapes import cylinder
from stage.surface import Color, Surface

BROKEN_PANE = (1.05, 11.33, 6.02)
# the sun behind the frosted glass, from the middle of the dial
SUN_X, SUN_Z = -0.95, -0.95


def light_the_set() -> None:
    _glowing_glass()
    _light_from_dial()
    _light_on_walls()
    _light_from_front()


def _light_from_dial() -> None:
    x, _, z = DIAL
    _disk_light((x, 11.40, z), (x, 0, 2.6), 300, 4.7, (0.40, 0.81, 0.98))
    _disk_light((-0.15, 11.38, 5.0), (0.4, 6.0, 0.9), 120, 1.6, (0.92, 0.96, 0.94))
    on_deck = (0.76, 7.35, 1.60)
    spot_light(BROKEN_PANE, on_deck, 3600, (0.80, 0.94, 1), angle=19, blend=0.20, radius=0.05)


def _light_on_walls() -> None:
    blue = (0.36, 0.78, 1)
    spot_light((-5.0, 7.6, 8.4), (-3.2, 12, 5.0), 85, blue, angle=80, blend=1, radius=0.9)
    spot_light((5.4, 7.6, 8.4), (3.6, 12, 5.0), 115, blue, angle=80, blend=1, radius=0.9)
    _hidden_area_light((0, 9.0, 8.7), (0, 8.4, 0), 34, (10, 3), (0.42, 0.80, 1))


def _light_from_front() -> None:
    _hidden_area_light((4.9, 1.7, 3.6), (1.2, 9.6, 3.0), 92, (1.2, 1.2), (1, 0.60, 0.29))
    _hidden_area_light((-5.4, 2.0, 5.2), (-1.5, 9.5, 2.4), 30, (2.4, 2.4), (0.45, 0.82, 1))
    # the hat and the satchel
    spot_light(
        (2.7, 3.7, 3.5), (0.72, 7.3, 1.75), 95, (1, 0.80, 0.60), angle=17, blend=0.7, radius=0.10
    )
    # work light behind the left wall
    spot_light(
        (-7.3, 0.8, 4.6), (-7.0, 9.5, 2.6), 70, (1, 0.74, 0.46), angle=40, blend=0.8, radius=0.1
    )


def _hidden_area_light(
    location: Vec3, aim: Vec3, power: float, size: tuple[float, float], color: Color
) -> Object:
    """The camera would see it as a white panel in the preview."""
    light = area_light(location, aim, power, size, color)
    light.visible_camera = False
    return light


def _disk_light(location: Vec3, aim: Vec3, power: float, size: float, color: Color) -> None:
    light = _hidden_area_light(location, aim, power, (size, size), color)
    light.data.shape = "DISK"


def _glowing_glass() -> None:
    """Stands in for the dial of the site: the metal reflects it, but it is not baked."""
    glass = cylinder("glass", 2.48, 0.01, _frosted_glass(), DIAL, segments=96, bevel=0)
    # turned in the mesh, so that the axes of its material stay x and z
    glass.data.transform(Matrix.Rotation(math.radians(90), 4, "X"))
    # the disk lights already do this
    glass.visible_diffuse = False


def _frosted_glass() -> Material:
    surface = Surface("frosted glass")
    position = surface.object_position()
    x = surface.component(position, "X") - SUN_X
    z = surface.component(position, "Z") - SUN_Z
    distance_squared = x * x + z * z
    halo = surface.math("POWER", math.e, distance_squared * -1.1)
    core = surface.math("POWER", math.e, distance_squared * -9.0)
    sky = surface.mix(halo, (0.10, 0.27, 0.34), (0.62, 0.86, 0.92))
    surface.set(
        color=(0, 0, 0),
        emission=surface.mix(core, sky, (3.4, 3.2, 2.7)),
        emission_strength=0.55 + surface.noise(3.2, 10, 0.7),
    )
    return surface.material
