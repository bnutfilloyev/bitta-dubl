# Adding a scene

This guide builds the smallest scene that works: a red ball rises from its box, hangs in the air and comes back. It takes three new files and a few lines in three others. Rebuild it once, then use it as the pattern for your own.

![The finished example](ball.jpg)

You need Blender 5.2 with the `blender` command on your PATH. All commands run from the root of the repository.

## Three ideas

- The **id** names the scene everywhere, here `ball`: the Blender script, the baked files, the scene code and the chapter.
- **Baking** writes light and shadow into textures. The browser only shows them, so ten baked lamps cost no more than one.
- **`t`** is the place of the visitor inside the scene, from 0 to 1. It falls when they scroll back.

## 1. Build the set

`blender/set_ball.py`

```python
"""A red ball on a wooden box. The smallest set that works."""

import sys
from pathlib import Path

# Blender does not look for modules beside the script
sys.path.insert(0, str(Path(__file__).parent))

from stage.camera import CameraKey, CameraPath
from stage.command import wants_bake
from stage.export import Part, bake_set
from stage.lights import area_light, spot_light
from stage.materials import paint, plaster
from stage.preview import render_preview
from stage.props import apple_box, light_stand, tape_mark
from stage.scene import new_scene
from stage.scenery import flat_wall, stage_floor
from stage.shapes import sphere

BALL = (0, 5.6, 0.74)
# just in front of the lens, or the housing would keep the light in
LAMP = (-2.34, 3.44, 2.41)

CAMERA = CameraPath(
    CameraKey(0, pos=(-7.4, -4.6, 2.3), look=(-1.5, 6, 1.6), fov=40),
    CameraKey(0.4, pos=(-0.5, 0.4, 1.6), look=(0, 5.6, 0.9), fov=38),
    CameraKey(0.7, pos=(1.4, 1.2, 1.2), look=(0.1, 5.6, 1.0), fov=36),
    CameraKey(1, pos=(5.6, -2.6, 2.1), look=(6.4, 7, 1.5), fov=42),
)


def main() -> None:
    new_scene(world=(0.004, 0.0045, 0.006))
    floor = stage_floor()
    wall = flat_wall("wall", (8, 4), (0, 9, 0), face=plaster("wall", (0.16, 0.3, 0.34), 0.8))
    box = apple_box((0, 5.6, 0), turn=12, height=0.5)
    ball = sphere("ball", 0.24, paint("red", (0.62, 0.05, 0.03), 0.3), BALL)
    equipment = [
        *light_stand((-2.6, 3.2, 0), 2.6, BALL, size=0.35),
        *tape_mark((1, 3.6), "BALL"),
    ]
    spot_light(LAMP, BALL, 700, (1, 0.86, 0.68), angle=48, blend=0.5, radius=0.08)
    area_light((3.5, 3, 4), (0, 6.5, 1), 90, (2, 2), (0.5, 0.7, 1))

    if wants_bake():
        parts = {
            "room": Part([floor, *wall.face, *wall.frame], 1024),
            "props": Part([box, *equipment], 1024),
            "ball": Part([ball], 512, pivot=BALL),
        }
        bake_set("ball", CAMERA, parts, anchors={"ball": BALL}, samples=24, camera_time=0.5)
    else:
        render_preview("ball", CAMERA, (0, 0.4, 0.7), samples=24)


if __name__ == "__main__":
    main()
```

Try the camera first. This writes three quick pictures to `blender/out/ball`:

```bash
./blender/bl.sh set_ball.py preview
```

When they look right, bake the set and pack it for the web. The example takes about 15 seconds on an Apple silicon computer, a full set takes minutes.

```bash
./blender/bl.sh set_ball.py bake
npm run pack-set -- ball
```

**Space.** One unit is a metre and z points up. The origin lies on the floor under the rail, and the set stands behind it, towards +y. Keep it within x -7.5 to 7.5, y 1 to 15 and 8 metres of height. Leave y -6 to 1 free for the camera.

**Parts.** A part is a group of objects that shares one mesh and one texture. Give what the camera passes closely a larger texture, up to 2048. A part with a `pivot` can move, the others stand still.

**Anchors** are named points that the scene code needs, such as the place of a lamp.

**Quality.** 24 samples are enough for a test. The sets in this repository use 80 to 128. Reflections are frozen as the camera sees them at `camera_time`, so name the most important moment of the shot.

**Camera.** Keep the first and the last key of the example. They lead smoothly from the previous set and to the next one.

## 2. Bring it to life

`src/scenes/ball/index.ts`

```ts
import { Glow } from '../../effects/glow';
import { plateau } from '../../engine/math';
import type { SceneDef } from '../../engine/types';

/** The ball rises from its box, hangs in the air and comes back. */
export const ball: SceneDef = {
  id: 'ball',
  length: 2.6,
  exposure: 1.2,
  grade: { saturation: 1.05 },
  setup({ group, nodes, anchors }) {
    const { dyn_ball } = nodes;
    const restingHeight = dyn_ball.position.y;
    const halo = new Glow(anchors.ball, 1.6, '#ff9a6a', 0.5);
    group.add(halo);

    return {
      update({ t, time, presence }) {
        const lift = plateau(t, 0.3, 0.5, 0.7, 0.88);
        const sway = 0.02 * Math.sin(time * 1.4);
        dyn_ball.position.y = restingHeight + lift * (0.55 + sway);
        halo.position.y = dyn_ball.position.y;
        halo.update(lift * presence);
      },
    };
  },
};
```

- `length` is how many screens of scrolling the scene lasts.
- `nodes` holds the baked parts: `bake_room`, `bake_props` and, because it has a pivot, `dyn_ball`.
- In three.js y points up. Anchors and pivots are converted for you: `(x, y, z)` from Blender arrives as `(x, z, -y)`.
- Derive the story from `t` alone, then it also runs backwards. Use `time` for what never stops, such as swaying, dust or fire.
- `presence` fades from 0 to 1 while the camera arrives. Multiply every live light by it.
- `update` runs in every frame, so create objects in `setup`.
- Scale the number of particles by `quality.particles`.

`src/effects` has beams, dust and glows. Set `camera` in the scene to try other camera keys without a new bake, and `uprightCamera` to give phones a camera move of their own.

## 3. Put it in the film

The ring has twelve places and the film uses all of them, so the ball takes the place of another scene. In `src/scenes/index.ts`, put `ball` where `classroom` stands, in the import and in the list:

```ts
import { ball } from './ball';

export const SCENES: SceneDef[] = [
  cinema,
  studio,
  magicCap,
  clockwork,
  giant,
  ball,
  screenWall,
  // and the rest
];
```

Its chapter goes to `src/content/chapters/ball.ts`. The four numbers say when a caption comes in, stands still, starts to leave and is gone, in `t`. The other kinds of captions are in [`types.ts`](../src/content/types.ts).

```ts
import type { Chapter } from '../types';

export const ball: Chapter = {
  id: 'ball',
  name: 'Red ball',
  accent: '#ff7a5a',
  captions: [
    {
      kind: 'subtitle',
      at: [0.1, 0.15, 0.27, 0.32],
      text: 'This ball is about to rise.',
    },
  ],
};
```

Put it into `src/content/chapters.ts` as well, in place of `classroom` in the import and in the list.

The drone, the air and the strings of a scene are its entry in `src/audio/moods.ts`. Copy one, call it `ball` and change the notes. Without an entry the scene sounds like the cinema, and `npm test` reminds you of it.

## 4. Look at it

Start the film with `npm run dev`. In a second terminal, take a picture of any moment:

```bash
npm run screenshot -- ball 0.6 ball.png
npm run screenshot -- ball 0.6 ball-phone.png --phone
```

The tool also prints every error and warning of the browser.

## Good to know

- Light and shadow are baked. If the ball turned by 180 degrees, its dark side would face the lamp, and its shadow stays on the box while it rises. Small moves hide this well.
- A lamp stand is only a prop. The light itself is a `spot_light` just in front of its lens.
- On a Mac `blender/bl.sh` lets a second Blender wait for the first, because two at once crash the graphics driver. The Blender scripts have only been tried on macOS.
- Browsers without WebGL show a still of each scene. While the film is running, `npm run stills` takes all of them again, and the picture for shared links as well. That picture shows the magic cap. If your film has none, change `PREVIEW_SCENE` in `tools/stills.ts` first.
- The end-to-end tests expect a still of every scene, and they play `cinema`, `studio`, `magic-cap` and `clockwork` by name. If you replace one of these, change its tests as well.
- The larger scenes share one pattern: `layout.ts` says where things stand, `cues.ts` turns `t` into the story, `moment.ts` adds what the parts need to know about one frame, `shared-uniforms.ts` holds the values that most shaders read, and `chunks.ts` registers the GLSL that they include. A part takes what it needs in this order: context, layout, shared uniforms, quality.
- `set_rail.py` is the only set in a single file, so read it first. In the studio (`blender/studio/live_light.py`) one room is baked under several lights that the browser mixes.
