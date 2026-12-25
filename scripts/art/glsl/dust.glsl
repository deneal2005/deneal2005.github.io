#include "common.glsl"
#include "world.glsl"
// Bursts of dust and steam on a sheet, marched through as volumes and lit from the upper right.
uniform float uCols; uniform float uRows;

float density(vec3 p, float s) {
  float r = length(p * vec3(1., 1.08, 1.));
  if (r > 1.02) return 0.;
  vec3 w = vec3(noise(p * 2.1 + s), noise(p * 2.1 + s + 5.), noise(p * 2.1 + s + 9.)) - .5;
  float n = 1. - ridged(p * 1.7 + w * .55 + s, 6);
  float hold = smoothstep(1.02, .70, r);
  return hold * smoothstep(.0, .42, (.60 - r) * .80 + (.44 - n) * 1.75);
}

void main() {
  vec2 px = gl_FragCoord.xy + uTile, g = px / uSize * vec2(uCols, uRows), id = floor(g);
  vec2 u = (fract(g) * 2. - 1.) * 1.04;
  float s = 3.7 + id.x * 13.1 + id.y * 29.7;
  vec3 l = normalize(vec3(.62, .66, .20));
  float through = 1., glow = 0.;
  const float STEP = .042;
  float t = STEP * hash12(px);
  for (int i = 0; i < 50 && through > .01; i++, t += STEP) {
    vec3 p = vec3(u, 1.05 - t);
    float d = density(p, s);
    if (d < .002) continue;
    float shade = density(p + l * .10, s) + density(p + l * .24, s) + .8 * density(p + l * .48, s);
    float a = 1. - exp(-d * STEP * 4.6);
    glow += through * a * (.10 + 1.05 * exp(-shade * 1.35));
    through *= 1. - a;
  }
  float a = 1. - through;
  vec3 col = a > .001 ? BONE * vec3(.30, .292, .282) * glow / a + vec3(.012) : vec3(0.);
  a *= smoothstep(1.03, .90, max(abs(u.x), abs(u.y)));
  fragColor = vec4(tone(col), a);
}
