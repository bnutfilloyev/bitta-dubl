/** 0 = daylight, 1 = the lights are down */
uniform float uDarkness;
/** world position in xyz, reach in metres in w */
uniform vec4 uRoomLamps[ROOM_LAMPS];
uniform vec3 uRoomLampColors[ROOM_LAMPS];
/** from the light to the top of its shade, in world space */
uniform vec3 uPendantAxis;

const int SURGICAL_LAMP = 0;
const int PENDANT = 1;

float lumaOf(vec3 light) {
  return dot(light, vec3(0.25, 0.6, 0.15));
}

/** The material without its light, guessed from the bake: more colour and no bright spots. */
vec3 materialOf(vec3 baked) {
  vec3 material = sqrt(max(baked, 0.0) * 0.28);
  float brightest = max(max(material.r, max(material.g, material.b)), 1e-3);
  return material * (0.30 + 0.70 * material / brightest)
    / (1.0 + 1.8 * max(brightest - 0.34, 0.0));
}

/** Squeezes the sun out of the baked light and leaves a green night. */
vec3 dim(vec3 daylight, float luma) {
  vec3 night = vec3(0.15, 0.285, 0.335) / (1.0 + luma * 3.6);
  // the bulbs of the surgical lamp are in the bake too and stay bright
  float fromLamp = length(vPositionWorld - uRoomLamps[SURGICAL_LAMP].xyz);
  float isBulb = (1.0 - smoothstep(0.14, 0.19, fromLamp)) * smoothstep(1.2, 2.6, luma);
  return daylight * mix(vec3(1.0), mix(night, vec3(1.0), isBulb), uDarkness);
}

/** A shade lets the light out downwards only. */
float throughShade(int lamp, vec3 toLamp) {
  if (lamp == SURGICAL_LAMP) return smoothstep(0.62, 0.86, toLamp.y);
  if (lamp == PENDANT) return smoothstep(0.62, 0.86, dot(toLamp, uPendantAxis));
  return 1.0;
}

vec3 lampsOn(vec3 material) {
  vec3 normal = normalize(vNormalWorld);
  if (dot(normal, cameraPosition - vPositionWorld) < 0.0) normal = -normal;
  vec3 light = vec3(0.0);
  for (int i = 0; i < ROOM_LAMPS; i++) {
    if (uRoomLampColors[i].r < 0.002) continue;
    vec3 toLamp = uRoomLamps[i].xyz - vPositionWorld;
    float reach = uRoomLamps[i].w;
    float distanceSquared = dot(toLamp, toLamp);
    toLamp /= sqrt(distanceSquared + 1e-4);
    float falloff = throughShade(i, toLamp) / (1.0 + distanceSquared / (reach * reach));
    light += uRoomLampColors[i] * material * falloff * falloff
      * (0.18 + 0.82 * max(dot(normal, toLamp), 0.0));
  }
  return light;
}

/** `baked` tells what the surface is made of, `daylight` is what the evening dims. */
vec3 lightRoom(vec3 baked, vec3 daylight) {
  return dim(daylight, lumaOf(baked)) + lampsOn(materialOf(baked));
}
