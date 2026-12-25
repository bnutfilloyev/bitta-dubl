varying vec3 vColor;
/** in units of the glow radius: across the streak, along it from the head, and its length */
varying float vAcross, vAlong, vLength;

void main() {
  float beyond = vAlong < 0.0 ? vAlong : max(vAlong - vLength, 0.0);
  float distanceSquared = vAcross * vAcross + beyond * beyond;
  float fade = 1.0 - 0.92 * clamp(vAlong / max(vLength, 1e-4), 0.0, 1.0);
  float core = exp(-distanceSquared * 15.0) * fade * fade;
  float glow = 0.075 * exp(-distanceSquared * 3.6) * fade
    * (1.0 - smoothstep(0.55, 1.0, distanceSquared));
  gl_FragColor = vec4(vColor * (core + glow), 1.0);
}
