vec4 texel = texture2D(map, vMapUv);
vec3 light = texel.rgb * texel.rgb * uRange;
// @baked

// close to the lens a fine grain stands in for detail that the texture is too small to hold
float lensDistance = length(vPositionWorld - cameraPosition);
float grain = valueNoise(vPositionWorld * 90.0) * 0.6 + valueNoise(vPositionWorld * 260.0) * 0.4;
light *= mix(1.0, 0.80 + 0.40 * grain, (1.0 - smoothstep(1.2, 7.0, lensDistance)) * 0.75);

light *= uPower * uTint;
// @light
light *= min(1.0, uMaxLuminance / max(max(light.r, max(light.g, light.b)), 1e-4));

vec3 facing = normalize(vNormalWorld);
if (dot(facing, cameraPosition - vPositionWorld) < 0.0) facing = -facing;
for (int i = 0; i < uLampColor.length(); i++) {
  vec3 color = uLampColor[i];
  if (color.r + color.g + color.b <= 0.001) continue;
  vec3 toLamp = uLampPosition[i].xyz - vPositionWorld;
  float reach = uLampPosition[i].w;
  float distanceSquared = dot(toLamp, toLamp);
  float falloff = 1.0 / (1.0 + distanceSquared / (reach * reach));
  float lambert = 0.25 + 0.75 * max(dot(facing, toLamp / sqrt(distanceSquared + 1e-4)), 0.0);
  light += color * falloff * falloff * lambert * (light * 1.6 + texel.rgb * 0.12 + 0.006);
}
// @finish
diffuseColor.rgb = light;
