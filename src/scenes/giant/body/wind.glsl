uniform sampler2D uNoise;

/** Eddies that carry sand in the air, each part about -1.5..1.5. */
vec3 flow(vec3 p) {
  vec3 large = vec3(
    sin(p.y * 1.7 + p.z * 1.3 + sin(p.z * 0.9 + p.x)),
    sin(p.z * 1.9 + p.x * 1.1 + sin(p.x * 1.3 + p.y)),
    sin(p.x * 1.5 + p.y * 1.7 + sin(p.y * 1.1 + p.z))
  );
  vec3 q = p.zxy * 2.3 + 4.1;
  vec3 small = vec3(
    sin(q.y + 1.3 * sin(q.z)),
    sin(q.z + 1.3 * sin(q.x)),
    sin(q.x + 1.3 * sin(q.y))
  );
  return large + 0.45 * small;
}

/** Place in the noise texture for clouds of sand that drift with the wind. */
vec2 cloudUv(vec3 position) {
  return vec2(position.x * 0.085 - uTime * 0.045, position.y * 0.20 + position.z * 0.06);
}
