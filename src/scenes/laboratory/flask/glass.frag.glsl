uniform sampler2D uRoom;
uniform vec3 uEye, uPotionColor, uSparkleColor, uFlask, uHeart;
uniform float uPink, uLamps, uPotionLight, uHeartLight;
/** how dark the outline of the glass is, and how strongly it reflects */
uniform float uRim, uMirror;
varying vec3 vPosition;
varying vec3 vNormal;

/** Light that comes from a direction. The panorama was made before the room turned pink. */
vec3 roomLight(vec3 direction) {
  vec2 uv = 0.5 + vec2(
    atan(direction.x, -direction.z + 1e-5) / 6.28318,
    asin(clamp(direction.y, -1.0, 1.0)) / 3.14159
  );
  vec3 color = texture2D(uRoom, uv).rgb;
  float luminance = dot(color, vec3(0.3, 0.6, 0.1));
  return min(mix(color, vec3(1.0, 0.20, 0.55) * luminance * 1.8, uPink * 0.75), vec3(9.0));
}

/** The reflection of a bright rectangle. x: brightness, y: place along `axis`, -1..1. */
vec2 reflectedPanel(vec3 ray, vec3 center, vec3 axis, vec2 halfSize) {
  float facing = dot(ray, center);
  if (facing <= 0.05) return vec2(0.0);
  vec2 place = vec2(dot(ray, axis), dot(ray, cross(center, axis))) / facing / halfSize;
  vec2 edge = 1.0 - smoothstep(0.80, 1.0, abs(place));
  return vec2(edge.x * edge.y, place.x);
}

/** Sharp reflections of the tubes and of the window, for which the panorama is too coarse. */
vec3 panelLight(vec3 ray) {
  vec2 tubes = reflectedPanel(
    ray, normalize(vec3(-0.84, 0.53, 0.10)), normalize(vec3(0.12, 0.0, 1.0)), vec2(0.13, 0.75)
  );
  vec2 window = reflectedPanel(
    ray, normalize(vec3(0.83, 0.40, -0.39)), normalize(vec3(0.42, 0.0, 0.90)), vec2(0.17, 0.62)
  );
  // the glazing bar in the middle is dark
  float panes = window.x * smoothstep(0.05, 0.14, abs(window.y));
  return mix(vec3(0.62, 1.0, 1.05), vec3(1.05, 0.70, 0.95), uPink) * tubes.x * 0.62
    + vec3(0.62, 0.82, 1.15) * panes * 0.85;
}

void main() {
  vec3 toEye = normalize(uEye - vPosition);
  vec3 normal = normalize(vNormal);
  if (dot(normal, toEye) < 0.0) normal = -normal;
  float grazing = 1.0 - clamp(dot(normal, toEye), 0.0, 1.0);
  float grazing2 = grazing * grazing;
  float fresnel = 0.07 + 0.93 * grazing2 * grazing2 * grazing;

  vec3 ray = reflect(-toEye, normal);
  vec3 light = roomLight(ray) * min(fresnel, 0.75) * uMirror * uLamps;
  light += panelLight(ray) * (0.35 + fresnel) * uRim * uLamps;

  vec3 toHeart = uHeart - vPosition;
  float heartDistance2 = dot(toHeart, toHeart);
  vec3 halfway = normalize(toHeart / sqrt(heartDistance2 + 1e-4) + toEye);
  float glint = pow(clamp(dot(normal, halfway), 0.0, 1.0), 90.0);
  light += uSparkleColor * uHeartLight * glint * 1.2 / (1.0 + heartDistance2 * 3.0);

  vec3 fromPotion = vPosition - (uFlask + vec3(0.0, 0.14, 0.0));
  float nearPotion = 1.0 / (1.0 + dot(fromPotion, fromPotion) * 22.0);
  light += uPotionColor * uPotionLight * nearPotion * (grazing2 * grazing * 0.42 + 0.003);

  // glass bends the light away at its outline, so it looks dark there
  float alpha = uRim * smoothstep(0.55, 0.97, grazing) * 0.74 + 0.012;
  gl_FragColor = vec4(max(light, 0.0), clamp(alpha, 0.0, 1.0));
}
