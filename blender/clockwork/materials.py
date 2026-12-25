"""Old metal, weathered wood, stone and snow."""

from functools import cache

from bpy.types import Material

from stage.materials import flat, plaster, wood
from stage.surface import Color, Surface, scaled


def aged_metal(
    name: str,
    color: Color,
    grime: Color,
    rust: Color,
    roughness: float,
    *,
    metallic: float,
    rusting: float,
    scale: float = 1,
) -> Material:
    """Polished edges, grime in the hollows and blooms of rust or verdigris.

    Keep it rough: reflections are frozen in the bake, and on a mirror everybody would see that.
    """
    surface = Surface(name)
    blotches = surface.noise(2.1 * scale, 9, 0.66)
    grains = surface.noise(13 * scale, 9, 0.7)
    streaks = surface.noise(4 * scale, 6, 0.7, stretch=(1, 1, 9))
    base = surface.ramp(blotches, [(0.28, grime), (0.62, color)])
    spots = surface.ramp(grains, [(0.3, grime), (0.7, scaled(color, 1.35))])
    blooms = surface.ramp(blotches * 0.6 + grains * 0.45, [(0.52, 0.0), (0.64, 1.0)])
    rusted = surface.mix(blooms * rusting, surface.mix(0.35, base, spots), rust)
    bare_metal = tuple(min(1, channel * 1.9) for channel in color)
    surface.set(
        color=surface.mix(surface.worn_edges(0.50, 0.58) * 0.65, rusted, bare_metal),
        metallic=surface.ramp(blooms, [(0, metallic), (1, metallic * (1 - 0.75 * rusting))]),
        roughness=surface.ramp(streaks, [(0.25, roughness - 0.10), (0.75, roughness + 0.22)]),
    )
    surface.bump(grains, 0.22, 0.006)
    return surface.material


def snow_dusted(
    material: Material, amount: float = 0.8, *, start: float = 0.45, full: float = 0.9
) -> Material:
    """Puts snow on what faces up. `start` and `full` are heights of the normal, 1 is level."""
    surface = Surface(material)
    facing_up = surface.component(surface.world_normal(), "Z")
    patches = surface.noise(7, 8, 0.5, at=surface.world_position())
    cover = surface.smooth_range(facing_up, start, full) * surface.smooth_range(patches, 0.38, 0.60)
    cover = cover * amount
    metallic = {0: cover, 2: surface.get("metallic"), 3: 0.0}
    surface.set(
        color=surface.mix(cover, surface.get("color"), (0.80, 0.86, 0.90)),
        metallic=surface.node("Mix", metallic, data_type="FLOAT"),
    )
    return surface.material


@cache
def iron() -> Material:
    color, grime, rust = (0.15, 0.17, 0.18), (0.035, 0.040, 0.044), (0.15, 0.060, 0.028)
    return aged_metal("iron", color, grime, rust, 0.48, metallic=0.72, rusting=0.50)


@cache
def light_iron() -> Material:
    color, grime, rust = (0.25, 0.27, 0.285), (0.065, 0.072, 0.078), (0.19, 0.082, 0.04)
    return aged_metal("light iron", color, grime, rust, 0.42, metallic=0.75, rusting=0.36)


@cache
def frosty_iron() -> Material:
    color, grime, rust = (0.13, 0.148, 0.158), (0.032, 0.037, 0.041), (0.15, 0.060, 0.028)
    return snow_dusted(
        aged_metal("frosty iron", color, grime, rust, 0.50, metallic=0.65, rusting=0.5)
    )


@cache
def black_iron() -> Material:
    color, grime, rust = (0.085, 0.095, 0.10), (0.022, 0.026, 0.029), (0.10, 0.045, 0.022)
    return aged_metal("black iron", color, grime, rust, 0.5, metallic=0.6, rusting=0.35)


@cache
def brass() -> Material:
    color, grime, verdigris = (0.62, 0.315, 0.125), (0.115, 0.055, 0.024), (0.095, 0.090, 0.062)
    return aged_metal("brass", color, grime, verdigris, 0.40, metallic=0.82, rusting=0.55)


@cache
def dark_brass() -> Material:
    color, grime, verdigris = (0.43, 0.215, 0.088), (0.085, 0.042, 0.019), (0.080, 0.075, 0.052)
    return aged_metal("dark brass", color, grime, verdigris, 0.46, metallic=0.8, rusting=0.58)


@cache
def snowy_wood(axis: str) -> Material:
    """Grey timber with a deep grain along an axis and snow on top."""
    upright = axis == "z"
    color = (0.112, 0.085, 0.063) if upright else (0.120, 0.092, 0.070)
    timber = wood(f"old wood {axis}", color, 0.72, wear=0.55, axis=axis, relief=(0.75, 0.012))
    return snow_dusted(timber, 0.8 if upright else 0.9)


@cache
def stones() -> list[Material]:
    """Four shades, so that the blocks of a wall can be told apart."""
    colors = (
        (0.185, 0.200, 0.200),
        (0.130, 0.152, 0.160),
        (0.255, 0.250, 0.232),
        (0.092, 0.115, 0.125),
    )
    return [
        snow_dusted(
            plaster(f"stone {i}", color, 0.92, scale=1.5, cracks=0.22), 0.55, start=0.50, full=0.95
        )
        for i, color in enumerate(colors)
    ]


@cache
def mortar() -> Material:
    return plaster("mortar", (0.15, 0.175, 0.185), 0.95, scale=2.5, cracks=0.2)


@cache
def snow() -> Material:
    surface = Surface("snow")
    hollows = surface.noise(3, 8, 0.6)
    crystals = surface.noise(60, 8, 0.75)
    surface.set(
        color=surface.ramp(hollows, [(0.3, (0.66, 0.74, 0.80)), (0.7, (0.90, 0.93, 0.95))]),
        roughness=0.62,
        specular=0.35,
    )
    surface.bump(hollows * 0.5 + crystals * 0.35, 0.5, 0.012)
    return surface.material


@cache
def ice() -> Material:
    return flat("ice", (0.55, 0.74, 0.82), 0.18, specular=0.9)
