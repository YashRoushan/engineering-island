import * as THREE from 'three';
import { ArtBatch, Surface, pick, type V3 } from './art';

type RNG = () => number;
function whorl() {
  const n = 10,
    vs: number[] = [],
    base: number[][] = [],
    neck: number[][] = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2,
      r = i % 2 ? 0.81 : 1;
    base.push([r * Math.cos(t), i % 2 ? -0.34 : -0.5, r * Math.sin(t)]);
    neck.push([0.58 * r * Math.cos(t + 0.09), -0.05, 0.58 * r * Math.sin(t + 0.09)]);
  }
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    vs.push(
      ...base[i]!,
      ...neck[i]!,
      ...base[j]!,
      ...base[j]!,
      ...neck[i]!,
      ...neck[j]!,
      ...neck[j]!,
      ...neck[i]!,
      0.03,
      0.5,
      0.02,
      ...base[j]!,
      0,
      -0.34,
      0,
      ...base[i]!,
    );
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(vs, 3));
  g.computeVertexNormals();
  return g;
}
const conifers = [
  ['#315b4a', '#42765b', '#578360'],
  ['#315b52', '#426c5b', '#5a8271'],
  ['#48634d', '#557957', '#689063'],
  ['#315e54', '#407869', '#598c78'],
  ['#3d5a49', '#4a6c50', '#618158'],
];
export function spruce(a: ArtBatch, x: number, y: number, z: number, h: number, r: RNG) {
  const yaw = r() * 6.28,
    lean = (r() - 0.5) * 0.09,
    w = h * (0.21 + r() * 0.05),
    c = pick(conifers, r);
  a.cyl('#826953', x, y + h * 0.2, z, h * 0.047, h * 0.4, h * 0.047, 6, yaw);
  a.put('spruce', whorl, c[0]!, x, y + h * 0.46, z, w, h * 0.54, w * 1.04, yaw, 0, lean);
  a.put(
    'spruce',
    whorl,
    c[1]!,
    x + lean * h * 0.18,
    y + h * 0.65,
    z,
    w * 0.82,
    h * 0.48,
    w * 0.83,
    yaw + 0.52,
    0,
    lean,
  );
  a.put(
    'spruce',
    whorl,
    c[2]!,
    x + lean * h * 0.34,
    y + h * 0.83,
    z,
    w * 0.54,
    h * 0.38,
    w * 0.53,
    yaw + 0.76,
    0,
    lean,
  );
}
export function birch(a: ArtBatch, x: number, y: number, z: number, h: number, r: RNG) {
  const s = r() > 0.5 ? 1 : -1;
  a.cyl('#cfbda0', x, y + h * 0.25, z, h * 0.04, h * 0.5, h * 0.04, 6);
  a.beam('#aa967e', [x, y + h * 0.26, z], [x + h * 0.16 * s, y + h * 0.53, z - h * 0.05], h * 0.036);
  a.stone('#6d8b58', x + h * 0.12 * s, y + h * 0.59, z, h * 0.24, h * 0.22, h * 0.22, r() * 3);
  a.stone(
    pick(['#7b9a64', '#8da76a', '#a3aa67', '#8fa679'], r),
    x - h * 0.06 * s,
    y + h * 0.75,
    z + h * 0.06,
    h * 0.24,
    h * 0.27,
    h * 0.24,
    r() * 4,
  );
  a.stone('#a5ae73', x + h * 0.06 * s, y + h * 0.87, z - h * 0.04, h * 0.15, h * 0.18, h * 0.17, r() * 2);
}
export function shrub(a: ArtBatch, x: number, y: number, z: number, s: number, r: RNG) {
  const c = pick(['#668557', '#789357', '#82985b', '#526f54', '#708b68', '#8a975e'], r);
  a.stone(c, x, y + s * 0.26, z, s, s * 0.68, s * 0.79, r() * 4, 0.11);
  a.stone(c, x + s * 0.62, y + s * 0.17, z + s * 0.21, s * 0.69, s * 0.47, s * 0.61, r() * 3);
}
export function grass(a: ArtBatch, x: number, y: number, z: number, s: number, r: RNG) {
  const yaw = r() * 6.28,
    c = pick(['#8ca26a', '#92a571', '#91a664', '#9fab6c', '#6f925f', '#b1b46a'], r);
  for (let i = 0; i < 3; i++)
    a.cone(
      c,
      x + Math.sin(yaw + 2 * i) * s * 0.22,
      y + s * 0.36,
      z + Math.cos(yaw + 2 * i) * s * 0.22,
      s * 0.16,
      s * (0.59 + 0.34 * r()),
      s * 0.14,
      3,
      yaw + i,
      0.16 * Math.sin(i),
      0.24 * Math.cos(i),
    );
}
export function bench(a: ArtBatch, x: number, y: number, z: number, yaw: number) {
  const part = (c: string, lx: number, ly: number, lz: number, w: number, h: number, d: number) =>
    a.box(
      c,
      x + lx * Math.cos(yaw) + lz * Math.sin(yaw),
      y + ly,
      z - lx * Math.sin(yaw) + lz * Math.cos(yaw),
      w,
      h,
      d,
      yaw,
    );
  for (const s of [-0.69, 0.69]) {
    part('#48605a', s, 0.28, 0, 0.12, 0.49, 0.52);
    part('#48605a', s, 0.68, 0.22, 0.09, 0.65, 0.1);
  }
  for (const z0 of [-0.19, 0, 0.19]) part('#bd8d61', 0, 0.56, z0, 1.8, 0.095, 0.15);
  for (const v of [0.78, 0.97]) part('#bb895d', 0, v, 0.26, 1.8, 0.14, 0.08);
}
export function lamp(a: ArtBatch, glow: ArtBatch, x: number, y: number, z: number, yaw: number) {
  const dx = Math.sin(yaw),
    dz = Math.cos(yaw);
  a.cyl('#a1a18b', x, y + 0.11, z, 0.27, 0.22, 0.27, 6);
  a.cyl('#35514f', x, y + 1.95, z, 0.095, 3.75, 0.095, 7);
  a.cyl('#4c6761', x, y + 0.4, z, 0.15, 0.69, 0.15, 7);
  a.beam('#385853', [x, y + 3.65, z], [x + 0.3 * dx, y + 4, z + 0.3 * dz], 0.085);
  a.beam('#385853', [x + 0.3 * dx, y + 4, z + 0.3 * dz], [x + 0.69 * dx, y + 4, z + 0.69 * dz], 0.085);
  x += 0.69 * dx;
  z += 0.69 * dz;
  a.cone('#34514f', x, y + 3.94, z, 0.32, 0.2, 0.32, 6, yaw);
  glow.cyl('#ffe3a2', x, y + 3.78, z, 0.22, 0.2, 0.22, 6, yaw);
  a.cyl('#405b56', x, y + 3.66, z, 0.19, 0.05, 0.19, 6);
}
export function roadSign(a: ArtBatch, x: number, y: number, z: number, yaw: number, colour: string) {
  a.cyl('#aaa58d', x, y + 1.12, z, 0.07, 2.23, 0.07, 6);
  a.box(colour, x, y + 2, z, 1.37, 0.53, 0.1, yaw);
  const dx = Math.sin(yaw) * 0.059,
    dz = Math.cos(yaw) * 0.059;
  a.box('#f3e3ba', x + dx, y + 2, z + dz, 0.65, 0.063, 0.02, yaw);
  a.box(
    '#f3e3ba',
    x + dx + 0.25 * Math.cos(yaw),
    y + 2.06,
    z + dz - 0.25 * Math.sin(yaw),
    0.27,
    0.065,
    0.02,
    yaw,
    0,
    -0.5,
  );
}
export function buoy(a: ArtBatch, x: number, y: number, z: number, port: boolean) {
  const c = port ? '#ba5847' : '#43816e';
  a.cyl('#41585a', x, y + 0.06, z, 0.45, 0.28, 0.45, 8);
  a.put('buoy-float', () => new THREE.CylinderGeometry(0.53, 0.34, 1, 8), c, x, y + 0.37, z, 1, 0.58, 1);
  a.put('buoy-neck', () => new THREE.CylinderGeometry(0.13, 0.37, 1, 8), c, x, y + 0.9, z, 1, 0.55, 1);
  a.cyl('#e9ddb3', x, y + 1.32, z, 0.065, 0.58, 0.065, 7);
  a.cyl(c, x, y + 1.73, z, 0.18, 0.23, 0.18, 7);
}
export function turbine(mat: THREE.Material) {
  const g = new THREE.Group(),
    a = new ArtBatch(g, mat);
  a.cyl('#a5ab99', 0, 0.32, 0, 1.21, 0.64, 1.21, 9);
  a.put('tapered mast', () => new THREE.CylinderGeometry(0.29, 0.59, 1, 10), '#e8e1cd', 0, 7.15, 0, 1, 14, 1);
  a.box('#c0c9bc', 0, 13.83, 0.04, 0.85, 0.79, 1.63);
  a.flush();
  const rotor = new THREE.Group();
  rotor.position.set(0, 13.86, 1.02);
  const blades = new Surface();
  for (let i = 0; i < 3; i++) {
    const angle = (i * 2 * Math.PI) / 3,
      p = (x: number, y: number, z: number): V3 => [
        x * Math.cos(angle) - y * Math.sin(angle),
        y * Math.cos(angle) + x * Math.sin(angle),
        z,
      ];
    blades.quad(
      p(-0.12, 0, 0),
      p(-0.48, 2, 0),
      p(-0.15, 5.84, 0.05),
      p(0.19, 1.5, 0.17),
      '#e6e7d8',
      '#f3edde',
    );
    blades.face(p(-0.15, 5.84, 0.05), p(-0.04, 6.18, 0.04), p(0.03, 5.62, 0.08), '#bd7860');
  }
  blades.mesh(rotor, 'Turbine blades', true);
  const hub = new THREE.Mesh(new THREE.SphereGeometry(0.38, 8, 5), mat);
  hub.scale.z = 1.34;
  rotor.add(hub);
  g.add(rotor);
  return { g, rotor };
}
export function gulls() {
  const root = new THREE.Group(),
    flock = new Surface(),
    stations = [
      [-3.2, 1.2, 1.2],
      [0, 0, 0],
      [3.2, 0.7, 2.5],
      [5.3, 1.4, -1.75],
      [-6, 0.7, 3.4],
    ];
  for (const [x = 0, y = 0, z = 0] of stations)
    for (const s of [-1, 1]) {
      const p = (w: number, h: number, d: number): V3 => [x + s * w, y + h, z + d];
      flock.face(p(0, 0, 0), p(0.64, 0.31, -0.03), p(0.21, 0.07, 0.37), '#f4eee0');
      flock.face(p(0.64, 0.31, -0.03), p(1.2, 0.14, 0.1), p(0.21, 0.07, 0.37), '#51616a');
    }
  flock.mesh(root, 'Harbour gulls');
  return root;
}
