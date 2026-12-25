/** The sky, the poplars and the wires show only through the door, not past the end of the wall. */
bool isBehindWall() {
  vec3 place = placeInSet();
  if (place.z >= uDoor.z - 0.6) return false;
  if (uEye.z < uDoor.z) return true;
  vec3 inWall = mix(uEye, place, (uDoor.z - uEye.z) / (place.z - uEye.z));
  return inWall.x < uDoor.left - 0.1 || inWall.x > uDoor.right + 0.1 || inWall.y > uDoor.top + 0.1;
}
