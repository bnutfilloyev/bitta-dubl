"""Finished wheels: pinions, slender brass wheels and two kinds of iron castings.

Each stands at the centre of its gear, `y` is the depth of its plane. Hub profiles count in hub
radii and half thicknesses.
"""

import math

from bpy.types import Material, Object

from clockwork.materials import black_iron, brass, dark_brass, iron, light_iron
from clockwork.train import Gear, involute_outline
from clockwork.wheel_shapes import Point, bolts, cut_ring, hub, ring, spoke_outline, turned
from stage.mesh import move
from stage.shapes import extrude

BRASS_HUB = (
    (0, 2.1),
    (0.40, 2.1),
    (0.48, 1.9),
    (0.48, 1.5),
    (1.05, 1.4),
    (1.2, 1.15),
    (1.55, 1.08),
    (1.62, 0.8),
    (1.62, -1),
)
CURVED_HUB = ((0, 1.9), (0.5, 1.9), (0.55, 1.7), (0.55, 1.4), (1.3, 1.25), (1.42, 1.05), (1.42, -1))
CAST_HUB = (
    (0, 2),
    (0.42, 2),
    (0.46, 1.85),
    (0.46, 1.55),
    (0.8, 1.5),
    (0.86, 1.35),
    (0.86, 1.12),
    (1.55, 1.06),
    (1.66, 0.9),
    (1.66, -1),
)


def pinion(gear: Gear, y: float, thickness: float, cap: Material) -> list[Object]:
    """Small solid wheel that drives a large one."""
    face, root = thickness / 2, gear.root_radius
    radius = min(root * 0.62, 0.20)
    profile = [
        (0, face + 0.050),
        (radius * 0.20, face + 0.050),
        (radius * 0.24, face + 0.042),
        (radius * 0.24, face + 0.028),
        (radius * 0.48, face + 0.026),
        (radius * 0.52, face + 0.020),
        (radius * 0.52, face + 0.010),
        (radius * 0.92, face + 0.008),
        (radius, face + 0.002),
        (radius, face - 0.01),
    ]
    teeth = _teeth(gear, addendum=0.92)
    parts = [
        cut_ring("pinion", teeth, 0.028, thickness, light_iron(), bevel=0.006),
        hub("pinion cap", profile, cap),
    ]
    if _is_large(gear):
        rim = (root * 0.90, root * 0.80)
        parts.append(
            ring("pinion rim", rim, thickness + 0.012, light_iron(), bevel=0.004, segments=40)
        )
        parts += bolts(radius * 0.72, 6, -face - 0.010, black_iron(), size=0.012)
    return _at_gear(parts, gear, y)


def brass_wheel(
    gear: Gear,
    y: float,
    thickness: float,
    *,
    rim: float = 1.5,
    spokes: int = 6,
    metal: Material | None = None,
    trim: Material | None = None,
) -> list[Object]:
    """Clockmaker's wheel with slender spokes. The rim is measured in modules."""
    metal, trim = metal or brass(), trim or dark_brass()
    pitch, module, hub_radius = gear.pitch_radius, gear.module, _hub_radius(gear)
    inner = gear.root_radius - rim * module
    outline = spoke_outline(
        hub_radius * 0.8, inner + 0.008, (pitch * 0.095, pitch * 0.055), pitch * 0.06
    )
    line = (inner + 0.62 * module, inner + 0.40 * module)
    between_spokes = gear.phase + math.pi / spokes
    parts = [
        _toothed_rim(gear, inner, thickness, metal),
        *_spokes(gear, spokes, outline, thickness * 0.74, metal, bevel=0.006),
        hub("hub", _scaled(BRASS_HUB, hub_radius, thickness / 2), trim),
        ring("rim line", line, thickness * 1.10, trim, bevel=0.003, segments=72),
        *bolts(
            hub_radius * 1.32,
            spokes,
            -thickness * 0.62,
            light_iron(),
            size=0.014,
            start=between_spokes,
        ),
    ]
    return _at_gear(parts, gear, y)


def curved_wheel(
    gear: Gear, y: float, thickness: float, *, rim: float, spokes: int
) -> list[Object]:
    """Iron wheel with S-shaped spokes."""
    pitch, module, hub_radius = gear.pitch_radius, gear.module, _hub_radius(gear)
    inner = gear.root_radius - rim * module
    outline = spoke_outline(
        hub_radius * 0.8,
        inner + 0.012,
        (pitch * 0.085, pitch * 0.060),
        pitch * 0.05,
        bend=0.34,
        steps=20,
    )
    flange = (inner + 0.5 * module, inner - 0.008)
    parts = [
        _toothed_rim(gear, inner, thickness, iron()),
        *_spokes(gear, spokes, outline, thickness * 0.62, iron(), bevel=0.010),
        ring("flange", flange, thickness * 1.35, light_iron(), bevel=0.009, segments=104),
        hub("hub", _scaled(CURVED_HUB, hub_radius, thickness / 2), light_iron()),
        *bolts(
            hub_radius * 1.02,
            spokes,
            -thickness * 0.72,
            dark_brass(),
            size=0.02,
            start=gear.phase,
        ),
    ]
    return _at_gear(parts, gear, y)


def cast_wheel(gear: Gear, y: float, thickness: float) -> list[Object]:
    """Heavy casting: ribbed spokes, raised flanges and a bolted hub."""
    spokes = 8
    pitch, module, hub_radius = gear.pitch_radius, gear.module, _hub_radius(gear)
    inner = gear.root_radius - 1.75 * module
    foot = hub_radius * 0.8
    web = spoke_outline(foot, inner + 0.012, (pitch * 0.115, pitch * 0.070), pitch * 0.045)
    rib = spoke_outline(foot, inner + 0.010, (pitch * 0.030, pitch * 0.022), pitch * 0.02)
    flange = (inner + 0.55 * module, inner - 0.010)
    parts = [
        _toothed_rim(gear, inner, thickness, iron()),
        ring("flange", flange, thickness * 1.45, light_iron(), bevel=0.010, segments=112),
    ]
    for angle in _spoke_angles(gear, spokes):
        turn = turned(angle)
        parts += [
            extrude("spoke", web, thickness * 0.52, iron(), rotation=turn, bevel=0.010),
            extrude("spoke rib", rib, thickness * 1.25, light_iron(), rotation=turn, bevel=0.006),
        ]
    collar = (pitch * 0.43, pitch * 0.385)
    hub_bolts, rim_bolts = hub_radius * 1.25, inner + 0.27 * module
    start = gear.phase + math.pi / spokes
    parts += [
        ring("collar", collar, thickness * 0.85, light_iron(), bevel=0.008, segments=72),
        *bolts(hub_bolts, spokes, -thickness * 0.80, dark_brass(), size=0.024, start=start),
        *bolts(rim_bolts, 3 * spokes, -thickness * 0.74, black_iron(), size=0.017, start=start),
        hub("hub", _scaled(CAST_HUB, hub_radius, thickness / 2), light_iron(), segments=44),
    ]
    return _at_gear(parts, gear, y)


def _is_large(gear: Gear) -> bool:
    """The small wheels next to the dial have fewer details."""
    return gear.module > 0.05


def _teeth(gear: Gear, addendum: float = 1) -> list[Point]:
    flank_points = 4 if _is_large(gear) else 3
    return involute_outline(
        gear.teeth, gear.module, gear.phase, flank_points=flank_points, addendum=addendum
    )


def _toothed_rim(gear: Gear, inner: float, thickness: float, material: Material) -> Object:
    bevel = 0.009 if _is_large(gear) else 0.003
    return cut_ring("toothed rim", _teeth(gear), inner, thickness, material, bevel=bevel)


def _hub_radius(gear: Gear) -> float:
    return max(0.05, gear.pitch_radius * 0.13)


def _spokes(
    gear: Gear,
    count: int,
    outline: list[Point],
    thickness: float,
    material: Material,
    *,
    bevel: float,
) -> list[Object]:
    return [
        extrude("spoke", outline, thickness, material, rotation=turned(angle), bevel=bevel)
        for angle in _spoke_angles(gear, count)
    ]


def _spoke_angles(gear: Gear, count: int) -> list[float]:
    return [gear.phase + math.tau * i / count for i in range(count)]


def _scaled(profile: tuple[Point, ...], radius: float, height: float) -> list[Point]:
    return [(across * radius, along * height) for across, along in profile]


def _at_gear(parts: list[Object], gear: Gear, y: float) -> list[Object]:
    x, z = gear.center
    return move(parts, (x, y, z))
