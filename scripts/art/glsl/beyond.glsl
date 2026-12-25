#include "common.glsl"
#include "world.glsl"
#include "wall-field.glsl"
// The last picture: standing inside the breach, looking out. Same wall, seen from behind,
// with ink-wash country beyond it and one person at the edge.
#ifndef MOUNTAIN
#define MOUNTAIN -.06
#endif
uniform vec3 uEye; uniform vec3 uAim; uniform float uLens; uniform vec3 uWho; uniform float uWhoSize;

float field(vec3 p) {
  float d = max(p.z - batter(p.y), -(p.z + 1.7));
  if (d < .14) {
    d = wallDetail(p, d);
    // the inner face was never finished: deeper board marks, ribs of the shuttering
    d -= .016 * smoothstep(.40, .5, abs(fract(p.x / 1.7 + .25) - .5)) * step(p.z, -1.5);
  }
  float b = breach(p);
  float rough = (ridged(p * 2.1, 4) - .5) * .22 + (fbm(p * 7., 4) - .5) * .10;
  d = max(d, -(b + rough));
  // reinforcement: every bar still runs into the concrete, and was torn off somewhere short of the middle
  vec2 c = p.xy - HOLE;
  float turn = atan(c.y, c.x);
  float rim = length(c * vec2(1.02, .96)) - 1.18 - .17 * sin(turn * 3. + .6) - .11 * sin(turn * 5. + 2.4);
  float torn = max(-rim, 0.);
  float j = floor(p.y / .40 + .5), side = sign(c.x), h1 = hash11(j * 3.1 + side * 7. + 4.);
  vec2 rod = vec2(p.y - j * .40 - .05 * sin(p.x * 3.1 + j * 2.) - (h1 - .62) * 1.7 * torn * torn, p.z + .30 - .10 * sin(p.x * 2. + j) - (h1 - .3) * .9 * torn * torn);
  float bar = max(length(rod) - .0115, -rim - .04 - .36 * h1);
  float i = floor(p.x / .46 + .5), h2 = hash11(i * 2.3 + sign(c.y) * 5. + 9.);
  rod = vec2(p.x - i * .46 - .06 * sin(p.y * 2.7 + i) - (h2 - .5) * 1.5 * torn * torn, p.z + .42 - (h2 - .4) * .8 * torn * torn);
  float bar2 = max(length(rod) - .0115, -rim - .02 - .30 * h2);
  d = min(d, min(bar, bar2) * .8);
  // a slab that came down across the bottom of the opening
  vec3 s = p - vec3(1.90, 1.60, -.62);
  s.xy *= rot(.055); s.yz *= rot(-.04);
  float slab = sdBox(s, vec3(.92, .13, .46)) + (ridged(p * 2.6, 4) - .5) * .10 * smoothstep(.55, .92, abs(s.x)) + (fbm(p * 9., 3) - .5) * .022;
  return min(d, slab * .8);
}

// One person in a cloak, seen from behind, lost in proportion to everything around them. The wind comes from the left.
float figure(vec3 p) {
  vec3 q = (p - uWho) / uWhoSize;
  if (length(q - vec3(.02, .11, 0.)) > .20) return (length(q - vec3(.02, .11, 0.)) - .17) * uWhoSize;
  float k = clamp((.182 - q.y) / .132, 0., 1.);                       // 0 at the collar, 1 at the hem
  float fold = sin(k * 7.5 - 1.2);
  float mid = .001 + .026 * pow(k, 1.9) + .0030 * fold * k;
  float slope = 1. - min(k / .15, 1.);
  float w = mix(.0275, .0390, k * k) * sqrt(max(1. - slope * slope * .86, 0.)) + .0022 * fold * k;
  float hem = .046 + .010 * sin(q.x * 62. + .6) + .22 * max(q.x - .030, 0.);
  float d = max(max(abs(q.x - mid) - w, abs(q.z) - .012 - .012 * k), max(q.y - .182, hem - q.y));
  // a corner of the cloak lifted by the wind
  vec2 tail = q.xy - vec2(.048, .083);
  tail.y -= .30 * tail.x + .006 * sin(tail.x * 85.);
  d = min(d, max(abs(tail.y) - .0175 + .20 * max(tail.x, 0.), max(abs(tail.x - .026) - .036, abs(q.z) - .008)));
  d *= .62;
  // legs and boots under the hem
  d = min(d, sdRoundCone(q, vec3(-.008, .075, 0.), vec3(-.0125, .006, 0.), .0105, .0072));
  d = min(d, sdRoundCone(q, vec3(.014, .075, 0.), vec3(.0155, .006, .004), .0105, .0072));
  // collar, neck, head and hair
  vec3 e = (q - vec3(.0005, .1815, 0.)) / vec3(.0165, .0085, .0150);
  d = smin(d, (length(e) - 1.) * .0085, .004);
  d = min(d, sdRoundCone(q, vec3(0., .180, 0.), vec3(.001, .198, 0.), .0062, .0060));
  e = (q - vec3(.0012, .2095, 0.)) / vec3(.0118, .0148, .0130);
  float head = (length(e) - 1.) * .0118;
  head = smin(head, length(q - vec3(.0050, .2165, 0.)) - .0098, .004);  // hair, blown the same way
  head = smin(head, length(q - vec3(.0125, .2120, 0.)) - .0040, .006);
  d = min(d, head);
  return d * uWhoSize;
}

float map(vec3 p) { return min(field(p), figure(p)); }

vec3 normalAt(vec3 p, float e) {
  vec2 k = vec2(1, -1);
  return normalize(k.xyy * map(p + k.xyy * e) + k.yyx * map(p + k.yyx * e) + k.yxy * map(p + k.yxy * e) + k.xxx * map(p + k.xxx * e));
}

float ridge(float x, float seed) {
  return fbm2(vec2(x * 3.1 + seed, seed * 1.7), 6) * .72 + .28 * abs(noise2(vec2(x * 9. + seed, seed)) * 2. - 1.);
}

// Country beyond the wall, in layers of ink.
vec3 land(vec3 rd) {
  float az = atan(rd.x, rd.z), el = rd.y;
  const float C = MOUNTAIN;
  vec3 paper = BONE * vec3(.285, .295, .315);
  float g = exp(-pow((az - C - .10) * 2.0, 2.));
  vec3 col = mix(vec3(.050, .048, .045), paper, exp(-max(el, 0.) * 3.6) * (.38 + .62 * g));
  // long low cloud
  vec2 q = vec2(az * 3.1, el * 15.);
  float cloud = smoothstep(.46, .76, fbm2(q + vec2(fbm2(q * .7, 4) * 1.4, 0.) + 4., 6));
  col = mix(col, col * .70, cloud * smoothstep(.02, .22, el));
  col += BONE * .20 * exp(-(pow((az - C - .125) * 11., 2.) + pow((el - .135) * 11., 2.)));
  // the mountain
  float x = abs(az - C) / .205;
  float top = .158 * exp(-pow(x, .92) * 2.15) ;
  top = min(top, .1370 + .0022 * noise2(vec2(az * 210., 3.)));
  top += .0018 * (noise2(vec2(az * 120., 1.)) - .5) - .012;
  float in_ = smoothstep(-.0010, .0010, top - el);
  float snow = smoothstep(.062, .125, el + .030 * (fbm2(vec2(az * 60., el * 18.), 4) - .5) * 2.);
  float flank = .5 + .5 * smoothstep(-.10, .10, (az - C) + .02 * (noise2(vec2(az * 70., el * 26.)) - .5));
  vec3 rock = mix(paper * .43, paper * .90, snow * flank);
  col = mix(col, mix(rock, paper * .92, smoothstep(.055, -.005, el) * .92), in_ * .88);
  // hills, far to near, each with mist at its feet
  for (int i = 0; i < 6; i++) {
    float f = float(i) / 5.;
    float h = mix(.030, -.120, pow(f, 1.25)) + mix(.026, .075, f) * (ridge(az * mix(2.2, .95, f), float(i) * 13.7 + 2.) - .5) * 2.;
    float m = smoothstep(-.0012, .0012, h - el);
    vec3 ink = mix(paper * .60, vec3(.030, .029, .027), pow(f, .80));
    float mist = smoothstep(.0, .075, h - el) * (1. - f * .45);
    ink = mix(ink, paper * mix(.90, .30, f), mist * (.72 + .28 * fbm2(vec2(az * 9., el * 30. + f * 7.), 4)));
    col = mix(col, ink, m);
  }
  return col;
}

vec4 shade(vec2 px) {
  vec2 u = (px * 2. - uSize) / uSize.y;
  vec3 ro = uEye, f = normalize(uAim - ro), r = normalize(cross(f, vec3(0., 1., 0.))), up = cross(r, f);
  vec3 rd = normalize(f * uLens + r * u.x + up * u.y);
  float t = 0., near = 1e3;
  bool hit = false;
  for (int i = 0; i < 200; i++) {
    vec3 p = ro + rd * t;
    float d = map(p);
    if (d < .0014) { hit = true; break; }
    t += d * .70;
    if (p.z > .9) break;
  }
  vec3 col;
  if (!hit) col = land(rd);
  else {
    vec3 p = ro + rd * t, n = normalAt(p, .0045);
    float ao = 0., s = 1.;
    for (int i = 1; i <= 5; i++) { float h = .03 * float(i * i); ao += (h - map(p + n * h)) * s; s *= .66; }
    ao = clamp(1. - 1.4 * ao, 0., 1.);
    float cloud = fbm(p * vec3(1.1, .8, 1.1) + 2., 5);
    vec3 albedo = vec3(1., .965, .915) * (.10 + .16 * (cloud - .5) + .03 * fbm(p * 7., 4));
    // daylight comes in low, through the hole only
    vec3 sun = normalize(vec3(-.10, .20, 1.));
    float open = 1., st = .04;
    for (int i = 0; i < 34; i++) { float h = map(p + n * .015 + sun * st); open = min(open, 7. * h / st); st += clamp(h, .03, .3); if (open < .01 || st > 3.) break; }
    open = clamp(open, 0., 1.);
    float sky = clamp(n.z * .5 + .5, 0., 1.) * smoothstep(-1.75, -.1, p.z);
    col = albedo * BONE * (1.9 * max(dot(n, sun), 0.) * open + 1.05 * sky * ao);
    col += albedo * BONE * .55 * pow(1. - max(dot(n, -rd), 0.), 3.) * smoothstep(-1.7, -.6, p.z) * ao;
    // the inside of the wall, almost lost
    float reach = exp(-max(length(p.xy - HOLE) - 1.05, 0.) * 1.25);
    col += albedo * BONE * (.020 + .13 * reach) * ao * (.6 + .4 * n.y);
    if (figure(p) < .003) col = vec3(.012, .011, .010) + BONE * .20 * pow(max(n.x * .3 + n.y * .5 + n.z * .8, 0.), 3.);
  }
  // light hanging in the dust around the opening
  vec3 q = ro + rd * ((-1.75 - ro.z) / rd.z);
  float halo = length(q.xy - HOLE) - 1.05;
  float rays = .55 + .9 * fbm2(vec2(atan(q.y - HOLE.y, q.x - HOLE.x) * 3.2, 2.), 4);
  col += BONE * .034 * exp(-max(halo, 0.) * .95) * rays;
  return vec4(col, 1.);
}

void main() {
  vec3 sum = vec3(0.);
  vec2 base = gl_FragCoord.xy + uTile - .5;
  for (int j = 0; j < SS; j++) for (int i = 0; i < SS; i++) sum += tone(shade(base + (vec2(i, j) + .5) / float(SS)).rgb);
  fragColor = vec4(dither(sum / float(SS * SS), gl_FragCoord.xy + uTile), 1.);
}
