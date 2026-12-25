// `position` holds random numbers: pace and size in x, height in y, angle in z
attribute float aSeed;
uniform float uTime, uLevel, uBoil, uClimbed, uCanvasHeight;
varying float vBrightness;

/** A little less than the potion, so that no bubble shows through the glass. */
float flaskRadius(float height) {
  return height < 0.042 ? 0.14 : max(0.036, 0.1605 - 0.3918 * (height - 0.042));
}

void main() {
  float pace = 0.10 + 0.22 * position.x;
  float climbed = fract(position.y + uClimbed * pace);
  float height = mix(0.02, uLevel, climbed);
  float angle = position.z * 6.283 + uTime * 0.35 + height * 7.0;
  float radius = sqrt(aSeed) * flaskRadius(height) * 0.93;
  vec4 view = modelViewMatrix * vec4(cos(angle) * radius, height, sin(angle) * radius, 1.0);

  // big ones are rare, and they grow on the way up
  float size = 0.0016 + 0.0062 * position.x * position.x * position.x + 0.0022 * uBoil * position.y;
  size *= 0.5 + height * 2.4;

  float isThere = step(aSeed * 0.999, 0.35 + 0.65 * uBoil + 0.25 * step(0.5, position.x));
  float ends = smoothstep(0.02, 0.05, height) * (1.0 - smoothstep(uLevel - 0.01, uLevel, height));
  float inFront = 0.35 + 0.65 * smoothstep(-1.0, 1.0, sin(angle));
  vBrightness = isThere * ends * inFront;
  gl_PointSize =
    clamp(size * projectionMatrix[1][1] * uCanvasHeight / max(-view.z, 0.1), 1.2, 40.0);
  gl_Position = projectionMatrix * view;
}
