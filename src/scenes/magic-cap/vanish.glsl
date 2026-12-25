uniform float uTime;
uniform float uVanishRadius;
uniform vec3 uVanishCenter;

const vec3 MAGIC_COLOR = vec3(1.0, 0.74, 0.32);

/** Behind the glowing front of the wave only a little gold dust on the outlines is left. */
vec3 vanish(vec3 light) {
  if (uVanishRadius <= 0.001) return light;
  float smoke = fbm(vPositionWorld * 2.6 + vec3(0.0, uTime * 0.12, 0.0)) * 1.5;
  // in metres, negative where the wave has not arrived yet
  float behindFront = uVanishRadius - length(vPositionWorld - uVanishCenter) - smoke;
  if (behindFront <= 0.0) return light + MAGIC_COLOR * exp(behindFront * 5.0) * 0.55;

  vec3 toCamera = normalize(cameraPosition - vPositionWorld);
  float outline = pow(max(1.0 - abs(dot(toCamera, normalize(vNormalWorld))), 0.0), 3.0);
  float front = exp(-behindFront * 7.0);
  float grain = hash13(vPositionWorld * 70.0);
  if (front + outline * 0.35 < 0.12 + 0.6 * grain) discard;
  return MAGIC_COLOR * (front * 3.2 + outline * 0.22);
}
