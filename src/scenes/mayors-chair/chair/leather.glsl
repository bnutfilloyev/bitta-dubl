uniform mat4 uWorldToChair;
/** The chair was modelled straight. In the set it stands a little turned and is a bit larger. */
uniform mat3 uChairToModel;
/** 0..1, how bright the spotlight is */
uniform float uSpotlight;
/** in world space */
uniform vec3 uSpotlightPosition, uStreetLampPosition;
/** how far the green fire has run from the crest of the chair, in metres, and how bright it is */
uniform float uFireRadius, uFire;

/** The seams cross in diamonds. 0 = on a seam of one of the two directions, 1 = midway. */
vec2 besideSeams(vec3 model) {
  float across = model.x / 0.235;
  float up = (model.y - 0.57) / 0.285;
  return abs(sin(PI * vec2(across + up, across - up)));
}

/** 1 on the tufted front of the back rest. */
float tuftedAt(vec3 model, vec3 normal) {
  return smoothstep(0.50, 0.62, model.y)
    * (1.0 - smoothstep(-0.20, -0.10, model.z))
    * smoothstep(0.05, 0.35, normal.z)
    * (1.0 - smoothstep(0.40, 0.45, abs(model.x)));
}

/** Denser and darker than baked, most of all on the flat sides of the chair. */
vec3 deepLeather(vec3 light, vec3 model, vec3 normal, float isLeather, float pores) {
  float flank = smoothstep(0.62, 0.95, abs(normal.x)) * isLeather;
  float worn = flank > 0.01 ? valueNoise2d(model.zy * vec2(5.0, 7.0) + 2.0) : 0.5;
  float flankShade = (0.34 + 0.30 * smoothstep(0.40, 0.95, model.y)) * (0.62 + 0.76 * worn);
  return light
    * mix(vec3(1.0), vec3(0.66, 0.40, 0.32), isLeather)
    * mix(1.0, flankShade, flank)
    * mix(1.0, 0.80 + 0.40 * pores, isLeather);
}

/** Highlights of the two lamps. They slide over the tufts as the chair turns. */
vec3 highlights(vec3 facing, vec3 toCamera) {
  vec3 toSpotlight = normalize(uSpotlightPosition - vPositionWorld);
  vec3 toStreetLamp = normalize(uStreetLampPosition - vPositionWorld);
  float spotlight = clamp(dot(facing, normalize(toCamera + toSpotlight)), 0.0, 1.0);
  float streetLamp = clamp(dot(facing, normalize(toCamera + toStreetLamp)), 0.0, 1.0);
  return vec3(1.0, 0.70, 0.40) * uSpotlight
      * (pow(spotlight, 60.0) * 0.34 + pow(spotlight, 12.0) * 0.018)
    + vec3(1.0, 0.50, 0.16) * pow(streetLamp, 40.0) * 0.20;
}

/** Green fire runs from the crest down the seams. */
vec3 fireInSeams(vec3 model, vec2 seams, float tufted, float rim) {
  float way = length(model.xy - vec2(0.0, 1.95));
  float reached = 1.0 - smoothstep(uFireRadius - 0.12, uFireRadius, way);
  float seam = exp(-min(seams.x, seams.y) * 13.0) + 1.6 * exp(-(seams.x + seams.y) * 7.0);
  float front = exp(-abs(way - uFireRadius) * 14.0) * smoothstep(0.45, 0.75, model.y);
  float brightness = seam * tufted * 1.5 * reached
    + front * 0.55
    + rim * 0.45 * reached * smoothstep(0.2, 0.6, model.y)
    + (1.0 - tufted) * reached * 0.03;
  float flicker = 0.55 + 0.75 * valueNoise(vec3(model.xy * 9.0, uTime * 3.0));
  return vec3(0.16, 1.30, 0.24) * brightness * flicker * uFire;
}

vec3 chairLeather(vec3 light, vec4 texel, vec3 facing) {
  vec3 model = uChairToModel * (uWorldToChair * vec4(vPositionWorld, 1.0)).xyz;
  vec3 normal = mat3(uWorldToChair) * normalize(vNormalWorld);
  vec3 toCamera = normalize(cameraPosition - vPositionWorld);

  // the leather is red, the wood and the brass are not
  float redness = (texel.r * texel.r + 0.006) / (texel.g * texel.g + 0.0024);
  float isLeather = smoothstep(1.35, 2.4, redness);
  float pores = valueNoise2d(vec2(model.x + model.z * 0.7, model.y + model.z * 0.3) * 95.0);
  vec2 seams = besideSeams(model);
  float tufted = tuftedAt(model, normal);
  light = deepLeather(light, model, normal, isLeather, pores);

  float polish = (0.6 + 0.8 * pores)
    * mix(1.0, smoothstep(0.16, 0.62, min(seams.x, seams.y)), tufted)
    * min(uPower, 1.3) * (0.35 + 0.65 * smoothstep(0.0, 0.05, texel.r));
  light += highlights(facing, toCamera) * polish;

  float rim = pow(clamp(1.0 - dot(facing, toCamera), 0.0, 1.0), 4.0);
  light += vec3(0.03, 0.50, 0.18) * rim * uPainted * 0.198;
  if (uFire > 0.003) light += fireInSeams(model, seams, tufted, rim);
  return light;
}
