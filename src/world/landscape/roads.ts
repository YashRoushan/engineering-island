import * as THREE from 'three';
import {
  BRIDGE,
  TUNNEL,
  ROADS,
  RACE_PATH,
  RACE_GATES,
  SITES,
  LOCATIONS,
  locationFor,
  heightAt,
  type Point,
  type Road,
  type Solid,
} from '../../data/world';
import { ArtBatch, Surface, type V3 } from './art';
import { bench, lamp } from './props';
import type { Ground } from './Ground';
import { nearBillboard } from '../../data/billboards';

type Frame = { x: number; z: number; dx: number; dz: number; nx: number; nz: number; yaw: number };
function frame(points: Point[], i: number, closed = false): Frame {
  const n = points.length - 1,
    a = points[closed && i === 0 ? n - 1 : Math.max(0, i - 1)]!,
    b = points[closed && i === n ? 1 : Math.min(n, i + 1)]!,
    p = points[i]!;
  const l = Math.hypot(b.x - a.x, b.z - a.z) || 1,
    dx = (b.x - a.x) / l,
    dz = (b.z - a.z) / l;
  return { x: p.x, z: p.z, dx, dz, nx: dz, nz: -dx, yaw: Math.atan2(dx, dz) };
}
function ground(f: Frame, lat: number, forward = 0, lift = 0.082): V3 {
  const x = f.x + f.nx * lat + f.dx * forward,
    z = f.z + f.nz * lat + f.dz * forward;
  return [x, heightAt(x, z) + lift, z];
}
function strip(s: Surface, a: Frame, b: Frame, left: number, right: number, lift: number, c: string) {
  s.quad(
    ground(a, left, 0, lift),
    ground(b, left, 0, lift),
    ground(b, right, 0, lift),
    ground(a, right, 0, lift),
    c,
  );
}
export function nearOtherRoad(x: number, z: number, skip: string, clear = 1) {
  for (const road of ROADS) {
    if (road.id === skip) continue;
    const w = road.width / 2 + clear;
    for (const p of road.points) {
      if (Math.abs(p.x - x) < w && Math.abs(p.z - z) < w && Math.hypot(p.x - x, p.z - z) < w) return true;
    }
  }
  return false;
}
export function onSite(x: number, z: number, extra: number) {
  return SITES.some((s) => {
    const dx = x - s.x,
      dz = z - s.z,
      yaw = s.yaw,
      c = Math.cos(yaw),
      sn = Math.sin(yaw);
    return Math.abs(c * dx - sn * dz) < s.w / 2 + extra && Math.abs(sn * dx + c * dz) < s.d / 2 + extra;
  });
}
export function eligiblePlant(x: number, z: number, margin: number) {
  if (onSite(x, z, margin + 1.5) || nearOtherRoad(x, z, '', margin + 1.7) || nearBillboard(x, z, margin + 2))
    return false;
  return !LOCATIONS.some((s) => Math.hypot(x - s.spawn.x, z - s.spawn.z) < 6 + margin);
}
function cross(s: Surface, f: Frame, w: number, roadLevel: number) {
  for (let i = -w + 0.45; i < w; i += 0.72) {
    s.quad(
      ground(f, i, -0.61, roadLevel),
      ground(f, i, 0.61, roadLevel),
      ground(f, i + 0.36, 0.61, roadLevel),
      ground(f, i + 0.36, -0.61, roadLevel),
      '#e6d9ba',
    );
  }
}
function closest(road: Road, x: number, z: number) {
  let best = Infinity,
    id = 0;
  for (let i = 0; i < road.points.length; i++) {
    const p = road.points[i]!,
      d = Math.hypot(p.x - x, p.z - z);
    if (d < best) {
      best = d;
      id = i;
    }
  }
  return frame(road.points, id, road.closed);
}
function solid(a: Solid[], x: number, y: number, z: number, w: number, h: number, d: number, yaw = 0) {
  a.push({ x, y, z, hx: w / 2, hy: h / 2, hz: d / 2, yaw });
}
function bridge(a: ArtBatch, glow: ArtBatch, solids: Solid[]) {
  const road = ROADS.find((r) => r.id === 'coastal')!,
    f = closest(road, BRIDGE.x, BRIDGE.z),
    w = road.width / 2 + 0.53;
  for (let side = -1; side <= 1; side += 2) {
    const l = side * w;
    for (let i = -8; i <= 8; i += 4) {
      const [x, y, z] = ground(f, l, i, 0);
      a.box('#aa9e83', x, y + 0.76, z, 0.49, 1.59, 0.56, f.yaw);
      a.box('#e2d4b3', x, y + 1.57, z, 0.62, 0.18, 0.69, f.yaw);
      if (Math.abs(i) === 8) {
        glow.cyl('#eac78f', x, y + 1.8, z, 0.15, 0.29, 0.15, 6);
        a.cone('#476364', x, y + 1.99, z, 0.27, 0.17, 0.27, 6);
      }
    }
    for (let i = -8; i < 8; i += 4) {
      const l0 = ground(f, l, i, 0.5),
        l1 = ground(f, l, i + 4, 0.5);
      for (const dy of [0, 0.73]) {
        const p: V3 = [l0[0], l0[1] + dy, l0[2]],
          q: V3 = [l1[0], l1[1] + dy, l1[2]];
        a.beam('#65776e', p, q, 0.14, 0.18);
      }
      for (const t of [0.22, 0.5, 0.78]) {
        const [x, y, z] = ground(f, l, i + 4 * t, 0.84);
        a.box('#788777', x, y, z, 0.085, 0.7, 0.1, f.yaw);
      }
    }
    const [x, y, z] = ground(f, l);
    solid(solids, x, y + 0.65, z, 0.43, 1.3, 16, f.yaw);
  }
  // Stone abutments and an underpass stream are visible from the outer bank.
  for (const side of [-1, 1]) {
    const f0 = ground(f, side * (w + 0.3), -7, -0.21),
      f1 = ground(f, side * (w + 0.3), 7, -0.21);
    a.beam('#7c867a', f0, f1, 0.55, 0.47);
    for (let i = -6; i <= 6; i += 6) {
      const [x, y, z] = ground(f, side * (w + 0.2), i);
      a.box('#7f8779', x, y - 0.35, z, 0.66, 1.16, 1.0, f.yaw);
    }
  }
}
function tunnel(a: ArtBatch, glow: ArtBatch, solids: Solid[]) {
  const road = ROADS.find((r) => r.id === 'ridge')!,
    f = closest(road, TUNNEL.x, TUNNEL.z),
    length = TUNNEL.length,
    w = road.width / 2 + 1.22;
  const point = (lat: number, depth: number, up: number): V3 => ground(f, lat, depth, up);
  // A coastal rock shed: buttressed sides and radial vault stones above clear headroom.
  for (const side of [-1, 1]) {
    const [x, y, z] = point(side * w, 0, 0);
    a.box('#82877a', x, y + 1.37, z, 1.16, 2.75, length, f.yaw);
    solid(solids, x, y + 1.37, z, 1.16, 2.75, length, f.yaw);
    for (let j = 0; j < 3; j++) {
      const [px, py, pz] = point(side * (w + 0.33), (j - 1) * length * 0.48, 0);
      a.box('#aaa991', px, py + 1.27, pz, 1.0, 2.55, 1.12, f.yaw);
    }
  }
  const segments = 12;
  const vault = new Surface();
  for (let k = 0; k < segments; k++) {
    const ta = (Math.PI * k) / segments,
      tb = (Math.PI * (k + 1)) / segments;
    const shell = (t: number, d: number, out: number): V3 =>
      point(Math.cos(t) * (w + out), d, 2.52 + Math.sin(t) * (2.5 + out));
    const tone = k % 3 === 0 ? '#81897c' : '#8e9382';
    vault.quad(
      shell(ta, -length / 2, 0.52),
      shell(tb, -length / 2, 0.52),
      shell(tb, length / 2, 0.52),
      shell(ta, length / 2, 0.52),
      tone,
    );
    vault.quad(
      shell(ta, -length / 2, 0),
      shell(ta, length / 2, 0),
      shell(tb, length / 2, 0),
      shell(tb, -length / 2, 0),
      '#7b8478',
    );
    for (const d of [-length / 2, length / 2])
      vault.quad(
        shell(ta, d, 0),
        shell(tb, d, 0),
        shell(tb, d, 0.58),
        shell(ta, d, 0.58),
        k % 2 === 0 ? '#c2b998' : '#a6a48d',
      );
  }
  const group = new THREE.Group();
  vault.mesh(group, 'Stone tunnel vault', true);
  for (const [i, dep] of [-length * 0.29, length * 0.29].entries()) {
    const [x, y, z] = point(i % 2 ? -w + 0.35 : w - 0.35, dep, 2.56);
    glow.box('#ffe2a5', x, y, z, 0.33, 0.19, 0.65, f.yaw);
  }
  return group;
}
function trackExtras(a: ArtBatch, s: Surface, solids: Solid[]) {
  RACE_GATES.forEach((gate, id) => {
    const f = closest(RACE_PATH, gate.x, gate.z),
      w = RACE_PATH.width / 2;
    if (id === 0) {
      for (let row = 0; row < 3; row++)
        for (let j = 0; j < 14; j++) {
          const l = -w + (j * 2 * w) / 14,
            r = -w + ((j + 1) * 2 * w) / 14,
            front = -0.75 + row * 0.5;
          s.quad(
            ground(f, l, front, 0.119),
            ground(f, l, front + 0.5, 0.119),
            ground(f, r, front + 0.5, 0.119),
            ground(f, r, front, 0.119),
            (row + j) % 2 ? '#f2e6cb' : '#333c43',
          );
        }
    }
    for (const side of [-1, 1]) {
      const [x, y, z] = ground(f, side * (w + 0.73), 0, 0.02);
      if (id > 0 && nearOtherRoad(x, z, 'circuit', 0.8)) continue;
      a.box('#e4d7b9', x, y + 1.68, z, 0.22, 3.36, 0.22, f.yaw);
      a.box('#354a53', x, y + 0.23, z, 0.58, 0.46, 0.57, f.yaw);
      if (id !== 0) {
        a.box('#cf7751', x, y + 2.87, z, 0.52, 0.98, 0.11, f.yaw);
      }
      solid(solids, x, y + 1.5, z, 0.38, 3, 0.38, f.yaw);
    }
    if (id === 0) {
      const [x, y, z] = ground(f, 0, 0, 3.41);
      a.box('#3f5757', x, y, z, 2 * w + 1.73, 0.66, 0.39, f.yaw);
      for (let j = -4; j < 5; j++)
        a.box(
          j % 2 ? '#f4e8cc' : '#afbca5',
          x + j * 0.32 * f.nx,
          y + 0.04,
          z + j * 0.32 * f.nz + 0.21,
          0.27,
          0.26,
          0.03,
          f.yaw,
        );
    }
  });
}
export function buildRoads(
  root: THREE.Group,
  a: ArtBatch,
  glow: ArtBatch,
  solids: Solid[],
  groundArt: Ground,
) {
  const coords: number[] = [];
  const plaza = locationFor('plaza').spawn;
  const surfaces = new Surface(),
    edge = new Surface(),
    paint = new Surface();
  ROADS.forEach((r, ri) => {
    const track = r.id === 'circuit',
      w = r.width / 2,
      lift = 0.105 + ri * 0.0009;
    let length = 0,
      street = 0,
      line = 0,
      outer = 0;
    for (let i = 1; i < r.points.length; i++) {
      const f = frame(r.points, i - 1, r.closed),
        g = frame(r.points, i, r.closed),
        d = Math.hypot(g.x - f.x, g.z - f.z);
      if (!d) continue;
      const intersection = nearOtherRoad(g.x, g.z, r.id, 2.1);
      strip(
        edge,
        f,
        g,
        -w - (track ? 0.69 : 1.38),
        w + (track ? 0.69 : 1.38),
        0.052 + ri * 0.0004,
        track ? '#a89b82' : '#a5a49b',
      );
      strip(surfaces, f, g, -w, w, lift, track ? '#404653' : r.id === 'coastal' ? '#494f57' : '#535961');
      // Match the six vertices emitted by Surface.quad. The longitudinal coordinate follows the bend.
      coords.push(-1, length, -1, length + d, 1, length + d, -1, length, 1, length + d, 1, length);
      if (!intersection) {
        if (track) {
          for (const side of [-1, 1]) {
            const inner = side * (w - 0.12),
              out = side * (w + 0.39);
            strip(
              paint,
              f,
              g,
              Math.min(inner, out),
              Math.max(inner, out),
              lift + 0.021,
              Math.floor(outer / 2.35) % 2 ? '#e4d9ba' : '#b96651',
            );
          }
        } else {
          for (const side of [-1, 1]) {
            const l = side * (w - 0.23),
              q = l + side * 0.102;
            strip(paint, f, g, Math.min(l, q), Math.max(l, q), lift + 0.018, '#deddd0');
            // Concrete kerb stones have slightly darker joints between slabs.
            const inner = side * (w + 0.02),
              outer = side * (w + 0.22);
            strip(
              edge,
              f,
              g,
              Math.min(inner, outer),
              Math.max(inner, outer),
              lift + 0.035,
              i % 3 ? '#bab8ab' : '#b4b3ab',
            );
            const joint = (lat: number, step: number) => ground(f, side * (w + lat), step, lift + 0.046);
            edge.quad(joint(0.02, 0), joint(1.34, 0), joint(1.34, 0.027), joint(0.02, 0.027), '#726f67');
            if (i % 11 === 3 && !nearOtherRoad(f.x, f.z, r.id, 3)) {
              const cover = (lat: number, step: number) => ground(f, side * (w - lat), step, lift + 0.031);
              paint.quad(
                cover(0.015, 0.1),
                cover(0.015, 0.74),
                cover(0.32, 0.74),
                cover(0.32, 0.1),
                '#3c4345',
              );
              for (let slot = 0.16; slot < 0.73; slot += 0.085)
                paint.quad(
                  cover(0.055, slot),
                  cover(0.055, slot + 0.033),
                  cover(0.28, slot + 0.033),
                  cover(0.28, slot),
                  '#1a2428',
                );
            }
          }
          if (line <= 0) {
            const stop = Math.min(1.55, d * 0.8),
              ww = r.id === 'coastal' ? 0.105 : 0.082;
            paint.quad(
              ground(f, -ww, 0.12, lift + 0.023),
              ground(f, -ww, stop, lift + 0.023),
              ground(f, ww, stop, lift + 0.023),
              ground(f, ww, 0.12, lift + 0.023),
              r.id === 'coastal' ? '#e7ad46' : '#e1b45c',
            );
            line = 5.1;
          }
        }
      }
      if (
        street <= 0 &&
        !intersection &&
        !track &&
        Math.hypot(g.x - TUNNEL.x, g.z - TUNNEL.z) > 10 &&
        Math.hypot(g.x - BRIDGE.x, g.z - BRIDGE.z) > 12
      ) {
        const side = Math.floor(length / 15) % 2 ? 1 : -1;
        const [x, y, z] = ground(g, side * (w + 0.87), 0, 0.03);
        if (
          !onSite(x, z, 1.35) &&
          !nearOtherRoad(x, z, r.id, 1) &&
          !nearBillboard(x, z, 2.5, 16) &&
          Math.hypot(x - plaza.x, z - plaza.z) > 14
        ) {
          lamp(a, glow, x, y, z, g.yaw - (side * Math.PI) / 2);
          groundArt.lamp(x - side * g.nx * 1.4, z - side * g.nz * 1.4);
          solid(solids, x, y + 1.25, z, 0.24, 2.5, 0.24);
          if (Math.floor(length / 15) % 3 === 0) {
            const [bx, by, bz] = ground(g, side * (w + 1.59), 2.55, 0.02);
            if (!onSite(bx, bz, 1.1) && !nearBillboard(bx, bz, 1.8))
              bench(a, bx, by, bz, g.yaw + (side * Math.PI) / 2);
          }
          street = 19 + (ri % 4);
        }
      }
      if (track && !intersection && i % 4 === 0 && i > 4 && i < r.points.length - 4) {
        const outside = 1,
          [x, y, z] = ground(g, outside * (w + 1.08), 0, 0.34);
        if (!nearOtherRoad(x, z, r.id, 2.2)) {
          a.box(i % 8 ? '#ad6b53' : '#cfbe96', x, y, z, 0.49, 0.62, 3.4, g.yaw);
          solid(solids, x, y, z, 0.49, 0.62, 3.4, g.yaw);
        }
      }
      line -= d;
      street -= d;
      length += d;
      outer += d;
    }
  });
  for (const [rid, x, z] of [
    ['plaza-east', 0, 14],
    ['coastal', -39, 34],
    ['coastal', 12, -48],
    ['career-link', 45, -13],
  ] as const) {
    const road = ROADS.find((r) => r.id === rid)!;
    const f = closest(road, x, z);
    cross(paint, f, road.width / 2 - 0.5, 0.143);
  }
  trackExtras(a, paint, solids);
  bridge(a, glow, solids);
  root.add(tunnel(a, glow, solids));
  const asphalt = surfaces.mesh(root, 'Island road network');
  asphalt?.geometry.setAttribute('roadCoord', new THREE.Float32BufferAttribute(coords, 2));
  groundArt.finish(asphalt, 'asphalt');
  groundArt.finish(edge.mesh(root, 'Kerbs, pavements and circuit shoulders'), 'pavement');
  groundArt.finish(paint.mesh(root, 'Lane markings, crossings, racing kerbs'), 'paint');
}
