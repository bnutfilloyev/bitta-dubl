struct TubeLamp {
  vec3 position;
  vec3 color;
  float reach;
};
uniform TubeLamp uTubeLamps[3];
uniform float uPower;
uniform vec3 uDeskLamp, uMoonLamp;
uniform vec3 uGoboCenter, uGoboRight, uGoboUp, uGoboFacing;
uniform vec2 uGoboHalfSize;

// The tubes light the paper as if they stood 30 degrees further to the side. Their levels were set
// by eye with this slant, so without it they would have to be set again.
const mat3 TUBE_SLANT = mat3(0.8660254, 0.0, 0.5, 0.0, 1.0, 0.0, -0.5, 0.0, 0.8660254);

/** Moonlight after the gobo: a tall window with a bar down the middle and three across. */
float moonThroughWindow(vec3 p) {
  const float SOFT = 0.007;
  vec3 ray = p - uMoonLamp;
  float reach = dot(uGoboCenter - uMoonLamp, uGoboFacing) / max(dot(ray, uGoboFacing), 0.01);
  vec3 hit = uMoonLamp + ray * reach - uGoboCenter;
  float x = abs(dot(hit, uGoboRight));
  float y = abs(dot(hit, uGoboUp));
  float light = (1.0 - smoothstep(uGoboHalfSize.x - SOFT, uGoboHalfSize.x + SOFT, x))
    * (1.0 - smoothstep(uGoboHalfSize.y - SOFT, uGoboHalfSize.y + SOFT, y));
  light *= smoothstep(0.011 - SOFT * 0.6, 0.011 + SOFT, x);
  light *= smoothstep(0.006 - SOFT * 0.5, 0.006 + SOFT, y);
  light *= smoothstep(0.006 - SOFT * 0.5, 0.006 + SOFT, abs(y - 0.135));
  return light;
}

/** `translucency` is the share of the light that shines through from behind. */
vec3 roomLight(vec3 p, vec3 normal, float translucency) {
  float toMoon = dot(normal, normalize(uMoonLamp - p));
  vec3 light = vec3(0.030, 0.052, 0.053) * (0.65 + 0.35 * normal.y);
  light += vec3(0.20, 0.31, 0.42) * moonThroughWindow(p)
    * (max(toMoon, 0.0) + translucency * max(-toMoon, 0.0));

  vec3 toLamp = uDeskLamp - p;
  float distanceSquared = dot(toLamp, toLamp);
  float facing = max(dot(normal, toLamp) / sqrt(distanceSquared + 0.01), 0.0);
  light += vec3(1.0, 0.50, 0.18) * 0.20 * (0.3 + 0.7 * facing) / (0.12 + distanceSquared);
  light *= uPower;

  for (int i = 0; i < 3; i++) {
    TubeLamp lamp = uTubeLamps[i];
    vec3 toTube = lamp.position - p;
    distanceSquared = dot(toTube, toTube);
    float falloff = 1.0 / (1.0 + distanceSquared / (lamp.reach * lamp.reach));
    facing = dot(normal, TUBE_SLANT * toTube) / sqrt(distanceSquared + 1e-3);
    light += lamp.color * falloff * falloff * 0.17
      * (0.20 + 0.55 * max(facing, 0.0) + translucency * 0.8 * max(-facing, 0.0));
  }
  return light;
}
