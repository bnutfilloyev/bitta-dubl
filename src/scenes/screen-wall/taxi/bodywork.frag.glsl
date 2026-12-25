#include <value_noise>
#include <screen_wall_wall_picture>
#include <screen_wall_softbox_light>
#include <screen_wall_street_light>
#include <screen_wall_wet_floor>
#include <screen_wall_baked_light>

uniform float uPower, uTurntableHeight, uHalfTrack;
uniform vec3 uWallLight[2];
uniform vec3 uColor, uEmission;
/** share of the light that is mirrored head-on, and how much of the reflection shows at all */
uniform float uReflectance, uGloss;
/** mip level of the pictures in the reflection */
uniform float uBlur;
uniform float uOpacity;
uniform vec3 uLampPosition[LAMPS], uLampColor[LAMPS];
varying vec3 vPosition;
varying vec3 vNormal;
varying vec2 vUv;

/** Two long strip lights at the sides of the stage. They exist only as lines on the flanks. */
vec3 stripLightsAlong(vec3 from, vec3 ray, float blur) {
  float sideways = abs(ray.x);
  if (sideways < 0.04) return vec3(0.0);
  float reach = (7.4 - from.x * sign(ray.x)) / sideways;
  vec2 hit = from.zy + ray.zy * reach;
  float soft = 0.05 + reach * blur;
  float inLength = 1.0 - smoothstep(4.6 - soft, 6.0 + soft * 3.0, abs(hit.x + 5.4));
  float wide = 1.0 - smoothstep(0.30 - soft, 0.30 + soft, abs(hit.y - 3.1));
  float narrow = 1.0 - smoothstep(0.09 - soft, 0.09 + soft, abs(hit.y - 4.2));
  return vec3(0.93, 0.96, 1.0) * inLength * (wide + 0.4 * narrow);
}

/** Small bright points, see HIGHLIGHTS in bodywork.ts. */
vec3 lampsAlong(vec3 from, vec3 ray, float curvature) {
  float sharpness = mix(1400.0, 160.0, clamp(uBlur * 0.3 + curvature, 0.0, 1.0));
  vec3 sum = vec3(0.0);
  for (int i = 0; i < LAMPS; i++) {
    vec3 toLamp = normalize(uLampPosition[i] - from);
    sum += uLampColor[i] * pow(max(dot(ray, toLamp), 0.0), sharpness);
  }
  return sum * 22.0 * (1.0 - 0.8 * curvature);
}

/** Everything that the surface mirrors. */
vec3 reflectionAlong(vec3 from, vec3 normal, vec3 ray, float curvature) {
  float blur = curvature * 0.25;
  vec3 light = wallAlong(from + normal * 0.01, ray, uBlur + curvature * 3.0) * 1.35;
  light += softboxAlong(from, ray, 0.012 + uBlur * 0.02 + blur) * 4.4;
  light += stripLightsAlong(from, ray, 0.010 + uBlur * 0.012 + blur) * 4.6
    * (1.0 - 0.6 * curvature);
  light += lampsAlong(from, ray, curvature);
  return light * uPower + streetAlong(from, ray) * 3.4;
}

#ifdef BAKED
/** The baked colour. `openness` is 0..1, in dark gaps there is nothing to mirror. */
vec3 mattColor(vec3 position, vec3 normal, out float openness) {
  vec3 color = bakedLight(vUv);
  color *= mix(0.50, 1.12, smoothstep(0.015, 0.42, max(color.r, color.g)));
  openness = 0.06 + 0.94 * smoothstep(0.003, 0.05, max(color.r, max(color.g, color.b)));
#ifdef PAINT
  float toFront = max(normal.z, 0.0);
  color *= mix(0.50, 1.08, smoothstep(-0.35, 0.85, normal.y))
    + 0.42 * toFront * toFront * smoothstep(0.15, 0.75, position.y) * (1.0 - 0.6 * uStreetLight);
  color = mix(vec3(dot(color, vec3(0.30, 0.59, 0.11))), color, 0.58) * 1.06;
  // the inside of the sheet metal
  if (!gl_FrontFacing) {
    color *= 0.06;
    openness *= 0.05;
  }
#endif
  return color;
}
#else
/** A plain colour in the light of the softbox and the wall. */
vec3 mattColor(vec3 position, vec3 normal, out float openness) {
  float fromSoftbox = max(dot(normal, normalize(uSoftbox - position)), 0.0);
  vec3 toWall = normalize(vec3(position.x * 0.3, 0.6, -9.0 - position.z));
  float fromWall = max(dot(normal, toWall), 0.0);
  openness = 1.0;
#ifdef IN_WHEEL_ARCH
  // dark towards the top of the wheel and towards the axle
  float outwards = abs(inCarAxes(position.xz - uCarPosition).x) - uHalfTrack;
  openness = (1.0 - 0.75 * smoothstep(0.30, 0.70, position.y))
    * (0.07 + 0.93 * smoothstep(-0.035, 0.075, outwards));
#endif
  return uColor * openness
    * (0.16 + 0.75 * fromSoftbox + 0.35 * fromWall + 0.34 * max(normal.z, 0.0));
}
#endif

vec3 lightOfWallOn(vec3 position, vec3 normal) {
  vec3 color = mix(uWallLight[0], uWallLight[1], smoothstep(-2.4, 2.4, position.x));
  float towardsWall = max(-normal.z * 0.8 + abs(normal.x) * 0.4, 0.0);
  return color * 1.3 * (0.25 + 0.75 * towardsWall);
}

void main() {
  vec3 position = vPosition;
  vec3 normal = normalize(vNormal);
  vec3 eye = uEye;
  float level = 1.0;
#ifdef REFLECTED
  if (position.y > uTurntableHeight - 0.002) discard;
  vec3 sight = normalize(position - eye);
  level = mirrorLevel(surfaceUnder(sight, uTurntableHeight), sight);
  // back to the car above the turntable, now seen by an eye below it
  position.y = 2.0 * uTurntableHeight - position.y;
  normal.y = -normal.y;
  eye.y = 2.0 * uTurntableHeight - eye.y;
#endif

  // a small round part would squeeze the whole wall into a few pixels and glitter
  vec3 bend = fwidth(normal);
  float curvature = min(dot(bend, bend) * 1.6, 1.0);
  vec3 toEye = normalize(eye - position);
  if (dot(normal, toEye) < 0.0) normal = -normal;
  float facing = max(dot(normal, toEye), 0.0);
  float fresnel = uReflectance + (1.0 - uReflectance) * pow(1.0 - min(facing, 1.0), 5.0);

  float openness;
  vec3 matt = mattColor(position, normal, openness);
  vec3 color = matt * (1.0 + lightOfWallOn(position, normal)) * uPower;
  color += matt * streetLightOn(position, normal);
  color += reflectionAlong(position, normal, reflect(-toEye, normal), curvature)
    * fresnel * uGloss * openness;
  color += uEmission * mix(0.55, 1.0, facing);
  gl_FragColor = vec4(color, mix(uOpacity, 1.0, fresnel * 0.6)) * level;
}
