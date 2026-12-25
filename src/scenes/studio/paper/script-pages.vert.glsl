attribute vec3 aTop, aRight, aDown;
attribute float aDrawing, aSeed, aHanging, aHeat;
uniform float uTime, uDraught;
varying vec2 vUv;
/** 0..1 on the page, from the upper left corner */
varying vec2 vOnPage;
varying vec3 vPosition;
varying vec3 vNormal;
varying float vHanging, vHeat, vSeed;

/** How far a page on the wire swings out: a calm air, and a flutter in the heat of the fire. */
float swing(float x, float down, float heat) {
  float held = smoothstep(0.0, 0.35, down + 0.25 * max(abs(x) - 0.34, 0.0));
  float calm = 0.010 * down * sin(uTime * 0.9 + aSeed * 3.0 + x * 2.0)
    + 0.018 * down * down * sin(uTime * 0.53 + aSeed)
    + 0.012 * x * x * down * sin(aSeed * 5.0);
  float wave = down * 6.0 - uTime * (8.0 + aSeed * 0.23) + x * 2.4 * sin(aSeed * 7.0);
  float flutter = 0.050 * down * sin(wave)
    + 0.026 * down * sin(wave * 1.9 + x * 5.0 + aSeed)
    + 0.10 * down * down * (0.55 + 0.45 * sin(uTime * 2.3 + aSeed * 2.0));
  return calm + heat * held * flutter;
}

/** The corners of a page on the desk curl up a little. */
float curl(float x, float down) {
  return 0.016 * pow(clamp(down, 0.0, 1.0), 4.0) * (x + 0.5) + 0.004 * sin(x * 5.0 + aSeed) * down;
}

vec3 paperAt(vec2 p) {
  float down = -p.y;
  vec3 normal = normalize(cross(aDown, aRight));
  if (normal.z + normal.y < 0.0) normal = -normal;
  float heat = uDraught * aHeat;
  float lift = aHanging > 0.5 ? swing(p.x, down, heat) : curl(p.x, down);
  vec3 q = aTop + aRight * p.x + aDown * down + normal * lift;
  // paper does not stretch: what swings out comes up
  q -= aDown * (lift * lift) / max(dot(aDown, aDown), 0.001) * 0.55 * down;
  q += aRight * heat * 0.10 * down * down * (1.0 + 0.5 * sin(uTime * 3.1 + aSeed));
  return q;
}

void main() {
  vec2 p = position.xy;
  vPosition = paperAt(p);
  vec3 alongX = paperAt(p + vec2(0.03, 0.0)) - vPosition;
  vec3 alongY = paperAt(p + vec2(0.0, -0.03)) - vPosition;
  vNormal = cross(alongY, alongX);

  vOnPage = vec2(p.x + 0.5, -p.y);
  // a hair inside the drawing, so that the next page of the texture does not show at the edge
  vec2 grid = vec2(COLUMNS, ROWS);
  vec2 cell = vec2(mod(aDrawing, grid.x), floor(aDrawing / grid.x));
  vUv = (cell + vec2(p.x * 0.985 + 0.5, -p.y * 0.985 + 0.007)) / grid;
  vUv.y = 1.0 - vUv.y;
  vHanging = aHanging;
  vHeat = aHeat;
  vSeed = aSeed;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(vPosition, 1.0);
}
