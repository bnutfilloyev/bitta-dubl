import { expect } from '@playwright/test';
import { SCREENS, test } from './film';

declare global {
  interface Window {
    /** What the graphics card says about the shader programs that it has refused. */
    shaderErrors: () => string[];
  }
}

// the released site does not read these logs, and a broken shader only leaves a gap in the picture
for (const [screen, options] of SCREENS) {
  test.describe(`on a ${screen}`, () => {
    test.use(options);

    test('every shader of the film compiles', async ({ page, film }) => {
      await page.addInitScript(() => {
        const programs = new Map<WebGLProgram, WebGL2RenderingContext>();
        const { prototype } = WebGL2RenderingContext;
        // eslint-disable-next-line @typescript-eslint/unbound-method -- the proxy passes the context on
        prototype.linkProgram = new Proxy(prototype.linkProgram, {
          apply(link, gl: WebGL2RenderingContext, [program]: [WebGLProgram]) {
            programs.set(program, gl);
            link.call(gl, program);
          },
        });
        window.shaderErrors = () =>
          [...programs].flatMap(([program, gl]) => {
            if (gl.getProgramParameter(program, gl.LINK_STATUS) !== false) return [];
            const logs = gl
              .getAttachedShaders(program)!
              .map((shader) => gl.getShaderInfoLog(shader));
            return [...logs, gl.getProgramInfoLog(program)].filter((log) => log !== null);
          });
      });
      await film.open();
      await film.enter();

      const scenes = await page.evaluate(() =>
        window.__film!.engine.slots.map(({ def }) => def.id),
      );
      for (const id of [...scenes, 'finale']) {
        await film.seek(id, 0.5);
        const errors = await page.evaluate(() => window.shaderErrors());
        expect(errors, `in the scene "${id}"`).toEqual([]);
      }
    });
  });
}
