#include "common.glsl"
#include "world.glsl"
#include "titan-field.glsl"
// The titan behind the wall. LIT 0: only the light behind it. LIT 1: a searchlight on its face.
// EYES 1: nothing but the embers in its eyes, as a layer of their own.

#ifndef CLAY
#define CLAY 0
#endif

const float SCALE = 3.85;
const vec3 HEAD = vec3(3.55, 11.45, -5.6);

vec3 toHead(vec3 p) {
  p = (p - HEAD) / SCALE;
  float bow = smoothstep(-1.9, -.7, p.y); // the head bows, the shoulders don't
  p.yz *= rot(-.30 * bow);
  p.xz *= rot(-.13 * bow - .06);
  return p;
}

float map(vec3 p) { return titanField(toHead(p), CLAY == 1 ? 0. : 1.) * SCALE; }
float bare(vec3 p) { return titanField(toHead(p), 0.) * SCALE; }

vec3 normalAt(vec3 p, float e) {
  vec2 k = vec2(1, -1);
  return normalize(k.xyy * map(p + k.xyy * e) + k.yyx * map(p + k.yyx * e) + k.yxy * map(p + k.yxy * e) + k.xxx * map(p + k.xxx * e));
}

float shadow(vec3 p, vec3 l, float k, float reach) {
  float s = 1., t = .06;
  for (int i = 0; i < 34; i++) {
    float h = bare(p + l * t) + .02;
    s = min(s, k * h / t);
    t += clamp(h, .05, .5);
    if (s < .005 || t > reach) break;
  }
  s = clamp(s, 0., 1.);
  return s * s * (3. - 2. * s);
}

float occlusion(vec3 p, vec3 n) {
  float a = 0., s = 1.;
  for (int i = 1; i <= 6; i++) { float h = .035 * float(i * i) + .02; a += (h - map(p + n * h)) * s; s *= .70; }
  return clamp(1. - 1.05 * a, 0., 1.);
}

vec4 shade(vec2 px) {
  vec3 ro, rd;
  camera(px, ro, rd);
  float t = (-.6 - ro.z) / rd.z, far = (-11. - ro.z) / rd.z;
  bool hit = false;
  for (int i = 0; i < 150; i++) {
    float d = map(ro + rd * t);
    if (d < .0022 * (1. + t * .05)) { hit = true; break; }
    t += d * .72;
    if (t > far) break;
  }
  if (!hit) return vec4(0.);
  vec3 p = ro + rd * t, h = toHead(p);

#if EYES
  vec3 q = vec3(abs(h.x + .02 * sin(h.y * 2.3 + .6)), h.yz) - vec3(.282, -.012, .735);
  float iris = length(q.xy * vec2(1., 1.15));
  float on = step(.55, h.z) * step(h.z, .82);
  float core = smoothstep(.034, .012, iris) * on, halo = exp(-iris * iris * 190.) * on;
  vec3 e = FIRE * vec3(1., .85, .8) * (.55 * halo) + vec3(1., .50, .28) * core * 1.5;
  return vec4(e, clamp(core + halo * .62, 0., 1.));
#endif

  vec3 n = normalAt(p, .010);
  map(p);
  float crack = gCrack, deep = gDeep;
  float ao = occlusion(p, n) * (1. - .86 * crack), hollow = titanHollow(h);
  float heat = max(deep * .8 * smoothstep(.42, .70, noise(h * 1.9 + 5.)), hollow * (.10 + 1.25 * pow(ridged(h * 5.5, 4), 2.6)));

  // basalt and ash: near black in the folds, pale dust where it could settle
  float grime = fbm(h * 2.6 + 1.3, 5);
  vec3 albedo = mix(vec3(.052, .049, .046), vec3(.165, .156, .144), smoothstep(.28, .74, grime));
  albedo *= .50 + .50 * ao;
  float dust = smoothstep(.40, .95, n.y + .5 * (fbm(h * 5., 4) - .5));
  albedo = mix(albedo, vec3(.30, .285, .26), dust * .5);

  float facing = max(dot(n, -rd), 0.);
  vec3 col = vec3(0.);
  // cold light from the sky, front and above
  col += albedo * COLD * (.030 + .10 * max(n.y * .6 + .4, 0.)) * ao;
  vec3 front = normalize(vec3(-.80, .50, .55));
  col += albedo * COLD * .10 * max(dot(n, front), 0.) * ao * shadow(p + n * .04, front, 7., 5.);
  // the light behind: a hard rim on the right, a thin one on the left
  float back = max(dot(n, BACK_DIR) + .06, 0.);
  col += BONE * back * 1.95 * mix(.55, 1., dust) * (.03 + .97 * shadow(p + n * .05, BACK_DIR, 10., 6.)) * (1. - .9 * crack);
  vec3 left = normalize(vec3(-.93, .28, -.52));
  col += BONE * max(dot(n, left), 0.) * .27 * (.03 + .97 * shadow(p + n * .05, left, 8., 6.)) * (1. - .9 * crack);
  col += BONE * pow(1. - facing, 5.) * .10 * ao;

#if LIT
  // one searchlight, thrown up from the parapet on the left
  vec3 a = vec3(-3.6, TOP + .6, .6) - p;
  float ra = length(a);
  vec3 la = a / ra;
  col += (albedo + .030) * (1. - .85 * crack) * LAMP * pow(max(dot(n, la), 0.), 1.35) * 5.6 * shadow(p + n * .04, la, 14., ra) / (1. + ra * ra * .030);
  col += albedo * LAMP * .07 * ao;
#endif

  // embers deep in the fractures and in the hollow of the skull
  col = mix(col, col * .25, hollow);
  col += FIRE * heat * .95 + vec3(1., .40, .16) * pow(heat, 4.) * .35;

  // the shoulders drown in the lit smoke behind the wall
  float pool = smoothstep(9.0, 6.6, p.y + 1.3 * (fbm(vec3(p.xy * .55, 2.), 4) - .5));
  float depth = 1. - exp(-max(t - 16.5, 0.) * .030);
  col = mix(col, air(rd), clamp(.035 + depth * .8 + pool * .95, 0., .985));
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
