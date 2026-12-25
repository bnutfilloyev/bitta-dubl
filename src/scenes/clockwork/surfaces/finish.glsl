// still and turning surfaces each bring their own daylightOn
vec3 hue = hueOf(light);
float materialGrain = grainOf(texel.rgb, textureLod(map, vMapUv, 3.5).rgb);
light = daylightOn(light, hue, materialGrain);
light = addLanterns(light, hue, materialGrain, facing);
light = clamp(turnToGold(light, facing), 0.0, 40.0);
