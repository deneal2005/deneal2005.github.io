import { clamp, finePointer, onFrame, reducedMotion } from './env';

/**
 * The opening sequence. Scroll progress through the section drives one scene,
 * forward and backward, by setting custom properties on the layers, which
 * turn them into transforms and opacity (Hero.astro).
 *
 * Cost per frame: one or two layout reads, then the properties that changed,
 * each on the few elements that use it (USES). It only runs while the section
 * is on screen and something is still moving.
 *
 * The opening footage plays natively at its own frame rate and is never
 * scrubbed: seeking a video per scroll frame is what makes one stutter. It
 * loads when the section is visible and pauses once it has faded out.
 */

const FOLLOW = 0.14; // how much of the remaining distance the camera covers per frame
const AIM = 0.09; // the same for the searchlight, which is heavier
const LINGER = 1300; // ms the lamp stays on after the mouse stops, once the sequence has put it out

const smooth = (x: number) => x * x * (3 - 2 * x);
/** 0 → 1 across [a, b], eased. */
const seg = (p: number, a: number, b: number) => smooth(clamp((p - a) / (b - a)));
/** Rises across [a, b], holds, falls across [c, d]. */
const band = (p: number, a: number, b: number, c: number, d: number) => seg(p, a, b) * (1 - seg(p, c, d));
/** A short bump centred on c. */
const pulse = (p: number, c: number, w: number) => Math.max(0, 1 - Math.abs(p - c) / w);

/** Its footsteps: when each lands, how hard, and how much of its height it brings into view. */
const STEPS = [
  { at: 0.15, force: 0.3, height: 0.14 },
  { at: 0.21, force: 0.45, height: 0.2 },
  { at: 0.27, force: 0.6, height: 0.24 },
  { at: 0.33, force: 0.8, height: 0.24 },
  { at: 0.39, force: 0.9, height: 0.18 },
];
const GRIP = 0.465; // the hand lands on the parapet
const BREAK = 0.6; // the wall gives way
/** The lamp failing after the hand lands, in even steps. */
const FLICKER = [0.2, 0.9, 0.1, 0.65, 0.05, 0.3];

/** Where the beam starts and how long its image is, in percent of the frame's width; and the frame's shape. */
const FRAMES = {
  wide: { lamp: [12.4, 35.4], beam: 60, ratio: 9 / 16, x: [22, 92], y: [5, 42] },
  tall: { lamp: [-6, 45], beam: 110, ratio: 16 / 9, x: [16, 92], y: [14, 46] },
};

/** Which elements use each value. They don't inherit (Hero.astro), so a value missing here does nothing. */
const USES: Record<string, string> = {
  '--film': '.wall__film',
  '--open': '.wall__open, .wall__scrim',
  '--open-vis': '.wall__open',
  '--shx': '.wall__camera',
  '--shy': '.wall__camera',
  '--cam': '.wall__camera',
  '--push': '.wall__push',
  '--bx': '.wall__push',
  '--by': '.wall__push',
  '--tx': '.wall__push',
  '--ty': '.wall__push',
  '--mx': '.wall__camera, .sky, .titan, .pool__scene',
  '--my': '.wall__camera, .sky',
  '--rise': '.titan, .steam, .pool__scene',
  '--steam': '.steam',
  '--eyes': '.titan__eyes',
  '--hand': '.grip',
  '--grit': '.grit',
  '--fall': '.grit',
  '--c1': '.crack--1',
  '--c2': '.crack--2',
  '--c3': '.crack--3',
  '--plug': '.plug',
  '--glow': '.depth, .spill',
  '--burst': '.puff, .chunk',
  '--burst-vis': '.burst',
  '--puff': '.puff',
  '--flash': '.flash',
  '--light': '.pool, .beam',
  '--lx': '.pool, .pool__scene',
  '--ly': '.pool, .pool__scene',
  '--beam-a': '.beam',
  '--beam-l': '.beam',
  '--alarm': '.wall__alarm',
  '--end': '.wall__black',
  '--skip': '.wall__skip',
  '--skip-vis': '.wall__skip',
};

/** Whether this device decodes the AV1 footage without dropping frames. */
async function playsAv1(small: boolean) {
  try {
    const { supported, smooth } = await navigator.mediaCapabilities.decodingInfo({
      type: 'file',
      video: {
        contentType: `video/mp4; codecs="av01.0.0${small ? 4 : 5}M.10"`,
        width: small ? 854 : 1280,
        height: small ? 480 : 720,
        bitrate: small ? 300_000 : 540_000,
        framerate: 30,
      },
    });
    return supported && smooth;
  } catch {
    return false;
  }
}

export function initWall() {
  const section = document.querySelector<HTMLElement>('[data-wall]');
  // Reduced motion: the section is one screen, the scene already finished (the CSS defaults).
  if (!section || reducedMotion.matches) return;

  const stage = section.querySelector<HTMLElement>('[data-wall-stage]')!;
  const world = section.querySelector<HTMLElement>('[data-wall-world]')!;
  const film = section.querySelector<HTMLVideoElement>('[data-wall-film]');
  const upright = matchMedia('(max-aspect-ratio: 3/4)');

  let visible = true;
  let target = 0;
  let shown = -1;
  let raf = 0;
  /** The searchlight: where it points, in percent of the frame, and how bright it is. */
  const light = { x: 57, y: 20, level: 0 };
  let pointer: { x: number; y: number; at: number } | null = null;

  const uses = new Map(Object.entries(USES).map(([name, where]) => [name, section.querySelectorAll<HTMLElement>(where)]));
  const last = new Map<string, string>();
  const put = (name: string, value: string) => {
    if (last.get(name) === value) return;
    last.set(name, value);
    uses.get(name)?.forEach((element) => element.style.setProperty(name, value));
  };
  const set = (name: string, value: number) => put(name, value.toFixed(4));

  const filmAt = (p: number) => (film ? 1 - seg(p, 0.03, 0.12) : 0);

  function paint(p: number) {
    const filming = filmAt(p);
    set('--film', filming);
    section!.toggleAttribute('data-filming', filming > 0.999);
    section!.toggleAttribute('data-filming-any', filming > 0.001);
    section!.removeAttribute('data-reel');

    const open = 1 - seg(p, 0.06, 0.13);
    set('--open', open);
    put('--open-vis', open < 0.01 ? 'hidden' : 'visible');

    // It rises a heave at a time, one for each step; the wall shakes and sheds grit
    let rise = 0;
    let shake = 0;
    let grit = 0;
    let fall = 0;
    for (const step of STEPS) {
      rise += step.height * seg(p, step.at - 0.004, step.at + 0.05);
      shake = Math.max(shake, pulse(p, step.at + 0.008, 0.02) * step.force);
      const k = (p - step.at) / 0.056;
      if (k > 0 && k < 1) {
        fall = k;
        grit = Math.min(1, k * 7) * (1 - k) * (0.4 + step.force);
      }
    }
    const landed = (p - GRIP) / 0.07;
    if (landed > 0 && landed < 1) {
      fall = landed;
      grit = Math.min(1, landed * 9) * (1 - landed) * 1.3;
    }
    shake = Math.max(shake, pulse(p, GRIP + 0.006, 0.026), pulse(p, BREAK + 0.02, 0.06) * 1.5, band(p, 0.55, 0.59, 0.6, 0.62) * 0.7);
    set('--rise', rise);
    set('--grit', clamp(grit));
    set('--fall', fall);
    put('--shx', `${(Math.sin(p * 2300) * shake * 7).toFixed(2)}px`);
    put('--shy', `${(Math.cos(p * 3100) * shake * 6).toFixed(2)}px`);

    // The hand comes down like a hammer: it is fastest where it lands
    set('--hand', clamp((p - GRIP + 0.05) / 0.05) ** 2.2);
    set('--steam', seg(p, 0.24, 0.42));
    set('--eyes', seg(p, 0.5, 0.54));

    // Cracks spread from step to step, then everything goes at once
    const broken = p >= BREAK;
    set('--c1', seg(p, 0.27, 0.31));
    set('--c2', seg(p, 0.39, 0.44));
    set('--c3', seg(p, GRIP + 0.005, GRIP + 0.05));
    set('--plug', broken ? 0 : 1);
    set('--glow', seg(p, 0.3, 0.58) * 0.35 + seg(p, BREAK, BREAK + 0.05) * 0.65);
    const burst = clamp((p - BREAK + 0.004) / 0.17);
    set('--burst', 1 - (1 - burst) ** 1.8);
    put('--burst-vis', burst > 0 && burst < 1 ? 'visible' : 'hidden');
    set('--puff', Math.min(1, burst * 16) * (1 - burst) ** 1.4 * 0.95);
    set('--flash', pulse(p, BREAK, 0.02));

    set('--alarm', band(p, 0.18, 0.21, 0.4, 0.43));
    set('--cam', seg(p, 0.64, 0.84));
    set('--push', clamp((p - 0.88) / 0.12) ** 2.4);
    set('--end', seg(p, 0.95, 0.995));
    const skip = band(p, 0.13, 0.17, 0.88, 0.91);
    set('--skip', skip);
    put('--skip-vis', skip > 0.02 ? 'visible' : 'hidden');

    syncFilm(filming);
  }

  /** Turns the searchlight towards the pointer, or sweeps it along as you scroll. Returns whether it is still moving. */
  function aim(p: number) {
    const frame = upright.matches ? FRAMES.tall : FRAMES.wide;
    let x = 56 + Math.sin(p * 17 + 0.4) * 15;
    let y = (frame.y[0] + frame.y[1]) / 2 + Math.sin(p * 11 + 1) * 7;
    if (pointer) {
      const rect = world.getBoundingClientRect();
      x = ((pointer.x - rect.left) / rect.width) * 100;
      y = ((pointer.y - rect.top) / rect.height) * 100;
    }
    x = clamp(x, frame.x[0], frame.x[1]);
    y = clamp(y, frame.y[0], frame.y[1]);
    const dx = x - light.x;
    const dy = y - light.y;
    const turning = Math.hypot(dx, dy) > 0.05;
    light.x += turning ? dx * AIM : dx;
    light.y += turning ? dy * AIM : dy;

    // It fails when the hand lands. After that only a moving mouse brings it back, for a moment.
    const held = pointer !== null && performance.now() - pointer.at < LINGER;
    const failing = (p - GRIP) / 0.03;
    let goal = seg(p, 0.09, 0.16) * (1 - seg(p, 0.88, 0.92));
    if (failing >= 1) goal *= held ? 0.8 : 0;
    const change = goal - light.level;
    light.level += Math.abs(change) > 0.004 ? change * 0.1 : change;
    if (failing > 0 && failing < 1) light.level = FLICKER[Math.floor(failing * FLICKER.length)];
    put('--lx', light.x.toFixed(2));
    put('--ly', light.y.toFixed(2));

    const across = light.x - frame.lamp[0];
    const down = (light.y - frame.lamp[1]) * frame.ratio;
    put('--beam-a', `${((Math.atan2(down, across) * 180) / Math.PI).toFixed(2)}deg`);
    set('--beam-l', Math.hypot(across, down) / frame.beam);
    set('--light', light.level);
    return turning || held || light.level !== goal;
  }

  const tick = () => {
    raf = 0;
    const span = section.offsetHeight - innerHeight;
    target = span > 0 ? clamp(-section.getBoundingClientRect().top / span) : 0;
    const delta = target - shown;
    shown = shown < 0 || Math.abs(delta) < 0.0004 ? target : shown + delta * FOLLOW;
    const turning = aim(shown);
    paint(shown);
    if (visible && (shown !== target || turning)) raf = requestAnimationFrame(tick);
  };
  const wake = () => {
    if (visible && !raf) raf = requestAnimationFrame(tick);
  };

  /** Where the breach sits on screen once the camera has pulled back, for the last move into it. */
  function measure() {
    const tall = upright.matches;
    const width = stage.clientWidth;
    const height = stage.clientHeight;
    const ratio = tall ? 9 / 16 : 16 / 9;
    const at = (name: string) => parseFloat(section!.style.getPropertyValue(name)) / 100 - 0.5;
    const settled = (n: number, origin: number) => origin + (n - origin) * 1.07; // the camera's last position
    const x = settled(width / 2 + at(tall ? '--thx' : '--whx') * Math.max(width, height * ratio), width * 0.56);
    const y = settled(height / 2 + at(tall ? '--thy' : '--why') * Math.max(height, width / ratio), height * 0.44) + height * 0.024;
    put('--bx', `${x.toFixed(1)}px`);
    put('--by', `${y.toFixed(1)}px`);
    put('--tx', `${(width / 2 - x).toFixed(1)}px`);
    put('--ty', `${(height / 2 - y).toFixed(1)}px`);
  }

  section.toggleAttribute('data-live', true);
  measure();
  addEventListener('resize', measure, { passive: true });
  onFrame(wake);

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    section.toggleAttribute('data-live', visible);
    if (visible) wake();
    else film?.pause();
  }).observe(section);

  // A mouse aims the light, and the scene leans a few pixels against it. Touch screens never run this.
  if (finePointer.matches) {
    stage.addEventListener('pointermove', (event) => {
      pointer = { x: event.clientX, y: event.clientY, at: performance.now() };
      put('--mx', ((event.clientX / innerWidth) * 2 - 1).toFixed(3));
      put('--my', ((event.clientY / innerHeight) * 2 - 1).toFixed(3));
      wake();
    });
    stage.addEventListener('pointerleave', () => {
      pointer = null;
      wake();
    });
  }

  // ── The opening footage ─────────────────────────────
  let started = false;
  function syncFilm(opacity: number) {
    if (!film) return;
    const wanted = visible && opacity > 0.01;
    if (wanted && !started) start(film);
    else if (wanted && film.paused && film.readyState >= 2) film.play().catch(() => {});
    else if (!wanted && !film.paused) film.pause();
  }

  function start(video: HTMLVideoElement) {
    const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } };
    if (connection?.saveData) return; // the poster holds the frame instead
    started = true;
    const small = matchMedia('(max-width: 47.99rem)').matches;
    const { srcSd, srcHd, srcSdAv1, srcHdAv1 } = video.dataset;
    const av1 = small ? srcSdAv1 : srcHdAv1;
    playsAv1(small).then((yes) => {
      video.src = (yes && av1) || (small ? srcSd : srcHd) || '';
      video.preload = 'auto';
      video.addEventListener('canplay', () => syncFilm(filmAt(shown)), { once: true });
      video.load();
    });
  }
}
