import { Model, brass, cream, ink, rust, sea, slate, stone, white, wood } from './geometry';

export function base(m: Model, w = 11.8, d = 8.75, tint = '#c5baa2') {
  m.box(0, -0.32, 0, w, 0.93, d, '#929789');
  m.box(0, 0.14, 0, w + 0.07, 0.13, d + 0.07, tint);
  for (let x = -w / 2 + 0.58; x < w / 2; x += 1.2)
    m.box(x, 0.207, d / 2 - 0.46, 0.022, 0.012, 0.85, '#a59f8b');
}
export function shell(m: Model, x: number, z: number, w: number, d: number, h: number, c: string) {
  m.box(x, 0.28 + h / 2, z, w, h, d, c);
  m.box(x, 0.54, z, w + 0.12, 0.43, d + 0.12, stone);
  m.box(x, 0.8, z, w + 0.2, 0.12, d + 0.15, cream);
  m.box(x, h + 0.27, z, w + 0.22, 0.16, d + 0.2, cream);
  for (const sx of [-1, 1])
    for (const sz of [-1, 1])
      m.box(x + sx * (w / 2 - 0.08), h / 2 + 0.3, z + sz * (d / 2 - 0.07), 0.17, h, 0.19, cream);
}
export function boards(
  m: Model,
  x: number,
  z: number,
  w: number,
  d: number,
  h: number,
  c: string,
  vertical = false,
) {
  if (vertical) {
    for (let xx = x - w / 2 + 0.3; xx < x + w / 2 - 0.2; xx += 0.59)
      m.box(xx, (h + 0.8) / 2, z + d / 2 + 0.01, 0.035, h - 0.8, 0.036, c);
    for (const s of [-1, 1])
      for (let zz = z - d / 2 + 0.3; zz < z + d / 2 - 0.2; zz += 0.59)
        m.box(x + s * (w / 2 + 0.01), (h + 0.8) / 2, zz, 0.035, h - 0.8, 0.04, c);
  } else
    for (let y = 1.09; y < h + 0.1; y += 0.38) {
      for (const side of [-1, 1]) {
        m.box(x, y, z + side * (d / 2 + 0.01), w - 0.23, 0.022, 0.028, c);
        m.box(x + side * (w / 2 + 0.01), y, z, 0.028, 0.022, d - 0.15, c);
      }
    }
}
export function roof(
  m: Model,
  x: number,
  eave: number,
  z: number,
  w: number,
  d: number,
  rise: number,
  wall: string,
  tint = rust,
) {
  m.profile(
    [
      [x - w / 2, eave],
      [x + w / 2, eave],
      [x, eave + rise],
    ],
    d,
    z,
    wall,
  );
  const over = 0.27,
    run = w / 2 + over,
    drop = (rise * over) / (w / 2),
    a = Math.atan2(rise, w / 2),
    len = Math.hypot(run, rise + drop),
    mid = eave + (rise - drop) / 2;
  for (const side of [-1, 1]) {
    m.box(x + (side * run) / 2, mid + 0.06, z, len + 0.05, 0.2, d + 0.54, tint, [0, 0, -side * a]);
    m.box(x + side * run, eave - drop, z, 0.14, 0.19, d + 0.63, cream);
    for (const end of [-1, 1])
      m.box(x + (side * run) / 2, mid - 0.01, z + end * (d / 2 + 0.27), len + 0.08, 0.2, 0.11, cream, [
        0,
        0,
        -side * a,
      ]);
    for (let zz = z - d / 2 + 0.2; zz < z + d / 2; zz += 1.09)
      m.rod(
        [x + side * run, eave - drop + 0.15, zz],
        [x, eave + rise + 0.15, zz],
        0.025,
        '#665b55',
        undefined,
        5,
      );
  }
  m.box(x, eave + rise + 0.15, z, 0.2, 0.13, d + 0.65, slate);
}
export function chimney(m: Model, x: number, y: number, z: number, h = 1.4) {
  m.box(x, y + h / 2, z, 0.53, h, 0.61, '#a46c55');
  for (let j = 0; j < 3; j++) m.box(x, y + h - 0.13 - j * 0.27, z, 0.56, 0.037, 0.64, '#ce9778');
  m.box(x, y + h, z, 0.72, 0.17, 0.76, cream);
  m.box(x, y + h + 0.1, z, 0.43, 0.06, 0.47, ink);
}
export function win(
  m: Model,
  x: number,
  y: number,
  z: number,
  w = 1,
  h = 1.4,
  shutter = '',
  frame = cream,
  pane = sea,
) {
  m.box(x, y, z, w + 0.19, h + 0.2, 0.165, frame);
  m.box(x, y, z + 0.092, w, h, 0.061, ink);
  m.glaze(x, y, z + 0.132, w - 0.13, h - 0.13, 0.038, pane);
  m.box(x, y, z + 0.162, 0.066, h - 0.047, 0.035, frame);
  m.box(x, y + h * 0.08, z + 0.171, w - 0.046, 0.067, 0.043, frame);
  m.box(x, y - h / 2 - 0.115, z + 0.071, w + 0.31, 0.13, 0.3, frame);
  if (shutter)
    for (const s of [-1, 1]) {
      const xx = x + s * (w * 0.64 + 0.11);
      m.box(xx, y, z + 0.01, w * 0.26, h + 0.06, 0.1, shutter);
      for (let j = 0; j < 4; j++)
        m.box(xx, y - 0.36 * h + j * h * 0.23, z + 0.07, w * 0.23, 0.04, 0.026, ink);
    }
}
export function sideWins(
  m: Model,
  x: number,
  y: number,
  z: number,
  d: number,
  n: number,
  side: -1 | 1,
  w = 0.8,
  h = 1.18,
) {
  m.within([x, y, z], (side * Math.PI) / 2, () => {
    for (let j = 0; j < n; j++) win(m, -d / 2 + (d * (j + 0.5)) / n, 0, 0, w, h);
  });
}
export function door(m: Model, x: number, z: number, w = 1, h = 2.06, tint = ink) {
  m.box(x, 0.47 + h / 2, z, w + 0.23, h + 0.18, 0.19, cream);
  m.box(x, 0.47 + h / 2, z + 0.106, w, h, 0.08, tint);
  m.box(x, 0.47 + h * 0.65, z + 0.165, w * 0.63, h * 0.43, 0.028, '#a8c4b8');
  m.box(x, 0.47 + h * 0.22, z + 0.17, w * 0.61, 0.35, 0.04, tint);
  m.cylinder(x + w * 0.31, 0.47 + h * 0.44, z + 0.23, 0.055, 0.055, 0.067, 8, brass, [Math.PI / 2, 0, 0]);
  m.box(x, 0.44, z + 0.04, w + 0.42, 0.14, 0.47, stone);
}
export function step(m: Model, x: number, z: number, w: number, n = 3) {
  for (let i = 0; i < n; i++) {
    m.box(x, 0.12 + 0.07 * (n - i), z + i * 0.25, w, 0.15 + 0.13 * (n - i), 0.37, stone);
    m.box(x, 0.21 + 0.136 * (n - i), z + i * 0.25 + 0.13, w + 0.05, 0.045, 0.12, cream);
  }
}
export function sign(
  m: Model,
  title: string,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  kind: 'navy' | 'cream' | 'green' | 'copper' = 'navy',
  sub = '',
) {
  m.box(x, y, z, w + 0.14, h + 0.14, 0.15, kind === 'navy' ? brass : ink);
  m.sign(title, x, y, z + 0.085, w, h, kind, sub);
}
export function awning(
  m: Model,
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
  a: string,
  b = white,
  n = 8,
) {
  for (let i = 0; i < n; i++) {
    const xx = x - w / 2 + ((i + 0.5) * w) / n,
      c = i % 2 ? b : a;
    m.box(xx, y, z + d * 0.47, w / n + 0.005, 0.12, d, c, [0.17, 0, 0]);
    m.box(xx, y - d * 0.08 - 0.1, z + d * 0.95, w / n + 0.005, 0.21, 0.13, c);
  }
  for (const dx of [-w * 0.39, w * 0.39])
    m.rod([x + dx, y - 0.48, z], [x + dx, y - 0.13, z + d * 0.88], 0.036, ink);
}
export function flag(m: Model, x: number, z: number, y: number, h: number, c: string) {
  m.cylinder(x, y + h / 2, z, 0.04, 0.078, h, 8, cream);
  m.ellipsoid(x, y + h + 0.05, z, [0.095, 0.115, 0.095], brass);
  const w = Math.min(h * 0.64, 1.6),
    hh = Math.min(h * 0.31, 0.77),
    t = y + h - 0.12;
  m.triangles(
    [
      [x, t, z],
      [x + w * 0.51, t + 0.12, z + 0.13],
      [x, t - hh, z],
      [x + w * 0.51, t + 0.12, z + 0.13],
      [x + w * 0.5, t - hh + 0.07, z + 0.16],
      [x, t - hh, z],
      [x + w * 0.51, t + 0.12, z + 0.13],
      [x + w, t - 0.1, z + 0.05],
      [x + w * 0.81, t - hh, z + 0.025],
      [x + w * 0.51, t + 0.12, z + 0.13],
      [x + w * 0.81, t - hh, z + 0.025],
      [x + w * 0.5, t - hh + 0.07, z + 0.16],
    ],
    c,
  );
}
export function planter(m: Model, x: number, z: number, s = 0.7) {
  m.cylinder(x, 0.48, z, s * 0.54, s * 0.44, 0.54, 8, wood);
  m.cylinder(x, 0.72, z, s * 0.6, s * 0.57, 0.12, 8, '#ba8964');
  m.ellipsoid(x, 0.88, z, [s * 0.64, s * 0.47, s * 0.63], '#547d65');
  for (const [dx, dz, c] of [
    [-0.22, 0.08, '#df835d'],
    [0.14, -0.1, '#edbd71'],
    [0.21, 0.23, '#f1cc85'],
  ] as const)
    m.ellipsoid(x + dx * s, 1.06, z + dz * s, [0.1, 0.1, 0.1], c);
}
export function bench(m: Model, x: number, z: number, w = 1.65) {
  for (const k of [-1, 1]) {
    m.box(x + k * w * 0.34, 0.4, z, 0.12, 0.4, 0.47, ink);
    m.box(x + k * w * 0.34, 0.75, z - 0.2, 0.08, 0.55, 0.085, ink);
  }
  for (let i = 0; i < 3; i++) m.box(x, 0.6, z - 0.15 + i * 0.15, w, 0.09, 0.115, wood);
  for (let i = 0; i < 2; i++) m.box(x, 0.83 + i * 0.16, z - 0.24, w, 0.12, 0.075, '#ad8060');
}
export function clock(m: Model, x: number, y: number, z: number, r = 0.6) {
  m.cylinder(x, y, z, r * 1.13, r * 1.13, 0.14, 16, ink, [Math.PI / 2, 0, 0]);
  m.cylinder(x, y, z + 0.1, r, r, 0.06, 16, cream, [Math.PI / 2, 0, 0]);
  for (let k = 0; k < 12; k++) {
    const a = (k * Math.PI) / 6;
    m.box(x + Math.sin(a) * r * 0.78, y + Math.cos(a) * r * 0.78, z + 0.145, 0.037, 0.11, 0.024, ink, [
      0,
      0,
      -a,
    ]);
  }
  m.rod([x, y, z + 0.16], [x - r * 0.4, y + r * 0.13, z + 0.16], 0.037, ink);
  m.rod([x, y, z + 0.19], [x + r * 0.12, y + r * 0.65, z + 0.19], 0.033, rust);
}
export function rail(
  m: Model,
  x1: number,
  z1: number,
  x2: number,
  z2: number,
  y: number,
  h: number,
  n: number,
  c = ink,
) {
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      x = x1 + (x2 - x1) * t,
      z = z1 + (z2 - z1) * t;
    m.rod([x, y, z], [x, y + h, z], 0.04, c);
  }
  for (const j of [0.4, 1]) m.rod([x1, y + h * j, z1], [x2, y + h * j, z2], 0.046, c);
}
