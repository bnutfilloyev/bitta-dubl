"""Ironwork that holds the glass of the dial. The glass itself belongs to the site."""

import math

from bpy.types import Object

from clockwork.hands import dial_angle
from clockwork.materials import black_iron, light_iron
from clockwork.train import DIAL
from clockwork.wheel_shapes import bolts, polar, ring, turned
from stage.curves import text
from stage.mesh import move
from stage.paths import SLATE_FONT
from stage.shapes import ALONG_Y, box, cylinder

IRONWORK_Y = DIAL[1] - 0.10


def dial_ironwork() -> list[Object]:
    x, _, z = DIAL
    parts = [
        ring("bezel", (2.66, 2.455), 0.20, black_iron(), bevel=0.02, segments=160),
        *bolts(2.56, 48, -0.10, light_iron(), size=0.024, start=0.06),
        ring("inner ring", (1.835, 1.785), 0.07, black_iron(), bevel=0.006, segments=140),
        *_bars_and_rosettes(),
        *_minute_marks(),
    ]
    return [*move(parts, (x, IRONWORK_Y, z)), *_numerals()]


def _bars_and_rosettes() -> list[Object]:
    """A rosette at each hour and a bar between two of them."""
    parts = []
    for hour in range(12):
        on_hour = math.tau * hour / 12
        between = on_hour + math.pi / 12
        bar = (2.14 * math.cos(between), 0, 2.13 * math.sin(between))
        x, z = polar(1.80, on_hour)
        parts += [
            box(
                "dial bar",
                (0.64, 0.05, 0.020),
                black_iron(),
                bar,
                rotation=turned(between),
                bevel=0.005,
                bevel_segments=1,
            ),
            cylinder(
                "rosette", 0.045, 0.07, black_iron(), (x, 0, z), rotation=ALONG_Y, segments=20
            ),
        ]
    return parts


def _minute_marks() -> list[Object]:
    parts = []
    for minute in range(60):
        if minute % 5 == 0:
            continue
        angle = math.tau * minute / 60
        x, z = polar(2.41, angle)
        size = (0.10, 0.04, 0.022)
        parts.append(
            box("minute mark", size, black_iron(), (x, 0, z), rotation=turned(angle), bevel=0)
        )
    return parts


def _numerals() -> list[Object]:
    """Made for the street, so from inside they are mirrored."""
    x, _, z = DIAL
    parts = []
    for hour in range(1, 13):
        across, up = polar(2.115, dial_angle(hour))
        parts.append(
            text(
                "numeral",
                str(hour),
                0.66,
                black_iron(),
                (x + across, IRONWORK_Y, z + up - 0.015),
                font=SLATE_FONT,
                rotation=(90, 0, 180),
                depth=0.018,
            )
        )
    return parts
