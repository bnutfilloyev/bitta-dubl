/** Where a line enters (x) and leaves (y) a box, measured along the ray. It misses if x > y. */
vec2 crossBox(vec3 origin, vec3 ray, vec3 boxMin, vec3 boxMax) {
  // a ray along a side would divide by zero
  vec3 perMetre = 1.0 / (ray + 1e-5 * (step(0.0, ray) * 2.0 - 1.0));
  vec3 toMin = (boxMin - origin) * perMetre;
  vec3 toMax = (boxMax - origin) * perMetre;
  vec3 near = min(toMin, toMax);
  vec3 far = max(toMin, toMax);
  return vec2(max(max(near.x, near.y), near.z), min(min(far.x, far.y), far.z));
}

/** How far a ray that starts at `origin` runs inside a box. */
float metresInside(vec3 origin, vec3 ray, vec3 boxMin, vec3 boxMax) {
  vec2 crossing = crossBox(origin, ray, boxMin, boxMax);
  return max(0.0, crossing.y - max(crossing.x, 0.0));
}
