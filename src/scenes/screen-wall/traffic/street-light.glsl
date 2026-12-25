#include <screen_wall_car_axes>

// uTravel comes with the street on the screens, which has to be included before this
/** 0..1, level of the light trails and the street lamps */
uniform float uStreetLight;

/** Street lamps pass over the car, one every four metres. -0.5..0.5, 0 is right under a lamp. */
float fromStreetLamp(float along) {
  return fract(along * 0.24 + uTravel * 0.21) - 0.5;
}

/** Two rows of street lamps overhead. */
vec3 streetLampsAlong(vec3 from, vec3 ray) {
  if (ray.y <= 0.04) return vec3(0.0);
  float reach = min((5.2 - from.y) / ray.y, 40.0);
  vec2 hit = inCarAxes(from.xz + ray.xz * reach - uCarPosition);
  vec2 toRows = (hit.x + vec2(-1.5, 1.5)) * 1.5;
  vec2 rows = exp(-toRows * toRows);
  float toLamp = fromStreetLamp(hit.y);
  return vec3(1.0, 0.60, 0.24) * (rows.x + rows.y) * exp(-toLamp * toLamp * 26.0)
    * exp(-reach * 0.06) * 1.5;
}

/** Light trails at both sides of the car, three above each other. */
vec3 trailsAlong(vec3 from, vec3 ray) {
  float sideways = inCarAxes(ray.xz).x;
  if (abs(sideways) <= 0.05) return vec3(0.0);
  float reach = 2.3 / abs(sideways);
  float height = from.y + ray.y * reach;
  float along = inCarAxes(from.xz - uCarPosition + ray.xz * reach).y;
  float sum = 0.0;
  for (int i = 0; i < 3; i++) {
    float trail = float(i);
    float path = 0.24 + trail * 0.30 + 0.05 * sin(along * 0.8 + trail * 2.0);
    float away = (height - path) * 10.0;
    float wave = 0.5 + 0.5 * sin(
      along * (0.9 + 0.3 * trail) + uTravel * (1.4 + 0.4 * trail) + trail * 1.9
    );
    sum += exp(-away * away) * (0.25 + 0.75 * wave * wave);
  }
  vec3 color = sideways * uCarNose.y < 0.0 ? vec3(1.0, 0.05, 0.025) : vec3(1.0, 0.56, 0.12);
  return color * sum * exp(-reach * 0.12);
}

/** What the lacquer mirrors of the night drive. */
vec3 streetAlong(vec3 from, vec3 ray) {
  if (uStreetLight < 0.004) return vec3(0.0);
  return (streetLampsAlong(from, ray) + trailsAlong(from, ray)) * uStreetLight;
}

/** The light of the night drive on a matt surface. */
vec3 streetLightOn(vec3 position, vec3 normal) {
  if (uStreetLight < 0.004) return vec3(0.0);
  float along = inCarAxes(position.xz - uCarPosition).y;
  float side = smoothstep(-0.4, 0.4, inCarAxes(normal.xz).x * uCarNose.y);
  float wave = 0.5 + 0.5 * sin(along * 1.6 + uTravel * 2.2);
  vec3 trails = mix(vec3(1.0, 0.05, 0.03), vec3(1.0, 0.50, 0.10), side)
    * (0.9 * wave * wave + 0.15) * (1.0 - 0.75 * abs(normal.y));
  float underLamp = pow(0.5 + 0.5 * cos(fromStreetLamp(along) * 6.2832), 5.0);
  vec3 lamps = vec3(1.0, 0.66, 0.32) * 0.75 * max(normal.y, 0.0) * underLamp;
  return (trails + lamps) * uStreetLight;
}
