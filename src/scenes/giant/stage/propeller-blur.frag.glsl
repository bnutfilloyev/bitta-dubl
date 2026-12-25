uniform float uTime, uPower;
varying vec2 vCorner;

const vec3 METAL = vec3(0.16, 0.085, 0.03);
const vec3 YELLOW_TIPS = vec3(0.42, 0.27, 0.03);

void main() {
  float radius = length(vCorner);
  float angle = atan(vCorner.y, vCorner.x);
  float blades = 0.55 + 0.45 * sin(angle * 3.0 + uTime * 9.0);
  float alpha = (1.0 - smoothstep(0.97, 1.0, radius)) * smoothstep(0.06, 0.16, radius)
    * (0.16 + 0.20 * blades);
  vec3 color = mix(METAL, YELLOW_TIPS, smoothstep(0.84, 0.88, radius));
  float light = 0.35 + 0.65 * smoothstep(-1.0, 1.0, vCorner.x - vCorner.y);
  gl_FragColor = vec4(color * uPower * light, alpha);
}
