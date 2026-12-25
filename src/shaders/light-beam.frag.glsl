#include <value_noise>
uniform vec3 uColor;
uniform float uIntensity, uTime, uSmoke, uFade;
varying float vAlong;
varying vec3 vNormalWorld;
varying vec3 vPositionWorld;
varying vec3 vAxis;

void main() {
  vec3 toCamera = normalize(cameraPosition - vPositionWorld);

  // the cone fades out towards its silhouette, seen square to its axis
  vec3 across = toCamera - vAxis * dot(toCamera, vAxis);
  across /= max(length(across), 1e-4);
  float edge = pow(clamp(abs(dot(normalize(vNormalWorld), across)), 0.0, 1.0), 2.4);

  float smoke = fbm(vPositionWorld * 1.7 + vec3(uTime * 0.05, -uTime * 0.07, uTime * 0.03));
  float alpha = edge * mix(1.0, 0.35 + 1.3 * smoke, uSmoke);
  alpha *= pow(clamp(1.0 - vAlong, 0.0, 1.0), uFade) * smoothstep(0.0, 0.03, vAlong);
  // looking along the beam, and right in front of the lens, it must not fill the picture
  alpha *= 1.0 - 0.82 * smoothstep(0.80, 0.985, abs(dot(toCamera, vAxis)));
  alpha *= smoothstep(0.15, 1.2, length(cameraPosition - vPositionWorld));
  gl_FragColor = vec4(uColor * uIntensity * alpha, 1.0);
}
