/** Distance to the side of the car, height, a random number, length. */
attribute vec4 aPath;
/** Speed, half width, brightness. */
attribute vec3 aLook;
/** The colour, and in w how much it bleaches in the middle. */
attribute vec4 aColor;

uniform vec3 uEye;
uniform vec2 uCarPosition, uCarNose;
uniform float uTravel, uGrowth;
/** x along the trail from its faded end (0) to its head (1), y across from -1 to 1 */
varying vec2 vPlace;
varying vec4 vColor;
varying float vBrightness;

/** A trail that goes around the car or over it. `along` is in metres from the middle of the car. */
vec3 pathPoint(float along) {
  float beside = aPath.x;
  float height = aPath.y;
  float atCar = exp(-pow(abs(along + 0.05) / 3.5, 2.6));
  float spread = mix(0.75, 1.6, smoothstep(-5.0, 7.0, along));
  bool isOverRoof = height >= 1.25;
  float side = isOverRoof
    ? beside * spread
    : sign(beside) * sqrt(beside * beside * spread * spread + 1.72 * mix(0.42, 1.0, atCar));
  height *= mix(0.8, 1.12, smoothstep(-6.0, 6.0, along));
  height += (isOverRoof ? 0.62 * atCar : 0.0) + 0.035 * sin(along * 1.1 + aPath.z * 20.0);
  vec2 onGround = uCarPosition + uCarNose * along + vec2(-uCarNose.y, uCarNose.x) * side;
  return vec3(onGround.x, max(0.05, height), onGround.y);
}

void main() {
  float trailLength = aPath.w * uGrowth;
  float progress = fract(uTravel * aLook.x * 0.045 + aPath.z * 7.0);
  float along = 8.5 - progress * (16.0 + trailLength) + (1.0 - position.x) * trailLength;
  vec3 point = pathPoint(along);
  vec3 behind = pathPoint(along - 0.05);
#ifdef REFLECTED
  point.y = -point.y;
  behind.y = -behind.y;
#endif

  // The ribbon turns its flat side to the camera and stays visible far away. The small vector gives
  // it a direction when the trail runs straight at the camera.
  vec3 toEye = uEye - point;
  float eyeDistance = length(toEye);
  vec3 across = normalize(cross(toEye, normalize(behind - point)) - vec3(0.0, 1e-4, 0.0));
  float halfWidth = max(aLook.y, eyeDistance * 0.0014) * 3.2;
  point += across * position.y * halfWidth;

  vPlace = position.xy;
  vColor = aColor;
  vBrightness = aLook.z * smoothstep(0.6, 1.8, eyeDistance)
    * smoothstep(-6.3, -4.4, along) * (1.0 - smoothstep(6.8, 8.0, along));
  gl_Position = projectionMatrix * modelViewMatrix * vec4(point, 1.0);
}
