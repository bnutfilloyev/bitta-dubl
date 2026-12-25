#include <value_noise>
uniform float uPower, uEvening, uCenterLight;
varying vec3 vNormalWorld;
varying vec3 vPositionWorld;
varying vec3 vFromBulb;
varying float vMaterial;
varying float vLevel;

/** 0..1, where the enamel has come off */
float chipped() {
  float noise = valueNoise(vFromBulb * 62.0) * 0.6 + valueNoise(vFromBulb * 150.0) * 0.4;
  return smoothstep(0.60, 0.72, noise);
}

/** Green outside, with a bright rim where the light comes round the edge. */
vec3 enamel(vec3 normal, float grazing, vec3 bulb, vec3 night) {
  vec3 paint = mix(vec3(0.020, 0.060, 0.045), vec3(0.16, 0.09, 0.05), chipped() * 0.7);
  float up = clamp(normal.y, 0.0, 1.0);
  vec3 light = night * (0.35 + 0.65 * up)
    + vec3(1.0, 0.70, 0.42) * (vLevel * 0.55 + uCenterLight * 0.25);
  float glint = pow(clamp(normal.y * 0.6 + normal.x * 0.3 + normal.z * 0.3, 0.0, 1.0), 14.0);
  float rim = 1.0 - smoothstep(-0.016, -0.006, vFromBulb.y);
  return paint * light
    + pow(grazing, 3.0) * (night * 0.55 + bulb * 0.10)
    + glint * night * 0.5
    + bulb * 1.6 * rim;
}

vec3 reflector(float radius, vec3 bulb, vec3 night) {
  vec3 paint = mix(vec3(0.92, 0.85, 0.70), vec3(0.45, 0.30, 0.18), chipped() * 0.35);
  return paint * bulb * mix(13.0, 3.2, smoothstep(0.030, 0.165, radius)) + paint * night * 0.10;
}

vec3 bulbGlass(float radius, float facing, float grazing, vec3 bulb, vec3 night) {
  float fromCoil = length(vec2(radius, (vFromBulb.y + 0.004) * 0.9)) - 0.010;
  float coil = exp(-pow(abs(fromCoil) * 150.0, 2.0));
  return bulb * (3.2 + 15.0 * pow(facing, 1.6) + 16.0 * coil)
    + vec3(0.018, 0.017, 0.015) * (1.0 + uEvening)
    + pow(grazing, 4.0) * night * 0.5;
}

/** The socket and the flex. */
vec3 darkMetal(float grazing, vec3 bulb, vec3 night) {
  return vec3(0.012)
    + pow(grazing, 2.0) * (night * 0.12 + bulb * 0.05)
    + bulb * 0.16 * step(vFromBulb.y, 0.09);
}

void main() {
  vec3 toCamera = normalize(cameraPosition - vPositionWorld);
  vec3 normal = normalize(vNormalWorld);
  if (dot(normal, toCamera) < 0.0) normal = -normal;
  float facing = clamp(dot(normal, toCamera), 0.0, 1.0);
  float grazing = 1.0 - facing;
  float radius = length(vFromBulb.xz);
  vec3 hue = mix(vec3(1.0, 0.30, 0.06), vec3(1.0, 0.70, 0.38), smoothstep(0.05, 0.9, vLevel));
  vec3 bulb = hue * vLevel;
  vec3 night = vec3(0.10, 0.17, 0.34) * uEvening;

  int material = int(vMaterial + 0.5);
  vec3 color;
  if (material == ENAMEL) color = enamel(normal, grazing, bulb, night);
  else if (material == REFLECTOR) color = reflector(radius, bulb, night);
  else if (material == BULB) color = bulbGlass(radius, facing, grazing, bulb, night);
  else color = darkMetal(grazing, bulb, night);
  gl_FragColor = vec4(color * uPower, 1.0);
}
