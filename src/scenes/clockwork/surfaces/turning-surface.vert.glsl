uniform mat4 uWorldToSet;
varying vec3 vPositionNow, vPositionBaked;
varying vec3 vNormalNow, vNormalBaked;

/** Where the surface is now and where it was baked: in the same place, but not turned yet. */
void passBothPoses() {
  mat4 toSet = uWorldToSet * modelMatrix;
  vPositionNow = (toSet * vec4(position, 1.0)).xyz;
  vPositionBaked = position + toSet[3].xyz;
  vNormalNow = mat3(toSet) * normal;
  vNormalBaked = normal;
}
