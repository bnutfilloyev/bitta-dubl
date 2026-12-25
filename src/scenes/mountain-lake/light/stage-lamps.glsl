/** The four lamps the set was baked with: the way to each, and its light on a white card. */
const vec3 TO_SIDE_LAMP = vec3(-0.950, 0.165, 0.266);
const vec3 TO_ROSE_LAMP = vec3(-0.698, 0.258, -0.667);
const vec3 TO_BLUE_LAMP = vec3(0.528, 0.380, -0.759);
const vec3 TO_FRONT_LAMP = vec3(-0.296, 0.230, 0.927);
const vec3 SIDE_LAMP = vec3(0.66, 0.78, 1.0) * 0.62;
const vec3 ROSE_LAMP = vec3(1.0, 0.62, 0.56) * 1.10;
const vec3 BLUE_LAMP = vec3(0.50, 0.64, 1.0) * 1.50;
const vec3 FRONT_LAMP = vec3(0.68, 0.78, 1.0) * 0.44;

/** The lamps make a pool of light around the tree, the foreground falls into the dark. */
float lampPoolAt(vec3 point) {
  vec2 fromMiddle = (point.xz - vec2(0.3, -6.3)) * vec2(1.0, 1.18);
  return 0.54 + 0.62 * exp(-dot(fromMiddle, fromMiddle) / 17.0);
}
