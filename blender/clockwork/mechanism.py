"""Everything that moves, grouped by the textures that the pieces share."""

from typing import NamedTuple

from bpy.types import Object

from clockwork.escapement import PENDULUM_PIVOT, escape_wheel, pendulum
from clockwork.hands import hour_hand, minute_hand
from clockwork.materials import brass, light_iron
from clockwork.train import (
    CANNON_PINION,
    GREAT_WHEEL,
    HOUR_WHEEL,
    LEFT_PINION,
    LEFT_WHEEL,
    LOWER_WHEEL,
    MINUTE_PINION,
    MOTION_PINION,
    MOTION_WHEEL,
    RIGHT_PINION,
    RIGHT_WHEEL,
    THIRD_WHEEL,
    UPPER_WHEEL,
    Depth,
    Gear,
)
from clockwork.weights import driving_weights
from clockwork.wheels import brass_wheel, cast_wheel, curved_wheel, pinion
from stage.mesh import Vec3


class Assembly(NamedTuple):
    """Pieces with one texture. The site cuts them apart by their depth and moves each one."""

    pivot: Vec3
    objects: list[Object]
    pieces: list[dict[str, object]]


def moving_parts() -> dict[str, Assembly]:
    """The keys are the names that the site knows."""
    return {
        "hands": _center(),
        "b": _right_side(),
        "c": _great_wheel(),
        "d": _left_side(),
        "e": _escapement(),
        "f": _lower_wheel_and_weights(),
        "pend": _pendulum(),
    }


def _center() -> Assembly:
    """Both hands and the wheels behind them."""
    return Assembly(
        _pivot(MINUTE_PINION, Depth.MINUTE_HAND),
        [
            *minute_hand(),
            *hour_hand(),
            *brass_wheel(HOUR_WHEEL, Depth.HOUR_WHEEL, 0.05, rim=1.7, spokes=5),
            *pinion(CANNON_PINION, Depth.MOTION_WHEEL, 0.06, light_iron()),
            *brass_wheel(
                MINUTE_PINION,
                Depth.MINUTE_PINION,
                0.15,
                rim=1.0,
                spokes=5,
                metal=light_iron(),
                trim=brass(),
            ),
        ],
        [
            _turning(MINUTE_PINION, Depth.MINUTE_HAND, Depth.MOTION_WHEEL, Depth.MINUTE_PINION),
            _turning(HOUR_WHEEL, Depth.HOUR_HAND, Depth.HOUR_WHEEL),
        ],
    )


def _right_side() -> Assembly:
    return Assembly(
        _pivot(RIGHT_WHEEL, Depth.MINUTE_PINION),
        [
            *brass_wheel(RIGHT_WHEEL, Depth.MINUTE_PINION, 0.12),
            *pinion(RIGHT_PINION, Depth.RIGHT_TRAIN, 0.19, brass()),
            *brass_wheel(MOTION_WHEEL, Depth.MOTION_WHEEL, 0.045, rim=1.7, spokes=5),
            *pinion(MOTION_PINION, Depth.HOUR_WHEEL, 0.06, light_iron()),
        ],
        [
            _turning(RIGHT_WHEEL, Depth.MINUTE_PINION, Depth.RIGHT_TRAIN),
            _turning(MOTION_WHEEL, Depth.MOTION_WHEEL, Depth.HOUR_WHEEL),
        ],
    )


def _great_wheel() -> Assembly:
    return Assembly(
        _pivot(GREAT_WHEEL, Depth.RIGHT_TRAIN),
        cast_wheel(GREAT_WHEEL, Depth.RIGHT_TRAIN, 0.17),
        [_turning(GREAT_WHEEL, Depth.RIGHT_TRAIN)],
    )


def _left_side() -> Assembly:
    """The upper wheel stands on the right but has room in this texture."""
    return Assembly(
        _pivot(LEFT_WHEEL, Depth.MINUTE_PINION),
        [
            *brass_wheel(LEFT_WHEEL, Depth.MINUTE_PINION, 0.12, spokes=5),
            *pinion(LEFT_PINION, Depth.LEFT_TRAIN, 0.18, brass()),
            *curved_wheel(UPPER_WHEEL, Depth.RIGHT_TRAIN, 0.15, rim=1.2, spokes=5),
        ],
        [
            _turning(LEFT_WHEEL, Depth.MINUTE_PINION, Depth.LEFT_TRAIN),
            _turning(UPPER_WHEEL, Depth.RIGHT_TRAIN),
        ],
    )


def _escapement() -> Assembly:
    return Assembly(
        _pivot(THIRD_WHEEL, Depth.LEFT_TRAIN),
        [*brass_wheel(THIRD_WHEEL, Depth.LEFT_TRAIN, 0.13), *escape_wheel()],
        [_turning(THIRD_WHEEL, Depth.LEFT_TRAIN, Depth.ESCAPEMENT)],
    )


def _lower_wheel_and_weights() -> Assembly:
    return Assembly(
        _pivot(LOWER_WHEEL, Depth.LEFT_TRAIN),
        [
            *curved_wheel(LOWER_WHEEL, Depth.LEFT_TRAIN, 0.15, rim=1.4, spokes=6),
            *driving_weights(),
        ],
        [_turning(LOWER_WHEEL, Depth.LEFT_TRAIN), {"depths": [Depth.WEIGHTS], "sinks": True}],
    )


def _pendulum() -> Assembly:
    x, y, z = PENDULUM_PIVOT
    return Assembly(PENDULUM_PIVOT, pendulum(), [{"depths": [y], "center": (x, z), "swings": True}])


def _pivot(gear: Gear, y: float) -> Vec3:
    x, z = gear.center
    return x, y, z


def _turning(gear: Gear, *depths: float) -> dict[str, object]:
    """What sits on the axle of a gear, as src/scenes/clockwork/mechanism/cut-part.ts reads it."""
    return {"depths": depths, "center": gear.center, "rate": gear.rate}
