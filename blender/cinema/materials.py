"""Metals that the hall and the projector share."""

from functools import cache

from bpy.types import Material

from stage.materials import metal


@cache
def black_metal() -> Material:
    return metal("black metal", (0.035, 0.035, 0.037), 0.42, wear=0.7)


@cache
def brass() -> Material:
    return metal("brass", (0.62, 0.42, 0.16), 0.28, wear=0.7)
