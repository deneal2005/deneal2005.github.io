// ── The shared world: one camera, one light, one haze ─────────────────────
// Units are roughly ten metres. The wall's face is the plane z = 0, its top is
// y = 6, and the camera stands low in front of it, looking up. Every layer is
// rendered through this camera, so they line up when they are stacked again.
// Colour is the site's own palette: bone light, charcoal stone, and red only
// where something is burning.

const float TOP = 6.;

const vec3 BONE = vec3(1., .865, .665);  // the light behind the wall
const vec3 LAMP = vec3(1., .885, .70);   // searchlights and work lamps
const vec3 COLD = vec3(.655, .655, .645);   // what is left of the daylight
const vec3 FIRE = vec3(1., .105, .042);  // inside the titan, inside the breach

#ifndef PORTRAIT
#define PORTRAIT 0
#endif

void camera(vec2 px, out vec3 ro, out vec3 rd) {
  vec2 u = (px * 2. - uSize) / uSize.y;
#if PORTRAIT
  ro = vec3(-1.6, .9, 15.5);
  vec3 ta = vec3(1.35, 6.2, -1.);
  float lens = 2.05;
#else
  ro = vec3(-3.4, .9, 13.4);
  vec3 ta = vec3(.35, 6.05, -1.);
  float lens = 2.62;
#endif
  vec3 f = normalize(ta - ro), r = normalize(cross(f, vec3(0., 1., 0.))), up = cross(r, f);
  rd = normalize(f * lens + r * u.x + up * u.y);
}

// Where the light sits: low, behind the titan's right shoulder.
const vec2 GLOW = vec2(.315, .375); // azimuth, elevation in radians
const vec3 BACK_DIR = vec3(.295, .366, -.882);

float smoke(vec2 q, int octaves) {
  vec2 w = vec2(fbm2(q * 1.1 + 3.1, 4), fbm2(q * 1.1 + 9.7, 4)) - .5;
  return fbm2(q + w * 1.7, octaves);
}

// Smoke-heavy overcast, lit through from behind.
vec3 sky(vec3 rd) {
  float az = atan(rd.x, -rd.z), el = asin(clamp(rd.y, -1., 1.));
  vec2 dome = vec2(rd.x, -rd.z) / (max(rd.y, .0) + .30);
  vec2 q = dome * vec2(1.15, 1.75) + 1.7;

  // relief: compare the density with the density a step towards the light
  vec2 toward = normalize(vec2(GLOW.x - az, -(GLOW.y - el)) + 1e-4) * .10;
  float a = smoke(q, 7), b = smoke(q + toward, 5);
  float relief = clamp((a - b) * 2.6 + .5, 0., 1.);
  float bank = smoothstep(.34, .70, a);

  float dx = (az - GLOW.x) * .92, dy = el - GLOW.y;
  float r2 = dx * dx + dy * dy * (dy > 0. ? 1.35 : .5);
  float core = exp(-r2 * 34.), wide = exp(-r2 * 7.5);

  vec3 col = mix(vec3(.0105, .0100, .0095), vec3(.036, .034, .031), bank);
  col += vec3(.050, .044, .037) * relief * bank;
  col += BONE * vec3(1., .94, .86) * wide * (.055 + .20 * relief * (.35 + .65 * bank));
  col += BONE * core * (.10 + .36 * relief) * (.55 + .45 * (1. - bank));
  // the frame falls off into black
  col *= mix(1., .42, smoothstep(.12, .62, length(vec2(az - .27, (el - .38) * 1.2))));
  return col;
}

// Haze thickens with distance past the wall and pools behind the parapet.
vec3 air(vec3 rd) {
  float az = atan(rd.x, -rd.z);
  float g = exp(-pow((az - GLOW.x) * 2.7, 2.));
  return mix(vec3(.026, .024, .022), BONE * vec3(.235, .222, .205), g);
}

vec3 tone(vec3 c) {
  c = max(c, 0.) * 1.55;
  c = (c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14);
  return pow(clamp(c, 0., 1.), vec3(1. / 2.2));
}

// Dither, so dark gradients survive eight bits
vec3 dither(vec3 c, vec2 px) { return c + (hash12(px + 17.) + hash12(px + 91.) - 1.) / 255.; }
