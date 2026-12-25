#include "common.glsl"
// A form that has been carried around: folded twice, damp once, worn at the edges.
// Flat enough to print on, lit from the upper left. p runs 0..1 across and up.

const float ACROSS = .515, DOWN = .488;   // where it was folded

float crease(float d, float w) { return exp(-abs(d) / w); }

float height(vec2 p) {
  float aspect = uSize.y / uSize.x;
  vec2 q = vec2(p.x, p.y * aspect);
  float h = .030 * fbm2(q * 1.7 + 3.1, 3) + .010 * fbm2(q * 5.5 + 9.3, 4);
  // crumpling: sharp little ridges between flat facets
  h += .0125 * abs(noise2(q * 3.4 + 1.7) - .5) + .0062 * abs(noise2(q * 8.5 + 6.1) - .5);
  // each fold leaves the halves at a slight angle, and a ridge that never lies flat again
  float across = p.y - ACROSS + .0016 * (noise2(vec2(p.x * 26., 4.)) - .5);
  float down = p.x - DOWN + .0014 * (noise2(vec2(p.y * 30., 8.)) - .5);
  h += .020 * abs(across) * aspect + .014 * abs(down);
  h += .0024 * crease(across, .0032) - .0016 * crease(across - .0045, .0030);
  h += .0016 * crease(down, .0030) - .0011 * crease(down + .0042, .0028);
  // fibre
  h += .00055 * (noise2(q * vec2(210., 420.)) - .5) + .0004 * (noise2(q * 640.) - .5);
  return h;
}

// Foxing: small round spots, each its own size and strength
float spots(vec2 x, float share) {
  vec2 id = floor(x), f = fract(x);
  float s = 0.;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 g = vec2(i, j), k = id + g;
    if (hash12(k + 3.3) > share) continue;
    float r = .08 + .34 * pow(hash12(k + 8.1), 3.);
    float d = length(g + .2 + .6 * hash22(k) - f + .10 * (noise2(x * 9.) - .5));
    s = max(s, smoothstep(r, r * .35, d) * (.35 + .65 * hash12(k + 1.9)));
  }
  return s;
}

void main() {
  vec2 px = gl_FragCoord.xy + uTile, p = px / uSize;
  float aspect = uSize.y / uSize.x;
  vec2 q = vec2(p.x, p.y * aspect);
  const float E = .0011;
  vec3 n = normalize(vec3(height(p - vec2(E, 0.)) - height(p + vec2(E, 0.)), height(p - vec2(0., E / aspect)) - height(p + vec2(0., E / aspect)), 2. * E * 1.05));
  vec3 l = normalize(vec3(-.52, .62, .72));
  float light = .60 + .56 * max(dot(n, l), 0.);

  vec3 col = vec3(.735, .628, .446);                                     // the sheet
  col *= 1. - .10 * smoothstep(.42, .75, fbm2(q * 2.6 + 21., 4));        // uneven ageing
  float damp = fbm2(q * 1.35 + 40., 4) + .55 * smoothstep(.55, 1.15, distance(p, vec2(.18, .80)));
  float tide = damp - .86;
  col *= 1. - .10 * smoothstep(0., .10, tide) - .16 * exp(-abs(tide) * 90.);   // a dried-out water mark
  col = mix(col, vec3(.80, .74, .60), .46 * crease(p.y - ACROSS, .0021) * smoothstep(.42, .7, noise2(vec2(p.x * 70., 2.))));   // print rubbed off along the folds
  col = mix(col, vec3(.80, .74, .60), .34 * crease(p.x - DOWN, .0020) * smoothstep(.46, .7, noise2(vec2(3., p.y * 80.))));

  // handled edges: darker, and not quite straight any more
  vec2 m = min(p, 1. - p) * vec2(1., aspect);
  float edge = min(m.x, m.y);
  col *= 1. - .34 * exp(-edge * 26.) - .20 * exp(-edge * 120.) * (.4 + noise2(q * 60.));
  float fox = max(spots(q * 34., .10), .7 * spots(q * 90. + 7., .07)) * smoothstep(.30, .62, fbm2(q * 3.4 + 15., 3));
  col *= mix(vec3(1.), vec3(.76, .66, .50), .62 * fox);
  col *= light;

  float ragged = .0022 + .0032 * fbm2(q * 24., 3) + .006 * smoothstep(.72, .86, noise2(q * 9. + 3.));
  float corner = length(max(vec2(.022) - m, 0.)) - .016;                 // corners go soft first
  float a = smoothstep(0., .0016, edge - ragged) * smoothstep(.0016, 0., corner);
  fragColor = vec4(pow(clamp(col, 0., 1.), vec3(1. / 2.2)), a);
}
