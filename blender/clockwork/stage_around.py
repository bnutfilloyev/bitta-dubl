"""What tells that this tower is only a set: lamps, a wind machine, cables and a bucket of snow."""

import math

from bpy.types import Material, Object

from clockwork.materials import black_iron, light_iron, snow
from clockwork.wheel_shapes import polar, turned
from stage.curves import tube
from stage.materials import paint
from stage.mesh import Vec3, move
from stage.props import apple_box, c_stand, cable, light_stand, sandbag, tape_mark
from stage.scenery import stage_floor
from stage.shapes import ALONG_Y, beam, box, cylinder, grid, lathe, torus

LEFT_LAMP = (-6.45, 2.1, 2.6)
RIGHT_LAMP = (5.75, 1.9, 2.75)


def stage_around() -> list[Object]:
    left_x, left_y, left_height = LEFT_LAMP
    right_x, right_y, right_height = RIGHT_LAMP
    cold, warm = (0.55, 0.84, 1), (1, 0.72, 0.42)
    wires = [(-4.8, 1.25), (-2.2, 1.5), (-0.4, 1.05), (2.2, 1.45), (4.2, 1.15)]
    return [
        stage_floor(),
        *light_stand(
            (left_x, left_y, 0), left_height, (-1.5, 9, 2.6), size=0.40, turn=20, color=cold
        ),
        *light_stand((right_x, right_y, 0), right_height, (2, 9, 3), size=0.46, color=warm),
        *c_stand((7.0, 3.3, 0), 2.5, 100, (0.55, 0.8)),
        *_wind_machine(),
        apple_box((4.0, 1.75, 0), 14),
        apple_box((4.03, 1.77, 0.2), -8),
        *_bucket_of_snow(),
        cable([(left_x, left_y), *wires, (right_x, right_y)]),
        *tape_mark((-1.9, 1.45), "SC 03"),
        sandbag((-4.8, 4.7, 0.08), 30),
        sandbag((5.6, 2.1, 0.08), 70),
    ]


def _bucket_of_snow() -> list[Object]:
    """Snow for the next take."""
    x, y = -4.35, 2.45
    outside = [(0, 0), (0.13, 0), (0.165, 0.30), (0.175, 0.305)]
    inside = [(0.16, 0.295), (0.128, 0.02), (0, 0.02)]
    heap = grid(
        "bucket snow",
        (0.26, 0.26),
        snow(),
        (x, y, 0.24),
        cells=(10, 10),
        height=lambda x, y: 0.06 * max(0, 1 - (x * x + y * y) / 0.018),
    )
    return [lathe("bucket", outside + inside, light_iron(), (x, y, 0), segments=36), heap]


def _wind_machine() -> list[Object]:
    """Big fan in a cage on its own stand, built facing -y."""
    teal = paint(
        "wind machine",
        (0.10, 0.20, 0.21),
        0.45,
        wear=0.7,
        under=(0.30, 0.30, 0.30),
        dirt=0.7,
        scale=2,
    )
    parts = [*_fan_cage(teal), *_motor_and_blades(teal), *_fan_stand()]
    return move(parts, (-5.35, 4.35, 1.19), (0, 0, 122))


def _fan_cage(teal: Material) -> list[Object]:
    front = [(0.52, -0.13), *((0.52 * share, -0.11) for share in (0.82, 0.62, 0.42, 0.22))]
    parts = [
        *(_cage_ring(radius, 0.008, y) for radius, y in front),
        torus("cage rim", 0.53, 0.016, teal, rotation=ALONG_Y, tube_segments=8),
        _cage_ring(0.52, 0.010, 0.13),
    ]
    wire = ((0.10, -0.16), (0.52, -0.13), (0.53, 0), (0.52, 0.13))
    for i in range(12):
        points = []
        for radius, y in wire:
            x, z = polar(radius, math.tau * i / 12)
            points.append((x, y, z))
        parts.append(tube("cage wire", points, 0.006, black_iron(), roundness=2, curved=False))
    return parts


def _cage_ring(radius: float, thickness: float, y: float) -> Object:
    return torus(
        "cage ring",
        radius,
        thickness,
        black_iron(),
        (0, y, 0),
        rotation=ALONG_Y,
        segments=56,
        tube_segments=6,
    )


def _motor_and_blades(teal: Material) -> list[Object]:
    parts = [
        cylinder(
            "motor", 0.12, 0.30, teal, (0, 0.16, 0), rotation=ALONG_Y, segments=32, bevel=0.02
        ),
        cylinder("fan hub", 0.07, 0.12, light_iron(), (0, -0.04, 0), rotation=ALONG_Y, segments=24),
    ]
    for i in range(4):
        size, center = (0.36, 0.012, 0.17), (0.25, 0, 0)
        blade = box("blade", size, light_iron(), center, rotation=(28, 0, 0), bevel=0.004)
        parts += move([blade], (0, -0.02, 0), turned(0.4 + i * math.pi / 2))
    return parts


def _fan_stand() -> list[Object]:
    side, axle, floor = 0.58, -0.95, -1.16
    crossbar = box("fan stand", (1.2, 0.05, 0.05), black_iron(), (0, 0, axle), bevel=0.006)
    arms = [((x, 0, 0), (x, 0, axle)) for x in (-side, side)]
    feet = [((x, -0.4, floor), (x, 0.4, floor)) for x in (-side, side)]
    legs = [((x, 0, axle), (x, 0, floor)) for x in (-side, side)]
    return [*_square_bars(arms), crossbar, *_square_bars([*feet, *legs])]


def _square_bars(lines: list[tuple[Vec3, Vec3]]) -> list[Object]:
    return [beam("fan stand", start, end, (0.05, 0.05), black_iron()) for start, end in lines]
