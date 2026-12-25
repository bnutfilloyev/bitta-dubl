#include <film_frame>
#include <screen_wall_table>
#include <screen_wall_night_drive>

uniform sampler2D uCovers, uLargeCover;
/** columns of the atlas, then width and height of one cover as shares of it */
uniform vec3 uCoverGrid;
/** left, bottom, width and height on the wall, in metres */
uniform vec4 uLargeCoverArea;
/** seconds, starts again before the noise loses its precision */
uniform float uClock;

const float COVER_ASPECT = 16.0 / 9.0;

/** Where a line of sight meets a screen. */
struct Spot {
  /** on the screen, 0..1 */
  vec2 uv;
  /** on the wall in metres, along the curve and up, for the pictures that fill it */
  vec2 onWall;
  /** mip level for the covers in the atlas and for the large one */
  float lod;
  float largeLod;
};

vec3 cover(float place, vec2 uv, float aspect, float lod) {
  // cut to the shape of the screen
  if (aspect < COVER_ASPECT) uv.x = (uv.x - 0.5) * aspect / COVER_ASPECT + 0.5;
  else uv.y = (uv.y - 0.5) * COVER_ASPECT / aspect + 0.5;
  // on the small mip levels the neighbours in the atlas bleed over the edges
  float margin = 0.004 + 0.0016 * exp2(lod);
  uv = clamp(uv, margin, 1.0 - margin * 1.7);
  vec2 cell = vec2(mod(place, uCoverGrid.x), floor(place / uCoverGrid.x + 0.001));
  return textureLod(uCovers, (cell + vec2(uv.x, 1.0 - uv.y)) * uCoverGrid.yz, lod).rgb;
}

vec3 largeCover(vec2 onWall, float lod) {
  vec2 uv = (onWall - uLargeCoverArea.xy) / uLargeCoverArea.zw;
  // the wall is wider than the cover, whose edges run out in a blur
  float beyond = max(abs(uv.x - 0.5) - 0.5, 0.0) * uLargeCoverArea.z;
  uv = clamp(uv, 0.004, 0.996);
  lod = max(lod, 0.0) + min(beyond * 4.0, 4.0);
  return textureLod(uLargeCover, vec2(uv.x, 1.0 - uv.y), lod).rgb * exp(-beyond * 0.55);
}

vec3 staticNoise(vec2 uv, float seed, float lod) {
  float grain = hash13(vec3(floor(uv * vec2(150.0, 112.0)), filmFrame(uClock) + seed * 31.0));
  float level = mix(grain * grain * 0.55, 0.16, smoothstep(1.2, 3.2, lod));
  return vec3(0.86, 0.94, 1.0) * level
    * (0.75 + 0.25 * sin(uv.y * 9.0 - uClock * 5.0 + seed * 6.0));
}

/** Seven colour bars above a row of grey fields. */
vec3 testCard(vec2 uv, float lod) {
  float bar = floor(uv.x * 7.0);
  vec3 color = vec3(step(mod(bar, 4.0), 1.5), step(bar, 3.5), 1.0 - mod(bar, 2.0));
  if (uv.y < 0.22) color = vec3(bar < 2.0 ? 0.02 : bar < 4.0 ? 0.75 : 0.05);
  color *= vec3(0.52, 0.50, 0.50);
  return mix(color, vec3(0.10), smoothstep(1.6, 4.0, lod) * 0.8);
}

/** `shape` is the aspect of the screen and its random number. */
vec3 channelPicture(float channel, Spot spot, vec2 shape) {
  if (channel == LARGE_COVER) return largeCover(spot.onWall, spot.largeLod);
  if (channel >= 0.0) return cover(channel, spot.uv, shape.x, spot.lod);
  if (channel == STATIC) return staticNoise(spot.uv, shape.y, spot.lod);
  if (channel == TEST_CARD) return testCard(spot.uv, spot.lod);
  if (channel == NO_SIGNAL) return vec3(0.012, 0.035, 0.30) * (0.8 + 0.3 * spot.uv.y);
  return vec3(0.004);
}

Spot shiftedAlong(Spot spot, float shift) {
  spot.uv.x += shift;
  spot.onWall.x += shift * 2.0;
  return spot;
}

/** A bad signal: the lines jump and the colours come apart. */
vec3 tornPicture(Spot spot, vec4 channels, vec2 shape) {
  float tear = channels.w;
  float seed = shape.y;
  float frame = floor(uClock * 15.0);
  float line = floor(spot.uv.y * (9.0 + 22.0 * hash13(vec3(frame, seed * 50.0, 1.0))));
  float jump = hash13(vec3(line, frame, seed * 91.0));
  float order = hash13(vec3(line, frame + 3.0, seed * 17.0));

  vec2 uv = spot.uv;
  uv.x += (jump - 0.5) * 0.55 * tear * step(0.45, order);
  uv.y = fract(uv.y + tear * tear * 0.35 * sin(uClock * 9.0 + seed * 40.0) + 1.0);
  Spot torn = spot;
  torn.uv = uv;
  torn.onWall += (uv - spot.uv) * vec2(1.1, 0.7);

  // the new channel comes line by line
  float channel = order < channels.z ? channels.y : channels.x;
  float split = 0.022 * tear;
  vec3 color = vec3(
    channelPicture(channel, shiftedAlong(torn, split), shape).r,
    channelPicture(channel, torn, shape).g,
    channelPicture(channel, shiftedAlong(torn, -split), shape).b
  );
  float grain = hash13(vec3(floor(spot.uv * vec2(110.0, 60.0)), frame));
  color = mix(color, vec3(grain * 0.7), tear * 0.38 * step(0.62, jump));
  return color * (1.0 + tear * 0.9 * jump);
}

/** The light that comes from a spot on a screen. */
vec3 screenPicture(int screen, Spot spot) {
  vec4 channels = tableRow(CHANNELS, screen);
  vec4 levels = tableRow(LEVELS, screen);
  vec2 shape = tableRow(SHAPE, screen).xy;
  float brightness = levels.x;
  float street = levels.y;
  float calm = levels.z;

  Spot blurred = spot;
  blurred.lod += calm * 2.4;
  blurred.largeLod += calm * 2.6;
  vec3 color;
  if (channels.w > 0.02) color = tornPicture(blurred, channels, shape);
  else color = channelPicture(channels.z > 0.5 ? channels.y : channels.x, blurred, shape);

  // a cover is made for a white page, in the dark it needs more colour and contrast
  color = max(mix(vec3(dot(color, vec3(0.2126, 0.7152, 0.0722))), color, 1.12), 0.0);
  color = color * sqrt(color + 0.0004) * 1.75;
  if (street > 0.01) {
    color = mix(color, nightDrive(spot.onWall, spot.lod) * (1.0 - 0.45 * calm), street);
  }
  return color * brightness;
}
