"""Node materials written as calculations: `dirt = noise * 0.6 + 0.2` adds the nodes for it."""

from collections.abc import Sequence

import bpy
from bpy.types import Material, NodeSocket

type Color = tuple[float, float, float]
type Input = Value | float | Color

_SHADER_INPUTS = {
    "color": "Base Color",
    "roughness": "Roughness",
    "metallic": "Metallic",
    "specular": "Specular IOR Level",
    "coat": "Coat Weight",
    "sheen": "Sheen Weight",
    "subsurface": "Subsurface Weight",
    "emission": "Emission Color",
    "emission_strength": "Emission Strength",
}


def scaled(color: Color, factor: float) -> Color:
    red, green, blue = color
    return red * factor, green * factor, blue * factor


class Value:
    """The output of a shader node. Arithmetic with it adds Math nodes."""

    def __init__(self, surface: "Surface", socket: NodeSocket) -> None:
        self.surface = surface
        self.socket = socket

    def __add__(self, other: Input) -> "Value":
        return self.surface.math("ADD", self, other)

    def __radd__(self, other: float) -> "Value":
        return self.surface.math("ADD", other, self)

    def __sub__(self, other: Input) -> "Value":
        return self.surface.math("SUBTRACT", self, other)

    def __rsub__(self, other: float) -> "Value":
        return self.surface.math("SUBTRACT", other, self)

    def __mul__(self, other: Input) -> "Value":
        return self.surface.math("MULTIPLY", self, other)

    def __rmul__(self, other: float) -> "Value":
        return self.surface.math("MULTIPLY", other, self)

    def __abs__(self) -> "Value":
        return self.surface.math("ABSOLUTE", self)


class Surface:
    """A material around one Principled shader, new or continued from a finished one."""

    def __init__(self, material: str | Material) -> None:
        if isinstance(material, str):
            material = bpy.data.materials.new(material)
        self.material = material
        self.tree = material.node_tree
        self.shader = self.tree.nodes["Principled BSDF"]

    def set(self, **inputs: Input) -> None:
        """Sets inputs of the shader: color, roughness, metallic, emission and so on."""
        for name, value in inputs.items():
            self.connect(value, self.shader.inputs[_SHADER_INPUTS[name]])

    def get(self, name: str) -> Input:
        """What an input of the shader is set to now."""
        socket = self.shader.inputs[_SHADER_INPUTS[name]]
        if socket.is_linked:
            return Value(self, socket.links[0].from_socket)
        return socket.default_value

    def bump(self, height: Value, strength: float, distance: float) -> None:
        inputs = {"Height": height, "Strength": strength, "Distance": distance}
        self.connect(self.node("Bump", inputs), self.shader.inputs["Normal"])

    def connect(self, value: Input, socket: NodeSocket) -> None:
        if isinstance(value, Value):
            self.tree.links.new(value.socket, socket)
        elif socket.type == "RGBA":
            socket.default_value = (*value[:3], 1)
        else:
            socket.default_value = value

    def node(
        self,
        kind: str,
        inputs: dict[str | int, Input] | None = None,
        output: str | int = 0,
        **settings: object,
    ) -> Value:
        """Adds the node `ShaderNode<kind>` and returns one of its outputs."""
        node = self.tree.nodes.new(f"ShaderNode{kind}")
        for name, setting in settings.items():
            setattr(node, name, setting)
        for key, value in (inputs or {}).items():
            self.connect(value, node.inputs[key])
        return Value(self, node.outputs[output])

    def math(self, operation: str, first: Input, second: Input | None = None) -> Value:
        inputs = {0: first} if second is None else {0: first, 1: second}
        return self.node("Math", inputs, operation=operation)

    def maximum(self, first: Input, second: Input) -> Value:
        return self.math("MAXIMUM", first, second)

    def object_position(self) -> Value:
        """Position in the object's own space. After the merge for the bake that is world space."""
        return self.node("TexCoord", output="Object")

    def world_position(self) -> Value:
        return self.node("NewGeometry", output="Position")

    def world_normal(self) -> Value:
        return self.node("NewGeometry", output="Normal")

    def component(self, vector: Value, axis: str) -> Value:
        """The "X", "Y" or "Z" part of a vector."""
        return self.node("SeparateXYZ", {0: vector}, output=axis)

    def noise(
        self,
        scale: float,
        detail: float = 8,
        roughness: float = 0.6,
        *,
        at: Value | None = None,
        stretch: tuple[float, float, float] | None = None,
        distortion: float = 0,
    ) -> Value:
        """Cloudy noise around 0.5. `stretch` is the frequency per axis: 1 along the grain of a
        board, 14 across it."""
        position = at or self.object_position()
        if stretch:
            position = self.node("Mapping", {"Vector": position, "Scale": stretch})
        inputs = {
            "Vector": position,
            "Scale": scale,
            "Detail": detail,
            "Roughness": roughness,
            "Distortion": distortion,
        }
        return self.node("TexNoise", inputs)

    def smooth_range(self, value: Value, start: float, end: float) -> Value:
        """0 below start, 1 above end, smooth between them. The range may also fall."""
        inputs = {"Value": value, "From Min": start, "From Max": end}
        return self.node("MapRange", inputs, interpolation_type="SMOOTHSTEP")

    def ramp(self, value: Value, stops: Sequence[tuple[float, float | Color]]) -> Value:
        """Colours along a value. A number instead of a colour is a grey."""
        node = self.tree.nodes.new("ShaderNodeValToRGB")
        self.connect(value, node.inputs[0])
        elements = node.color_ramp.elements
        while len(elements) < len(stops):
            elements.new(0.5)
        for element, (position, color) in zip(elements, stops, strict=True):
            element.position = position
            element.color = (*color, 1) if isinstance(color, tuple) else (color, color, color, 1)
        return Value(self, node.outputs["Color"])

    def mix(self, amount: Input, first: Input, second: Input) -> Value:
        """Colour between the first (amount 0) and the second (amount 1)."""
        # A and B of a colour mix are sockets 6 and 7, after those for numbers and vectors
        inputs = {0: amount, 6: first, 7: second}
        return self.node("Mix", inputs, output=2, data_type="RGBA")

    def worn_edges(self, start: float = 0.5, end: float = 0.56) -> Value:
        """Mask of the convex edges, where paint wears off first."""
        sharpness = self.node("NewGeometry", output="Pointiness")
        return self.node("MapRange", {"Value": sharpness, "From Min": start, "From Max": end})

    def cracks(self, scale: float, width: float, cover: float) -> Value:
        """Mask of hairline cracks: edges of warped cells, their width and presence vary."""
        position = self.object_position()
        cloud = {"Vector": position, "Scale": scale * 1.7, "Detail": 8}
        push = self.node("TexNoise", cloud, output="Color")
        push = self.node("VectorMath", {0: push, 1: (0.5, 0.5, 0.5)}, operation="SUBTRACT")
        push = self.node("VectorMath", {0: push, "Scale": 0.77 / scale}, operation="SCALE")
        warped = self.node("VectorMath", {0: position, 1: push}, operation="ADD")
        distance = self.node(
            "TexVoronoi", {"Vector": warped, "Scale": scale}, feature="DISTANCE_TO_EDGE"
        )
        presence = self.maximum(self.noise(scale * 0.55, 6) - (0.88 - cover), 0)
        inputs = {
            "Value": distance,
            "From Min": 0,
            "From Max": presence * (width * 7) + 1e-5,
            "To Min": 1,
            "To Max": 0,
        }
        return self.node("MapRange", inputs)
