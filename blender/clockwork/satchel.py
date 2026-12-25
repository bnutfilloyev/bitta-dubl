"""A leather school bag that somebody left in the snow on the gallery."""

import math

from bpy.types import Material, Object
from mathutils import noise

from clockwork.drifts import deck_snow_height
from clockwork.gallery import DECK_TOP
from clockwork.materials import black_iron, brass
from clockwork.snow import snow_ridge
from stage.curves import tube
from stage.mesh import grid_faces, mesh_object, move, thicken
from stage.shapes import box
from stage.surface import Surface

# where it lies on the gallery
SATCHEL = (0.44, 7.02)
FLAP_WIDTH = 0.372


def satchel() -> list[Object]:
    """Built standing at the origin, then sunk into the drift."""
    leather = _worn_leather()
    parts = [
        _bag(leather),
        _flap(leather),
        _handle(leather),
        *_straps(leather),
        box(
            "pocket",
            (0.25, 0.03, 0.10),
            leather,
            (0, -0.066, 0.058),
            bevel=0.012,
            bevel_segments=3,
        ),
        _shoulder_strap(leather),
        snow_ridge(
            (-0.17, 0, 0.279), (0.16, 0, 0.279), 0.12, 0.028, seed=95, cover=0.7, columns=26
        ),
    ]
    x, y = SATCHEL
    return move(parts, (x, y, DECK_TOP + deck_snow_height(x, y) - 0.035), (-9, 3, 16))


def _worn_leather() -> Material:
    surface = Surface("leather")
    blotches = surface.noise(7, 9, 0.65)
    grain = surface.noise(70, 8, 0.7)
    base = surface.ramp(blotches, [(0.28, (0.085, 0.038, 0.016)), (0.7, (0.30, 0.145, 0.058))])
    surface.set(
        color=surface.mix(surface.worn_edges(0.50, 0.58) * 0.8, base, (0.50, 0.30, 0.15)),
        roughness=surface.ramp(grain, [(0.3, 0.42), (0.7, 0.66)]),
    )
    surface.bump(grain, 0.3, 0.003)
    return surface.material


def _bag(leather: Material) -> Object:
    bag = box("bag", (0.36, 0.125, 0.27), leather, (0, 0, 0.135), bevel=0.030, bevel_segments=4)
    # more vertices, not a rounder shape
    subdivision = bag.modifiers.new("Subdivision", "SUBSURF")
    subdivision.subdivision_type = "SIMPLE"
    subdivision.levels = subdivision.render_levels = 2
    return bag


def _flap(leather: Material) -> Object:
    """Lies over the top and hangs down in front, lowest in the middle."""
    columns, rows = 30, 26
    vertices = []
    for row in range(rows + 1):
        t = row / rows
        for i in range(columns + 1):
            x = (i / columns - 0.5) * FLAP_WIDTH
            if t < 0.30:
                y = 0.062 - 0.125 * (t / 0.30)
                z = 0.276 + 0.004 * math.sin(math.pi * t / 0.30)
            else:
                share = (t - 0.30) / 0.70
                y = -0.068 - 0.010 * math.sin(math.pi * share * 0.9)
                y -= 0.004 * math.sin(x * 20) * share
                z = 0.272 - 0.155 * share - 0.028 * share * (1 - (2 * x / FLAP_WIDTH) ** 2)
            z += 0.003 * noise.noise((x * 14, z * 14, 3))
            vertices.append((x, y, z))
    faces = grid_faces(rows + 1, columns + 1)
    flap = mesh_object("flap", vertices, faces, leather, smooth_angle=180)
    thicken(flap, 0.006)
    return flap


def _handle(leather: Material) -> Object:
    points = [
        (-0.06, 0, 0.275),
        (-0.055, -0.004, 0.315),
        (0, -0.004, 0.328),
        (0.055, -0.004, 0.315),
        (0.06, 0, 0.275),
    ]
    return tube("handle", points, 0.0085, leather, roundness=5)


def _shoulder_strap(leather: Material) -> Object:
    """Lies in a loop in front of the bag."""
    points = [
        (-0.18, 0.02, 0.24),
        (-0.25, -0.02, 0.12),
        (-0.27, -0.10, 0.012),
        (-0.12, -0.21, 0.006),
        (0.06, -0.23, 0.010),
        (0.22, -0.15, 0.008),
        (0.255, -0.03, 0.10),
        (0.18, 0.02, 0.24),
    ]
    return tube("shoulder strap", points, 0.009, leather)


def _straps(leather: Material) -> list[Object]:
    parts = []
    for x in (-0.10, 0.10):
        strap, buckle, opening = (x, -0.083, 0.160), (x, -0.090, 0.098), (x, -0.0915, 0.098)
        parts += [
            box("strap", (0.030, 0.008, 0.205), leather, strap, rotation=(3, 0, 0), bevel=0.003),
            box("buckle", (0.044, 0.008, 0.036), brass(), buckle, bevel=0.003),
            box("buckle opening", (0.026, 0.010, 0.018), black_iron(), opening, bevel=0.002),
        ]
    return parts
