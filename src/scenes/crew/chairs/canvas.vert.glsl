#include <crew_draught>
attribute vec3 aCloth;
uniform float uTime;
/** makes the bulge a little brighter on one side, 0 at the posts */
varying float vBulge;

void passBulge() {
  vBulge = draughtAt(aCloth, uTime) * min(1.0, slackAt(aCloth) * 120.0) * aCloth.x;
}
