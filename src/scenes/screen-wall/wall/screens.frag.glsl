#include <value_noise>
#include <screen_wall_screen_picture>
#include <screen_wall_softbox_light>

const float TAU = 6.2831853;
const vec2 COVER_PIXELS = vec2(320.0, 180.0);
const float LARGE_COVER_PIXELS = 1280.0;
/** groups of red, green and blue dots from side to side of a tube */
const float DOTS = 190.0;

uniform float uPower;
uniform vec3 uEye, uWall;
varying vec2 vUv;
varying vec3 vPosition;
varying vec3 vNormal;
varying float vTube;
flat varying int vScreen;

Spot spotHere(vec2 pixel) {
  vec4 area = tableRow(AREA, vScreen);
  vec2 onWall = vec2((area.x + vUv.x * area.z) * uWall.x, area.y + vUv.y * area.w);
  vec2 texels = pixel * COVER_PIXELS;
  float largeTexels = fwidth(onWall.x) * LARGE_COVER_PIXELS / uLargeCoverArea.z;
  return Spot(
    vUv,
    onWall,
    clamp(log2(max(texels.x, texels.y) + 1e-4) - 0.35, 0.0, 4.0),
    log2(max(largeTexels, 1e-3)) - 0.3
  );
}

/** Scan lines and colour dots. They fade out before they are too small for the canvas. */
vec3 raster(vec2 pixel) {
  float lines = mix(200.0, 130.0, vTube);
  float linesVisible = 1.0 - smoothstep(0.25, 0.75, pixel.y * lines);
  float line = 0.5 + 0.5 * cos(vUv.y * lines * TAU);
  vec3 dots = 0.5 + 0.5 * cos(vUv.x * DOTS * TAU + vec3(0.0, -2.09, 2.09));
  float dotsVisible = 1.0 - smoothstep(0.3, 0.8, pixel.x * DOTS);
  return (1.0 - (0.10 + 0.22 * vTube) * linesVisible * line)
    * mix(vec3(1.0), 0.72 + 0.56 * dots, dotsVisible * vTube * 0.7);
}

/** A tube has round corners and is darker towards them. */
float tubeEdge() {
  vec2 fromMiddle = abs(vUv - 0.5) * 2.0;
  float rounded = pow(pow(fromMiddle.x, 14.0) + pow(fromMiddle.y, 14.0), 1.0 / 14.0);
  return (1.0 - smoothstep(0.955, 0.995, rounded) * vTube)
    * (1.0 - vTube * 0.17 * dot(fromMiddle, fromMiddle));
}

void main() {
  vec2 pixel = fwidth(vUv);
  vec3 color = screenPicture(vScreen, spotHere(pixel)) * raster(pixel) * tubeEdge();
  color *= 1.0 + 0.05 * sin(vUv.y * 5.0 - uClock * 2.6 + float(vScreen));

  vec3 toEye = normalize(uEye - vPosition);
  vec3 normal = normalize(vNormal);
  float fresnel = 0.04 + 0.96 * pow(1.0 - clamp(dot(normal, toEye), 0.0, 1.0), 5.0);
  vec3 mirrored = softboxAlong(vPosition, reflect(-toEye, normal), 0.05);
  color += mirrored * fresnel * mix(0.7, 2.4, vTube);
  color += vec3(0.010, 0.011, 0.013) * (0.4 + fresnel * 3.0);
  gl_FragColor = vec4(color * uPower, 1.0);
}
