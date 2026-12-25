#include "common.glsl"
#include "world.glsl"
// Pieces of the wall, on a sheet of COLS x ROWS. Each keeps one formed face; the rest is torn.
uniform float uCols; uniform float uRows;

vec3 seed;

float chunk(vec3 p) {
  float d = -1e3;
  for (int i = 0; i < 11; i++) {
    vec3 n = normalize(hash33(seed + float(i) * 3.7) * 2. - 1.);
    float k = .40 + .26 * hash13(seed + float(i) * 1.9);
    d = max(d, dot(p, n) - k);
  }
  float formed = p.z - .30;
  d = smax(d, dot(p, normalize(hash33(seed + 40.) * vec3(1., 1.6, 1.) - vec3(.5, .8, .5))) - .34, .03);
  float torn = (ridged(p * 3.1 + seed, 5) - .5) * .15 + (fbm(p * 11. + seed, 4) - .5) * .06;
  d = max((d + torn) * .75, formed);
  // reinforcement sticking out
  vec3 q = p; q.xy *= rot(hash13(seed + 2.) * 6.);
  float bar = max(length(vec2(q.y + .06 * sin(q.x * 5.), q.z + .02)) - .022, abs(q.x - .16) - .62 - .16 * hash13(seed));
  return min(d, bar);
}

vec3 normalAt(vec3 p) {
  vec2 k = vec2(1, -1); float e = .004;
  return normalize(k.xyy * chunk(p + k.xyy * e) + k.yyx * chunk(p + k.yyx * e) + k.yxy * chunk(p + k.yxy * e) + k.xxx * chunk(p + k.xxx * e));
}

vec4 shade(vec2 px) {
  vec2 cells = vec2(uCols, uRows), g = px / uSize * cells, id = floor(g);
  vec2 u = (fract(g) * 2. - 1.) * .96;
  seed = vec3(id.x * 7.3 + 2.1, id.y * 5.9 + 4.2, id.x + id.y * 3.);
  vec3 ro = vec3(u, 2.2), rd = vec3(0., 0., -1.);
  vec3 a = hash33(seed + 20.) * vec3(1.1, 1.5, 6.) - vec3(.55, .75, 0.);
  float t = 0.; bool hit = false;
  #define TURN_IT(v) v.yz *= rot(a.x); v.xz *= rot(a.y); v.xy *= rot(a.z);
  vec3 o = ro, r = rd; TURN_IT(o) TURN_IT(r)
  for (int i = 0; i < 90; i++) { float d = chunk(o + r * t); if (d < .002) { hit = true; break; } t += d * .7; if (t > 4.) break; }
  if (!hit) return vec4(0.);
  vec3 p = o + r * t, n = normalAt(p);
  vec3 key = normalize(vec3(-.74, .60, .40)), low = normalize(vec3(.35, -.85, -.25)); TURN_IT(key) TURN_IT(low)
  float ao = 0., s = 1.; for (int i = 1; i <= 4; i++) { float h = .05 * float(i); ao += (h - chunk(p + n * h)) * s; s *= .7; }
  ao = clamp(1. - 1.6 * ao, 0., 1.);
  float formed = smoothstep(.29, .298, p.z);
  vec3 albedo = mix(vec3(.16, .152, .14) * (.6 + .8 * fbm(p * 8. + seed, 4)), vec3(.12, .116, .108) * (.8 + .4 * noise(vec3(p.x * 2., p.y * 40., 1.))), formed);
  vec3 col = albedo * COLD * (.06 * ao + .85 * max(dot(n, key), 0.));
  col += (albedo + .01) * FIRE * .62 * pow(max(dot(n, low), 0.), 1.5) * ao * (1. - .8 * formed);
  return vec4(col, 1.);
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
