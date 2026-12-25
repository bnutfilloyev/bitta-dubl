"""Semi-professional camcorder on a tripod. It films the editor."""

import math

from bpy.types import Object
from mathutils import Vector

from stage.curves import tube
from stage.materials import emissive, flat
from stage.mesh import move
from stage.shapes import ALONG_Y, box, cylinder, sphere
from studio.layout import FLOOR
from studio.loft import Ring, loft
from studio.materials import black_plastic, chrome, dark_steel, foam, silver_plastic

CAMCORDER = (-2.46, 3.85, FLOOR)
HEIGHT = 1.36
# where the camcorder stands on the tripod
PLATE = HEIGHT + 0.02


def camcorder_on_tripod() -> list[Object]:
    """The lens looks to +y before the whole thing is turned."""
    parts = [*_tripod(), *_body(), *_lens(), *_handle(), *_viewfinder(), *_side_display()]
    return move(parts, CAMCORDER, (0, 0, -30))


def _tripod() -> list[Object]:
    shoulder, spreader = Vector((0, 0, HEIGHT - 0.10)), Vector((0, 0, HEIGHT - 0.48))
    parts = []
    for angle in (90, 210, 330):
        x, y = math.cos(math.radians(angle)), math.sin(math.radians(angle))
        hip, foot = Vector((x * 0.035, y * 0.035, shoulder.z)), Vector((x * 0.42, y * 0.42, 0.01))
        knee = shoulder.lerp(foot, 0.52)
        brace = [spreader, shoulder.lerp(foot, 0.42)]
        parts += [
            tube("leg", [hip, knee], 0.015, black_plastic(), roundness=3, curved=False),
            tube("leg", [knee, foot], 0.010, dark_steel(), roundness=3, curved=False),
            cylinder("clamp", 0.021, 0.045, black_plastic(), knee, segments=20, bevel=0.005),
            sphere("foot", 0.017, black_plastic(), foot, subdivisions=2),
            tube("brace", brace, 0.005, dark_steel(), roundness=2, curved=False),
        ]
    return [*parts, *_tripod_head()]


def _tripod_head() -> list[Object]:
    black = black_plastic()
    pan_handle = [(0.02, -0.02, HEIGHT - 0.01), (0.09, -0.26, HEIGHT - 0.10)]
    grip = (0.080, -0.235, HEIGHT - 0.092)
    collar, head = (0, 0, HEIGHT - 0.09), (0, 0, HEIGHT - 0.02)
    return [
        cylinder("column", 0.013, 0.50, chrome(), (0, 0, HEIGHT - 0.28), segments=20),
        cylinder("collar", 0.040, 0.06, black, collar, segments=32, bevel=0.008),
        cylinder("head", 0.034, 0.05, black, head, segments=32, bevel=0.008),
        box("plate", (0.055, 0.09, 0.016), black, (0, 0, HEIGHT + 0.012), bevel=0.004),
        tube("pan handle", pan_handle, 0.007, dark_steel(), roundness=3, curved=False),
        cylinder("grip", 0.013, 0.10, black, grip, rotation=(110, 0, 17), segments=20),
    ]


def _body() -> list[Object]:
    shell = [
        Ring(-0.13, 0.085, 0.100, 0.018, PLATE + 0.070),
        Ring(-0.115, 0.100, 0.122, 0.022, PLATE + 0.070),
        Ring(0.02, 0.104, 0.126, 0.022, PLATE + 0.070),
        Ring(0.10, 0.096, 0.108, 0.022, PLATE + 0.073),
        Ring(0.125, 0.086, 0.092, 0.03, PLATE + 0.075),
    ]
    belt = [Ring(y, 0.107, 0.050, 0.012, PLATE + 0.040) for y in (-0.09, 0.06)]
    return [
        loft("shell", shell, silver_plastic(), corner_steps=5, close_start=True, close_end=True),
        loft("belt", belt, black_plastic(), corner_steps=4, close_start=True, close_end=True),
    ]


def _lens() -> list[Object]:
    z = PLATE + 0.077
    glass = flat("lens glass", (0.01, 0.012, 0.03), 0.04)
    hood = [
        Ring(0.205, 0.100, 0.076, 0.008, z),
        Ring(0.255, 0.118, 0.090, 0.008, z),
        Ring(0.255, 0.112, 0.084, 0.008, z),
        Ring(0.206, 0.092, 0.068, 0.008, z),
    ]

    black, dark = black_plastic(), dark_steel()
    return [
        cylinder("barrel", 0.040, 0.075, black, (0, 0.16, z), rotation=ALONG_Y, bevel=0.005),
        cylinder("focus ring", 0.045, 0.030, dark, (0, 0.195, z), rotation=ALONG_Y),
        loft("hood", hood, black, corner_steps=3),
        cylinder(
            "lens glass", 0.034, 0.006, glass, (0, 0.213, z), rotation=ALONG_Y, segments=40, bevel=0
        ),
        cylinder("zoom ring", 0.0415, 0.012, dark, (0, 0.15, z), rotation=ALONG_Y, bevel=0.002),
    ]


def _handle() -> list[Object]:
    """Carrying handle with a microphone on it."""
    line = [
        (0, -0.09, PLATE + 0.13),
        (0, -0.08, PLATE + 0.178),
        (0, 0.06, PLATE + 0.186),
        (0, 0.085, PLATE + 0.125),
    ]
    microphone = (0.030, 0.06, PLATE + 0.205)
    return [
        tube("handle", line, 0.011, black_plastic()),
        cylinder("microphone", 0.013, 0.13, foam(), microphone, rotation=ALONG_Y, segments=24),
    ]


def _viewfinder() -> list[Object]:
    rings = [
        Ring(-0.20, 0.040, 0.036, 0.010, PLATE + 0.126, x=0.015),
        Ring(-0.185, 0.048, 0.044, 0.012, PLATE + 0.124, x=0.015),
        Ring(-0.10, 0.038, 0.034, 0.010, PLATE + 0.118, x=0.015),
    ]
    return [
        loft("viewfinder", rings, black_plastic(), corner_steps=4, close_start=True, close_end=True)
    ]


def _side_display() -> list[Object]:
    """Display folded out to the side, the recording lamp and the hand strap."""
    black = black_plastic()
    picture = emissive("display picture", (0.18, 0.30, 0.34), 0.55)
    red = emissive("recording lamp", (1, 0.04, 0.02), 14)
    open_wide = (0, 0, 12)
    hinge, display = (-0.058, 0.02, PLATE + 0.075), (-0.112, 0.012, PLATE + 0.080)
    screen, lamp = (-0.1105, 0.005, PLATE + 0.080), (0.036, -0.1305, PLATE + 0.108)
    strap = [
        (0.052, -0.08, PLATE + 0.09),
        (0.082, -0.03, PLATE + 0.085),
        (0.080, 0.04, PLATE + 0.080),
        (0.052, 0.07, PLATE + 0.075),
    ]
    return [
        box("hinge", (0.012, 0.02, 0.06), black, hinge, bevel=0.003),
        box("display", (0.100, 0.012, 0.074), black, display, rotation=open_wide, bevel=0.004),
        box("picture", (0.084, 0.002, 0.060), picture, screen, rotation=open_wide, bevel=0),
        box("recording lamp", (0.005, 0.003, 0.005), red, lamp, bevel=0),
        tube("strap", strap, 0.009, foam(), roundness=3),
    ]
