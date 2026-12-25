// Three lights per texture, one in each channel, stored as sqrt(light / range).
// Tubes: monitors 1, 2, 3. Fire: monitor 4, the flames in front of it, the embers.
uniform sampler2D uTubeLights, uFireLights;
uniform vec3 uTubeRange, uFireRange;
uniform vec3 uLightColor[6];
/** x of the set where the river of embers ends and where it starts */
uniform vec2 uRiverEnds;
uniform mat4 uWorldToSet;

vec3 bakedLights(vec2 uv, vec3 positionWorld) {
  vec3 tubes = texture2D(uTubeLights, uv).rgb;
  vec3 fire = texture2D(uFireLights, uv).rgb;
  tubes *= tubes * uTubeRange;
  fire *= fire * uFireRange;

  // the embers light only the part of the room that they are flying through
  float x = (uWorldToSet * vec4(positionWorld, 1.0)).x;
  fire.b *= 1.0 - smoothstep(uRiverEnds.y - 1.6, uRiverEnds.y + 1.0, x);
  fire.b *= smoothstep(uRiverEnds.x - 2.2, uRiverEnds.x + 0.6, x);

  return uLightColor[0] * tubes.r + uLightColor[1] * tubes.g + uLightColor[2] * tubes.b
    + uLightColor[3] * fire.r + uLightColor[4] * fire.g + uLightColor[5] * fire.b;
}
