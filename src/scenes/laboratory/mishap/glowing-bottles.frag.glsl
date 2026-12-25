uniform float uPresence;
varying vec3 vNormalView, vToEye, vLight;
/** 0 at the foot, 1 where the shoulder starts */
varying float vHeight;

void main() {
  float facing = clamp(dot(normalize(vNormalView), normalize(vToEye)), 0.0, 1.0);
  float filling = facing * facing * (0.35 + 0.65 * (1.0 - smoothstep(0.1, 1.12, vHeight)));
  float surface = (1.0 - smoothstep(0.0, 0.12, abs(vHeight - 0.86))) * facing;
  gl_FragColor = vec4(vLight * (filling + 0.25 * surface) * uPresence, 1.0);
}
