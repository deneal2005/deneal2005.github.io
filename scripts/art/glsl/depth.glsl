#include "common.glsl"
#include "world.glsl"
#include "wall-field.glsl"
// What burns behind the breach: smoke lit from below, seen only through the hole.
void main() {
  vec2 px = gl_FragCoord.xy + uTile;
  vec3 ro, rd;
  camera(px, ro, rd);
  vec3 p = ro + rd * ((-3.2 - ro.z) / rd.z);
  vec2 q = (p.xy - HOLE) * .85;
  float a = smoke(q + 4.3, 7), b = smoke(q + vec2(.03, -.12) + 4.3, 5);
  float relief = clamp((a - b) * 3.2 + .45, 0., 1.);
  float low = smoothstep(1.5, -1.7, p.y - HOLE.y);
  vec3 col = vec3(.012, .009, .008);
  col += FIRE * (.030 + .46 * relief * relief) * mix(.10, 1., low);
  col += vec3(1., .36, .14) * pow(relief, 3.) * pow(low, 3.) * .42;
  float edge = smoothstep(3.0, 1.9, length(p.xy - HOLE));
  fragColor = vec4(dither(tone(col), px), edge);
}
