#include "common.glsl"
#include "world.glsl"
#include "titan-field.glsl"
#include "wall-field.glsl"
// The hand on the parapet. FRONT 0: all of it, to stand behind the wall.
// FRONT 1: only the fingers that reach over the edge, to lie in front of it.

#ifndef HAND_SEED
#define HAND_SEED vec3(2.7, .2, 7.7)
#endif

#if PORTRAIT
const vec3 GRIP = vec3(-1.75, 6., 0.);
#else
const vec3 GRIP = vec3(-2.95, 6., 0.);
#endif

float handField(vec3 p, float detail) {
  vec3 q = p - GRIP;
  float bound = sdBox(q - vec3(.1, -.2, -1.6), vec3(2.6, 3.4, 3.4));
  if (bound > .6) return bound;
  float d = 1e3;
  for (int i = 0; i < 4; i++) {
    float x = i == 0 ? -1.06 : i == 1 ? -.40 : i == 2 ? .32 : 1.03;
    float L = i == 0 ? .74 : i == 1 ? .97 : i == 2 ? 1.06 : .94;
    float r = i == 0 ? .305 : i == 1 ? .355 : i == 2 ? .370 : .355;
    float sway = i == 0 ? -.13 : i == 1 ? -.02 : i == 2 ? .05 : .16;
    vec3 a = vec3(x * .86, 1.62 - .10 * abs(x), -1.30);                    // knuckle
    vec3 b = vec3(x * 1.02, .92 + .46 * L, .06);                            // first joint, highest
    vec3 c = vec3(x + sway * .55, .26 + .10 * L, 1.10);                     // second joint, over the edge
    vec3 e = vec3(x + sway, .12 - 1.02 * L, 1.02);                          // tip, pressed to the face
    float f = sdRoundCone(q, a, b, r * 1.02, r * .90);
    f = smin(f, sdRoundCone(q, b, c, r * .90, r * .80), .14);
    f = smin(f, sdRoundCone(q, c, e, r * .84, r * .60), .12);
    // bony joints, flattened across the finger
    f = smin(f, length((q - b) * vec3(.98, .90, 1.)) - r * 1.04, .16);
    f = smin(f, length((q - c) * vec3(.98, .95, 1.)) - r * .93, .14);
    f = smin(f, length((q - a) * vec3(.95, .95, .85)) - r * 1.22, .24);
    // pad of the fingertip, spread by the weight on it
    f = smin(f, sdEllipsoid(q - e - vec3(0., .06, -.04), vec3(r * .80, r * .95, r * .55)), .10);
    // the nail, sunk into the tip
    vec3 m = q - e - vec3(0., .10, r * .50);
    m.yz *= rot(-.17);
    float bed = sdEllipsoid(m, vec3(r * .50, r * .80, r * .27));
    f = smax(f, -(bed - .014), .012);
    f = min(f, bed);
    d = smin(d, f, .05);
  }
  // webbing, back of the hand, wrist and forearm
  d = smin(d, sdRoundCone(q, vec3(-.95, 1.36, -.95), vec3(.95, 1.36, -.95), .26, .30), .22);
  d = smin(d, sdEllipsoid(q - vec3(.02, 1.22, -2.15), vec3(1.42, .58, 1.15)), .34);
  d = smin(d, sdRoundCone(q, vec3(.15, .95, -2.7), vec3(1.05, -2.9, -4.4), .78, .98), .50);
  // the thumb, braced along the top
  d = smin(d, sdRoundCone(q, vec3(1.35, 1.0, -1.7), vec3(1.92, .55, -.55), .34, .30), .25);
  d = smin(d, sdRoundCone(q, vec3(1.92, .55, -.55), vec3(1.98, .36, .28), .30, .22), .10);
  if (detail < .5 || d > .20) return d;
  float s = 3.4;
  d = stone(q / s + HAND_SEED, d / s) * s;
  // folds across the joints
  float across = length((q.yz - vec2(1.35, .06)) * vec2(1., .8));
  d += .010 * (.5 + .5 * sin(atan(q.z - .1, q.y + .2) * 40.)) * smoothstep(.36, .12, across);
  return d;
}

float map(vec3 p) { return handField(p, 1.); }
float bare(vec3 p) { return min(handField(p, 0.), wallBare(p)); }

vec3 normalAt(vec3 p, float e) {
  vec2 k = vec2(1, -1);
  return normalize(k.xyy * map(p + k.xyy * e) + k.yyx * map(p + k.yyx * e) + k.yxy * map(p + k.yxy * e) + k.xxx * map(p + k.xxx * e));
}

float shadow(vec3 p, vec3 l, float k, float reach) {
  float s = 1., t = .04;
  for (int i = 0; i < 36; i++) {
    float h = bare(p + l * t);
    s = min(s, k * h / t);
    t += clamp(h, .03, .35);
    if (s < .004 || t > reach) break;
  }
  s = clamp(s, 0., 1.);
  return s * s * (3. - 2. * s);
}

float occlusion(vec3 p, vec3 n) {
  float a = 0., s = 1.;
  for (int i = 1; i <= 6; i++) { float h = .022 * float(i * i) + .01; a += (h - bare(p + n * h)) * s; s *= .68; }
  return clamp(1. - 1.35 * a, 0., 1.);
}

vec4 shade(vec2 px) {
  vec3 ro, rd;
  camera(px, ro, rd);
  float t = (1.9 - ro.z) / rd.z, far = (-5.2 - ro.z) / rd.z;
  bool hit = false;
  for (int i = 0; i < 150; i++) {
    vec3 p = ro + rd * t;
    float d = map(p);
#if FRONT
    if (wallBare(p) < .004) break;
#endif
    if (d < .0018) { hit = true; break; }
#if FRONT
    d = min(d, max(wallBare(p), .006));
#endif
    t += d * .72;
    if (t > far) break;
  }
#if FRONT
  // where the wall is seen instead, keep the shadow the fingers throw on it
  if (!hit) {
    vec3 p = ro + rd * t;
    if (wallBare(p) > .02 || length((p - GRIP).xy * vec2(.6, .9)) > 2.3) return vec4(0.);
    float near = 0., s = 1.;
    for (int i = 1; i <= 5; i++) { float h = .06 * float(i); near += max(h - handField(p + vec3(-.35, .28, .9) * h, 0.), 0.) * s; s *= .75; }
    return vec4(vec3(0.), clamp(near * 1.35, 0., .86));
  }
#endif
  if (!hit) return vec4(0.);
  vec3 p = ro + rd * t, n = normalAt(p, .007), q = (p - GRIP) / 3.4;
  map(p);
  float crack = gCrack, deep = gDeep;
  float ao = occlusion(p, n) * (1. - .86 * crack);

  float grime = fbm(q * 3.1 + 5.3, 5);
  vec3 albedo = mix(vec3(.060, .057, .053), vec3(.185, .175, .160), smoothstep(.28, .74, grime));
  albedo *= .45 + .55 * ao;
  float dust = smoothstep(.40, .95, n.y + .5 * (fbm(q * 5., 4) - .5));
  albedo = mix(albedo, vec3(.32, .305, .28), dust * .5);

  vec3 col = albedo * COLD * (.040 + .10 * max(n.y * .5 + .5, 0.)) * ao;
  vec3 key = normalize(vec3(-.74, .47, .48));
  col += albedo * COLD * .95 * max(dot(n, key), 0.) * (1. - .85 * crack) * shadow(p + n * .02, key, 12., 4.);
  float back = max(dot(n, BACK_DIR) + .05, 0.);
  col += BONE * back * 1.05 * mix(.55, 1., dust) * shadow(p + n * .03, BACK_DIR, 10., 4.) * (1. - .9 * crack);
  col += BONE * pow(1. - max(dot(n, -rd), 0.), 5.) * .07 * ao;
  // a little of the work lamps from below
  col += albedo * LAMP * .16 * max(-n.y * .6 + n.z * .3, 0.) * ao;
  col += FIRE * deep * smoothstep(.5, .75, noise(q * 1.9 + 3.)) * .35;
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
