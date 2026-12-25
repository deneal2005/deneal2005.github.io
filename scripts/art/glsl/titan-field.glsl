// ── The titan: a colossus of ash and stone with a human face ──────────────
// Head space: x right, y up, z out of the face. Eyes near y 0, crown y 1.15, chin y -1.12.

float titanHead(vec3 p) {
  vec3 q = vec3(abs(p.x), p.yz);

  // skull: a tall dome, pressed in at the temples
  float d = sdEllipsoid(p - vec3(0., .34, -.17), vec3(.745, .78, .93));
  d = smax(d, dot(q - vec3(.68, .30, .32), normalize(vec3(.95, .05, .28))), .24);
  // forehead: one broad plane with a soft ridge over the eyes
  d = smin(d, sdEllipsoid(p - vec3(0., .52, .43), vec3(.46, .27, .25)), .24);

  // the face, a long wedge hung from the brow
  d = smin(d, sdEllipsoid(p - vec3(0., -.26, .20), vec3(.570, .84, .62)), .20);

  // jaw: ear to angle, angle to chin
  d = smin(d, sdRoundCone(q, vec3(.515, -.36, -.08), vec3(.462, -.70, .12), .155, .135), .18);
  d = smin(d, sdRoundCone(q, vec3(.462, -.70, .12), vec3(.115, -1.02, .60), .130, .130), .13);
  d = smin(d, sdEllipsoid(p - vec3(0., -1.02, .680), vec3(.200, .135, .125)), .10);
  d = smax(d, -sdCapsule(p, vec3(0., -1.12, .84), vec3(0., -.96, .85), .012), .06);

  // cheekbones and the arch back to the ear
  vec3 c = q - vec3(.445, -.150, .505);
  c.xz *= rot(.82);
  c.xy *= rot(-.24);
  d = smin(d, sdEllipsoid(c, vec3(.270, .088, .140)), .11);
  d = smin(d, sdCapsule(q, vec3(.60, -.095, .32), vec3(.685, -.03, -.02), .040), .15);
  // the hollow under them
  d = smax(d, -sdEllipsoid(q - vec3(.560, -.50, .55), vec3(.17, .26, .23)), .17);

  // brow: a heavy shelf that overhangs the eyes and dips at the middle
  d = smin(d, sdRoundCone(q, vec3(.070, .150, .840), vec3(.330, .238, .745), .070, .074), .09);
  d = smin(d, sdRoundCone(q, vec3(.330, .238, .745), vec3(.585, .118, .455), .074, .050), .10);
  d = smax(d, -sdCapsule(q, vec3(.030, .175, .950), vec3(.052, .400, .880), .014), .045);

  // eye sockets
  vec3 e = q - vec3(.292, -.005, .850);
  e.xy *= rot(.15);
  float socket = sdEllipsoid(e, vec3(.208, .118, .285));
  d = smax(d, -socket, .060);

  // eyes: a ball far back in the dark under a heavy upper lid
  vec3 b = q - vec3(.285, -.012, .600);
  float ball = length(b) - .152;
  float upper = max(length(b * vec3(1., 1., .98)) - .178, -(b.y - .034 + .55 * b.x * b.x));
  float lower = max(length(b) - .171, b.y + .066 - .35 * b.x * b.x);
  d = smin(d, ball, .012);
  d = smin(d, upper, .022);
  d = smin(d, lower, .022);
  // the pouch under the eye
  d = smin(d, sdRoundCone(q, vec3(.165, -.125, .790), vec3(.385, -.150, .665), .030, .026), .060);

  // nose: a straight bridge with side planes, a blunt tip, flared wings
  float n = sdRoundCone(p, vec3(0., .135, .835), vec3(0., -.245, 1.020), .046, .066);
  n = smin(n, sdRoundCone(q, vec3(.020, .02, .790), vec3(.075, -.260, .850), .050, .070), .060);
  n = smin(n, sdEllipsoid(p - vec3(0., -.268, 1.020), vec3(.084, .072, .080)), .045);
  n = smin(n, sdEllipsoid(q - vec3(.104, -.305, .915), vec3(.058, .058, .094)), .035);
  d = smin(d, n, .060);
  d = smax(d, -sdEllipsoid(q - vec3(.052, -.362, .955), vec3(.030, .032, .058)), .020);
  d = smax(d, -sdCapsule(q, vec3(.175, -.275, .860), vec3(.160, -.345, .860), .004), .030);

  // muzzle and philtrum
  d = smin(d, sdEllipsoid(p - vec3(0., -.600, .655), vec3(.310, .215, .212)), .11);
  d = smax(d, -sdCapsule(p, vec3(0., -.405, .935), vec3(0., -.480, .925), .008), .040);
  // folds from the nose to the corners of the mouth
  d = smax(d, -sdCapsule(q, vec3(.170, -.330, .885), vec3(.345, -.640, .660), .006), .070);

  // mouth: shut tight, long, drawn down at the ends
  float up = sdRoundCone(q, vec3(.0, -.562, .872), vec3(.265, -.632, .705), .034, .014);
  float lo = sdRoundCone(q, vec3(.0, -.690, .852), vec3(.215, -.668, .725), .046, .016);
  d = smin(d, up, .030);
  d = smin(d, lo, .035);
  d = smax(d, -sdRoundCone(q, vec3(.0, -.618, .935), vec3(.300, -.668, .722), .013, .008), .014);
  d = smax(d, -sdEllipsoid(p - vec3(0., -.822, .880), vec3(.170, .040, .070)), .060);

  // ears, worn to stubs
  vec3 r = q - vec3(.725, -.03, -.10);
  r.xz *= rot(-.32);
  float ear = sdEllipsoid(r, vec3(.050, .215, .125));
  ear = smax(ear, -sdEllipsoid(r - vec3(.045, .02, .02), vec3(.040, .135, .070)), .045);
  d = smin(d, ear, .06);
  return d;
}

float titanBody(vec3 p) {
  vec3 q = vec3(abs(p.x), p.yz);
  // neck and its two long muscles
  float d = sdRoundCone(p, vec3(0., -.75, -.20), vec3(0., -1.95, -.36), .47, .62);
  d = smin(d, sdRoundCone(q, vec3(.50, -.55, -.14), vec3(.14, -1.86, .22), .10, .13), .13);
  // trapezius, shoulders, upper arms
  d = smin(d, sdRoundCone(q, vec3(.30, -1.25, -.45), vec3(1.55, -2.02, -.50), .34, .44), .30);
  d = smin(d, sdEllipsoid(q - vec3(1.92, -2.30, -.42), vec3(.68, .66, .62)), .34);
  d = smin(d, sdRoundCone(q, vec3(2.18, -2.5, -.38), vec3(2.42, -4.6, -.2), .50, .42), .22);
  // collarbones and the hollow above them
  d = smin(d, sdRoundCone(q, vec3(.13, -1.98, .24), vec3(1.55, -1.94, .02), .085, .10), .12);
  d = smax(d, -sdEllipsoid(q - vec3(.62, -1.74, .10), vec3(.40, .14, .20)), .16);
  d = smax(d, -sdEllipsoid(p - vec3(0., -1.90, .36), vec3(.11, .12, .13)), .10);
  // chest
  d = smin(d, sdEllipsoid(q - vec3(.80, -2.78, -.02), vec3(.95, .74, .60)), .24);
  d = smin(d, sdBox(p - vec3(0., -4.6, -.35), vec3(1.55, 2.0, .45)) - .25, .5);
  return d;
}

// Weathered stone, displaced along the surface: bedding planes, runnels, pitting, chips,
// and a few long fractures that open and close along their length.
float gCrack, gDeep; // how much of a fracture the last sampled point is in, and how deep it runs

float stone(vec3 p, float d) {
  float worn = smoothstep(.30, .72, noise(p * 1.7 + 9.));
  // bedding planes: uneven ledges, tilted a little
  float lay = p.y + .10 * p.x + .16 * (noise(p * 1.3 + 2.) - .5);
  float beds = noise(vec3(lay * 8.5, p.x * .45, p.z * .45)) + .5 * noise(vec3(lay * 23., p.x * .8, p.z * .8 + 4.));
  d -= (beds - .75) * .020 * (.35 + .65 * worn);
  // runnels down the face
  d -= (fbm(vec3(p.x * 7.5 + 1.6 * noise(p * 2.), p.y * 1.3, p.z * 6.5) + 3., 4) - .5) * .026;
  // pitting
  d -= (fbm(p * 17., 4) - .5) * .020 * (.45 + .8 * worn);

  // chips: flat facets knocked out of the surface
  float cell;
  fractures(p * 4.6 + 2.9, cell);
  float hit = smoothstep(.60, .66, fbm(p * 2.4 + 21., 3));
  d += hit * (.010 + .022 * cell);

  // fractures, bent and jagged
  vec3 bend = p + .30 * (vec3(noise(p * 2.1), noise(p * 2.1 + 7.), noise(p * 2.1 + 13.)) - .5)
                + .070 * (vec3(noise(p * 9.), noise(p * 9. + 3.), noise(p * 9. + 5.)) - .5)
                + .022 * (vec3(noise(p * 31.), noise(p * 31. + 3.), noise(p * 31. + 5.)) - .5);
  float major = fractures(bend * vec3(.86, .62, .86) + 4.4, cell);
  float open = smoothstep(.40, .74, noise(p * 1.45 + 2.6));
  float width = .003 + .021 * open * open;
  float line = 1. - smoothstep(width * .35, width, major);
  d += (.012 + .046 * open) * line;
  gDeep = line * smoothstep(.35, .85, open);
  d += (cell - .5) * .010;
  float minor = fractures(bend * 2.9 + 11., cell);
  float hair = smoothstep(.35, .70, noise(p * 2.2 + 7.)) * (1. - smoothstep(.002, .014, minor));
  d += .0075 * hair;
  gCrack = max(line, hair * .7);
  return d;
}

// The break in the skull: a shell broken open high on one side, where the steam gets out.
float titanWound(vec3 p) {
  vec3 q = p - vec3(-.50, .92, .30);
  float d = length(q * vec3(1., 1.12, .86)) - .43;
  if (d > .35) return d - .12;
  float cell;
  float chip = fractures(p * 3.1 + 2.3, cell);
  return d + (ridged(p * 2.2 + 5., 4) - .5) * .30 + (cell - .5) * .11;
}

// Everything, with weathering. `detail` 0 for the bare form, 1 for the finished surface.
float titanField(vec3 p, float detail) {
  // a little asymmetry, so the face doesn't read as mirrored
  p.x += .020 * sin(p.y * 2.3 + .6) + .010 * sin(p.y * 5.1);
  float d = 1e3;
  if (p.y > -1.75) d = titanHead(p);
  if (p.y < -.35) d = smin(d, titanBody(p), .16);
  if (detail < .5) return d;
  if (d > .10) return d - .035;

  // the skull is a shell over a hollow
  float shell = max(d, -(d + .13));
  if (p.y > .30 && p.x < .25) {
    float wound = titanWound(p);
    d = mix(d, max(shell, -wound), step(-.2, -wound));
  }

  return stone(p, d);
}

// How far inside the hollow of the skull a point sits: 0 at the skin, 1 deep.
float titanHollow(vec3 p) {
  if (p.y < .30 || p.x > .35) return 0.;
  p.x += .020 * sin(p.y * 2.3 + .6) + .010 * sin(p.y * 5.1);
  return smoothstep(.030, .095, -titanHead(p)) * smoothstep(.10, -.02, titanWound(p));
}
