"""Where the Blender part of the project keeps its files."""

from pathlib import Path

ROOT = Path(__file__).parents[1]
OUTPUT = ROOT / "out"
TEXTURES = ROOT / "textures"
LETTERING_FONT = ROOT / "fonts" / "sofia780.ttf"

_MACOS_DIN = Path("/System/Library/Fonts/Supplemental/DIN Condensed Bold.ttf")
# narrow bold capitals like on film slates; only macOS has this font
SLATE_FONT = _MACOS_DIN if _MACOS_DIN.exists() else LETTERING_FONT
