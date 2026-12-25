"""Lamps. Power is in watts, `aim` is the point a lamp looks at, the radius softens shadows."""

import math

import bpy
from bpy.types import Object
from mathutils import Vector

from stage.mesh import Vec3, add_object, look_along
from stage.surface import Color


def spot_light(
    location: Vec3,
    aim: Vec3,
    power: float,
    color: Color,
    *,
    angle: float,
    blend: float,
    radius: float,
) -> Object:
    """The angle is the whole cone in degrees, `blend` the soft part of its edge."""
    lamp = _lamp("SPOT", location, power, color)
    lamp.data.spot_size = math.radians(angle)
    lamp.data.spot_blend = blend
    lamp.data.shadow_soft_size = radius
    return _aimed(lamp, aim)


def area_light(
    location: Vec3,
    aim: Vec3,
    power: float,
    size: tuple[float, float],
    color: Color = (1, 1, 1),
) -> Object:
    lamp = _lamp("AREA", location, power, color)
    lamp.data.shape = "RECTANGLE"
    lamp.data.size, lamp.data.size_y = size
    return _aimed(lamp, aim)


def point_light(location: Vec3, power: float, color: Color, *, radius: float) -> Object:
    lamp = _lamp("POINT", location, power, color)
    lamp.data.shadow_soft_size = radius
    return lamp


def _lamp(kind: str, location: Vec3, power: float, color: Color) -> Object:
    data = bpy.data.lights.new(kind.lower(), kind)
    data.energy = power
    data.color = color
    lamp = add_object(data.name, data)
    lamp.location = location
    return lamp


def _aimed(lamp: Object, aim: Vec3) -> Object:
    lamp.rotation_euler = look_along(Vector(aim) - lamp.location).to_euler()
    return lamp
