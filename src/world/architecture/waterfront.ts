import { Model, brass, cream, coral, ink, mint, rust, slate, stone, wood } from './geometry';
import type { Block, Hinge, P } from './geometry';
import { base, bench, boards, chimney, door, flag, rail, roof, shell, sign, step, win } from './details';

export function circuit(m: Model, b: Block) {
  base(m);
  shell(m, -1.92, -1.11, 6.36, 4.59, 2.83, '#bfbba6');
  b(-1.92, 1.66, -1.11, 6.36, 3.26, 4.59);
  m.box(-1.92, 3.24, -1.11, 6.75, 0.29, 4.89, slate);
  for (const x of [-3.58, -1.62]) {
    m.box(x, 1.47, 1.25, 1.66, 2.1, 0.16, ink);
    m.box(x, 1.47, 1.345, 1.4, 1.9, 0.07, '#899994');
    for (let i = 0; i < 6; i++) m.box(x, 0.73 + i * 0.26, 1.397, 1.4, 0.035, 0.04, slate);
    m.box(x, 1.84, 1.411, 1.18, 0.29, 0.035, '#6b8783');
  }
  door(m, 0.07, 1.27, 0.83, 1.96, rust);
  m.box(-3.39, 3.56, -1.95, 0.92, 0.28, 0.79, slate);
  m.cylinder(-3.39, 3.74, -1.95, 0.29, 0.29, 0.07, 12, ink);
  m.box(-1.1, 3.76, -0.9, 3.25, 0.83, 2.12, '#aec1ad');
  m.box(-1.1, 4.22, -0.9, 3.54, 0.17, 2.31, ink);
  for (const x of [-2.24, -1.47, -0.7, 0.08]) m.box(x, 3.83, 0.19, 0.61, 0.44, 0.07, '#55818a');
  sign(m, 'Beacon Circuit', -1.89, 2.82, 1.35, 4.84, 0.61, 'copper', 'Pit and timing');
  for (let i = 0; i < 14; i++)
    for (let j = 0; j < 2; j++)
      m.box(-4.9 + i * 0.47, 3.27 + j * 0.18, 1.39, 0.47, 0.18, 0.06, (i + j) % 2 ? cream : ink);
  for (let row = 0; row < 3; row++) {
    const z = 0.66 - row * 0.86,
      y = 0.52 + row * 0.43;
    m.box(3.62, y / 2 + 0.19, z, 3.45, y, 0.91, '#999e93');
    for (let i = 0; i < 4; i++) m.box(2.32 + i * 0.83, y + 0.25, z, 0.67, 0.12, 0.52, i % 2 ? rust : mint);
  }
  b(3.61, 0.84, -0.17, 3.48, 1.43, 2.76);
  for (const x of [1.96, 5.2]) m.box(x, 2.06, -1.85, 0.13, 3.72, 0.13, ink);
  m.box(3.58, 3.72, -0.67, 3.69, 0.18, 2.86, '#78948a', [-0.1, 0, 0]);
  flag(m, -4.79, 2.75, 0.24, 3.65, coral);
  flag(m, 5.2, 2.56, 0.23, 3.23, cream);
  for (const x of [1.52, 2.11, 2.7])
    for (const y of [0.38, 0.65]) m.cylinder(x, y, 3.27, 0.29, 0.29, 0.23, 10, ink);
  rail(m, 1.85, 2.33, 4.94, 2.33, 0.2, 0.7, 3);
}
export function harbour(m: Model, b: Block, hinge: Hinge) {
  base(m, 11.8, 8.7, '#c8b99e');
  const x = -2.69,
    z = -0.71;
  m.cylinder(x, 0.49, z, 1.91, 2.04, 0.66, 12, stone);
  m.cylinder(x, 0.89, z, 1.77, 1.9, 0.24, 12, cream);
  for (let i = 0; i < 6; i++) {
    const r = 1.7 - i * 0.146;
    m.cylinder(
      x,
      1.01 + (i + 0.5) * 1.6,
      z,
      r - 0.146,
      r,
      1.612,
      12,
      i === 2 || i === 4 ? '#c45c47' : '#efdcb7',
    );
  }
  for (const [y, r] of [
    [2.24, 1.6],
    [5.56, 1.28],
    [8.76, 1.02],
  ]) {
    m.box(x, y, z + r, 0.35, 0.61, 0.13, ink);
    m.box(x, y + 0.01, z + r + 0.078, 0.19, 0.39, 0.05, '#d6bd85', undefined, true);
  }
  m.cylinder(x, 10.69, z, 1.55, 0.91, 0.38, 12, '#526768');
  m.cylinder(x, 10.99, z, 1.49, 1.54, 0.22, 12, cream);
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6,
      c = ((i + 1) * Math.PI) / 6;
    const p: P = [x + Math.cos(a) * 1.4, 11.095, z + Math.sin(a) * 1.4],
      q: P = [p[0], 11.76, p[2]];
    m.rod(p, q, 0.038, slate);
    m.rod(q, [x + Math.cos(c) * 1.4, 11.76, z + Math.sin(c) * 1.4], 0.045, slate);
  }
  m.cylinder(x, 11.25, z, 0.96, 0.98, 0.28, 10, ink);
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    m.rod(
      [x + Math.cos(a) * 0.88, 11.38, z + Math.sin(a) * 0.88],
      [x + Math.cos(a) * 0.88, 12.67, z + Math.sin(a) * 0.88],
      0.055,
      ink,
    );
  }
  hinge([x, 11.98, z], 'beacon', (q) => {
    q.ellipsoid(0, 0, 0, [0.35, 0.45, 0.35], '#ffe59f', undefined, true, true);
    for (let i = 0; i < 5; i++)
      q.cylinder(
        0,
        -0.28 + i * 0.14,
        0,
        0.42 - Math.abs(i - 2) * 0.03,
        0.4,
        0.057,
        12,
        '#e0bb79',
        undefined,
        true,
      );
    q.box(0, 0, -0.45, 0.86, 0.95, 0.1, '#5e7977');
    q.ellipsoid(0, 0, 0.34, [0.36, 0.42, 0.18], '#fff0b8', undefined, true, true);
  });
  m.cylinder(x, 12.7, z, 1.02, 1.07, 0.16, 10, ink);
  m.cylinder(x, 13.1, z, 0.12, 1.17, 0.74, 10, '#ae4d3b');
  m.cylinder(x, 13.59, z, 0.034, 0.14, 0.36, 8, brass);
  b(x, 6.65, z, 2.65, 13.2, 2.63);
  shell(m, 2.05, -0.54, 4.31, 4.18, 2.71, '#d9bc8c');
  boards(m, 2.05, -0.54, 4.31, 4.18, 2.71, '#bda47d');
  b(2.05, 1.65, -0.54, 4.31, 3.18, 4.18);
  roof(m, 2.05, 2.99, -0.54, 4.31, 4.18, 1.5, cream, rust);
  chimney(m, 3.38, 3.71, -1.79, 1.15);
  door(m, 1.89, 1.63, 0.93, 1.88, '#57776a');
  for (const xx of [0.6, 3.45]) win(m, xx, 1.75, 1.62, 0.68, 0.99, '#526e65');
  sign(m, 'Contact Harbour', 2.04, 2.92, 1.78, 3.91, 0.68, 'green', 'Lightkeeper station');
  step(m, 1.89, 2.12, 1.51);
  for (let i = 0; i < 3; i++) {
    const xx = -0.63 + i * 0.61;
    m.box(xx, 0.51, 3.51, 0.52, 0.6, 0.49, wood);
    m.box(xx, 0.51, 3.77, 0.035, 0.57, 0.037, brass);
    m.box(xx, 0.51, 3.78, 0.45, 0.035, 0.038, brass);
  }
  bench(m, 3.65, 3.04, 1.53);
  flag(m, 4.98, -2.56, 0.22, 4.52, '#60998c');
}
function hull(m: Model, long: boolean) {
  const stations = [
    [-2.75, 0.18, 0.45],
    [-2.28, 0.75, 0.31],
    [-1.25, 1.02, 0.22],
    [0.74, 1, 0.22],
    [2.05, 0.7, 0.36],
    [3.02, 0.02, 0.64],
  ];
  for (let i = 0; i < stations.length - 1; i++) {
    const [x, w, h] = stations[i],
      [xx, ww, hh] = stations[i + 1];
    for (const s of [-1, 1]) {
      const a: P = [x, -0.52, s * w * 0.32],
        b: P = [xx, -0.52, s * ww * 0.32],
        c: P = [x, -0.12, s * w * 0.81],
        d: P = [xx, -0.12, s * ww * 0.81],
        e: P = [x, h, s * w],
        f: P = [xx, hh, s * ww],
        g: P = [x, h + 0.1, s * w],
        q: P = [xx, hh + 0.1, s * ww];
      m.triangles([a, b, c, c, b, d], rust);
      m.triangles([c, d, e, e, d, f], long ? ink : mint);
      m.triangles([e, f, g, g, f, q], cream);
    }
    const a: P = [x, h + 0.1, -w],
      b: P = [xx, hh + 0.1, -ww],
      c: P = [x, h + 0.1, w],
      d: P = [xx, hh + 0.1, ww];
    m.triangles([a, b, c, c, b, d], '#b99672');
  }
  if (long) {
    m.box(0.46, 0.83, 0, 1.48, 0.94, 1.45, cream);
    m.box(0.46, 1.4, 0, 1.67, 0.18, 1.65, rust);
    m.box(0.46, 1.52, 0, 1.74, 0.09, 1.69, ink);
    for (const s of [-1, 1])
      for (const x of [0.03, 0.76]) m.box(x, 0.96, s * 0.746, 0.52, 0.42, 0.06, '#658d91');
    m.box(1.25, 0.96, 0, 0.08, 0.42, 1.04, '#638891');
    m.cylinder(0.2, 1.8, -0.36, 0.09, 0.12, 0.55, 8, slate);
    m.rod([-1.3, 0.34, 0], [-1.25, 3.2, 0], 0.078, wood, 0.05);
    m.rod([-1.25, 3.1, 0], [-2.3, 1.33, 0], 0.049, brass);
    for (const s of [-1, 1]) m.rod([-1.25, 3.07, 0], [-1.87, 0.45, s * 0.67], 0.021, cream);
    for (let j = 0; j < 3; j++) m.cylinder(-1.78 + j * 0.43, 0.63, 0, 0.22, 0.24, 0.51, 8, '#7a907c');
  } else {
    for (const x of [-1.56, -0.33, 0.74, 1.58]) m.box(x, 0.56, 0, 0.27, 0.13, 1.34, wood);
    m.rod([-0.56, 0.59, -0.72], [1.44, 0.68, 0.86], 0.055, cream);
    m.rod([-0.58, 0.6, 0.73], [1.46, 0.7, -0.91], 0.055, cream);
  }
}
export function quay(m: Model, hinge: Hinge, block: Block) {
  const y = 2.39,
    z = 31;
  for (let i = 0; i < 36; i++)
    m.box(99 + i * 0.45, y, z, 0.436, 0.17, 2.14, i % 3 === 0 ? '#9e8060' : '#baa07c');
  for (const s of [-1, 1]) {
    m.box(107, y - 0.18, z + s * 0.89, 16, 0.22, 0.22, wood);
    for (let x = 100; x <= 115; x += 2.9) {
      m.cylinder(x, 0.2, z + s * 0.96, 0.12, 0.17, 5, 8, '#786d58');
      m.cylinder(x, 2.73, z + s * 0.96, 0.15, 0.15, 0.1, 8, cream);
    }
  }
  for (let j = 0; j < 9; j++)
    m.box(114.6, y, 27.9 + j * 0.44, 2.8, 0.17, 0.425, j % 3 === 0 ? '#9e8060' : '#baa07c');
  block(107, 2.21, z, 16, 0.4, 2.08);
  block(114.6, 2.21, 29.6, 2.76, 0.4, 3.6);
  for (const x of [109.2, 110.2]) {
    m.box(x, 2.84, 30.5, 0.75, 0.73, 0.67, wood);
    m.box(x, 2.86, 30.9, 0.057, 0.74, 0.06, cream);
  }
  for (const x of [111.37, 111.95]) m.rod([x, y + 0.14, z + 0.9], [x, -0.39, z + 0.9], 0.035, slate);
  for (let j = 0; j < 8; j++)
    m.rod([111.37, 2.32 - j * 0.35, 31.91], [111.95, 2.32 - j * 0.35, 31.91], 0.035, slate);
  hinge([116.2, -1.26, 33.5], 'float', (q) => q.within([0, 0, 0], -0.17, () => hull(q, true)));
  hinge([116.8, -1.25, 28.8], 'float', (q) =>
    q.within([0, 0, 0], 0.63, () => hull(q, false), [0.67, 0.67, 0.67]),
  );
}
