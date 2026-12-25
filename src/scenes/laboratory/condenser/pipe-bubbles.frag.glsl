uniform vec3 uSparkleColor;
uniform float uPresence;
varying vec3 vNormalView;

void main() {
  float rim = pow(1.0 - clamp(vNormalView.z, 0.0, 1.0), 2.0);
  float glint = smoothstep(0.93, 0.99, dot(vNormalView, normalize(vec3(-0.4, 0.6, 0.7))));
  gl_FragColor = vec4(uSparkleColor * (rim * 0.9 + glint * 2.0) * uPresence, 1.0);
}
