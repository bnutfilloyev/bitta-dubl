"""Materials of the sets. All are procedural, so nothing needs UV coordinates before the bake."""

from typing import NamedTuple

from bpy.types import Material

from stage.surface import Color, Input, Surface, Value, scaled


def flat(name: str, color: Color, roughness: float, **inputs: Input) -> Material:
    """One even colour. More shader inputs can be given by name, for example coat=0.6."""
    surface = Surface(name)
    surface.set(color=color, roughness=roughness, **inputs)
    return surface.material


def emissive(name: str, color: Color, strength: float) -> Material:
    surface = Surface(name)
    surface.set(color=(0, 0, 0), emission=color, emission_strength=strength)
    return surface.material


class WoodGrain(NamedTuple):
    color: Value
    grain: Value
    fibres: Value


def wood_grain(
    surface: Surface, color: Color, axis: str, *, scale: float = 1, at: Value | None = None
) -> WoodGrain:
    """Bare wood with the grain along an axis."""
    along_grain = tuple(1.2 if letter == axis else 14 for letter in "xyz")
    grain = surface.noise(1.4 * scale, 10, 0.65, at=at, stretch=along_grain, distortion=1.6)
    fibres = surface.noise(6 * scale, 6, 0.7, at=at, stretch=along_grain)
    base = surface.ramp(
        grain, [(0.25, scaled(color, 0.35)), (0.5, color), (0.75, scaled(color, 1.7))]
    )
    streaks = surface.ramp(fibres, [(0.3, scaled(color, 0.4)), (0.7, scaled(color, 1.5))])
    return WoodGrain(surface.mix(0.35, base, streaks), grain, fibres)


def wood(
    name: str,
    color: Color,
    roughness: float,
    *,
    wear: float,
    scale: float = 1,
    axis: str = "x",
    relief: tuple[float, float] = (0.25, 0.006),
) -> Material:
    """Wood with the grain along an axis and lighter, worn edges. The relief of the fibres is a
    strength from 0 to 1 and a depth in metres."""
    surface = Surface(name)
    base, grain, fibres = wood_grain(surface, color, axis, scale=scale)
    surface.set(
        color=surface.mix(surface.worn_edges() * wear, base, scaled(color, 2.4)),
        roughness=surface.ramp(grain, [(0, roughness - 0.15), (1, roughness + 0.2)]),
    )
    surface.bump(fibres, *relief)
    return surface.material


def paint(
    name: str,
    color: Color,
    roughness: float,
    *,
    wear: float = 0.5,
    under: Color = (0.35, 0.33, 0.3),
    dirt: float = 0.5,
    scale: float = 1,
) -> Material:
    """Old paint, chipped along the edges down to the material under it."""
    surface = Surface(name)
    clouds = surface.noise(1.3 * scale)
    spots = surface.noise(9 * scale, 10, 0.7)
    dirty = surface.mix(clouds * (0.5 * dirt), color, scaled(color, 0.45))
    chips = surface.ramp(
        surface.worn_edges(0.49, 0.60) * 0.7 + spots * 0.5, [(0.62, 0.0), (0.68, 1.0)]
    )
    surface.set(
        color=surface.mix(chips * wear, dirty, under),
        roughness=surface.ramp(spots, [(0.2, roughness - 0.1), (0.8, min(1.0, roughness + 0.18))]),
    )
    surface.bump(spots, 0.18, 0.006)
    return surface.material


def plaster(
    name: str,
    color: Color,
    roughness: float,
    *,
    scale: float = 1,
    cracks: float = 0.6,
) -> Material:
    surface = Surface(name)
    clouds = surface.noise(0.9 * scale, 10, 0.62)
    grains = surface.noise(22 * scale, 8, 0.7)
    wide_cracks = surface.cracks(1.5 * scale, width=0.010, cover=0.52)
    fine_cracks = surface.cracks(6 * scale, width=0.014, cover=0.40)
    crack = surface.maximum(wide_cracks, fine_cracks * 0.6) * cracks
    base = surface.ramp(
        clouds, [(0.25, scaled(color, 0.55)), (0.55, color), (0.8, scaled(color, 1.22))]
    )
    speckles = surface.ramp(grains, [(0.3, scaled(color, 0.6)), (0.7, scaled(color, 1.3))])
    surface.set(
        color=surface.mix(crack, surface.mix(0.18, base, speckles), scaled(color, 0.16)),
        roughness=roughness,
    )
    surface.bump(clouds * 0.6 + grains * 0.25 - crack, 0.55, 0.03)
    return surface.material


def metal(name: str, color: Color, roughness: float, *, wear: float = 0.5) -> Material:
    surface = Surface(name)
    clouds = surface.noise(7, 8, 0.65)
    smears = surface.noise(3, 8, 0.7)
    dull = surface.mix(clouds * 0.55, color, scaled(color, 0.4))
    surface.set(
        color=surface.mix(surface.worn_edges() * wear, dull, scaled(color, 1.6)),
        metallic=1,
        roughness=surface.ramp(
            smears, [(0.25, max(0.05, roughness - 0.15)), (0.8, roughness + 0.22)]
        ),
    )
    surface.bump(clouds, 0.06, 0.003)
    return surface.material


def fabric(
    name: str,
    color: Color,
    roughness: float = 0.95,
    *,
    weave: float = 260,
    sheen: float = 0.3,
) -> Material:
    surface = Surface(name)
    clouds = surface.noise(3, 6)
    inputs = {"Vector": surface.object_position(), "Scale": weave}
    threads = surface.node("TexWave", inputs, output="Fac")
    surface.set(
        color=surface.mix(clouds * 0.5, color, scaled(color, 0.5)),
        roughness=roughness,
        sheen=sheen,
    )
    surface.bump(threads, 0.12, 0.002)
    return surface.material


def concrete(name: str, color: Color, roughness: float) -> Material:
    """Polished studio floor with drag marks along x."""
    surface = Surface(name)
    clouds = surface.noise(0.35, 12, 0.62)
    spots = surface.noise(5, 12, 0.72)
    drag_marks = surface.noise(1.1, 8, 0.8, stretch=(1, 22, 1), distortion=0.4)
    base = surface.ramp(clouds, [(0.3, scaled(color, 0.55)), (0.7, scaled(color, 1.7))])
    stains = surface.ramp(spots, [(0.35, scaled(color, 0.5)), (0.7, scaled(color, 2.1))])
    scratched = surface.ramp(drag_marks, [(0.62, 0.0), (0.68, 0.5)])
    surface.set(
        color=surface.mix(scratched, surface.mix(0.35, base, stains), scaled(color, 3.2)),
        roughness=surface.ramp(clouds, [(0.25, roughness - 0.14), (0.75, roughness + 0.25)]),
    )
    surface.bump(spots, 0.12, 0.006)
    return surface.material


def paper(name: str, color: Color) -> Material:
    surface = Surface(name)
    clouds = surface.noise(4)
    surface.set(color=surface.mix(clouds * 0.5, color, scaled(color, 0.7)), roughness=0.85)
    return surface.material
