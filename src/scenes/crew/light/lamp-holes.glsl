const float LAMP_HEAD_RADIUS = 0.1897;

/** The baked lamp heads have only a few pixels each. Better ones are drawn in their place. */
bool isLampHead() {
  bool isAtTheirHeight = vPositionWorld.y > 2.04 && vPositionWorld.y < 3.84;
  if (!isAtTheirHeight) return false;
  for (int i = 0; i < CHAIRS; i++) {
    if (length(vPositionWorld.xz - uBulbs[i].xz) < LAMP_HEAD_RADIUS) return true;
  }
  return false;
}
