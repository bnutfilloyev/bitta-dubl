"""The iron frame that carries the wheels: a girder, trestles and what hangs from the roof."""

import math

from bpy.types import Object

from clockwork.escapement import PENDULUM_PIVOT
from clockwork.materials import black_iron, dark_brass, frosty_iron, iron, light_iron
from clockwork.train import (
    GREAT_WHEEL,
    LEFT_WHEEL,
    LOWER_WHEEL,
    MINUTE_PINION,
    MOTION_WHEEL,
    RIGHT_WHEEL,
    THIRD_WHEEL,
    UPPER_WHEEL,
)
from clockwork.wheel_shapes import Point, polar
from stage.shapes import ALONG_Y, beam, box, cylinder

GIRDER_Y = 10.77
GIRDER_TOP = 1.645
# the hangers end between the roof beams
ROOF = 7.3


def iron_frame() -> list[Object]:
    return [
        *_girder(),
        *_pillars(),
        *_trestles(),
        *_upper_wheel_hangers(),
        *_pendulum_bracket(),
    ]


def _girder() -> list[Object]:
    """Riveted girder in the shape of an I."""
    x, flange = -0.2, (9.6, 0.16, 0.05)
    parts = [
        box("girder flange", flange, frosty_iron(), (x, GIRDER_Y, 1.62), bevel=0.006),
        box("girder flange", flange, frosty_iron(), (x, GIRDER_Y, 1.24), bevel=0.006),
        box("girder web", (9.6, 0.04, 0.36), frosty_iron(), (x, GIRDER_Y, 1.43), bevel=0.004),
    ]
    for i in range(47):
        for z in (1.545, 1.315):
            center = (-4.8 + i * 0.2, GIRDER_Y - 0.026, z)
            parts.append(
                cylinder("rivet", 0.019, 0.02, light_iron(), center, rotation=ALONG_Y, segments=10)
            )
    return parts


def _pillars() -> list[Object]:
    """Upright bars on the girder with a bearing for each arbor."""
    parts = []
    for gear, front in (
        (MINUTE_PINION, 10.3),
        (RIGHT_WHEEL, 9.45),
        (LEFT_WHEEL, 9.78),
        (THIRD_WHEEL, 9.30),
    ):
        parts += [
            _pillar(gear.center, 0.070),
            _bearing(gear.center, GIRDER_Y, 0.115, 0.09),
            _shaft(gear.center, 0.036, front, 11.0),
        ]
    return [
        *parts,
        _pillar(MOTION_WHEEL.center, 0.04),
        _bearing(MOTION_WHEEL.center, GIRDER_Y, 0.05, 0.09),
        _shaft(MOTION_WHEEL.center, 0.018, 10.81, 11.09),
        _shaft(MINUTE_PINION.center, 0.026, 10.9, 11.4, segments=20),
    ]


def _trestles() -> list[Object]:
    """The two lowest wheels stand on the floor."""
    return [
        *_trestle(GREAT_WHEEL.center, 9.38, 1.25, 0.11),
        *_trestle(GREAT_WHEEL.center, 10.12, 1.25, 0.11),
        *_trestle(LOWER_WHEEL.center, 9.70, 1.0, 0.095),
        *_trestle(LOWER_WHEEL.center, 10.30, 1.0, 0.095),
        _shaft(GREAT_WHEEL.center, 0.055, 9.275, 10.225, segments=28),
        _shaft(LOWER_WHEEL.center, 0.045, 9.625, 10.375, segments=28),
    ]


def _trestle(center: Point, y: float, spread: float, width: float) -> list[Object]:
    x, z = center
    parts = [
        beam(
            "trestle leg",
            (x + side * spread, y, 0),
            (x + side * 0.05, y, z - 0.03),
            (width, 0.075),
            frosty_iron(),
        )
        for side in (-1, 1)
    ]
    tie_height = 0.45
    reach = spread * (1 - tie_height)
    left, right = (x - reach, y, z * tie_height), (x + reach, y, z * tie_height)
    cap = (x, y - 0.08, z)
    parts += [
        beam("trestle tie", left, right, (width * 0.7, 0.05), frosty_iron()),
        _bearing(center, y, 0.17, 0.13, segments=40, bevel=0.018),
        cylinder(
            "bearing cap",
            0.085,
            0.05,
            dark_brass(),
            cap,
            rotation=ALONG_Y,
            segments=32,
            bevel=0.012,
        ),
    ]
    for corner in range(4):
        across, up = polar(0.125, math.pi / 4 + corner * math.pi / 2)
        bolt = (x + across, y - 0.075, z + up)
        parts.append(
            cylinder("bolt", 0.024, 0.03, black_iron(), bolt, rotation=ALONG_Y, segments=6)
        )
    return parts


def _upper_wheel_hangers() -> list[Object]:
    x, z = UPPER_WHEEL.center
    parts = []
    for y in (9.44, 9.98):
        parts += [
            beam("hanger", (x, y, ROOF), (x, y, z), (0.10, 0.05), iron()),
            _bearing(UPPER_WHEEL.center, y, 0.12, 0.08),
        ]
    return [*parts, _shaft(UPPER_WHEEL.center, 0.042, 9.38, 10.04)]


def _pendulum_bracket() -> list[Object]:
    x, _, z = PENDULUM_PIVOT
    y = 9.62
    end = (x, y, z + 0.02)
    return [
        beam("bracket", (x - 0.55, y, ROOF), end, (0.075, 0.05), iron()),
        beam("bracket", (x + 0.55, y, ROOF), end, (0.075, 0.05), iron()),
        _bearing((x, z), y + 0.01, 0.105, 0.08),
        _shaft((x, z), 0.03, 9.25, 9.67, segments=20),
    ]


def _pillar(center: Point, width: float) -> Object:
    x, z = center
    return beam("pillar", (x, GIRDER_Y, 1.60), (x, GIRDER_Y, z), (width, 0.05), black_iron())


def _bearing(
    center: Point,
    y: float,
    radius: float,
    length: float,
    *,
    segments: int = 32,
    bevel: float = 0.012,
) -> Object:
    x, z = center
    return cylinder(
        "bearing",
        radius,
        length,
        light_iron(),
        (x, y, z),
        rotation=ALONG_Y,
        segments=segments,
        bevel=bevel,
    )


def _shaft(
    center: Point, radius: float, front: float, back: float, *, segments: int = 24
) -> Object:
    x, z = center
    middle = (x, (front + back) / 2, z)
    return cylinder(
        "shaft", radius, back - front, light_iron(), middle, rotation=ALONG_Y, segments=segments
    )
