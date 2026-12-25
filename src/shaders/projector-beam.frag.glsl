#include <film_frame>
#include <value_noise>
uniform vec3 uColor, uCamera;
/** the picture at one metre from the lens: middle in xy, half size in zw */
uniform vec4 uPicture;
uniform float uIntensity, uTime, uDepth, uFrameLevel;
uniform bool uMirrored;
uniform sampler2D uFrame;
varying vec3 vPosition;

/** Cuts the part of the ray [from, to] that lies in front of a plane. */
void clipByPlane(vec3 normal, vec3 origin, vec3 ray, inout float from, inout float to) {
  float along = dot(normal, ray);
  float gap = -dot(normal, origin);
  if (abs(along) < 1e-6) {
    if (gap < 0.0) to = -1.0;
    return;
  }
  if (along > 0.0) to = min(to, gap / along);
  else from = max(from, gap / along);
}

float lightAt(vec3 p) {
  float z = max(p.z, 0.05);
  vec2 uv = (p.xy / z - uPicture.xy) / uPicture.zw * 0.5 + 0.5;
  float edge = smoothstep(0.0, 0.05, uv.x) * (1.0 - smoothstep(0.95, 1.0, uv.x))
    * smoothstep(0.0, 0.08, uv.y) * (1.0 - smoothstep(0.92, 1.0, uv.y));
  float ink = textureLod(uFrame, vec2(uMirrored ? 1.0 - uv.x : uv.x, uv.y), 3.5).r;
  float frame = mix(1.0, 0.16 + 0.84 * (1.0 - ink), uFrameLevel);
  float smoke = 0.35 + 1.3 * valueNoise(p * 1.35 + vec3(uTime * 0.09, -uTime * 0.12, uTime * 0.05))
    * valueNoise(p * 3.1 - vec3(uTime * 0.05));
  float falloff = (1.0 - smoothstep(uDepth * 0.72, uDepth, z)) / (0.55 + z * z * 0.055);
  return edge * frame * smoke * falloff;
}

void main() {
  vec3 ray = normalize(vPosition - uCamera);
  float from = 0.0;
  float to = 1e4;
  clipByPlane(vec3(1.0, 0.0, -(uPicture.x + uPicture.z)), uCamera, ray, from, to);
  clipByPlane(vec3(-1.0, 0.0, uPicture.x - uPicture.z), uCamera, ray, from, to);
  clipByPlane(vec3(0.0, 1.0, -(uPicture.y + uPicture.w)), uCamera, ray, from, to);
  clipByPlane(vec3(0.0, -1.0, uPicture.y - uPicture.w), uCamera, ray, from, to);
  clipByPlane(vec3(0.0, 0.0, 1.0), uCamera - vec3(0.0, 0.0, uDepth), ray, from, to);
  clipByPlane(vec3(0.0, 0.0, -1.0), uCamera, ray, from, to);
  if (to <= from) discard;

  float stepLength = (to - from) / float(STEPS);
  float jitter = hash13(vec3(gl_FragCoord.xy, filmFrame(uTime)));
  float sum = 0.0;
  for (int i = 0; i < STEPS; i++) {
    sum += lightAt(uCamera + ray * (from + (float(i) + jitter) * stepLength));
  }
  float alpha = sum * stepLength * smoothstep(0.0, 0.5, to - from);
  gl_FragColor = vec4(uColor * uIntensity * alpha, 1.0);
}
