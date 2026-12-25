"""Materials that several parts of the studio share.

Plastic and wood take their noise from world space: things of the same kind get different marks.
"""

from functools import cache

from bpy.types import Material

from stage.materials import fabric, flat, metal, paint, paper, wood_grain
from stage.surface import Color, Input, Surface, Value, scaled

DUST = (0.30, 0.28, 0.23)


def world_noise(
    surface: Surface,
    scale: float,
    detail: float,
    roughness: float,
    *,
    stretch: tuple[float, float, float] | None = None,
    distortion: float = 0,
) -> Value:
    return surface.noise(
        scale,
        detail,
        roughness,
        at=surface.world_position(),
        stretch=stretch,
        distortion=distortion,
    )


def _dusty(surface: Surface, color: Input, amount: float) -> Value:
    """Dust lies in patches on everything that faces up."""
    slope = surface.component(surface.world_normal(), "Z")
    patches = surface.smooth_range(world_noise(surface, 9, 8, 0.7), 0.30, 0.72)
    return surface.mix(surface.smooth_range(slope, 0.55, 0.98) * (patches * amount), color, DUST)


def plastic(
    name: str, color: Color, roughness: float, *, dust: float, wear: float = 0.35
) -> Material:
    """Grained plastic, rubbed lighter along the edges."""
    surface = Surface(name)
    clouds = world_noise(surface, 6, 8, 0.7)
    rubbed = tuple(min(1, channel * 1.9 + 0.05) for channel in color)
    uneven = surface.mix(clouds * 0.45, color, scaled(color, 0.55))
    worn = surface.mix(surface.worn_edges(0.50, 0.58) * wear, uneven, rubbed)
    surface.set(
        color=_dusty(surface, worn, dust),
        roughness=clouds * 0.22 + (roughness - 0.08),
    )
    surface.bump(world_noise(surface, 420, 2, 0.5), 0.10, 0.0012)
    return surface.material


def old_wood(
    name: str, color: Color, axis: str, roughness: float, *, wear: float, dust: float = 0.25
) -> Material:
    """Varnished wood with the grain along an axis, worn on the edges and in patches."""
    surface = Surface(name)
    base, _, fibres = wood_grain(surface, color, axis, at=surface.world_position())
    clouds = world_noise(surface, 1.7, 9, 0.68)
    rubbed = surface.maximum(
        surface.worn_edges(0.50, 0.57), surface.smooth_range(clouds, 0.60, 0.70)
    )
    worn = surface.mix(rubbed * wear, base, scaled(color, 2.6))
    surface.set(
        color=_dusty(surface, worn, dust),
        roughness=clouds * 0.35 + (roughness - 0.12),
    )
    surface.bump(fibres, 0.25, 0.004)
    return surface.material


@cache
def black_plastic() -> Material:
    return plastic("black plastic", (0.014, 0.014, 0.015), 0.38, dust=0.55)


@cache
def grey_plastic() -> Material:
    return plastic("grey plastic", (0.13, 0.135, 0.135), 0.45, dust=0.5)


@cache
def beige_plastic() -> Material:
    return plastic("beige plastic", (0.42, 0.38, 0.28), 0.5, dust=0.45, wear=0.2)


@cache
def silver_plastic() -> Material:
    return plastic("silver plastic", (0.25, 0.255, 0.26), 0.34, dust=0.4, wear=0.2)


@cache
def matt_black() -> Material:
    """For slots, vents and everything else that should look like a dark gap."""
    return flat("matt black", (0.006, 0.006, 0.007), 0.5)


@cache
def desk_varnish() -> Material:
    return old_wood("desk varnish", (0.150, 0.070, 0.028), "x", 0.27, wear=0.50, dust=0.07)


@cache
def brown_wood(axis: str) -> Material:
    return old_wood(f"brown wood {axis}", (0.24, 0.145, 0.075), axis, 0.5, wear=0.4)


@cache
def steel() -> Material:
    return metal("steel", (0.42, 0.42, 0.43), 0.32, wear=0.6)


@cache
def dark_steel() -> Material:
    return metal("dark steel", (0.07, 0.072, 0.075), 0.45, wear=0.7)


@cache
def chrome() -> Material:
    return metal("chrome", (0.62, 0.62, 0.64), 0.18)


@cache
def cable_rubber() -> Material:
    return flat("cable rubber", (0.008, 0.008, 0.009), 0.45)


@cache
def foam() -> Material:
    return fabric("foam", (0.03, 0.03, 0.032))


@cache
def yellowed_paper() -> Material:
    return paper("yellowed paper", (0.70, 0.66, 0.54))


@cache
def window_paint() -> Material:
    """Thick white oil paint, also on the radiator and its pipes."""
    return paint(
        "window paint",
        (0.52, 0.52, 0.45),
        0.42,
        wear=0.7,
        under=(0.30, 0.26, 0.20),
        dirt=0.7,
        scale=2,
    )
