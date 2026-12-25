const float PI = 3.14159265;
const float SOFT_EDGE = 0.009;
const float GREAT_WHEEL_SPOKES = 8.0;

varying vec2 vPoint;
flat varying vec4 vShape;
flat varying int vKind;

/** 1 where the signed distance is negative. */
float inside(float gap) {
  return 1.0 - smoothstep(-SOFT_EDGE, SOFT_EDGE, gap);
}

/** `rim` is the radius at which the rim ends and the spokes begin, 0 = a solid disc. */
float wheel(vec2 point, float teeth, float module, float rim, float spokes) {
  float radius = length(point);
  float angle = atan(point.y, point.x);
  float pitch = teeth * module * 0.5;
  float root = pitch - 1.22 * module;

  float fromTooth = abs(fract(angle * teeth / (2.0 * PI) + 0.5) - 0.5);
  float toothWidth = mix(0.36, 0.11, clamp((radius - root) / (2.2 * module), 0.0, 1.0));
  float tooth = inside((fromTooth - toothWidth) * 2.0 * PI * radius / teeth)
    * inside(radius - pitch - module);
  float cover = max(inside(radius - root), tooth);
  if (rim <= 0.0) return cover;

  float sector = 2.0 * PI / spokes;
  float fromSpoke = mod(angle + sector * 0.5, sector) - sector * 0.5;
  float spokeWidth = 0.045 + 0.05 * exp(-radius / pitch * 7.0)
    + 0.04 * exp(-(rim - radius) / pitch * 9.0);
  float spoke = inside(abs(radius * sin(fromSpoke)) - pitch * spokeWidth);
  float hub = inside(radius - pitch * 0.20);
  cover *= 1.0 - inside(radius - rim) * (1.0 - max(spoke, hub));
  // it has a second ring half way out
  if (spokes == GREAT_WHEEL_SPOKES) {
    cover = max(cover, inside(abs(radius - pitch * 0.41) - pitch * 0.03));
  }
  return cover;
}

/** A blade that swells outwards and ends in a spade. */
float hand(vec2 point, float reach, float bladeWidth, float spadeWidth) {
  float collar = reach * 0.6;
  float along = (point.x - collar) / (reach - collar);
  float width = along < 0.0
    ? mix(bladeWidth * 0.5, bladeWidth, clamp(point.x / collar, 0.0, 1.0))
    : spadeWidth * pow(max(sin(PI * pow(clamp(along, 0.0, 1.0), 0.62)), 0.0), 0.8) + 0.01;
  return inside(abs(point.y) - width) * inside(point.x - reach) * inside(-0.55 - point.x);
}

float pendulum(vec2 point, float rodLength, float bobRadius, float rodWidth) {
  float bob = inside(length(point + vec2(0.0, rodLength)) - bobRadius);
  float rod = inside(abs(point.x) - rodWidth) * inside(-rodLength - point.y);
  return max(bob, rod);
}

void main() {
  float cover = 1.0;
  if (vKind == WHEEL) cover = wheel(vPoint, vShape.x, vShape.y, vShape.z, vShape.w);
  else if (vKind == HAND) cover = hand(vPoint, vShape.x, vShape.y, vShape.z);
  else if (vKind == PENDULUM) cover = pendulum(vPoint, vShape.x, vShape.y, vShape.z);

  float light = 1.0 - cover;
  bool isGallery = vKind == RAILING || vKind == DECK;
  gl_FragColor = isGallery ? vec4(1.0, light, 1.0, 1.0) : vec4(light, 1.0, 1.0, 1.0);
}
