#include "common.glsl"
#include "world.glsl"
void main() {
  vec2 px = gl_FragCoord.xy + uTile;
  vec3 ro, rd;
  camera(px, ro, rd);
  fragColor = vec4(dither(tone(sky(rd)), px), 1.);
}
