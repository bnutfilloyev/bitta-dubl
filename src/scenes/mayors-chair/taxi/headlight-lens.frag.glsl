uniform float uLit, uPower;
varying vec3 vPositionWorld;
varying vec3 vNormalWorld;

void main() {
  vec3 toCamera = normalize(cameraPosition - vPositionWorld);
  float facing = min(abs(dot(normalize(vNormalWorld), toCamera)), 1.0);
  float ribs = 0.75 + 0.25 * sin(vPositionWorld.x * 260.0);
  vec3 dark = vec3(0.075, 0.070, 0.055) * ribs + vec3(0.10, 0.16, 0.12) * pow(1.0 - facing, 3.0);
  vec3 lit = vec3(1.0, 0.80, 0.48) * (3.2 + 5.0 * pow(facing, 6.0)) * ribs;
  gl_FragColor = vec4(mix(dark, lit, uLit) * uPower, 1.0);
}
