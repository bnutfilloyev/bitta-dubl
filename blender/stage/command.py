"""The command line of a set script."""

import argparse
import sys


def wants_bake() -> bool:
    """True for `bake`, False for `preview` or nothing."""
    # what stands before the two dashes belongs to Blender
    words = sys.argv[sys.argv.index("--") + 1 :]
    parser = argparse.ArgumentParser(prog="./bl.sh <set script>")
    parser.add_argument("action", nargs="?", choices=("preview", "bake"), default="preview")
    return parser.parse_args(words).action == "bake"
