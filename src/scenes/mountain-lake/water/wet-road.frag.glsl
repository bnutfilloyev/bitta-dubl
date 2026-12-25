#include <value_noise>
#include <mountain_lake_backdrop>
#include <mountain_lake_road>

uniform sampler2D uPainting;
uniform vec3 uEye;
uniform float uWindTime, uDaylight, uFullPower;
varying vec3 vPosition, vOnRoad;

/** The backdrop as the wet asphalt mirrors it. Only puddles are smooth enough for a sharp image. */
vec3 mountainsAlong(vec3 ray, float puddle) {
  float reach = distanceToBackdrop(vPosition, ray, 2);
  float x = vPosition.x + ray.x * reach;
  float height = 0.30 + (ray.y * reach + vPosition.y - 1.0) / BACKDROP_HEIGHT;
  vec2 onPainting = vec2(
    clamp(x / BACKDROP_WIDTH + 0.5, 0.01, 0.99),
    1.0 - clamp(height, 0.05, 0.985)
  );
  vec3 color = texture2D(uPainting, onPainting, mix(3.6, 1.4, puddle)).rgb;
  return mix(color, vec3(0.115, 0.160, 0.320), smoothstep(0.92, 1.10, height)) * 0.40;
}

/** Guard stones stand along the far edge of the road, with a gap at the tree. */
vec3 addGuardStones(vec3 color, vec3 ray) {
  vec2 direction = normalize(ray.xz + 1e-5);
  vec2 toEdge = normalize(vec2(-vOnRoad.z, -1.0));
  float reach = max(1.70 - vOnRoad.y, 0.0) / max(dot(direction, toEdge), 0.06);
  float height = ray.y / max(length(ray.xz), 1e-3) * reach;
  float x = vPosition.x + direction.x * reach;
  // 1.33 m from stone to stone, offset is 0 in the middle of one
  float offset = abs(fract((x + 7.35) / 1.33 + 0.5) - 0.5);
  float stone = smoothstep(0.0, 0.04, offset) * (1.0 - smoothstep(0.32, 0.36, offset))
    * (1.0 - smoothstep(0.34, 0.40, height)) * step(0.85, abs(x - 0.1));
  color = mix(color, vec3(0.095, 0.105, 0.130), stone * 0.8);
  float bank = (1.0 - smoothstep(0.16, 0.34, height)) * (1.0 - stone);
  return mix(color, color * vec3(0.35, 0.34, 0.30), bank * 0.7);
}

void main() {
  vec3 toEye = normalize(uEye - vPosition);
  float across = vOnRoad.y;
  float puddle = smoothstep(0.50, 0.64, hollowAt(vPosition.xz) + rutAt(across) * 0.10);

  float roughness = mix(0.085, 0.012, puddle);
  // only the puddles ripple, the damp asphalt around them lies still
  vec3 still = vPosition * vec3(34.0, 1.0, 34.0);
  vec3 running = still + vec3(0.0, 0.0, uWindTime * 0.6);
  float slopeX = mix(valueNoise(still), valueNoise(running), puddle) - 0.5;
  float slopeZ = valueNoise(vPosition * vec3(31.0, 1.0, 31.0) + 9.0) - 0.5;
  vec3 normal = normalize(vec3(slopeX * roughness, 1.0, slopeZ * roughness));
  vec3 ray = reflect(-toEye, normal);
  ray.y = max(ray.y, 0.01);
  vec3 color = addGuardStones(mountainsAlong(ray, puddle), ray);

  float fresnel = 0.03 + 0.97 * pow(max(1.0 - clamp(dot(toEye, normal), 0.0, 1.0), 0.0), 4.2);
  float damp = 0.26 + 0.34 * valueNoise(vec3(vPosition.xz * 7.0, 1.0));
  float ends = smoothstep(-7.7, -7.0, vOnRoad.x) * (1.0 - smoothstep(3.4, 4.6, vOnRoad.x))
    * (1.0 - smoothstep(1.15, 1.40, abs(across)));
  float alpha = clamp(fresnel * 1.35, 0.0, 1.0) * mix(damp * 0.55, 1.0, puddle) * ends;
  gl_FragColor = vec4(color * mix(0.85, 1.15, puddle) * uFullPower * uDaylight, alpha);
}
