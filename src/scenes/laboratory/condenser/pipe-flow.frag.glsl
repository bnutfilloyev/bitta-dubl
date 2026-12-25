const float SLUGS = 17.0;

uniform vec3 uPotionColor, uSparkleColor;
uniform float uFilled, uFlow, uPresence;
/** 0..1 from the neck of the flask to the outlet */
varying float vAlong;
varying vec3 vNormalView;

void main() {
  float place = fract(vAlong * SLUGS - uFlow);
  float slug = smoothstep(0.0, 0.05, place) * (1.0 - smoothstep(0.62, 0.72, place));
  float isFilled = 1.0 - smoothstep(uFilled - 0.02, uFilled, vAlong);
  float isRunning = step(0.01, uFilled) * step(uFilled, 0.995);
  float head = exp(-abs(vAlong - uFilled) * 90.0) * isRunning;

  float facing = clamp(vNormalView.z, 0.0, 1.0);
  vec3 light = uPotionColor * (0.10 + slug * 0.62) * (0.35 + 0.65 * facing);
  light += uSparkleColor * (slug * pow(facing, 8.0) * 0.35 + head);
  gl_FragColor = vec4(light * isFilled * uPresence, 1.0);
}
