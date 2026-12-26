# Bitta dubl

A 3D film for the browser, made as a gift for the Uzbek film director Sarvar Karimov. The camera travels through twelve sets that stand on a ring, one for each part of his work, in a single unbroken take. It moves as you scroll. Scroll back and the action runs backwards. Do nothing and the film plays by itself for nine minutes.

_Bitta dubl_ is Uzbek for "one take".

![The camera travels through the film](docs/film.webp)

**[Watch it: sk.bnutfilloyev.uz](https://sk.bnutfilloyev.uz)** · [Oʻzbekcha](README.uz.md)

## Run it

You need Node.js 22.18 or newer.

```bash
npm install
npm run dev
```

Then open http://127.0.0.1:5173.

## How it works

Each set was modelled and lit in Blender by a Python script, and the light was written into textures. The browser only shows the result, which is why a phone can keep up. [`baked-surface.ts`](src/engine/baked-surface.ts) decodes these textures and adds live lamps on top.

The scroll position moves the camera along one smooth curve ([`keyframe-track.ts`](src/engine/keyframe-track.ts)) and drives what happens in each set, so the film can be entered anywhere and played in both directions.

[`set-streamer.ts`](src/engine/set-streamer.ts) loads what the camera will reach next and frees what it has left behind. [`gpu.ts`](src/engine/gpu.ts) uploads new sets a few milliseconds per frame, so the picture does not stutter.

A device starts with the best picture it is likely to manage. [`performance-governor.ts`](src/engine/performance-governor.ts) then times real frames. If the machine cannot keep up, the governor takes detail away step by step, and gives it back when that does not help.

The projector, the rooms, the strings and the lamp relays are made with Web Audio while the film runs. There are no audio files.

## Layout

| Folder                               | What is in it                                               |
| ------------------------------------ | ----------------------------------------------------------- |
| `src/engine`                         | camera, loading, baked materials, picture pipeline, quality |
| `src/effects`, `src/shaders`         | light beams, dust, glow, film grain                         |
| `src/scenes`                         | one folder per set, with everything that moves in it        |
| `src/finale`                         | the last shot: the chair, then the whole stage from above   |
| `src/ui`, `src/audio`, `src/content` | the page around the film, its sound and its words           |
| `public/sets`                        | the baked sets, ready for the browser                       |
| `blender`                            | scripts that build and bake sets                            |
| `tools`                              | packing of baked sets, screenshots                          |

`blender` has the scripts of four sets (`cinema`, `studio`, `clockwork`, `finale`) and of the rail. The other nine sets are here as baked files only.

## Make your own film

- The words of the film are in [`src/content`](src/content), the entry screen is in [`index.html`](index.html), the labels of the buttons and other short texts are in [`src/ui`](src/ui).
- The order of the sets is in [`src/scenes/index.ts`](src/scenes/index.ts). The ring has places for twelve.
- [Adding a scene](docs/adding-a-scene.md) builds a small one from nothing, from the Blender script to the finished shot.

## Development

```bash
npm run typecheck
npm run lint
npm run format:check
npm test
npm run test:e2e
```

The end-to-end tests play the built site in Chrome and need a computer with a graphics card. The Blender scripts are checked with [ruff](https://docs.astral.sh/ruff/): `ruff check blender` and `ruff format --check blender`.

## Release

```bash
SITE_URL=https://your-site.example npm run build
```

`dist` then holds plain static files for any host. Without `SITE_URL` shared links have no preview picture. `public/_headers` sets the cache rules on Cloudflare Pages.

## Author

Bexruz Nutfilloyev, [@bnutfilloyev](https://t.me/bnutfilloyev) on Telegram. Please write to me if you find a mistake in the film. Its facts come from public sources. The main ones are listed in the end titles.

The code was written with the help of Claude (Anthropic). The painted backdrops behind the sets were also made with AI.

## License

The code is under the [MIT license](LICENSE), the Blender scripts included.

The film itself is not covered by it. Its words (`src/content` and the entry screen in `index.html`), the sets and pictures in `public`, and the pictures in `docs` and `blender/textures` are © 2026 Bexruz Nutfilloyev, all rights reserved. [Make your own film](#make-your-own-film) shows where to put your own.

The titles and covers of Sarvar Karimov's films belong to their owners. The font in `blender/fonts` is Sofia Sans, under the [SIL Open Font License](blender/fonts/OFL.txt).
