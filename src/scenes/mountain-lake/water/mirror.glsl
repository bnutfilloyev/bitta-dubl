/**
 * A mirror image is drawn as a flat picture on the water: where the ray from the eye to the
 * mirrored point meets the surface. Below the surface the ground of the set would hide it.
 */
vec3 projectedOnWater(vec3 point, float level, vec3 eye) {
  vec3 ray = point - eye;
  return eye + ray * min((level - eye.y) / min(ray.y, -1e-3), 1.0);
}
