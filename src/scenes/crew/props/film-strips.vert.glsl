uniform float uTime;
/** 0..1 across the film, and metres down from the pin */
varying vec2 vOnFilm;
varying vec3 vNormalWorld;
varying vec3 vPositionWorld;
varying float vStrip;

const float FILM_WIDTH = 0.035;

void main() {
  float strip = float(gl_InstanceID);
  bool isFree = gl_InstanceID == 0;
  float down = -position.y;
  float stripLength = isFree ? 1.36 : 0.90 + 0.05 * sin(strip * 7.0);

  float twist = isFree
    ? uTime * 0.42 + down * 5.2 + 0.6 * sin(uTime * 0.5 + down * 2.0)
    : 0.55 * sin(uTime * 0.37 + strip * 2.1 + down * 1.5) + sin(strip * 4.0) * 1.6 * down;
  float angle = strip * 1.7 + twist;
  vec2 across = vec2(cos(angle), sin(angle));
  float sway = (isFree ? 0.055 : 0.020) * down * down * sin(uTime * 0.6 + strip * 1.3);

  vec3 place = vec3(0.0, -down * stripLength, 0.0);
  place.xz += position.x * FILM_WIDTH * across + sway * vec2(1.0, 0.4);
  place.x += 0.012 * sin(down * 5.0 + strip);

  vOnFilm = vec2(position.x + 0.5, down * stripLength);
  vStrip = strip;
  vNormalWorld = normalize(
    mat3(modelMatrix) * mat3(instanceMatrix) * vec3(-across.y, 0.0, across.x));
  vec4 world = modelMatrix * instanceMatrix * vec4(place, 1.0);
  vPositionWorld = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}
