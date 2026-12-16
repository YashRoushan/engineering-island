import { Model, brass, cream, coral, ink, mint, rust, sea, slate, stone, wood } from './geometry';
import type { Block, Hinge, P } from './geometry';
import {
  awning,
  base,
  bench,
  boards,
  chimney,
  clock,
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

export function plaza(m: Model, b: Block) {
  base(m, 11.8, 8.75, '#d7c9ae');
  const x = -0.62,
    z = -1.03,
    w = 7.8,
    d = 4.5,
    h = 3.3;
  shell(m, x, z, w, d, h, '#d4c29c');
  boards(m, x, z, w, d, h, '#b8a680');
  b(x, 1.83, z, w, 3.35, d);
  roof(m, x, 3.55, z, w, d, 1.6, cream, '#57716e');
  chimney(m, -3.17, 4.2, -2.5, 1.69);
  for (const xx of [-3.58, -2.02, 1.12, 2.5]) win(m, xx, 1.9, 1.26, 0.74, 1.27, slate);
  door(m, x, 1.28, 1.04, 2.12, rust);
  for (const side of [-1, 1] as const) sideWins(m, x + (side * w) / 2, 1.9, z, d, 2, side);
  m.box(x, 4.72, -0.56, 2.28, 2.17, 2.29, '#d9b786');
  m.box(x, 5.73, -0.56, 2.54, 0.18, 2.55, cream);
  for (const side of [-1, 1])
    for (const sz of [-1, 1]) m.box(x + side * 1.075, 4.86, -0.56 + sz * 1.1, 0.13, 1.6, 0.12, cream);
  clock(m, x, 4.91, 0.64, 0.62);
  for (const side of [-1, 1])
    m.within([x + side * 1.18, 4.91, -0.56], (side * Math.PI) / 2, () => clock(m, 0, 0, 0, 0.59));
  m.cylinder(x, 6.48, -0.56, 0.26, 1.89, 1.42, 4, '#456b64', [0, Math.PI / 4, 0]);
  m.cylinder(x, 7.3, -0.56, 0.07, 0.2, 0.39, 8, brass);
  flag(m, x, -0.56, 7.46, 1.34, coral);
  for (const px of [-4.13, 2.9]) {
    m.box(px, 1.53, 2.3, 0.16, 2.66, 0.16, slate);
    m.box(px, 0.46, 2.3, 0.26, 0.46, 0.26, cream);
  }
  m.box(x, 2.99, 1.84, 7.6, 0.18, 1.61, '#56776a', [0.12, 0, 0]);
  m.box(x, 2.79, 2.62, 7.73, 0.34, 0.16, cream);
  sign(m, 'Welcome Plaza', x, 2.82, 2.75, 4.56, 0.7, 'navy', 'Yash Roushan');
  step(m, x, 2.74, 2.09);
  const px = 4.21,
    pz = 1.47;
  m.cylinder(px, 0.4, pz, 1.07, 1.17, 0.44, 8, stone);
  m.cylinder(px, 0.69, pz, 0.77, 0.97, 0.26, 8, cream);
  for (const side of [-1, 1]) {
    m.rod([px + side * 0.63, 1.05, pz], [px + side * 1.1, 1.65, pz], 0.122, brass);
    m.rod([px + side * 1.1, 1.65, pz], [px + side * 0.58, 2.26, pz], 0.122, brass);
  }
  m.rod([px - 0.26, 1.05, pz], [px + 0.28, 2.33, pz], 0.12, '#52867c');
  b(px, 0.98, pz, 1.57, 1.85, 1.28);
  bench(m, 2.37, 3.56);
  planter(m, -3.05, 2.93);
  planter(m, 1.88, 2.94);
  flag(m, 4.6, -2.97, 0.22, 4.42, sea);
}
function dome(m: Model, x: number, y: number, z: number, r: number) {
  const rings = [
    [r, 0],
    [r * 0.9, r * 0.42],
    [r * 0.64, r * 0.75],
    [r * 0.32, r * 0.94],
    [0, r],
  ];
  function p(i: number, j: number): P {
    const [ra, yy] = rings[j],
      a = ((i + (j % 2) * 0.2) * Math.PI) / 5;
    return [x + Math.cos(a) * ra, y + yy, z + Math.sin(a) * ra];
  }
  for (let j = 0; j < rings.length - 1; j++)
    for (let i = 0; i < 10; i++) {
      const a = p(i, j),
        b = p(i + 1, j),
        q = p(i, j + 1),
        e = p(i + 1, j + 1);
      m.triangles([a, b, q, b, e, q], ['#75a6a3', '#a5c6b8', '#649399'][(i + j) % 3]);
      m.rod(a, b, 0.031, cream, undefined, 5);
      m.rod(a, q, 0.037, cream, undefined, 5);
      if (j < 2) m.rod(b, q, 0.027, cream, undefined, 5);
    }
}
export function aiLab(m: Model, b: Block, hinge: Hinge) {
  base(m);
  shell(m, 0.58, -0.74, 8.6, 5.33, 3.13, '#8ea799');
  b(0.58, 1.82, -0.74, 8.6, 3.55, 5.33);
  m.box(0.58, 3.53, -0.74, 9.02, 0.28, 5.71, cream);
  m.box(0.58, 3.7, -0.74, 8.73, 0.22, 5.43, '#60796e');
  dome(m, 0.37, 3.81, -0.9, 2.7);
  m.cylinder(0.37, 3.77, -0.9, 2.87, 2.86, 0.25, 16, '#e2cba1');
  for (const xx of [-2.66, 1.28, 2.95]) win(m, xx, 1.94, 1.985, 1.29, 1.5, '', slate, '#a0c7bb');
  door(m, -0.7, 1.99, 1.11, 2.17, slate);
  awning(m, -0.7, 2.94, 2.01, 1.99, 0.84, '#71988a', '#95b8a4', 5);
  sign(m, 'Research Lab', 0.48, 3.24, 2.18, 4.24, 0.65, 'cream', 'Island field laboratory');
  sideWins(m, 4.92, 1.98, -0.74, 5.3, 3, 1, 1.04, 1.51);
  const x = -4.59,
    z = -1.61;
  m.cylinder(x, 2.42, z, 1.02, 1.15, 4.39, 10, '#99a8a1');
  m.cylinder(x, 4.76, z, 0.85, 1.17, 0.42, 10, cream);
  m.cylinder(x, 5.02, z, 0.25, 0.85, 0.33, 10, slate);
  m.rod([x, 5.08, z], [x, 7.15, z], 0.087, ink, 0.033);
  for (const [yy, d] of [
    [5.82, 0.85],
    [6.33, 0.59],
    [6.77, 0.37],
  ])
    m.rod([x - d, yy, z], [x + d, yy, z], 0.037, sea);
  for (const yy of [1.18, 2.22, 3.42, 4.21]) m.cylinder(x, yy, z, 1.12, 1.12, 0.09, 10, slate);
  b(x, 2.58, z, 1.83, 5.13, 1.83);
  m.cylinder(4.14, 0.38, 3.04, 0.82, 1.0, 0.36, 8, stone);
  m.cylinder(4.14, 0.59, 3.04, 0.7, 0.83, 0.15, 8, ink);
  hinge([4.14, 0.65, 3.04], 'network', (q) => {
    const pts: P[] = [
      [0, 1.98, 0],
      [-0.65, 0.77, 0.2],
      [0.55, 0.69, 0.3],
      [0, 1.05, -0.62],
      [0, 0.1, 0],
    ];
    for (let i = 0; i < pts.length; i++) {
      for (let j = i + 1; j < pts.length; j++) if (i !== 0 || j !== 4) q.rod(pts[i], pts[j], 0.035, brass);
      q.ellipsoid(...pts[i], [0.13, 0.13, 0.13], i ? '#77d0bf' : '#ffd595', undefined, false, true);
    }
  });
  for (const xx of [-3.76, -2.94]) {
    m.box(xx, 1.11, 2.58, 0.64, 1.74, 0.54, slate);
    for (let i = 0; i < 6; i++) {
      m.box(xx, 0.52 + i * 0.22, 2.88, 0.5, 0.13, 0.05, ink);
      m.box(xx + 0.15, 0.53 + i * 0.22, 2.92, 0.055, 0.05, 0.03, i % 2 ? mint : brass, undefined, true);
    }
  }
  step(m, -0.7, 2.52, 1.49);
  planter(m, 2.42, 3.05);
}
export function network(m: Model, b: Block, hinge: Hinge) {
  base(m);
  shell(m, -0.9, -0.67, 7.85, 4.9, 3.62, '#7b9390');
  boards(m, -0.9, -0.67, 7.85, 4.9, 3.6, '#647b76', true);
  b(-0.9, 1.98, -0.67, 7.85, 3.9, 4.9);
  m.box(-0.9, 4.01, -0.67, 8.15, 0.28, 5.23, slate);
  m.box(-0.9, 4.19, -0.67, 7.89, 0.16, 4.97, cream);
  for (const xx of [-3.92, -2.37, -0.85]) win(m, xx, 2.2, 1.84, 1.13, 1.24, '', ink);
  door(m, 1.49, 1.85, 1.09, 2.1);
  sign(m, 'Network Operations', -0.9, 3.33, 1.95, 6.55, 0.75, 'navy', 'Coastal switching station');
  sideWins(m, -4.85, 2.0, -0.67, 4.9, 3, -1);
  for (const xx of [-3.68, -2.56]) {
    m.box(xx, 4.42, -1.82, 0.89, 0.28, 0.83, slate);
    m.cylinder(xx, 4.59, -1.82, 0.31, 0.3, 0.07, 10, ink);
  }
  m.cylinder(0.65, 4.8, -0.65, 0.16, 0.35, 1.05, 8, slate);
  hinge([0.65, 5.24, -0.65], 'dish', (q) => {
    const pts: P[] = [];
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      pts.push([Math.cos(a) * 1.52, 0.53 + Math.sin(a) * 1.1, 0.45 + Math.sin(a) * 0.74]);
    }
    for (let i = 0; i < 12; i++) {
      q.triangles([[0, 0.12, -0.1], pts[i], pts[(i + 1) % 12]], i % 2 ? '#c7d0b9' : '#acbeb0');
      q.rod(pts[i], pts[(i + 1) % 12], 0.046, cream);
      q.rod([0, 0.12, -0.1], pts[i], 0.028, '#7e9996');
    }
    for (const i of [2, 6, 10]) q.rod(pts[i], [0, 1.08, 1.73], 0.041, ink);
    q.ellipsoid(0, 1.08, 1.73, [0.17, 0.15, 0.19], coral);
  });
  const x = 4.22,
    z = -1.49;
  const pt = (j: number, k: number): P => {
    const r = 0.92 - j * 0.134,
      a = (k * Math.PI) / 2 + Math.PI / 4;
    return [x + Math.cos(a) * r, 0.33 + j * 1.48, z + Math.sin(a) * r];
  };
  for (let j = 0; j < 5; j++)
    for (let k = 0; k < 4; k++) {
      const a = pt(j, k),
        d = pt(j, k + 1),
        e = pt(j + 1, k),
        f = pt(j + 1, k + 1),
        c = j % 2 ? cream : rust;
      m.rod(a, e, 0.074, c, 0.055);
      m.rod(a, d, 0.046, c);
      m.rod(a, f, 0.039, c);
      m.rod(d, e, 0.034, c);
    }
  m.cylinder(x, 7.98, z, 0.063, 0.13, 0.62, 8, cream);
  m.ellipsoid(x, 8.35, z, [0.1, 0.15, 0.1], coral, undefined, false, true);
  b(x, 3.84, z, 1.41, 7.6, 1.41);
  m.box(-2.31, 1.44, 3.21, 3.32, 1.59, 0.21, ink);
  for (const px of [-3.37, -1.3]) m.box(px, 0.62, 3.21, 0.14, 0.87, 0.17, wood);
  const nodes: P[] = [
    [-3.55, 1.6, 3.33],
    [-2.87, 1.09, 3.33],
    [-2.36, 1.89, 3.33],
    [-1.57, 1.34, 3.33],
    [-1.09, 1.82, 3.33],
  ];
  for (const [a, e] of [
    [0, 1],
    [1, 2],
    [0, 2],
    [2, 3],
    [3, 4],
  ])
    m.rod(nodes[a], nodes[e], 0.027, sea);
  for (const p of nodes) m.ellipsoid(...p, [0.1, 0.1, 0.055], brass, undefined, false, true);
  step(m, 1.49, 2.34, 1.58);
  planter(m, 4.29, 2.58);
}
export function career(m: Model, b: Block) {
  const frontage = 12.9;
  base(m, frontage);
  shell(m, -0.7, -1.84, 7.64, 3.72, 3.17, '#be7960');
  boards(m, -0.7, -1.84, 7.64, 3.72, 3.17, '#9e604e');
  b(-0.7, 1.75, -1.84, 7.65, 3.43, 3.73);
  roof(m, -0.7, 3.43, -1.84, 7.64, 3.72, 1.81, cream, '#4b6366');
  chimney(m, -2.66, 4.43, -2.32, 1.54);
  for (const xx of [-3.58, -2.13, 1.08, 2.48]) win(m, xx, 2.0, 0.04, 0.82, 1.33, '#6b816e');
  door(m, -0.55, 0.06, 1.08, 2.05, '#45665a');
  awning(m, -0.55, 2.9, 0.1, 2.1, 0.92, '#587564', '#769184', 5);
  sign(m, 'Career Avenue', -0.71, 3.47, 0.23, 4.5, 0.65, 'cream', 'Work experience');
  sideWins(m, 3.14, 1.98, -1.84, 3.72, 2, 1);
  step(m, -0.55, 0.73, 1.69);
  // One plaque per employer, with both Irving Oil roles on the same plaque.
  const employers = [
    ['Dresma', 'Data analysis'],
    ['Dalhousie', 'IT helpdesk'],
    ['Empovation', 'Backend dev'],
    ['Irving Oil', 'Networks & systems'],
    ['Outlier AI', 'Code evaluation'],
    ['IMP Solutions', 'Tier 1 IT Analyst'],
  ];
  // Two groups leave a path to the entrance between the plaques.
  const path = 0.8;
  const spacing = (frontage - path) / employers.length;
  for (const [i, [employer, work]] of employers.entries()) {
    const offset = i - (employers.length - 1) / 2;
    const x = offset * spacing + Math.sign(offset) * path / 2,
      h = 1.5 + (i % 2) * 0.2,
      z = 3;
    m.box(x, 0.35, z, 1.66, 0.28, 0.63, stone);
    m.box(x, 0.77, z, 0.78, 1.1, 0.27, i % 2 ? wood : mint);
    sign(m, employer, x, h, z + 0.21, 1.71, 0.82, i % 2 ? 'copper' : 'green', work);
    m.ellipsoid(x, h + 0.54, z + 0.21, [0.11, 0.13, 0.11], brass);
    b(x, 0.96, z, 1.76, 1.88, 0.63);
  }
  planter(m, -4.64, 0.9, 0.87);
  planter(m, 4.6, 0.84, 0.87);
  flag(m, 4.3, -2.9, 0.23, 4.56, rust);
}
export function education(m: Model, b: Block) {
  base(m);
  shell(m, 0, -1.19, 9.22, 5.34, 3.96, '#b58165');
  b(0, 2.28, -1.19, 9.22, 4.54, 5.34);
  roof(m, 0, 4.23, -1.19, 9.22, 5.34, 1.82, '#d1b796', '#52696b');
  for (const x of [-3.73, -2.46, 2.46, 3.73]) {
    win(m, x, 1.72, 1.51, 0.7, 1.16);
    win(m, x, 3.31, 1.51, 0.7, 0.95);
  }
  for (const side of [-1, 1] as const) sideWins(m, side * 4.64, 2.23, -1.19, 5.34, 3, side, 1.06, 1.53);
  door(m, 0, 1.51, 1.53, 2.59, '#4b6c68');
  for (const x of [-1.78, -0.96, 0.96, 1.78]) {
    m.cylinder(x, 1.94, 2.7, 0.116, 0.171, 2.98, 10, cream);
    m.box(x, 0.49, 2.7, 0.38, 0.25, 0.35, cream);
    m.box(x, 3.44, 2.7, 0.38, 0.22, 0.36, cream);
  }
  m.box(0, 3.62, 2.2, 4.36, 0.32, 1.77, cream);
  m.profile(
    [
      [-2.26, 3.78],
      [2.26, 3.78],
      [0, 4.83],
    ],
    1.96,
    2.2,
    cream,
  );
  m.profile(
    [
      [-1.66, 3.96],
      [1.66, 3.96],
      [0, 4.61],
    ],
    0.08,
    3.2,
    '#b49570',
  );
  m.cylinder(0, 4.18, 3.25, 0.19, 0.19, 0.08, 12, cream, [Math.PI / 2, 0, 0]);
  sign(m, 'Education Centre', 0, 3.6, 3.18, 4.1, 0.52, 'navy', 'Computer science');
  step(m, 0, 3.27, 4.52, 4);
  m.cylinder(0, 5.73, -1.31, 0.92, 1.27, 0.59, 8, slate);
  m.cylinder(0, 6.4, -1.31, 0.73, 0.82, 0.89, 8, '#bbc6ab');
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    m.rod(
      [Math.cos(a) * 0.78, 5.96, -1.31 + Math.sin(a) * 0.78],
      [Math.cos(a) * 0.73, 6.86, -1.31 + Math.sin(a) * 0.73],
      0.05,
      cream,
    );
  }
  m.cylinder(0, 7.28, -1.31, 0.13, 1.02, 0.94, 8, '#688c7f');
  m.cylinder(0, 7.94, -1.31, 0.025, 0.08, 0.47, 8, brass);
  chimney(m, -3.28, 4.58, -2.49, 1.62);
  planter(m, -4.59, 2.91, 0.88);
  planter(m, 4.59, 2.91, 0.88);
}
