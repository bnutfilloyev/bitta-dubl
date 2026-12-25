"""Video recorders, big cassettes and small ones of the camera, in piles everywhere."""

from random import Random

from bpy.types import Material, Object

from stage.materials import emissive, flat, paint
from stage.mesh import Vec3, move
from stage.shapes import ALONG_Y, box, cylinder
from studio.layout import DESK_HEIGHT
from studio.loft import Ring, loft
from studio.materials import black_plastic, matt_black, plastic, silver_plastic, yellowed_paper

VHS_LENGTH, VHS_THICKNESS = 0.187, 0.025
VHS_STEP = 0.0258
DV_STEP = 0.0168

LABEL_COLORS = (
    (0.62, 0.58, 0.46),
    (0.50, 0.42, 0.20),
    (0.36, 0.13, 0.09),
    (0.16, 0.28, 0.34),
    (0.55, 0.52, 0.44),
)
DV_COLORS = ((0.03, 0.035, 0.04), (0.30, 0.32, 0.33), (0.06, 0.09, 0.13))


def vhs(chance: Random, location: Vec3, turn: float, *, upright: bool = False) -> list[Object]:
    """Cassette lying flat with its label to the front, or standing on its short side."""
    label = paint(
        "label",
        chance.choice(LABEL_COLORS),
        0.8,
        wear=0.4,
        under=(0.3, 0.28, 0.22),
        dirt=0.6,
    )
    middle = VHS_THICKNESS / 2
    parts = [
        box(
            "vhs", (VHS_LENGTH, 0.103, VHS_THICKNESS), black_plastic(), (0, 0, middle), bevel=0.003
        ),
        box("spine label", (0.150, 0.001, 0.017), label, (0, -0.0518, middle), bevel=0),
        box("top label", (0.10, 0.055, 0.0008), yellowed_paper(), (0, 0, 0.0254), bevel=0),
    ]
    if upright:
        x, y, z = location
        return move(parts, (x, y, z + VHS_LENGTH / 2), (0, 90, turn))
    return move(parts, location, (0, 0, turn))


def _dv(chance: Random, location: Vec3, turn: float) -> list[Object]:
    color = chance.choice(DV_COLORS)
    case = plastic("dv", color, 0.25, dust=0.3)
    parts = [
        box("dv", (0.078, 0.052, 0.0165), case, (0, 0, 0.0083), bevel=0.002),
        box("dv spine", (0.066, 0.0008, 0.010), yellowed_paper(), (0, -0.0263, 0.0083), bevel=0),
        box("dv label", (0.056, 0.030, 0.0006), yellowed_paper(), (0, 0.004, 0.0168), bevel=0),
    ]
    return move(parts, location, (0, 0, turn))


def tapes_on_desk() -> list[Object]:
    chance = Random(11)
    parts = []
    for i in range(5):
        x = 2.02 + chance.uniform(-0.012, 0.012)
        turn = -10 + chance.uniform(-7, 7)
        parts += vhs(chance, (x, 6.54, DESK_HEIGHT + 0.230 + i * VHS_STEP), turn)
    for i in range(9):
        x, y = 1.80 + chance.uniform(-0.004, 0.004), 6.02 + chance.uniform(-0.004, 0.004)
        turn = 14 + chance.uniform(-6, 6)
        parts += _dv(chance, (x, y, DESK_HEIGHT + i * DV_STEP), turn)
    for i in range(5):
        x = 1.915 + chance.uniform(-0.004, 0.004)
        turn = -8 + chance.uniform(-8, 8)
        parts += _dv(chance, (x, 6.05, DESK_HEIGHT + i * DV_STEP), turn)
    for x, y, turn in (
        (1.66, 5.93, 28),
        (0.66, 5.97, -16),
        (0.77, 6.02, 40),
        (-0.92, 5.95, 12),
        (-0.83, 6.00, -24),
    ):
        parts += _dv(chance, (x, y, DESK_HEIGHT), turn)
    for i in range(4):
        parts += _dv(chance, (0.70, 6.13, DESK_HEIGHT + i * DV_STEP), chance.uniform(-9, 9))
    parts += vhs(chance, (-0.70, 6.06, DESK_HEIGHT), 18)
    parts += vhs(chance, (-0.69, 6.05, DESK_HEIGHT + VHS_STEP), 6)
    return parts


def tapes_on_monitors() -> list[Object]:
    """Left on the third set and on the fourth."""
    chance = Random(12)
    parts = []
    for x, y, height, turn in (
        (0.36, 6.52, 0.713, -16),
        (0.37, 6.51, 0.739, -4),
        (0.35, 6.52, 0.765, 9),
    ):
        parts += vhs(chance, (x, y, DESK_HEIGHT + height), turn)
    for x, y, height, turn in (
        (1.46, 6.42, 0.797, 12),
        (1.45, 6.42, 0.814, -6),
        (1.05, 6.44, 0.797, 31),
    ):
        parts += _dv(chance, (x, y, DESK_HEIGHT + height), turn)
    return parts


def video_recorder(
    width: float, height: float, depth: float, body: Material, *, recording: bool = False
) -> list[Object]:
    """Its front stands at y = 0. The lamp is red while it records, otherwise green."""
    red, green = ((1, 0.06, 0.02), 3), ((0.1, 1, 0.25), 1.6)
    lamp = emissive("recorder lamp", *(red if recording else green))
    display = flat("display", (0.004, 0.008, 0.010), 0.08)
    slot = (-width * 0.12, -0.001, height * 0.68)
    flap = (-width * 0.12, -0.004, height * 0.68)
    clock = (width * 0.30, -0.002, height * 0.66)
    jog_wheel = (width * 0.32, -0.005, height * 0.30)
    return [
        _recorder_case(width, height, depth, body),
        box("slot", (0.205, 0.006, 0.036), matt_black(), slot, bevel=0.003),
        box("flap", (0.195, 0.004, 0.026), black_plastic(), flap, rotation=(6, 0, 0), bevel=0.002),
        box("display", (0.10, 0.004, 0.022), display, clock, bevel=0.002),
        *(
            box(
                "button",
                (0.022, 0.008, 0.009),
                silver_plastic(),
                (-width * 0.40 + i * 0.030, -0.003, height * 0.26),
                bevel=0.0025,
            )
            for i in range(7)
        ),
        cylinder(
            "jog wheel",
            0.021,
            0.014,
            silver_plastic(),
            jog_wheel,
            rotation=ALONG_Y,
            segments=32,
            bevel=0.003,
        ),
        box("foot", (width - 0.06, 0.03, 0.012), matt_black(), (0, 0.04, -0.004), bevel=0),
        box("lamp", (0.006, 0.003, 0.004), lamp, (width * 0.20, -0.002, height * 0.30), bevel=0),
    ]


def _recorder_case(width: float, height: float, depth: float, body: Material) -> Object:
    middle = height / 2
    rings = [
        Ring(depth, width - 0.012, height - 0.012, 0.006, middle),
        Ring(depth - 0.004, width, height, 0.007, middle),
        Ring(0.012, width, height, 0.007, middle),
        Ring(0.004, width - 0.004, height - 0.004, 0.007, middle),
        Ring(0, width - 0.012, height - 0.012, 0.006, middle),
    ]
    return loft("recorder", rings, body, corner_steps=3, close_start=True, close_end=True)
