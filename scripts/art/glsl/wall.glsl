#include "common.glsl"
#include "world.glsl"
#include "wall-field.glsl"
// BROKEN 0: the wall as it was built. BROKEN 1: after the breach.
uniform sampler2D uSign;

float kindAt;

float map(vec3 p) {
  float d = wallBare(p);
  if (d < .14) d = wallDetail(p, d);
#if BROKEN
  float b = 1e3;
  if (length(p.xy - HOLE) < 3.1) {
    b = breach(p);
    float rough = (ridged(p * 2.1, 4) - .5) * .22 + (fbm(p * 7., 4) - .5) * .10;
    d = max(d, -(b + rough));
    // reinforcement, torn and bent
    float j = floor(p.y / .40 + .5), bend = .05 * sin(p.x * 3.1 + j * 2.);
    float bar = length(vec2(p.y - j * .40 - bend, p.z + .30 - .10 * sin(p.x * 2. + j))) - .0125;
    bar = max(bar, -b - .10 - .52 * hash11(j + 4.));
    float i = floor(p.x / .46 + .5);
    float bar2 = length(vec2(p.x - i * .46 - .06 * sin(p.y * 2.7 + i), p.z + .42)) - .0125;
    bar2 = max(bar2, -b - .06 - .46 * hash11(i + 9.));
    d = min(d, max(min(bar, bar2), -b - .7));
  }
#endif
  float kind;
  float kit = wallKit(p, kind);
#if BROKEN
  if (abs(p.x - HOLE.x) < 1.2 && p.y < TOP - .8) kit = 1e3;
#endif
  kindAt = kit < d ? kind : -1.;
  return min(d, kit);
}

vec3 normalAt(vec3 p, float e) {
  vec2 k = vec2(1, -1);
  return normalize(k.xyy * map(p + k.xyy * e) + k.yyx * map(p + k.yyx * e) + k.yxy * map(p + k.yxy * e) + k.xxx * map(p + k.xxx * e));
}

float bare(vec3 p) {
  float kind, d = min(wallBare(p), wallKit(p, kind));
#if BROKEN
  if (length(p.xy - HOLE) < 2.6) d = max(d, -breach(p));
#endif
  return d;
}

float shadow(vec3 p, vec3 l, float k, float reach) {
  float s = 1., t = .03;
  for (int i = 0; i < 40; i++) {
    float h = bare(p + l * t);
    s = min(s, k * h / t);
    t += clamp(h, .025, .35);
    if (s < .004 || t > reach) break;
  }
  s = clamp(s, 0., 1.);
  return s * s * (3. - 2. * s);
}

float occlusion(vec3 p, vec3 n) {
  float a = 0., s = 1.;
  for (int i = 1; i <= 6; i++) { float h = .022 * float(i * i); a += (h - bare(p + n * h)) * s; s *= .66; }
  return clamp(1. - 1.55 * a, 0., 1.);
}

vec4 shade(vec2 px) {
  vec3 ro, rd;
  camera(px, ro, rd);
  float t = (1.95 - ro.z) / rd.z, far = (-1.9 - ro.z) / rd.z;
  bool hit = false;
  for (int i = 0; i < 190; i++) {
    float d = map(ro + rd * t);
    if (d < .0014) { hit = true; break; }
    t += d * .70;
    if (t > far) break;
  }
  if (!hit) return vec4(0.);
  vec3 p = ro + rd * t;
  map(p);
  float kind = kindAt;
  vec3 n = normalAt(p, .0045);
  // points below the bare surface (spalls) would shadow themselves: lift them back to it
  float sunk = max(-bare(p) - .012, 0.);
  vec3 o = p + n * sunk * 1.15;
  float ao = occlusion(o, n) * (1. - 2.2 * min(sunk, .12));
  vec2 u = facing(p), g = u / PANEL, id = floor(g), f = fract(g);

  // concrete: a shade per pour, clouded, with rain streaks off every ledge
  float cloud = fbm(p * vec3(1.1, .8, 1.1) + 2., 5);
  float tint = .165 + .050 * (hash12(id + 9.1) - .5) + .19 * (cloud - .5);
  float v = max(u.y - .74, 0.);
  float run = fbm2(vec2(u.x * 5.2, v * .22 + 1.3 * floor(u.x * .6)), 5);
  float thin = noise2(vec2(u.x * 34., v * .5 + floor(u.x * 3.) * 5.1));
  float streak = smoothstep(.44, .70, run + .16 * (thin - .5)) * (.35 + .65 * exp(-v * .42));
  float drip = smoothstep(.55, .95, noise2(vec2(u.x * 27., id.y * 9.7))) * exp(-f.y * 2.6);
  tint *= 1. - .70 * streak;
  tint *= 1. - .30 * drip;
  tint += .055 * smoothstep(.60, .84, fbm2(vec2(u.x * 3.3 + 20., v * .42), 5)) * (1. - streak);
  tint += .10 * smoothstep(.5, .95, n.y) * (.6 + .4 * cloud);
  vec3 albedo = max(tint, .018) * vec3(1., .965, .915);

  // stencilled markings, scuffed off the high spots
  vec2 s = vec2((p.x + 6.32) / 2.44, (p.y - .92) / 3.66);
  if (s.x > 0. && s.x < 1. && s.y > 0. && s.y < 1. && p.z < .6 && n.z > .5) {
    float paint = textureLod(uSign, s, 0.).a;
    paint *= smoothstep(.30, .52, fbm2(u * vec2(9., 7.) + 3., 5) + .12) * (1. - .75 * streak);
    albedo = mix(albedo, vec3(.50, .455, .375), paint * .86);
  }
  albedo = mix(albedo, vec3(.155, .147, .135) * (.6 + .8 * fbm(p * 16., 3)), smoothstep(.0, .025, sunk) * .7);
  if (kind == 0.) albedo = vec3(.05);
  if (kind == 1.) albedo *= .85;
  if (kind == 2. || kind == 4.) albedo = vec3(.045);
  if (kind == 3.) albedo = vec3(.022);

  // broken faces are paler and cleaner than the weathered skin
  float inside = 0.;
#if BROKEN
  float b = length(p.xy - HOLE) < 3. ? breach(p) : 1e3;
  inside = smoothstep(.16, .03, b) * step(p.z, batter(p.y) + .5);
  float soot = smoothstep(1.15, .0, b) * (1. - inside);
  albedo = mix(albedo, vec3(.150, .143, .132) * (.45 + 1.0 * fbm(p * 6., 4)), inside * .85);
  albedo *= 1. - .55 * soot * (.5 + .7 * fbm(p * vec3(2.4, 1.5, 2.4), 4));
#endif

  vec3 col = albedo * COLD * (.030 + .050 * max(n.y * .5 + .5, 0.)) * ao;

  // the last daylight, raking across from the left
  vec3 key = normalize(vec3(-.74, .47, .48));
  float k = max(dot(n, key), 0.);
  if (k > 0.) col += albedo * COLD * .70 * k * shadow(o + n * .012, key, 16., 4.5);

  // what comes over the top from behind: every upper edge is picked out
  float back = max(dot(n, BACK_DIR), 0.) + .30 * pow(max(n.y, 0.), 3.);
  float az = atan(rd.x, -rd.z), warm = exp(-pow((az - GLOW.x) * 2.3, 2.));
  col += (albedo * 2.6 + .05) * BONE * back * (.18 + 1.1 * warm) * smoothstep(TOP - .9, TOP - .05, p.y);

  // work lamps
  float bay = floor((p.x) / BAY);
  for (int i = -1; i <= 1; i++) {
    float b0 = (bay + float(i) + .5) * BAY;
    for (int m = 0; m < 2; m++) {
      float lx = b0 + (m == 0 ? -.68 : .68);
      float on = step(.30, hash11(lx * 3.7 + 1.3));
#if BROKEN
      if (abs(lx - HOLE.x) < 1.2) on = 0.;
#endif
      vec3 L = vec3(lx, TOP - 1.10, .30 + batter(TOP - 1.)) - p;
      float r2 = dot(L, L);
      vec3 l = L / sqrt(r2);
      float cone = pow(max(l.y, 0.), 1.5);
      col += albedo * LAMP * on * (.62 + .5 * hash11(lx)) * max(dot(n, l) + .12, 0.) * cone / (.055 + r2 * 1.05);
      if (kind == 4. && abs(p.x - lx) < .1 && n.y < -.3) col += LAMP * on * 1.5;
    }
  }
  if (kind == 2.) {
    vec3 q = vec3(p.x - BAY * floor(p.x / BAY + .5), p.y - TOP, p.z);
    if (q.y > .60 && n.y > .45) col += LAMP * .9;
  }
  if (kind == 1. && abs(p.y - TOP - .27) < .03 && p.z < .36) col += LAMP * .55;

#if BROKEN
  // the breach is lit from inside
  vec3 F = vec3(HOLE.x + .2, HOLE.y - .55, -1.9) - p;
  float fr = dot(F, F);
  col += (albedo * 1.1 + .006) * FIRE * 3.5 * max(dot(n, normalize(F)) * .85 + .15, 0.) * inside / (.5 + fr * .62) * mix(ao, 1., .3);
#endif

  // dust hangs at the foot of the wall
  float low = smoothstep(3.3, -1.7, p.y);
  col = mix(col, vec3(.0165, .0155, .0145), low * .74);
  col += BONE * .020 * warm * smoothstep(TOP - 1.6, TOP + .2, p.y);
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
  fragColor = vec4(dither(sum.a > 0. ? sum.rgb / sum.a : vec3(0.), gl_FragCoord.xy + uTile), sum.a);
}
