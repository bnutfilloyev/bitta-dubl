#include <value_noise>
#include <classroom_sunlight>

uniform float uPower, uDarkness;
uniform vec3 uToSun;

varying vec3 vPoint, vNormal, vOnPlane;
varying vec2 vPaper;

const vec3 WHITE = vec3(0.78, 0.74, 0.65);
const vec3 RED = vec3(0.56, 0.032, 0.022);
const vec3 INK = vec3(0.30, 0.42, 0.60);

/** Two thirds of the white planes are pages of an exercise book. */
vec3 paper() {
  vec3 color = mix(WHITE, RED, vPaper.x);
  float blur = fwidth(vOnPlane.x * 26.0) + 0.02;
  float fromLine = abs(fract(vOnPlane.x * 26.0) - 0.5);
  float line = (1.0 - smoothstep(0.03, 0.03 + blur, fromLine)) * 0.45
    * (1.0 - smoothstep(0.3, 0.8, blur));
  color = mix(color, INK, (1.0 - vPaper.x) * step(0.35, vPaper.y) * line);

  float cloud = valueNoise(vOnPlane * 14.0 + (vPaper.x + vPaper.y * 0.5) * 9.0);
  float crease = 1.0 - smoothstep(0.0, 0.03, abs(vOnPlane.z));
  return color * (0.86 + 0.22 * cloud) * (1.0 - 0.35 * crease);
}

/** The light in the room, `outside` is 1 where the planes have left it on the right. */
vec3 lightOn(vec3 normal) {
  float outside = smoothstep(4.4, 6.2, vPoint.x);

  // the paper lets some of the sun through
  float facingSun = dot(normal, uToSun);
  vec3 light = vec3(1.0, 0.72, 0.42) * 7.0 * sunAt(vPoint) * (1.0 - 0.9 * uDarkness)
    * (max(facingSun, 0.0) + max(-facingSun, 0.0) * 0.55);

  vec3 floorToCeiling = mix(vec3(0.24, 0.18, 0.125), vec3(0.50, 0.43, 0.35), normal.y * 0.5 + 0.5);
  light += floorToCeiling * (1.0 - 0.55 * uDarkness) * (1.0 - 0.86 * outside);

  vec3 sky = vec3(0.62, 0.66, 0.70);
  light += sky * max(-normal.x * 0.6 + 0.4, 0.0) * exp(-max(vPoint.x + 5.0, 0.0) * 0.32);

  vec3 pendant = vec3(0.3, 2.8, -6.8);
  light += vec3(0.5, 0.34, 0.18) * (0.5 + 0.5 * normal.y)
    * exp(-length(vPoint - pendant) * 0.9);

  // out there the classroom shines warmly from behind and the sky coldly from above
  float facingRoom = dot(normal, vec3(-0.80, 0.10, -0.59));
  light += outside * (
    vec3(1.9, 1.15, 0.55) * (max(facingRoom, 0.0) + 0.35 * max(-facingRoom, 0.0))
      * exp(-(vPoint.x - 4.4) * 0.20)
    + vec3(0.20, 0.27, 0.40) * pow(max(normal.y, 0.0), 2.0)
  );
  return light;
}

void main() {
  vec3 normal = vNormal / max(length(vNormal), 1e-5);
  if (!gl_FrontFacing) normal = -normal;
  gl_FragColor = vec4(paper() * lightOn(normal) * uPower, 1.0);
}
