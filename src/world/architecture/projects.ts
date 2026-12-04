import { Model, brass, cream, coral, ink, mint, rust, sea, slate, stone, white, wood } from './geometry';
import type { Block, Hinge, P } from './geometry';
import {
  awning,
  base,
  bench,
  boards,
  chimney,
  door,
  flag,
  planter,
  roof,
  shell,
  sideWins,
  sign,
  step,
  win,
} from './details';

function bull(m: Model, ox: number, oz: number) {
  m.within([ox, 0.36, oz], -0.29, () => {
    m.cylinder(0, 0.12, 0, 1.29, 1.38, 0.25, 8, stone);
    m.cylinder(0, 0.31, 0, 1.17, 1.32, 0.13, 8, cream);
    m.ellipsoid(-0.13, 1.29, 0, [1.02, 0.56, 0.42], '#8e603e');
    m.ellipsoid(0.43, 1.49, 0, [0.55, 0.6, 0.47], '#aa7749');
    m.ellipsoid(0.82, 1.31, 0, [0.47, 0.38, 0.34], '#9c673f');
    m.ellipsoid(1.11, 1.17, 0, [0.32, 0.24, 0.31], '#77553f');
    for (const s of [-1, 1]) {
      m.rod([0.55, 1.12, s * 0.26], [0.72, 0.48, s * 0.31], 0.13, '#92613b', 0.075);
      m.rod([-0.72, 1.1, s * 0.27], [-0.88, 0.75, s * 0.3], 0.12, '#92613b', 0.084);
      m.rod([-0.88, 0.75, s * 0.3], [-0.67, 0.43, s * 0.32], 0.084, '#92613b', 0.069);
      m.rod([0.89, 1.55, s * 0.22], [0.92, 1.57, s * 0.61], 0.102, brass, 0.078);
      m.rod([0.92, 1.57, s * 0.61], [0.82, 1.88, s * 0.79], 0.08, '#efd698', 0.009);
      m.ellipsoid(0.97, 1.45, s * 0.28, [0.052, 0.054, 0.031], ink);
      m.ellipsoid(0.72, 0.434, s * 0.31, [0.116, 0.08, 0.114], ink);
    }
    m.rod([-1.0, 1.57, 0], [-1.29, 1.31, 0.08], 0.068, '#906342', 0.041);
    m.rod([-1.29, 1.31, 0.08], [-1.18, 0.88, 0.14], 0.04, '#906342', 0.032);
    m.ellipsoid(-1.17, 0.83, 0.15, [0.092, 0.16, 0.085], '#77533d');
  });
}
export function exchange(m: Model, b: Block, hinge: Hinge) {
  base(m);
  shell(m, -0.62, -0.89, 8.7, 5.3, 4.05, '#8babab');
  b(-0.62, 2.14, -0.89, 8.7, 4.2, 5.3);
  m.box(-0.62, 4.47, -0.89, 9.04, 0.27, 5.6, cream);
  m.box(-0.62, 4.69, -0.91, 8.7, 0.18, 5.25, ink);
  for (const xx of [-4.47, -2.11, 0.25, 3.11]) {
    m.box(xx, 2.42, 1.84, 0.24, 3.13, 0.24, '#d8cba9');
    m.box(xx, 0.97, 1.88, 0.39, 0.25, 0.3, cream);
  }
  for (const xx of [-3.3, -0.91, 1.37]) {
    win(m, xx, 2.7, 1.83, 1.7, 1.17, '', ink, sea);
    if (xx !== -0.91) win(m, xx, 1.44, 1.84, 1.32, 0.86, '', ink);
  }
  door(m, -0.91, 1.86, 0.93, 1.75, '#416867');
  sign(m, 'Stock Portfolio', -0.65, 3.88, 1.91, 6.3, 0.7, 'navy', 'Portfolio tracker');
  m.box(-0.52, 5.42, -0.81, 4.83, 1.46, 2.29, '#d5c39f');
  m.box(-0.52, 6.17, -0.81, 5.08, 0.2, 2.55, cream);
  m.box(-0.52, 5.49, 0.4, 4.32, 1.01, 0.14, slate);
  const chart: P[] = [
    [-2.49, 5.13, 0.49],
    [-1.78, 5.49, 0.49],
    [-1.24, 5.34, 0.49],
    [-0.72, 5.68, 0.49],
    [-0.12, 5.45, 0.49],
    [0.29, 5.56, 0.49],
    [0.95, 5.92, 0.49],
    [1.37, 5.82, 0.49],
  ];
  for (let i = 1; i < chart.length; i++) m.rod(chart[i - 1], chart[i], 0.046, '#e7bc71', undefined, 5);
  hinge([0, 0, 0], 'chart', (q) => {
    q.ellipsoid(0.95, 5.92, 0.52, [0.097, 0.097, 0.05], '#ffe2a4', undefined, false, true);
  });
  for (const side of [-1, 1] as const) sideWins(m, -0.62 + side * 4.37, 2.47, -0.89, 5.3, 3, side, 1.1, 1.76);
  m.box(4.49, 0.44, -1.9, 1.28, 0.49, 2.61, '#a6a695');
  for (let j = 0; j < 2; j++) m.box(4.49 + j * 0.16, 1.95, -2.29 + j * 0.83, 0.89, 2.57, 0.45, mint);
  step(m, -0.91, 2.54, 1.77);
  bull(m, 3.24, 2.51);
  b(3.24, 1.06, 2.5, 2.44, 1.95, 1.25);
  planter(m, -4.17, 3.07);
}
export function planning(m: Model, b: Block, hinge: Hinge) {
  base(m);
  shell(m, -1.12, -0.46, 7.58, 5.56, 3.33, '#87a689');
  boards(m, -1.12, -0.46, 7.58, 5.56, 3.33, '#75917b');
  b(-1.12, 1.83, -0.46, 7.58, 3.52, 5.56);
  roof(m, -1.12, 3.6, -0.46, 7.58, 5.56, 1.65, '#cfbda0', rust);
  chimney(m, -3.47, 4.42, -2.55, 1.5);
  for (const xx of [-4.06, -2.57, 0.69, 1.89]) win(m, xx, 2.02, 2.37, 0.76, 1.22, slate);
  door(m, -0.96, 2.4, 1.01, 2.07, '#855d48');
  sign(m, 'Task Manager', -1.12, 3.3, 2.54, 4.35, 0.71, 'cream', 'Planning centre');
  sideWins(m, -4.94, 1.98, -0.46, 5.56, 3, -1);
  const x = 4.16,
    z = 1.52;
  m.box(x, 0.43, z, 2.63, 0.41, 0.82, stone);
  for (const dx of [-0.88, 0.88]) m.box(x + dx, 1.65, z, 0.14, 2.54, 0.18, wood);
  m.box(x, 2.13, z, 2.66, 2.19, 0.22, ink);
  m.box(x, 2.19, z + 0.13, 2.48, 1.97, 0.05, '#c3c5a7');
  for (let i = 0; i < 3; i++) {
    const xx = x - 0.78 + i * 0.78;
    m.box(xx, 2.86, z + 0.18, 0.6, 0.13, 0.05, [rust, mint, brass][i]);
    m.box(xx - 0.34, 2.06, z + 0.18, 0.034, 1.38, 0.04, cream);
    for (let j = 0; j < (i === 1 ? 1 : 2); j++) {
      const cy = 2.47 - j * 0.48;
      m.box(xx, cy, z + 0.2, 0.54, 0.38, 0.07, i === 2 ? '#96b39b' : '#dfbe85');
      m.box(xx - 0.04, cy + 0.037, z + 0.244, 0.32, 0.038, 0.025, slate);
    }
  }
  hinge([x, 1.97, z + 0.24], 'board', (q) => {
    q.box(0, 0, 0, 0.55, 0.39, 0.06, coral);
    q.box(-0.06, 0.03, 0.05, 0.3, 0.037, 0.04, cream);
  });
  b(x, 1.56, z, 2.64, 3.05, 0.5);
  m.box(-1.1, 4.78, 2.51, 1.34, 0.94, 0.17, cream);
  m.box(-1.1, 5.16, 2.65, 1.35, 0.21, 0.08, rust);
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < 3; i++) m.box(-1.5 + i * 0.4, 4.57 + j * 0.27, 2.615, 0.15, 0.115, 0.04, slate);
  step(m, -0.96, 2.85, 1.61);
  planter(m, -3.71, 3.26);
}
function pawn(m: Model, x: number, z: number, y: number, s: number, c: string) {
  m.within(
    [x, y, z],
    0,
    () => {
      m.cylinder(0, 0.12, 0, 0.43, 0.5, 0.23, 12, c);
      m.cylinder(0, 0.39, 0, 0.21, 0.38, 0.33, 12, c);
      m.cylinder(0, 0.68, 0, 0.165, 0.235, 0.45, 10, c);
      m.cylinder(0, 0.91, 0, 0.32, 0.21, 0.12, 10, c);
      m.ellipsoid(0, 1.16, 0, [0.28, 0.31, 0.28], c, undefined, true);
    },
    [s, s, s],
  );
}
function knight(m: Model, x: number, z: number, y: number, s: number, c: string) {
  m.within(
    [x, y, z],
    -0.14,
    () => {
      m.cylinder(0, 0.1, 0, 0.44, 0.52, 0.2, 12, c);
      m.cylinder(0, 0.31, 0, 0.32, 0.42, 0.25, 10, c);
      m.profile(
        [
          [-0.31, 0.39],
          [0.31, 0.39],
          [0.36, 0.77],
          [0.11, 1.14],
          [-0.22, 1.46],
          [-0.35, 0.94],
        ],
        0.42,
        0,
        c,
      );
      m.profile(
        [
          [-0.25, 1.19],
          [0.12, 1.1],
          [0.55, 0.93],
          [0.68, 1.08],
          [0.37, 1.39],
          [-0.06, 1.54],
        ],
        0.39,
        0,
        c,
      );
      m.profile(
        [
          [-0.15, 1.46],
          [0.1, 1.47],
          [-0.11, 1.73],
        ],
        0.23,
        0,
        c,
      );
      m.ellipsoid(0.19, 1.37, 0.215, [0.039, 0.04, 0.024], brass);
    },
    [s, s, s],
  );
}
export function chess(m: Model, b: Block) {
  base(m);
  shell(m, -0.5, -1.39, 8.27, 4.37, 3.27, '#cfc6a3');
  b(-0.5, 1.83, -1.39, 8.27, 3.5, 4.37);
  m.box(-0.5, 3.7, -1.39, 8.58, 0.23, 4.65, slate);
  for (const x of [-3.92, 2.89]) {
    m.cylinder(x, 2.11, -0.62, 0.81, 0.91, 3.79, 8, '#acac91');
    m.cylinder(x, 4.06, -0.62, 1.0, 0.8, 0.42, 8, cream);
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      m.box(x + Math.cos(a) * 0.81, 4.45, -0.62 + Math.sin(a) * 0.81, 0.36, 0.4, 0.31, cream, [0, -a, 0]);
    }
  }
  for (const x of [-2.71, 1.74]) win(m, x, 2.03, 0.85, 1.08, 1.52, '', slate);
  door(m, -0.5, 0.86, 1.2, 2.19, slate);
  sign(m, 'DalChess', -0.51, 3.14, 1.02, 3.31, 0.68, 'navy', 'Chess exhibition');
  for (let i = 0; i < 6; i++) m.box(-3.58 + i * 1.16, 3.97, 0.79, 0.6, 0.38, 0.24, cream);
  m.box(0.12, 0.29, 2.42, 6.77, 0.17, 2.95, wood);
  for (let row = 0; row < 4; row++)
    for (let col = 0; col < 8; col++)
      m.box(
        -2.67 + col * 0.791,
        0.4,
        1.45 + row * 0.66,
        0.791,
        0.069,
        0.66,
        (row + col) % 2 ? '#4a6562' : '#e0d1aa',
      );
  knight(m, -2.28, 2.88, 0.44, 1.15, ink);
  pawn(m, -0.9, 1.62, 0.43, 0.74, ink);
  pawn(m, 0.75, 2.95, 0.43, 0.78, cream);
  knight(m, 2.63, 1.78, 0.44, 1.15, cream);
  knight(m, -0.52, -1.58, 3.86, 1.59, '#6b796c');
  b(-2.28, 1.09, 2.88, 0.8, 2.12, 0.78);
  b(2.63, 1.09, 1.78, 0.78, 2.12, 0.78);
  planter(m, 4.35, 2.74);
}
export function market(m: Model, b: Block) {
  base(m);
  shell(m, -0.78, -0.99, 7.86, 4.99, 3.28, '#ca8a69');
  boards(m, -0.78, -0.99, 7.86, 4.99, 3.28, '#b37459', true);
  b(-0.78, 1.86, -0.99, 7.86, 3.6, 4.99);
  roof(m, -0.78, 3.55, -0.99, 7.86, 4.99, 1.52, '#e1c29c', '#70877b');
  chimney(m, -3.19, 4.24, -2.4, 1.3);
  for (const xx of [-3.11, 1.21]) win(m, xx, 1.99, 1.57, 1.71, 1.29, '', slate);
  door(m, -0.9, 1.59, 0.91, 2.11, wood);
  awning(m, -0.77, 2.91, 1.61, 7.31, 1.19, rust, white, 11);
  sign(m, 'Quick Cash', -0.79, 3.67, 1.88, 4.43, 0.73, 'green', 'Android marketplace');
  for (const zz of [-1.8, 0.19]) winSideCrate(m, 3.19, zz);
  for (let i = 0; i < 4; i++) {
    const x = -3.75 + i * 1.12;
    m.box(x, 0.67, 3.07, 0.95, 0.72, 0.72, wood);
    for (const sz of [-1, 1]) m.box(x, 0.9, 3.07 + sz * 0.36, 1.01, 0.14, 0.08, '#c69c70');
    for (let j = 0; j < 3; j++)
      m.ellipsoid(
        x - 0.27 + j * 0.27,
        1.08,
        3.08 + (j % 2) * 0.14,
        [0.15, 0.12, 0.17],
        [coral, brass, '#84a579'][i % 3],
      );
  }
  const x = 4.35,
    z = 2.26;
  m.box(x, 0.58, z, 0.83, 0.73, 0.72, stone);
  m.box(x, 1.98, z, 1.25, 2.24, 0.25, ink);
  m.box(x, 2.03, z + 0.15, 1.02, 1.74, 0.05, '#c5ccad');
  m.box(x, 2.61, z + 0.19, 0.95, 0.25, 0.03, rust);
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < 2; i++)
      m.box(x - 0.24 + i * 0.48, 1.72 + j * 0.46, z + 0.19, 0.36, 0.34, 0.036, (i + j) % 2 ? mint : brass);
  b(x, 1.48, z, 1.27, 2.9, 0.49);
  step(m, -0.9, 2.15, 1.41);
  flag(m, 4.65, -2.68, 0.23, 3.9, coral);
}
function winSideCrate(m: Model, x: number, z: number) {
  m.within([x, 1.95, z], Math.PI / 2, () => win(m, 0, 0, 0, 0.89, 1.16));
}
export function chatbot(m: Model, b: Block, hinge: Hinge) {
  base(m);
  shell(m, -0.69, -0.81, 8.46, 5.15, 3.05, '#86a6a0');
  boards(m, -0.69, -0.81, 8.46, 5.15, 3.05, '#72948b');
  b(-0.69, 1.8, -0.81, 8.46, 3.52, 5.15);
  roof(m, -0.69, 3.33, -0.81, 8.46, 5.15, 1.65, '#bbbc9d', '#577982');
  chimney(m, -3.43, 4.04, -2.3, 1.24);
  for (const xx of [-3.66, -2.21, 0.88, 2.12]) win(m, xx, 1.9, 1.8, 0.86, 1.27, '', slate);
  door(m, -0.66, 1.81, 1.06, 2.05, '#4a6f65');
  sign(m, 'Local Help Desk', -0.69, 3.09, 1.99, 4.76, 0.69, 'green', 'IT chatbot');
  step(m, -0.65, 2.13, 1.49);
  const x = 4.2,
    z = 2.58;
  m.cylinder(x, 0.45, z, 0.94, 1.11, 0.45, 8, stone);
  m.box(x, 1.22, z, 0.86, 1.09, 0.85, mint);
  m.box(x, 1.78, z, 1.58, 0.19, 1.12, cream);
  m.box(x, 2.33, z, 1.36, 1.03, 0.91, sea);
  m.box(x, 2.38, z + 0.48, 1.16, 0.73, 0.08, ink);
  for (const sx of [-1, 1]) {
    m.cylinder(x + sx * 0.78, 2.33, z, 0.23, 0.23, 0.28, 12, brass, [0, 0, Math.PI / 2]);
    m.rod([x + sx * 0.37, 2.85, z], [x + sx * 0.53, 3.15, z], 0.055, slate);
    m.ellipsoid(x + sx * 0.54, 3.17, z, [0.1, 0.1, 0.1], coral);
  }
  m.box(x, 2.2, z + 0.537, 0.33, 0.055, 0.04, '#efc87a', undefined, true);
  hinge([x, 2.48, z + 0.55], 'scanner', (q) => {
    q.box(-0.24, 0, 0, 0.16, 0.11, 0.035, '#96dfc9', undefined, true);
    q.box(0.24, 0, 0, 0.16, 0.11, 0.035, '#96dfc9', undefined, true);
  });
  b(x, 1.47, z, 1.62, 2.88, 1.18);
  bench(m, -3.79, 3.05);
  planter(m, 1.41, 3.21);
  sideWins(m, -4.94, 1.95, -0.81, 5.15, 3, -1);
}
