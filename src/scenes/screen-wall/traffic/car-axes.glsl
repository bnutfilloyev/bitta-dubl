/** on the ground, x and z in set space */
uniform vec2 uCarPosition;
uniform vec2 uCarNose;

/** Turns a direction on the ground into the axes of the car: x to its side, y to its nose. */
vec2 inCarAxes(vec2 direction) {
  return vec2(dot(direction, vec2(-uCarNose.y, uCarNose.x)), dot(direction, uCarNose));
}
