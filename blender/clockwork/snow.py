"""Snow that lies along edges, and icicles under them."""

import math
from random import Random

from bpy.types import Object
from mathutils import Vector, noise

from clockwork.frame import GIRDER_TOP, GIRDER_Y
from clockwork.gallery import GATE, RAIL_Y, SPANS, STAIRS_LEFT, STAIRS_RIGHT, step_center
from clockwork.materials import ice, snow
from clockwork.tower import BEAM_BOTTOM, BEAM_TOP, ROOF_BEAMS
from stage.easing import smoothstep
from stage.mesh import Vec3, grid_faces, mesh_object
from stage.noise import fractal_noise
from stage.shapes import lathe


def snow_ridge(
    start: Vec3,
    end: Vec3,
    width: float,
    height: float,
    *,
    seed: float,
    cover: float,
    columns: int | None = None,
) -> Object:
    """Snow along a line with bare gaps: half of it is bare at a cover of 0, almost nothing at 1."""
    first, last = Vector(start), Vector(end)
    length = (last - first).length
    along = (last - first) / length
    across = Vector((-along.y, along.x, 0)).normalized()
    columns = columns or max(8, int(length / (0.028 if length < 4 else 0.06)))
    rows = 9
    vertices = []
    for i in range(columns + 1):
        t = i / columns
        patches = noise.noise((t * length * 1.1, seed * 7.3, 0))
        lumps = 0.5 + 0.5 * fractal_noise((t * length * 4, seed * 3.1, 1), 3)
        runs_out = min(1, t * length / 0.06, (1 - t) * length / 0.06)
        amount = smoothstep(min(1, max(0, (patches + cover) * 2.4)) * runs_out)
        crest = height * amount * (0.45 + 0.75 * lumps)
        half_width = width / 2 * (0.72 + 0.36 * lumps) * (0.15 + 0.85 * amount)
        for row in range(rows + 1):
            slope = math.pi * row / rows
            x, y, z = first.lerp(last, t) - across * (math.cos(slope) * half_width)
            grain = 0.16 * crest * noise.noise((x * 26, y * 26, seed))
            grain += 0.10 * crest * noise.noise((x * 70, y * 70, seed))
            z += crest * math.sin(slope) ** 0.62 + grain * math.sin(slope) - 0.004
            if row in (0, rows):
                # the rim sinks into the wood, so that no gap shows under it
                z -= 0.030 * amount * height / 0.08
            vertices.append((x, y + grain * 0.6, z))
    faces = grid_faces(columns + 1, rows + 1, flipped=True)
    return mesh_object("snow", vertices, faces, snow(), smooth_angle=180)


def snow_on_beams() -> list[Object]:
    return [
        snow_ridge(
            (-6.5, y, BEAM_TOP),
            (6.5, y, BEAM_TOP),
            width * 1.12,
            0.13,
            seed=y,
            cover=0.5,
            columns=160,
        )
        for y, width in ROOF_BEAMS
    ]


def snow_on_girder() -> Object:
    left, right = (-4.9, GIRDER_Y, GIRDER_TOP), (4.5, GIRDER_Y, GIRDER_TOP)
    return snow_ridge(left, right, 0.17, 0.075, seed=2, cover=0.5)


def snow_on_rails() -> list[Object]:
    y = RAIL_Y - 0.01
    ridges = []
    for i, span in enumerate(SPANS):
        if span == GATE:
            continue
        left, right = span[0] + 0.04, span[1] - 0.04
        upper = (left, y, 1.843), (right, y, 1.843)
        lower = (left, y, 1.393), (right, y, 1.393)
        ridges += [
            snow_ridge(*upper, 0.062, 0.055, seed=i + 11, cover=0.42),
            snow_ridge(*lower, 0.058, 0.032, seed=i + 31, cover=0.25),
        ]
    return ridges


def snow_on_stairs() -> list[Object]:
    ridges = []
    for step in range(3):
        _, y, z = step_center(step)
        left = (STAIRS_LEFT + 0.03, y - 0.03, z + 0.025)
        right = (STAIRS_RIGHT - 0.03, y - 0.03, z + 0.025)
        ridges.append(snow_ridge(left, right, 0.27, 0.055, seed=step + 51, cover=0.75))
    return ridges


def icicles_on_beams() -> list[Object]:
    """Along the lower front edges of the first two beams."""
    chance = Random(3)
    fronts = [y - width / 2 + 0.02 for y, width in ROOF_BEAMS[:2]]
    icicles = []
    for _ in range(46):
        x, y = chance.uniform(-6, 6), chance.choice(fronts)
        length = chance.uniform(0.08, 0.42) * chance.random() ** 0.5
        radius = chance.uniform(0.010, 0.022)
        icicles.append(_icicle((x, y, BEAM_BOTTOM + 0.01), length, radius, chance))
    return icicles


def icicles_on_girder() -> list[Object]:
    chance = Random(14)
    icicles = []
    for _ in range(30):
        x = chance.uniform(-4.6, 4.2)
        length, radius = chance.uniform(0.05, 0.22), chance.uniform(0.007, 0.014)
        icicles.append(_icicle((x, GIRDER_Y - 0.07, 1.22), length, radius, chance))
    return icicles


def icicles_on_rails() -> list[Object]:
    chance = Random(8)
    gate_left, gate_right = GATE
    icicles = []
    for _ in range(16):
        x = chance.uniform(-3.4, 3.6)
        if gate_left <= x <= gate_right:
            continue
        length, radius = chance.uniform(0.03, 0.13), chance.uniform(0.004, 0.008)
        icicles.append(_icicle((x, RAIL_Y - 0.025, 1.762), length, radius, chance))
    return icicles


def _icicle(top: Vec3, length: float, radius: float, chance: Random) -> Object:
    profile = [
        (0, 0),
        (radius, 0),
        (radius * 0.8, -length * 0.25),
        (radius * 0.5, -length * 0.55),
        (radius * 0.22, -length * 0.85),
        (0, -length),
    ]
    lean = (chance.uniform(-2, 2), chance.uniform(-2, 2), 0)
    return lathe("icicle", profile, ice(), top, rotation=lean, segments=9, smooth_angle=180)
