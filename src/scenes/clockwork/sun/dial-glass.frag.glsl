uniform sampler2D uGlass;
varying vec2 vUv;

void main() {
  gl_FragColor = vec4(texture2D(uGlass, vUv).r, 1.0, 1.0, 1.0);
}
