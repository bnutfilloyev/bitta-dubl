"""Quick test pictures along the camera path."""

from collections.abc import Sequence

import bpy

from stage.camera import CameraPath
from stage.paths import OUTPUT


def render_preview(
    name: str,
    camera: CameraPath,
    times: Sequence[float],
    *,
    resolution: tuple[int, int] = (960, 540),
    samples: int,
) -> None:
    """Writes out/<name>/preview_0.png and so on, one picture for each moment of the path."""
    scene = bpy.context.scene
    scene.render.resolution_x, scene.render.resolution_y = resolution
    scene.cycles.samples = samples
    for i, t in enumerate(times):
        camera.place_camera(t)
        scene.render.filepath = str(OUTPUT / name / f"preview_{i}.png")
        bpy.ops.render.render(write_still=True)
        print("Rendered", scene.render.filepath, flush=True)
