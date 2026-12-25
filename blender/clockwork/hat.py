"""A child's red hat, knitted by hand. It hangs from the knob of the lever by its crown."""

import math

from bpy.types import Material, Object
from mathutils import Vector, noise

from clockwork.snow import snow_ridge
from stage.mesh import Vec3, displace, grid_faces, mesh_object, move
from stage.shapes import sphere
from stage.surface import Surface, scaled

RED = (0.62, 0.018, 0.022)
HEIGHT = 0.275
RADIUS = 0.142
STITCHES = 46
# share of the profile that belongs to the folded cuff
CUFF = 0.40

# vertex data with the place of a point in the knitting: stitch and row
KNIT = "knit"


def hat(knob: Vec3) -> list[Object]:
    x, y, z = knob
    pompon = sphere("pompon", 0.062, _pompon_wool(), (0.090, -0.040, 0.010), subdivisions=5)
    displace(pompon, _tufts)
    turned = move([_knitted_cap(), pompon], (0, 0, 0), (0, 0, -14))
    snow = snow_ridge(
        (x - 0.02, y - 0.015, z + 0.010),
        (x + 0.06, y - 0.025, z + 0.004),
        0.05,
        0.016,
        seed=90,
        cover=0.9,
        columns=10,
    )
    return [*move(turned, knob, (0, 7, 0)), snow]


def _tufts(point: Vector) -> Vector:
    length = 0.016 * noise.noise(point * 62) + 0.008 * noise.noise(point * 170)
    return point.normalized() * length


def _knitted_cap() -> Object:
    columns, rows = 224, 96
    vertices, knitting = [], []
    for row in range(rows + 1):
        t = row / rows
        height, radius = _profile(t)
        for i in range(columns):
            vertices.append(_cloth_point(math.tau * i / columns, t, height, radius))
            tightness = 1 if t > 0.45 else 0.45
            knitting += (i / columns * STITCHES, height * 78, tightness)
    faces = grid_faces(rows + 1, columns, closed_columns=True)
    cap = mesh_object("hat", vertices, faces, _red_wool(), smooth_angle=180)
    attribute = cap.data.attributes.new(KNIT, "FLOAT_VECTOR", "POINT")
    attribute.data.foreach_set("vector", knitting)
    return cap


def _profile(t: float) -> tuple[float, float]:
    """Height and width of the hat from the inner side of the cuff (0) to the crown (1)."""
    if t < 0.10:
        return 0.070 * (1 - t / 0.10), 0.93
    if t < 0.36:
        share = (t - 0.10) / 0.26
        return 0.074 * share - 0.006, 1.08 + 0.045 * math.sin(math.pi * share)
    if t < CUFF:
        share = (t - 0.36) / 0.04
        return 0.068 + 0.004 * math.sin(math.pi * share), 1.08 - 0.13 * share
    share = (t - CUFF) / (1 - CUFF)
    height = 0.066 + (HEIGHT - 0.066) * math.sin(share * math.pi / 2) ** 0.94
    return height, max(0, 1 - share**2.9) ** 0.62 * (1 - 0.10 * share)


def _cloth_point(angle: float, t: float, height: float, width: float) -> Vec3:
    """Falls in loose folds, deepest at the open end above the cuff."""
    rise = height / HEIGHT
    folds = 0.115 * math.cos(3 * angle + 1.1 + 1.2 * rise)
    folds += 0.075 * math.cos(5 * angle - 0.6 - 2 * rise)
    folds += 0.03 * math.cos(9 * angle + 4 * rise)
    looseness = 0.35 + 0.65 * min(1, rise * 2.2) if t > CUFF else 0.42
    radius = RADIUS * width * (1 + folds * (1 - 0.55 * rise) ** 1.4 * looseness)
    if t < CUFF:
        ribs = abs(math.sin(angle * STITCHES / 2)) - 0.5
        radius += 0.0060 * ribs
    x = radius * math.cos(angle) * 1.10 + 0.040 * rise * rise - 0.012 * math.sin(rise * 3)
    y = radius * math.sin(angle) * 0.84
    # the knob is inside the crown, a little below its top
    z = height - HEIGHT + 0.018
    z += (0.05 * x - 0.010 * math.cos(2 * angle + 0.4)) * (1 - rise)
    return x, y, z


def _red_wool() -> Material:
    """Rows of V-shaped stitches."""
    surface = Surface("knitted wool")
    place = surface.node("Attribute", output="Vector", attribute_name=KNIT)
    across = surface.math("FRACT", surface.component(place, "X")) - 0.5
    from_middle = abs(across)
    strand = 1 - abs(from_middle - 0.25) * 3.6
    slanted_row = surface.component(place, "Y") - from_middle * 1.3
    from_row = abs(surface.math("FRACT", slanted_row) - 0.5)
    stitch = strand * (1.05 - from_row * 1.35)
    fuzz = surface.noise(260, 6, 0.8)
    clouds = surface.noise(18, 6, 0.6)
    height = stitch + fuzz * 0.30
    gaps = surface.ramp(height, [(0.18, 1.0), (0.72, 0.0)])
    color = surface.mix(gaps, RED, scaled(RED, 0.20))
    surface.set(
        color=surface.mix(clouds * 0.35, color, scaled(RED, 0.55)),
        roughness=0.95,
        sheen=0.55,
        specular=0.15,
    )
    surface.bump(height, 1.0, 0.010)
    return surface.material


def _pompon_wool() -> Material:
    surface = Surface("pompon wool")
    fuzz = surface.noise(120, 6, 0.8)
    color = surface.ramp(fuzz, [(0.3, scaled(RED, 0.30)), (0.7, scaled(RED, 1.25))])
    surface.set(color=color, roughness=1, sheen=0.7)
    surface.bump(fuzz, 1, 0.012)
    return surface.material
