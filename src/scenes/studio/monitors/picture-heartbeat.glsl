// A pulse on a green monitor. uStory is the strength of the beat, it calms down.

float bump(float x, float center, float width) {
  float offset = (x - center) / width;
  return exp(-offset * offset);
}

/** Height of the trace: the waves of one heartbeat, again and again. */
float cardiogram(float x) {
  float beat = fract(x * 2.3 + 0.12);
  float height = 0.13 * bump(beat, 0.20, 0.035)
    - 0.16 * bump(beat, 0.285, 0.013)
    + bump(beat, 0.315, 0.014)
    - 0.30 * bump(beat, 0.350, 0.015)
    + 0.22 * bump(beat, 0.55, 0.055);
  return 0.50 + height * 0.33 * uStory + 0.004 * sin(x * 60.0 + uTime * 3.0);
}

/** Distance to the trace, measured against short straight pieces around this point. */
float distanceToTrace(vec2 p, float aspect) {
  const float PIECE = 0.0045;
  vec2 here = vec2(p.x * aspect, p.y);
  float nearest = 1.0;
  float x = p.x - 4.0 * PIECE;
  vec2 from = vec2(x * aspect, cardiogram(x));
  for (int i = -3; i <= 4; i++) {
    x = p.x + float(i) * PIECE;
    vec2 to = vec2(x * aspect, cardiogram(x));
    vec2 piece = to - from;
    float along = clamp(dot(here - from, piece) / max(dot(piece, piece), 1e-6), 0.0, 1.0);
    nearest = min(nearest, length(here - from - piece * along));
    from = to;
  }
  return nearest;
}

vec3 picture(vec2 p) {
  float aspect = uSize.x / uSize.y;
  float beam = fract(uTime * 0.21);
  float age = fract(beam - p.x);
  float afterglow = exp(-age * 1.5) * (1.0 - smoothstep(0.955, 1.0, age));
  float trace = distanceToTrace(p, aspect);
  float spot = length(vec2((p.x - beam) * aspect, p.y - cardiogram(beam)));
  vec2 cell = abs(fract(p * vec2(12.0, 9.0)) - 0.5);
  float grid = smoothstep(0.47, 0.5, max(cell.x, cell.y)) * 0.035;

  vec3 color = vec3(0.008, 0.026, 0.020) + vec3(0.10, 0.55, 0.34) * grid;
  color += vec3(0.55, 1.35, 0.95) * exp(-trace * trace * 26000.0) * 1.5 * afterglow;
  color += vec3(0.05, 0.55, 0.32) * exp(-trace * 38.0) * 0.55 * afterglow;
  return color + vec3(0.7, 1.5, 1.1) * exp(-spot * spot * 3500.0) * 1.6;
}
