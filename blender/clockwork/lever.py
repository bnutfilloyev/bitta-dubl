"""The lever that sets the clock, on the gallery. A child's hat hangs on its knob."""

import math

import numpy as np
from bpy.types import Object
from mathutils import Vector

from clockwork.gallery import DECK_TOP
from clockwork.materials import brass, dark_brass, iron, light_iron, snowy_wood
from clockwork.wheel_shapes import polar
from stage.curves import tube
from stage.shapes import beam, box, cylinder, extrude, sphere

BASE_X, BASE_Y = 1.02, 7.62
KNOB = (0.86, 7.44, 2.13)


def setting_lever() -> list[Object]:
    x, y, z = BASE_X, BASE_Y, DECK_TOP + 0.15
    foot, knob = Vector((x, y, z + 0.01)), Vector(KNOB)

    def on_arm(share: float, x: float = 0, y: float = 0) -> Vector:
        """Point between the foot (0) and the knob (1), moved to the side."""
        return foot.lerp(knob, share) + Vector((x, y, 0))

    arc = [polar(0.24, angle) for angle in np.linspace(0.1, math.pi - 0.1, 18)]
    quadrant = [(-0.19, 0), (0.19, 0), (0.19, 0.05)]
    quadrant += [*((across, 0.10 + up) for across, up in arc), (-0.19, 0.05)]
    catch = [on_arm(0.25, -0.03, -0.01), on_arm(0.60, -0.034, -0.01), on_arm(0.72, -0.055, -0.015)]
    return [
        box("lever base", (0.26, 0.42, 0.05), iron(), (x, y, z), bevel=0.012),
        extrude(
            "quadrant",
            quadrant,
            0.03,
            iron(),
            (x + 0.05, y, z + 0.02),
            rotation=(0, 0, 78),
            bevel=0.005,
        ),
        beam("lever arm", foot, on_arm(0.88), (0.038, 0.020), light_iron()),
        tube(
            "grip", [on_arm(0.74), on_arm(0.985)], 0.021, snowy_wood("z"), roundness=6, curved=False
        ),
        tube("catch", catch, 0.006, dark_brass()),
        cylinder(
            "lever pivot",
            0.045,
            0.09,
            brass(),
            (x, y, z + 0.11),
            rotation=(0, 90, -12),
            segments=24,
            bevel=0.008,
        ),
        sphere("knob", 0.032, brass(), KNOB, subdivisions=3),
    ]
