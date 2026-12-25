"""Walls of rough blocks, laid course by course around a round opening."""

import math
from random import Random
from typing import NamedTuple

from bpy.types import Object
from mathutils import noise

from clockwork.materials import stones
from stage.mesh import Vec3, grid_faces, mesh_object, smooth

COURSE_HEIGHT = 0.56
# half the gap between two blocks
JOINT = 0.011


class Block(NamedTuple):
    left: float
    right: float
    bottom: float
    top: float

    def halves(self) -> tuple["Block", "Block"]:
        """Cuts the longer side."""
        left, right, bottom, top = self
        if right - left > (top - bottom) * 1.2:
            middle = (left + right) / 2
            return self._replace(right=middle), self._replace(left=middle)
        middle = (bottom + top) / 2
        return self._replace(top=middle), self._replace(bottom=middle)


class Opening(NamedTuple):
    x: float
    z: float
    radius: float

    def touches(self, block: Block) -> bool:
        x = min(max(self.x, block.left), block.right)
        z = min(max(self.z, block.bottom), block.top)
        return math.hypot(x - self.x, z - self.z) < self.radius

    def swallows(self, block: Block) -> bool:
        corners = [(x, z) for x in block[:2] for z in block[2:]]
        return all(math.hypot(x - self.x, z - self.z) < self.radius for x, z in corners)


class Masonry:
    """Blocks in the xz plane that face -y and end up in one mesh. The wall stands on z = 0."""

    def __init__(self, seed: int, opening: Opening | None = None) -> None:
        self.chance = Random(seed)
        self.opening = opening
        self.vertices: list[Vec3] = []
        self.faces: list[tuple[int, ...]] = []
        # which of the stones each face is made of
        self.shades: list[int] = []

    def lay_courses(self, width: float, height: float) -> None:
        bottom = 0
        while bottom < height - 0.05:
            rest = height - bottom
            course = min(COURSE_HEIGHT * self.chance.choice((0.62, 0.8, 1, 1.12, 1.3)), rest)
            if rest - course <= 0.12:
                course = rest
            x = -width / 2 - self.chance.uniform(0, 0.5)
            while x < width / 2:
                length = self.chance.uniform(0.55, 1.55) * (0.75 if course < 0.42 else 1)
                left, right = max(x, -width / 2), min(x + length, width / 2)
                if right - left > 0.09:
                    self.lay(Block(left, right, bottom, bottom + course))
                x += length
            bottom += course

    def lay(self, block: Block, cuts: int = 0) -> None:
        """At the opening a block is cut into smaller ones, up to three times."""
        if not self.opening or not self.opening.touches(block):
            self._add(block)
        elif cuts < 3 and not self.opening.swallows(block):
            for half in block.halves():
                self.lay(half, cuts + 1)

    def _add(self, block: Block) -> None:
        """Adds an uneven face. Its rim lies in the wall and the row before it is rounded off."""
        chance = self.chance
        left, right = block.left + JOINT, block.right - JOINT
        bottom, top = block.bottom + JOINT, block.top - JOINT
        depth, rounding = chance.uniform(0.05, 0.15), chance.uniform(0.022, 0.050)
        columns = max(2, round((right - left) / 0.135))
        rows = max(2, round((top - bottom) / 0.125))
        seed = chance.random() * 90
        shade = chance.choices((0, 1, 2, 3), (4, 4, 2, 3))[0]
        tilt_x, tilt_z = chance.uniform(-0.03, 0.03), chance.uniform(-0.03, 0.03)

        first = len(self.vertices)
        for row in range(-1, rows + 2):
            for column in range(-1, columns + 2):
                across = min(max(column, 0), columns) / columns
                up = min(max(row, 0), rows) / rows
                x, z = left + (right - left) * across, bottom + (top - bottom) * up
                inset = rounding * (0.6 + 0.8 * chance.random())
                if column in (-1, columns + 1) or row in (-1, rows + 1):
                    self.vertices.append((x, 0, z))
                    continue
                y = -depth - (across - 0.5) * tilt_x - (up - 0.5) * tilt_z
                y -= 0.030 * noise.noise((x * 3.2 + seed, z * 3.2, 0))
                y -= 0.014 * noise.noise((x * 11 + seed, z * 11, 0))
                # 1 at the left or lower edge, -1 at the right or upper one
                inward_x, inward_z = (across == 0) - (across == 1), (up == 0) - (up == 1)
                if inward_x or inward_z:
                    y += rounding * 0.9
                self.vertices.append((x + inward_x * inset, y, z + inward_z * inset))
        for face in grid_faces(rows + 3, columns + 3):
            self.faces.append(tuple(first + corner for corner in face))
            self.shades.append(shade)

    def build(self, name: str) -> Object:
        first, *others = stones()
        wall = mesh_object(name, self.vertices, self.faces, first)
        for stone in others:
            wall.data.materials.append(stone)
        wall.data.polygons.foreach_set("material_index", self.shades)
        smooth(wall, 38)
        return wall
