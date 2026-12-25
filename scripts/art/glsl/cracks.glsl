#include "common.glsl"
#include "world.glsl"
#include "wall-field.glsl"
// The wall giving way: a fracture network around the point of impact, as an overlay for
// the intact wall. REACH sets how far it has run; every stage contains the one before it.

// Voronoi cells in log-polar space, so the pieces get smaller towards the centre.
const float SPOKES = 9.;

float shatter(vec2 q, float reach, out vec2 cell) {
  q *= rot(.35 * sin(length(q) * 1.7 + 1.) + .25 * (noise2(q * 1.1 + 6.) - .5));
  q += .42 * length(q) * (vec2(noise2(q * 1.3 + 3.), noise2(q * 1.3 + 11.)) - .5);
  q += .105 * (vec2(noise2(q * 5. + 5.), noise2(q * 5. + 17.)) - .5);
  q += .022 * (vec2(noise2(q * 23. + 5.), noise2(q * 23. + 17.)) - .5);
  float r = length(q) + 1e-3;
  vec2 x = vec2(log(r + .05) * 1.55, (atan(q.y, q.x) / (2. * PI) + .5) * SPOKES);
  vec2 n = floor(x), f = fract(x), mg, mr, id;
  float md = 8.;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 g = vec2(i, j), c = vec2(n.x + g.x, mod(n.y + g.y, SPOKES));
    vec2 v = g + .04 + .92 * hash22(c + 4.7) - f;
    float d = dot(v, v);
    if (d < md) { md = d; mr = v; mg = g; id = c; }
  }
  cell = id;
  float m = 0.;
  for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++) {
    vec2 g = mg + vec2(i, j), c = vec2(n.x + g.x, mod(n.y + g.y, SPOKES));
    vec2 v = g + .04 + .92 * hash22(c + 4.7) - f;
    if (dot(mr - v, mr - v) < 1e-5) continue;
    vec2 across = normalize(v - mr);
    float e = dot(.5 * (mr + v), across) * r * .66;
    float spoke = smoothstep(.45, .92, abs(across.y)), key = hash12(id + c + 1.3);
    float run = reach * mix(key > .42 ? .10 + .55 * key : .04, .30 + .82 * key, spoke);
    float left = clamp(1. - r / run, 0., 1.);
    float w = (.0032 + .034 * pow(left, 1.7)) * (.35 + 1.3 * noise2(q * 4.3 + 2.));
    m = max(m, smoothstep(w, w * .30, e) * smoothstep(0., .10, left));
  }
  return m;
}

vec4 shade(vec2 px) {
  vec3 ro, rd;
  camera(px, ro, rd);
  float t = (1.95 - ro.z) / rd.z;
  bool hit = false;
  for (int i = 0; i < 110; i++) {
    float d = wallBare(ro + rd * t);
    if (d < .002) { hit = true; break; }
    t += d * .8;
    if ((ro + rd * t).z < -.6) break;
  }
  if (!hit) return vec4(0.);
  vec3 p = ro + rd * t;
  vec2 q = p.xy - HOLE;
  if (length(q) > REACH * 1.25 || p.y > TOP - .02) return vec4(0.);
  vec2 cell, other;
  float m = shatter(q, REACH, cell);
  float lip = max(shatter(q + vec2(-.84, .54) * .021, REACH, other) - m, 0.);
  float r = length(q);

  // slabs near the centre have already shifted
  float loose = smoothstep(REACH * .46, REACH * .16, r) * smoothstep(1.2, 3.2, REACH);
  float tilt = (hash12(cell + 8.1) - .5) * loose;

  vec3 col = vec3(.014, .013, .012);
  float glow = m * smoothstep(REACH * .42, REACH * .05, r) * smoothstep(1., 3., REACH);
  col += FIRE * glow * glow * .095;
  float a = max(m * .97, abs(tilt) * .62);
  if (tilt > 0. && m < .3) col = mix(vec3(.12, .115, .105), col, m);
  a = max(a, lip * .42);
  col = mix(col, vec3(.30, .285, .255), lip * (1. - m));
  return vec4(col, a);
}

void main() {
  vec4 sum = vec4(0.);
  vec2 base = gl_FragCoord.xy + uTile - .5;
  for (int j = 0; j < SS; j++) for (int i = 0; i < SS; i++) {
    vec4 c = shade(base + (vec2(i, j) + .5) / float(SS));
    sum += vec4(tone(c.rgb) * c.a, c.a);
  }
  sum /= float(SS * SS);
  fragColor = vec4(sum.a > 0. ? sum.rgb / sum.a : vec3(0.), sum.a);
}
