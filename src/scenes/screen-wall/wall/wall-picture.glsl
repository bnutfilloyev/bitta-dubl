#include <screen_wall_screen_picture>

/** the wall rolled out: number of the screen plus 1, or 0 */
uniform sampler2D uScreenMap;
/** radius, half angle, height */
uniform vec3 uWall;
/** x and z */
uniform vec2 uWallCenter;

/** What shines at a place on the wall: the angle from its middle, and the height. */
vec3 wallPicture(float angle, float height, float lod) {
  vec2 onMap = vec2(angle / uWall.y * 0.5 + 0.5, height / uWall.z);
  if (any(lessThanEqual(onMap, vec2(0.0))) || any(greaterThanEqual(onMap, vec2(1.0)))) {
    return vec3(0.0);
  }
  int screen = int(texture2D(uScreenMap, onMap).r * 255.0 + 0.5) - 1;
  if (screen < 0) return vec3(0.0);
  vec4 area = tableRow(AREA, screen);
  vec2 uv = (vec2(angle, height) - area.xy) / area.zw;
  return screenPicture(screen, Spot(uv, vec2(angle * uWall.x, height), lod, 2.0));
}

/** What shines from the wall along a ray that starts in front of it. */
vec3 wallAlong(vec3 from, vec3 ray, float lod) {
  vec2 start = from.xz - uWallCenter;
  float a = dot(ray.xz, ray.xz);
  float b = dot(start, ray.xz);
  float discriminant = b * b - a * (dot(start, start) - uWall.x * uWall.x);
  if (a < 1e-4 || discriminant < 0.0) return vec3(0.0);
  float reach = (-b + sqrt(discriminant)) / a;
  vec2 hit = start + ray.xz * reach;
  float height = from.y + reach * ray.y;
  // below the floor it is the wall in the wet floor
  float strength = height < 0.0 ? 0.26 : 1.0;
  return wallPicture(atan(hit.x, -hit.y), abs(height), lod) * strength;
}
