// Two small images that need no camera: a searchlight's beam, and a tile of falling ash.

/** A soft wedge of light, thin at the lamp (left) and wide at the far end. Straight alpha. */
export function beam(width = 960, height = 280) {
  const data = Buffer.alloc(width * height * 4);
  const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const u = x / (width - 1), v = Math.abs((y / (height - 1)) * 2 - 1);
    const half = 0.075 + 0.925 * u;
    const body = 1 - smooth(0.30, 1, v / half), core = 1 - smooth(0, 0.5, v / half);
    const along = (1 - u) ** 0.85 * 0.62 + 0.14 * (1 - u) + 0.16 * smooth(1, 0.55, u);
    const drift = 1 + 0.07 * Math.sin(x * 0.021 + y * 0.03) + 0.05 * Math.sin(x * 0.053 - y * 0.017 + 2);
    const i = (y * width + x) * 4;
    data[i] = 255; data[i + 1] = 236; data[i + 2] = 206;
    data[i + 3] = Math.round(255 * Math.min(0.9, (body * 0.62 + core * 0.38) * along * drift * smooth(0, 0.015, u)));
  }
  return { data, info: { width, height, channels: 4 } };
}

/** Ash and a few embers, wrapped at the edges so the tile repeats. */
export function ash(size = 1440, flakes = 120, embers = 7, seed = 5) {
  let s = seed;
  const random = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const alpha = new Float32Array(size * size), heat = new Float32Array(size * size);
  const drop = (hot) => {
    const cx = random() * size, cy = random() * size, big = random() ** 3;
    const r = hot ? 1.5 + random() * 1.6 : 1 + big * 4.2, turn = random() * Math.PI, flat = 0.35 + random() * 0.6;
    const strength = hot ? 0.85 : 0.22 + random() * 0.5;
    const reach = Math.ceil(r * 2.4);
    for (let j = -reach; j <= reach; j++) for (let i = -reach; i <= reach; i++) {
      const u = (i * Math.cos(turn) + j * Math.sin(turn)) / r, v = (-i * Math.sin(turn) + j * Math.cos(turn)) / (r * flat);
      const d = Math.hypot(u, v) + 0.25 * Math.sin(i * 2.1 + cx) * Math.sin(j * 1.7 + cy);
      const a = strength * Math.min(1, Math.max(0, 1.35 - d));
      if (a <= 0) continue;
      const k = ((Math.round(cy) + j + size) % size) * size + ((Math.round(cx) + i + size) % size);
      if (a > alpha[k]) { alpha[k] = a; heat[k] = hot ? 1 : 0; }
    }
  };
  for (let i = 0; i < flakes; i++) drop(false);
  for (let i = 0; i < embers; i++) drop(true);
  const data = Buffer.alloc(size * size * 4);
  for (let k = 0; k < size * size; k++) {
    data[k * 4] = heat[k] ? 214 : 196; data[k * 4 + 1] = heat[k] ? 62 : 186; data[k * 4 + 2] = heat[k] ? 40 : 168;
    data[k * 4 + 3] = Math.round(alpha[k] * 255);
  }
  return { data, info: { width: size, height: size, channels: 4 } };
}
