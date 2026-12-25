#include <value_noise>
uniform float uLit, uPower, uPainted, uStarlight;
/** world position of the star */
uniform vec3 uStar;
varying vec3 vPositionWorld;
varying vec3 vNormalWorld;

/** The street as the glass mirrors it: the sky, a band of city lights, the star. */
vec3 mirroredStreet(vec3 direction) {
  vec3 sky = mix(vec3(0.006, 0.016, 0.011), vec3(0.03, 0.20, 0.09), uPainted);
  float horizon = exp(-abs(direction.y - 0.03) * 14.0);
  float lights = 0.2 + 0.8 * valueNoise(direction * vec3(26.0, 40.0, 26.0));
  vec3 city = vec3(0.55, 0.28, 0.06) * horizon * lights * (0.5 + uPainted);
  float towardsStar = max(dot(normalize(uStar - vPositionWorld), direction), 0.0);
  vec3 star = vec3(0.3, 1.8, 0.7) * uStarlight * exp(-(1.0 - towardsStar) * 60.0);
  return sky + city + star;
}

void main() {
  vec3 normal = normalize(vNormalWorld);
  vec3 toCamera = normalize(cameraPosition - vPositionWorld);
  if (dot(normal, toCamera) < 0.0) normal = -normal;
  float fresnel = 0.05 + 0.95 * pow(clamp(1.0 - dot(normal, toCamera), 0.0, 1.0), 4.0);

  vec3 mirrored = mirroredStreet(reflect(-toCamera, normal)) * fresnel * 2.2;
  // the dashboard lights the car from inside, from below
  vec3 inside = vec3(1.0, 0.42, 0.10) * uLit * 0.20 * exp(-max(vPositionWorld.y - 0.9, 0.0) * 4.5);
  gl_FragColor = vec4((mirrored + inside) * uPower, clamp(fresnel * 0.9 + 0.10, 0.0, 1.0));
}
