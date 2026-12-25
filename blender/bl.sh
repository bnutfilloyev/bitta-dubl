#!/bin/sh
# Runs a set script in Blender without a window: ./bl.sh set_rail.py bake
# Two Blenders at once crash the graphics driver of a Mac, so there the second one waits.
set -eu

if [ $# -eq 0 ]; then
  echo "usage: ./bl.sh <set script> [preview|bake]" >&2
  exit 64
fi

cd "$(dirname "$0")"
script=$1
shift
set -- blender --background --factory-startup --quiet --python-exit-code 1 \
  --python "$script" -- "$@"
if command -v lockf >/dev/null; then
  set -- lockf -k "${TMPDIR:-/tmp}/bitta-dubl-blender.lock" "$@"
fi
exec "$@"
