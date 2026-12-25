/** x, y, z in the rest pose, 1 = SCULPTURE_SCALE; w is a random number */
attribute vec4 aRestPosition;
/** w > 0 in the eyes and their sockets, w < 0 where the body is thin */
attribute vec4 aNormal;
/**
 * Traced in Blender. x: how much open sky it sees, y: key light while he stands, z: key light while
 * he bends down. w: distance to the next grain, 1 = WIDEST_GAP.
 */
attribute vec4 aLight;
/** x, y: two bones, z: weight of the first one, w: how light the sand is, both up to 255 */
attribute vec4 aSkin;

uniform mat4 uBones[12];
uniform vec3 uGiantPosition;
uniform float uTime, uGathered;
/** share of the full grain size: the fewer grains there are, the larger they have to be */
uniform float uGrainSize;
uniform float uLayer;
/** gives each layer other random numbers */
uniform vec2 uLayerSeed;

/** In metres, as the header of points.bin gives them. */
const float SCULPTURE_SCALE = 6.0;
const float WIDEST_GAP = 0.12;

const float HEAD_BONE = 3.0;

/** A grain of sand on its way from the ground through whirlwind and body into the plume. */
struct Grain {
  /** random numbers, 0..1 */
  float seed;
  vec4 random;
  vec4 more;
  /** distance to the next grain on the body */
  float gap;

  /** on the sculpture in its rest pose */
  vec3 restPosition;
  vec3 restNormal;
  /** on the sculpture in its pose, seen from the place where he stands */
  vec3 bodyPosition;
  vec3 bodyNormal;
  /** 0..1, from his feet to his forehead */
  float height;

  /** in set space, wherever the grain is now */
  vec3 position;
  /** the side it turns to the light */
  vec3 normal;
  vec3 heading;
  /** 1 = full size, 0 = not drawn */
  float size;

  /** 0..1, its way from the ground into the whirlwind */
  float lifted;
  /** 0..1, its way from the whirlwind into the body */
  float settled;
  /** 0..1, its way out of the body into the plume */
  float torn;
  /** 0..1, the wind is about to take it */
  float loosened;
  /** 1 = part of the body, 0 = loose */
  float solid;
  /** 1 = lies on the ground */
  float grounded;
};

vec4 hash41(float seed) {
  vec4 p = fract(
    vec4(seed) * vec4(443.897, 441.423, 437.195, 449.31) + vec4(0.13, 0.37, 0.61, 0.83)
  );
  p += dot(p, p.wzxy + 19.19);
  return fract((p.xxyz + p.yzzw) * p.zywx);
}

Grain readGrain() {
  Grain grain;
  grain.seed = clamp(aRestPosition.w, 0.0, 1.0);
  grain.random = hash41(grain.seed * 7.31 + uLayerSeed.x + 0.01);
  grain.more = hash41(grain.seed * 3.17 + uLayerSeed.y + 0.31);
  grain.gap = aLight.w * WIDEST_GAP;
  grain.restPosition = aRestPosition.xyz * SCULPTURE_SCALE;
  grain.restNormal = aNormal.xyz / max(length(aNormal.xyz), 1e-3);
  return grain;
}

/** Puts the grain where the pose of this moment wants it, as part of the finished body. */
void takePose(inout Grain grain) {
  float weight = aSkin.z / 255.0;
  mat4 bone = uBones[int(aSkin.x + 0.5)] * weight + uBones[int(aSkin.y + 0.5)] * (1.0 - weight);
  grain.bodyPosition = (bone * vec4(grain.restPosition, 1.0)).xyz;
  vec3 normal = mat3(bone) * grain.restNormal;
  grain.bodyNormal = normal / max(length(normal), 1e-3);
  grain.height = clamp(grain.bodyPosition.y / 5.0, 0.0, 1.0);

  grain.position = uGiantPosition + grain.bodyPosition;
  grain.normal = grain.bodyNormal;
  grain.heading = vec3(1.0, 0.0, 0.0);
  grain.size = 1.0;
  grain.solid = 1.0;
  grain.grounded = 0.0;
  grain.torn = 0.0;
  grain.loosened = 0.0;
}

/** Fades from 1 at the height `full` to 0 at `none`, both on the sculpture. Only on the face. */
float lowerFace(Grain grain, float full, float none) {
  bool isFace = abs(aSkin.x - HEAD_BONE) < 0.5 && grain.restPosition.z >= 0.35;
  return isFace ? 1.0 - smoothstep(full, none, grain.restPosition.y) : 0.0;
}

/** 1 = the tip of the beard, which runs out in loose sand. */
float beardTip(Grain grain) {
  return lowerFace(grain, 2.92, 3.42);
}
