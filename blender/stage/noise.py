"""Noise for the shape of uneven things: snow, plaster, cloth."""

from mathutils import Vector, noise

from stage.mesh import Vec3


def fractal_noise(point: Vec3, octaves: int) -> float:
    """Layers of noise around 0, each twice as fine and half as strong as the one before."""
    position = Vector(point)
    total, strength = 0.0, 1.0
    for _ in range(octaves):
        total += strength * noise.noise(position)
        position = position * 2 + Vector((17.1, 3.7, 9.2))
        strength *= 0.5
    return total
