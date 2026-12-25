varying vec4 vColor;
varying float vDiameter, vSeed, vStreak;
varying vec2 vHeading;

/** Random, 0..1, for one of the small squares that a crumb is cut from. */
float hash(vec2 cell) {
  vec3 p = fract(vec3(cell.xyx) * 0.1031 + fract(vSeed * 0.618));
  p += dot(p, p.yzx + 33.33);
  return fract((p.x + p.y) * p.z);
}

void main() {
  vec2 corner = gl_PointCoord * 2.0 - 1.0;
  float shade = 1.0;
  if (vStreak > 0.5) {
    // gl_PointCoord runs from the top down
    float along = dot(corner, vec2(vHeading.x, -vHeading.y));
    float across = abs(dot(corner, vHeading.yx)) * vDiameter;
    if (across > 1.25 * (1.0 - along * along)) discard;
  } else if (vDiameter > 2.2) {
    float squares = max(2.0, floor(vDiameter / 1.55));
    float random = hash(floor(gl_PointCoord * squares));
    if (dot(corner, corner) > 0.50 + 0.75 * random) discard;
    float glint = step(0.955, random);
    shade = 0.62 + 0.62 * random + 0.55 * glint + 0.16 * (corner.x * 0.45 - corner.y * 0.6);
  }
  gl_FragColor = vec4(vColor.rgb * shade, vColor.a);
}
