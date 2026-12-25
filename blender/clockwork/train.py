"""The wheel train on paper: which gear drives which, where it stands and how fast it turns.

src/scenes/clockwork/mechanism/gear-train.ts describes the same train for the site.
"""

import math
from dataclasses import dataclass, replace

from clockwork.wheel_shapes import Point, polar

DIAL = (0, 11.6, 4.2)
DIAL_RADIUS = 2.5

PRESSURE_ANGLE = math.radians(20)
# both in modules: how deep the gaps reach below the pitch circle, and the play between two teeth
DEDENDUM = 1.22
BACKLASH = 0.035


class Depth:
    """The planes of the clock (y), from the dial towards the camera."""

    HOUR_HAND = 11.30
    MINUTE_HAND = 11.19
    HOUR_WHEEL = 11.05
    MOTION_WHEEL = 10.93
    MINUTE_PINION = 10.50
    LEFT_TRAIN = 10.00
    RIGHT_TRAIN = 9.70
    ESCAPEMENT = 9.52
    PENDULUM = 9.36
    WEIGHTS = 9.13


@dataclass(frozen=True)
class Gear:
    """A toothed wheel. Two gears run together if they have the same module."""

    center: Point
    teeth: int
    # pitch diameter divided by the number of teeth, in metres
    module: float
    # direction of the first tooth at rest
    phase: float
    # turns per turn of the minute hand, negative = the other way round
    rate: float

    @property
    def pitch_radius(self) -> float:
        return self.teeth * self.module / 2

    @property
    def root_radius(self) -> float:
        return self.pitch_radius - DEDENDUM * self.module

    def drives(self, teeth: int, direction: float) -> "Gear":
        """The gear that stands beside this one, in a direction given in degrees."""
        angle = math.radians(direction)
        x, z = polar((self.teeth + teeth) * self.module / 2, angle)
        # where the two touch, a tooth of one stands in a gap of the other
        turn = (self.teeth * (angle - self.phase) - math.pi) / teeth
        return Gear(
            center=(self.center[0] + x, self.center[1] + z),
            teeth=teeth,
            module=self.module,
            phase=angle + math.pi + turn,
            rate=-self.rate * self.teeth / teeth,
        )

    def on_arbor(self, teeth: int, module: float, phase: float) -> "Gear":
        """Another gear on the same arbor, so it turns just as fast."""
        return replace(self, teeth=teeth, module=module, phase=phase)


def involute_outline(
    teeth: int, module: float, phase: float = 0, *, flank_points: int, addendum: float = 1
) -> list[Point]:
    """Teeth with involute flanks, the shape that rolls on its partner without slipping."""
    pitch = teeth * module / 2
    base = pitch * math.cos(PRESSURE_ANGLE)
    root = pitch - DEDENDUM * module
    tip = pitch + addendum * module
    foot = max(base, root + 0.06 * module)

    def half_tooth(radius: float) -> float:
        """Half the angle that a tooth covers at a radius."""
        at_pitch = (math.pi / 2 - BACKLASH) / teeth
        return at_pitch + _involute(PRESSURE_ANGLE) - _involute(math.acos(base / radius))

    flank = [foot + (tip - foot) * (i / (flank_points - 1)) ** 0.85 for i in range(flank_points)]
    half_root = min(half_tooth(foot) + 0.2 * module / pitch, 0.96 * math.pi / teeth)
    outline = []
    for tooth in range(teeth):
        middle = phase + math.tau * tooth / teeth
        outline.append(polar(root, middle - half_root))
        outline += [polar(radius, middle - half_tooth(radius)) for radius in flank]
        outline += [polar(radius, middle + half_tooth(radius)) for radius in reversed(flank)]
        outline.append(polar(root, middle + half_root))
    return outline


def _involute(angle: float) -> float:
    return math.tan(angle) - angle


MINUTE_PINION = Gear(center=(DIAL[0], DIAL[2]), teeth=18, module=0.06, phase=0, rate=1)

# next to the dial: the hour hand turns twelve times slower than the minute hand
CANNON_PINION = MINUTE_PINION.on_arbor(teeth=12, module=0.025, phase=0)
MOTION_WHEEL = CANNON_PINION.drives(36, direction=160)
MOTION_PINION = MOTION_WHEEL.on_arbor(teeth=10, module=0.024, phase=0.05)
HOUR_WHEEL = MOTION_PINION.drives(40, direction=340)

RIGHT_WHEEL = MINUTE_PINION.drives(36, direction=-35)
RIGHT_PINION = RIGHT_WHEEL.on_arbor(teeth=14, module=0.08, phase=0.1)
GREAT_WHEEL = RIGHT_PINION.drives(56, direction=-10)
UPPER_WHEEL = GREAT_WHEEL.drives(24, direction=74)

LEFT_WHEEL = MINUTE_PINION.drives(30, direction=200)
LEFT_PINION = LEFT_WHEEL.on_arbor(teeth=12, module=0.07, phase=0.2)
THIRD_WHEEL = LEFT_PINION.drives(32, direction=150)
LOWER_WHEEL = THIRD_WHEEL.drives(44, direction=215)
