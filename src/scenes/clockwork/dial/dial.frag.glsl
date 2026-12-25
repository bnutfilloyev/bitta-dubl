#include <value_noise>
#include <clockwork_panes>

/** see frost.frag.glsl */
uniform sampler2D uFrost;
/** where the eye sees the sun, in metres from the middle of the dial */
uniform vec2 uSunSpot;
/** how far the gold has spread from the sun, in metres */
uniform float uGoldRadius;
/** 0..1, how much of the rim the lanterns have warmed */
uniform float uThawed;
uniform float uLevel, uDaylight, uDusk, uFilmTime;
varying vec2 vPoint;
varying vec2 vUv;

/** The light behind the glass, cold or golden. */
struct Sky {
  vec3 deep;
  vec3 pale;
  /** 0..1, how far this point has turned to gold */
  float gold;
};

struct Ice {
  float fern;
  float breath;
  /** 0..1.4, how thick it is, thickest along the glazing bars */
  float frost;
  /** the snow on the sill reaches up to here */
  float snowLine;
};

Sky skyAt(float gold) {
  return Sky(
    mix(vec3(0.026, 0.115, 0.160), vec3(0.40, 0.115, 0.010), gold),
    mix(vec3(0.36, 0.66, 0.76), vec3(1.7, 0.70, 0.10), gold),
    gold
  );
}

Ice iceOn(Pane pane) {
  vec3 texel = texture2D(uFrost, vUv).rgb;
  float fern = texel.r;
  float breath = texel.g;
  float atBars = 1.0 - smoothstep(0.0, 0.42 * (0.5 + fern), pane.toEdge);
  float frost = 0.50 * fern + 0.55 * atBars * (0.4 + fern) + 0.25 * breath;
  float snowLine = -2.02 + 0.20 * texel.b - 0.03 * vPoint.x * vPoint.x;
  return Ice(fern, breath, clamp(frost, 0.0, 1.4), snowLine);
}

/** Snow drives past outside and shows through the glass as streaks. */
float drivingSnow() {
  float wide = valueNoise(
    vec3(vPoint.x * 5.0, vPoint.y * 1.6 + uFilmTime * 15.0, uFilmTime * 2.1));
  float narrow = valueNoise(vec3(vPoint.x * 11.0, vPoint.y * 3.0 + uFilmTime * 33.0, 4.0));
  return wide * narrow;
}

/** Sun and sky behind the frost. */
vec3 skyThroughIce(Pane pane, Sky sky, Ice ice, float streaks) {
  float fromSun = length(vPoint - uSunSpot);
  float glow = exp(-fromSun * fromSun * mix(0.95, 0.50, sky.gold));
  float core = exp(-fromSun * fromSun * (5.5 - 2.5 * ice.breath));
  float blur = 0.16 * (ice.fern - 0.5) + 0.10 * (ice.breath - 0.5);
  float disc = 1.0 - smoothstep(0.10, 0.36, fromSun + blur);

  vec3 evening = sky.deep * (1.1 + 0.35 * vPoint.y / 2.5) * mix(1.0, 0.62, uDusk);
  vec3 sun = mix(vec3(1.9, 2.1, 2.1), vec3(5.5, 2.7, 0.62), sky.gold) * uDaylight;
  float tone = pane.radius < RING_START ? 1.0 : 0.70 + 0.45 * paneShade(pane);
  vec3 color = mix(evening, sky.pale * uDaylight, glow * 0.95) * tone * (0.42 + 0.92 * ice.frost)
    + sun * (core * (0.25 + 0.75 * ice.frost) * 0.8 + disc * (1.3 + 0.9 * ice.frost));
  return color * (0.86 + 0.45 * streaks) * (0.55 + 0.45 * smoothstep(0.0, 0.05, pane.toEdge));
}

/** The lanterns warm the rim one part after the other, counter-clockwise from the top. */
vec3 thawedRim(Pane pane, Ice ice) {
  float along = fract((pane.angle - 1.5707963) / 6.2831853);
  float thawed = smoothstep(0.0, 0.012, uThawed - along) * step(0.001, uThawed);
  float fromRim = max(RING_END - pane.radius, 0.0);
  vec3 warmth = vec3(1.9, 0.78, 0.15) * exp(-fromRim * 6.5) * (0.25 + 1.5 * ice.frost)
    + vec3(3.2, 1.55, 0.42) * exp(-fromRim * fromRim * 900.0);
  return thawed * warmth * (0.9 + 0.2 * ice.breath);
}

struct Splinter {
  vec2 center;
  /** distance to the crack between this splinter and the next */
  float toCrack;
};

/** Splinters are the cells around points that are scattered over a grid. */
Splinter splinterAt(vec2 point) {
  float nearest = 9.0;
  float second = 9.0;
  vec2 nearestCenter = vec2(0.0);
  for (int y = -1; y <= 1; y++) {
    for (int x = -1; x <= 1; x++) {
      vec2 cell = floor(point) + vec2(x, y);
      vec2 center = cell + 0.12 + 0.76 * vec2(hash13(vec3(cell, 2.0)), hash13(vec3(cell, 8.0)));
      float gap = length(center - point);
      if (gap < nearest) {
        second = nearest;
        nearest = gap;
        nearestCenter = center;
      } else if (gap < second) {
        second = gap;
      }
    }
  }
  return Splinter(nearestCenter, second - nearest);
}

/** The pane at eleven o'clock is broken: some splinters are gone and show the open sky. */
vec3 breakPane(vec3 color, Pane pane, Sky sky, float streaks) {
  vec2 fromHole = vPoint - vec2(1.04, 1.84);
  float toHole = length(fromHole);
  if (toHole >= 0.95 || pane.radius < RING_START) return color;

  vec2 bend = vec2(valueNoise(vec3(fromHole * 5.0, 1.0)), valueNoise(vec3(fromHole * 5.0, 6.0)));
  Splinter splinter = splinterAt(fromHole * 5.6 + 0.35 * bend);
  vec2 seed = floor(splinter.center * 3.0);
  float gone = step(length(splinter.center / 5.6) + 0.16 * hash13(vec3(seed, 3.0)), 0.40)
    * step(pane.radius, RING_END);

  vec3 cold = vec3(0.50, 0.76, 0.86) * mix(1.0, 0.45, uDusk);
  vec3 openSky = mix(cold, vec3(2.2, 1.1, 0.30), sky.gold) * (0.88 + 0.45 * streaks);
  color = mix(color, openSky, gone * smoothstep(0.0, 0.05, splinter.toCrack + 0.02));

  // the splinters that are left have bright edges and lean at different angles
  float left = 1.0 - gone;
  float crack = (1.0 - smoothstep(0.0, 0.10, splinter.toCrack))
    * (1.0 - smoothstep(0.35, 0.95, toHole));
  float lean = hash13(vec3(seed, 6.0)) * (1.0 - smoothstep(0.30, 0.62, toHole));
  return (color + sky.pale * crack * left * 0.45) * (1.0 - 0.28 * left * lean);
}

void main() {
  Pane pane = paneAt(vPoint);
  Ice ice = iceOn(pane);
  float streaks = drivingSnow();
  float goldEdge = length(vPoint - uSunSpot) + 0.55 * (ice.breath - 0.45);
  Sky sky = skyAt(1.0 - smoothstep(uGoldRadius - 0.55, uGoldRadius, goldEdge));

  vec3 color = skyThroughIce(pane, sky, ice, streaks);
  color += thawedRim(pane, ice) * (1.0 - sky.gold);

  // the snow on the sill keeps the light out
  float covered = 1.0 - smoothstep(-0.10, 0.05, vPoint.y - ice.snowLine);
  color = mix(color, color * 0.34 + sky.deep * 0.12, covered);
  color = breakPane(color, pane, sky, streaks);

  // the edge of the gold burns while it travels
  float isTravelling = step(0.01, uGoldRadius) * (1.0 - smoothstep(4.2, 5.0, uGoldRadius));
  float ember = exp(-abs(goldEdge - uGoldRadius + 0.28) * 5.0) * isTravelling;
  color += vec3(1.5, 0.62, 0.12) * ember * (0.25 + 0.9 * ice.frost);
  gl_FragColor = vec4(max(color, 0.0) * uLevel, 1.0);
}
