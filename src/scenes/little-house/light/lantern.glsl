#include <little_house_sunlight>

/** light that leaves the house through its windows, black = the lamp is off */
uniform vec3 uLanternColor;

/** Side of a lattice window of the house. It shows two of the three stars of the big window. */
const float SMALL_WINDOW = 0.232;
const float STARS_SHOWN = 2.0 / 3.0;

/** Planes of the house, measured from its middle. */
const float FRONT_WALL = 0.10;
const float PORCH_POSTS = 0.33;
const float SIDE_WALL = 0.47;

struct LanternLight {
  float level;
  /** in the axes of the house */
  vec3 toLamp;
};

float smallLatticeAt(vec2 fromMiddle, vec2 shift, float blur) {
  vec2 place = (fromMiddle / SMALL_WINDOW + 0.5) * STARS_SHOWN + shift;
  return latticeAt(place, blur / SMALL_WINDOW * STARS_SHOWN);
}

/** Two lattice windows, the door between them and the shadows of the four porch posts. */
LanternLight throughFront(vec3 inHouse, float softness) {
  if (inHouse.z <= 0.13) return LanternLight(0.0, vec3(0.0, 1.0, 0.0));
  // a little behind the house, so that the stars stay readable on the floor
  vec3 lamp = vec3(-0.13, 0.70, -0.70);
  // the image grows with the distance; `onWall` is where the light has come through the front
  float growth = (inHouse.z - lamp.z) / (FRONT_WALL - lamp.z);
  vec2 onWall = lamp.xy + (inHouse.xy - lamp.xy) / growth;
  float blur = (0.0015 + 0.0032 * (1.0 - 1.0 / growth)) * softness;

  vec2 fromWindow = vec2(abs(onWall.x) - 0.300, onWall.y - 0.289);
  float reach = max(abs(fromWindow.x), abs(fromWindow.y));
  float level = 1.0 - smoothstep(0.118 - blur, 0.118 + blur, reach);
  if (level > 0.002) level *= smallLatticeAt(fromWindow, vec2(0.0), blur);
  vec2 door = between(vec2(-0.050, 0.036), vec2(0.050, 0.385), vec2(blur), onWall);
  level += door.x * door.y;

  if (inHouse.z > 0.34) {
    float share = (PORCH_POSTS - lamp.z) / (inHouse.z - lamp.z);
    float onPorch = abs(mix(lamp.x, inHouse.x, share));
    float toPost = min(abs(onPorch - 0.15), abs(onPorch - 0.445));
    level *= smoothstep(0.004, 0.013 + blur, toPost);
  }
  level *= smoothstep(0.13, 0.20, inHouse.z) / (1.0 + 0.055 * inHouse.z * inHouse.z);
  return LanternLight(level, normalize(lamp - inHouse));
}

/** The left wall has a lattice, the right one is open below the roof and crossed by a brace. */
LanternLight throughSide(vec3 inHouse, float softness) {
  float away = abs(inHouse.x);
  if (away <= 0.52) return LanternLight(0.0, vec3(0.0, 1.0, 0.0));
  bool isLeft = inHouse.x < 0.0;
  // in the other half of the house, so that the image does not grow too fast
  float setBack = 0.30;
  vec3 lamp = vec3(isLeft ? setBack : -setBack, isLeft ? 0.22 : 0.27, -0.12);
  float growth = (away + setBack) / (SIDE_WALL + setBack);
  // depth in x, height in y
  vec2 onWall = lamp.zy + (inHouse.zy - lamp.zy) / growth;
  float blur = (0.002 + 0.0034 * (1.0 - 1.0 / growth)) * softness;

  float level;
  if (isLeft) {
    vec2 fromWindow = onWall - vec2(-0.12, 0.338);
    vec2 frame = 1.0
      - smoothstep(vec2(0.174, 0.116) - blur, vec2(0.174, 0.116) + blur, abs(fromWindow));
    level = frame.x * frame.y;
    if (level > 0.002) level *= smallLatticeAt(fromWindow, vec2(1.0 / 6.0, 0.0), blur);
    level *= 0.42;
  } else {
    vec2 opening = between(vec2(-0.335, 0.238), vec2(0.095, 0.432), vec2(blur), onWall);
    float toBrace = abs(onWall.y - 0.336 - 0.4146 * (onWall.x + 0.12)) * 0.924;
    level = opening.x * opening.y * smoothstep(0.007 - blur * 0.5, 0.011 + blur, toBrace) * 0.55;
  }
  return LanternLight(level / (1.0 + 0.05 * away * away), normalize(lamp - inHouse));
}

/** The house as a lantern: the light that its windows and its door throw to a point of the set. */
LanternLight lanternAt(vec3 point, float softness) {
  vec3 inHouse = pointInHouse(point);
  LanternLight front = throughFront(inHouse, softness);
  if (front.level > 0.002 && point.y < uBenchMin.y) {
    vec3 toLamp = front.toLamp * mat3(uSetToHouse); // the inverse of directionInHouse
    front.level *= 1.0 - smoothstep(0.0, 0.10, metresInside(point, toLamp, uBenchMin, uBenchMax));
  }
  LanternLight side = throughSide(inHouse, softness);
  if (side.level > front.level) return side;
  return front;
}
