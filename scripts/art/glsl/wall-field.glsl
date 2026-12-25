// ── The wall: a dam-like fortification in board-formed concrete ───────────

const float BAY = 3.4;             // from buttress to buttress
const vec2 HOLE = vec2(2.05, 3.05); // centre of the breach

float batter(float y) { return (TOP - y) * .05; } // the face leans out towards its base

// Outline of the breach, negative inside. Struck from behind, so it spalls wider at the front.
float breach(vec3 p) {
  vec2 q = p.xy - HOLE;
  float a = atan(q.y, q.x), r = length(q * vec2(1.02, .96));
  float lobes = .17 * sin(a * 3. + .6) + .11 * sin(a * 5. + 2.4) + .06 * sin(a * 8. + 1.1);
  float R = 1.18 + lobes;
  R += .46 * smoothstep(-1.1, .45, p.z);
  float cell, chip;
  fractures(vec3(p.xy * 1.25, p.z * .8) + 3.1, cell);
  fractures(vec3(p.xy * 3.4, p.z * 2.6) + 7.7, chip);
  R += (cell - .5) * .62 + (chip - .5) * .16;
  // nothing is left hanging in the middle
  float clear = 1.02 + lobes * .8 + .34 * (fbm2(p.xy * 2.3 + 5., 4) - .5);
  return min(r - R, r - clear) * .8;
}

float wallBare(vec3 p) {
  float y = TOP - p.y, lean = batter(p.y);
  float d = max(p.z - lean, -(p.z + 1.7));
  // buttresses, chamfered
  vec2 r = vec2(abs(p.x - BAY * floor(p.x / BAY + .5)), p.z - lean);
  vec2 h = vec2(.46 + .010 * y, .30 + .050 * y);
  float rib = sdBox2(r, h);
  rib = max(rib, dot(r, vec2(.7071)) - (h.x + h.y) * .7071 + .055);
  d = min(d, rib);
  d = max(d, p.y - TOP + .10);
  // the parapet: a deep overhanging beam with a shadow gap, carried on corbels
  float beam = sdBox2(vec2(p.y - TOP + .37, p.z + .50), vec2(.37, 1.22));
  beam = max(beam, -sdBox2(vec2(p.y - TOP + .55, p.z - .74), vec2(.020, .07)));
  d = min(d, beam);
  vec3 k = vec3(p.x - .68 * floor(p.x / .68 + .5), p.y - TOP + .97, p.z - .32);
  float corbel = max(sdBox(k, vec3(.115, .25, .37)), dot(k.yz, vec2(-.60, .80)) - .155);
  d = min(d, corbel);
  d = min(d, sdBox2(vec2(p.y - TOP - .02, p.z - .63), vec2(.030, .060)));
  return d;
}

// Everything small enough to give the size away: railing, sentry boxes, lamps, masts, people.
float wallKit(vec3 p, out float kind) {
  kind = 0.;
  float d = 1e3;
  float y = p.y - TOP;
  if (y > -.12) {
    float px = p.x - .24 * floor(p.x / .24 + .5);
    d = max(length(vec2(px, p.z - .63)) - .0070, abs(y - .10) - .065);
    d = min(d, min(length(vec2(y - .165, p.z - .63)), length(vec2(y - .105, p.z - .63))) - .0055);

    float id = floor(p.x / BAY + .5);
    if (id != -1.) {
      vec3 s = vec3(p.x - BAY * id, y, p.z - .12);
      float hut = sdBox(s - vec3(0., .20, 0.), vec3(.30, .20, .27));
      hut = max(hut, -sdBox(s - vec3(0., .270, .27), vec3(.215, .026, .06)));
      hut = min(hut, sdBox(s - vec3(0., .415, .03), vec3(.355, .020, .345)));
      if (hut < d) { d = hut; kind = 1.; }
      // a searchlight on the roof, thrown up towards the titan
      vec3 l = s - vec3(.02, .565, .05);
      l.xy *= rot(-.42); l.yz *= rot(-.55);
      float drum = max(length(l.xz) - .095 - .012 * smoothstep(.04, .07, abs(l.y)), abs(l.y) - .085);
      drum = min(drum, sdCapsule(s, vec3(.02, .43, .05), vec3(.02, .53, .05), .018));
      if (drum < d) { d = drum; kind = 2.; }
      float mast = sdCapsule(s, vec3(-.24, .4, -.1), vec3(-.24, 1.12 + .3 * hash11(id + 3.), -.1), .0085);
      mast = min(mast, sdCapsule(s, vec3(-.33, .98, -.1), vec3(-.15, .98, -.1), .006));
      d = min(d, mast);
    }
    // sentries at the rail
    float who[6] = float[6](-7.35, -5.32, -5.08, .92, 5.02, 8.1);
    for (int i = 0; i < 6; i++) {
      vec3 q = vec3(p.x - who[i], y, p.z - .50);
      q.x += .06 * (y - .1) * (hash11(float(i)) - .5) * 4.;
      float body = sdRoundCone(q, vec3(0., .03, 0.), vec3(0., .145, 0.), .034, .021);
      body = min(body, length(q - vec3(0., .192, 0.)) - .0165);
      if (body < d) { d = body; kind = 3.; }
    }
  }
  // work lamps under the parapet
  float bx = p.x - BAY * .5;
  bx -= BAY * floor(bx / BAY + .5);
  float lamp = sdBox(vec3(abs(bx) - .68, p.y - TOP + 1.02, p.z - .20 - batter(p.y)), vec3(.070, .028, .15));
  if (lamp < d) { d = lamp; kind = 4.; }
  return d;
}

vec2 facing(vec3 p) { return vec2(p.x + p.z * .8 + BAY / 6., TOP - p.y); }

const vec2 PANEL = vec2(BAY / 3., .64);

// Shutter marks: joints, tie holes, boards, and what weather did afterwards.
float wallDetail(vec3 p, float d) {
  vec2 u = facing(p), g = u / PANEL, id = floor(g), f = fract(g);
  vec2 e = min(f, 1. - f) * PANEL;
  float joint = min(e.x, e.y);
  vec2 t = (fract(f * vec2(3., 2.)) - .5) * PANEL / vec2(3., 2.);
  float tie = length(t);
  d += .013 * (1. - smoothstep(.004, .015, joint));
  d += .026 * (1. - smoothstep(.014, .021, tie));
  d -= (hash12(id + 2.7) - .5) * .012;
  d -= (noise2(vec2(u.x * .9 + id.y * 3.1, u.y * 62.)) - .5) * .0042;
  d -= (fbm(p * 1.3 + 4., 4) - .5) * .030;
  d -= (fbm(p * 21., 3) - .5) * .0060;
  // spalling, mostly along the arrises
  float edge = 1. - smoothstep(.0, .16, abs(abs(p.x - BAY * floor(p.x / BAY + .5)) - .44));
  float spall = fbm(p * vec3(3.1, 2.3, 3.1) + 11., 5);
  d += .042 * smoothstep(.655, .715, spall + edge * .085);
  // settlement cracks
  float cell;
  vec3 w = p + .22 * (vec3(noise(p * 2.7), noise(p * 2.7 + 5.), noise(p * 2.7 + 9.)) - .5);
  float crack = fractures(vec3(w.x * .55, w.y * .30, w.z * .5) + 1.9, cell);
  d += .020 * (1. - smoothstep(.0, .010, crack)) * smoothstep(.45, .62, noise(p * .6 + 3.));
  return d;
}
