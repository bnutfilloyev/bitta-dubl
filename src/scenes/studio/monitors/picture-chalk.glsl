// A chalk line that draws itself, filmed frame by frame. uStory is the drawn share of the line.

/** see draw-chalk-line.ts */
uniform sampler2D uChalkLine;

vec3 picture(vec2 p) {
  float frame = floor(uTime * 7.0);
  vec2 cell = p * 7.0;
  vec2 wobble = vec2(valueNoise2d(cell + frame * 3.1), valueNoise2d(cell - frame * 5.7)) - 0.5;
  vec2 onBoard = (p - 0.5) * vec2(1.04, 1.10) + vec2(0.5, 0.455) + wobble * 0.006;
  vec2 inside = step(0.0, onBoard) * step(onBoard, vec2(1.0));

  vec4 line = texture2D(uChalkLine, onBoard);
  float drawn = 1.0 - smoothstep(uStory - 0.004, uStory + 0.004, line.r);
  float isMoving = step(0.002, uStory) * step(uStory, 0.996);
  float tip = exp(-abs(line.r - uStory) * 90.0) * isMoving;
  float chalk = line.g * inside.x * inside.y;

  vec3 board = vec3(0.013, 0.015, 0.017)
    + vec3(0.050, 0.052, 0.050) * fbm(p * vec2(5.0, 8.0) + 2.0);
  return board + chalk * (vec3(1.05, 1.05, 0.98) * drawn * 1.15 + vec3(1.6, 1.5, 1.2) * tip);
}
