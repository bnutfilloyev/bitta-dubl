/**
 * The soft light of the blue hour on what moves, close to what was baked on the rest: a cool key
 * from the front left, some light from behind on the right and a dim room around.
 */
vec3 skylightOn(vec3 normal) {
  return vec3(0.105, 0.140, 0.205) * max(dot(normal, vec3(-0.42, 0.55, 0.72)), 0.0)
    + vec3(0.075, 0.110, 0.140) * max(dot(normal, vec3(0.76, 0.30, -0.58)), 0.0)
    + vec3(0.030, 0.038, 0.052);
}
