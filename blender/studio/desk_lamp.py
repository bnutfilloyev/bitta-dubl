"""Green enamel lamp on a jointed arm, the only warm light in the room."""

from bpy.types import Material, Object
from mathutils import Matrix, Vector

from stage.curves import tube
from stage.materials import emissive, flat, paint
from stage.mesh import look_along, transform
from stage.shapes import lathe, sphere
from studio.layout import DESK_HEIGHT
from studio.materials import chrome, dark_steel

FOOT = (-2.06, 6.42, DESK_HEIGHT)
SHADE = Vector((-1.80, 6.20, DESK_HEIGHT + 0.54))
DIRECTION = Vector((0.32, -0.30, -1)).normalized()
BULB = SHADE + DIRECTION * 0.02


def desk_lamp() -> list[Object]:
    enamel = paint(
        "enamel", (0.035, 0.10, 0.075), 0.28, wear=0.7, under=(0.40, 0.38, 0.33), scale=6
    )
    foot = [(0, 0), (0.105, 0), (0.11, 0.012), (0.10, 0.026), (0.03, 0.038), (0.016, 0.05)]
    x, y, z = FOOT
    joint = (x - 0.10, y + 0.06, z + 0.36)
    lower_arm = [(x, y, z + 0.04), joint]
    upper_arm = [joint, SHADE + Vector((-0.02, 0.02, 0.11))]
    return [
        lathe("lamp foot", [*foot, (0, 0.05)], enamel, FOOT, segments=56),
        tube("lamp arm", lower_arm, 0.008, chrome(), roundness=3, curved=False),
        sphere("lamp joint", 0.017, dark_steel(), joint, subdivisions=3),
        tube("lamp arm", upper_arm, 0.007, chrome(), roundness=3, curved=False),
        *_lamp_head(enamel),
    ]


def _lamp_head(enamel: Material) -> list[Object]:
    """Shade, its white inside and the bulb, made to shine along -z."""
    outside = [
        (0.020, 0.135),
        (0.034, 0.130),
        (0.038, 0.085),
        (0.052, 0.070),
        (0.085, 0.030),
        (0.112, -0.030),
        (0.116, -0.034),
        (0.112, -0.036),
        (0.108, -0.030),
        (0.080, 0.026),
        (0.046, 0.062),
        (0, 0.066),
    ]
    inside = [(0.1075, -0.0305), (0.0795, 0.0250), (0.0455, 0.0605), (0, 0.0640)]
    white = flat("shade inside", (0.80, 0.76, 0.66), 0.5)
    glow = emissive("bulb", (1, 0.56, 0.22), 42)
    head = [
        lathe("shade", outside, enamel, smooth_angle=50),
        lathe("shade inside", inside, white),
        sphere("bulb", 0.030, glow, (0, 0, 0.012), scale=(1, 1, 1.15), subdivisions=3),
    ]
    tilt = look_along(DIRECTION).to_matrix().to_4x4()
    return transform(head, Matrix.Translation(SHADE) @ tilt)
