import * as THREE from 'three';
import { BRIDGE, TUNNEL, LAKE, COLLECTIBLES, heightAt, shoreRatio, type Solid } from '../../data/world';
import { ArtBatch, Surface, pick, seeded } from './art';
import { bench, birch, buoy, grass, gulls, shrub, spruce, turbine } from './props';
import { buildRoads, eligiblePlant, onSite } from './roads';
import { meadow } from './meadow';
import { Ground } from './Ground';
import type { SkyUniforms } from '../../game/Sky';
import { buildLand, lakeAndFalls, ocean, SEA_LEVEL, shoreRocks } from './terrain';
const turbines = [
  [-58, -66],
  [-72, -59],
  [39, -58],
] as const;
function clearGround(x: number, z: number, pad: number) {
  if (x > 84 && z > 15 && z < 48) return false;
  if ((x - LAKE.x) ** 2 / (LAKE.rx + pad + 3) ** 2 + (z - LAKE.z) ** 2 / (LAKE.rz + pad + 3) ** 2 < 1)
    return false;
  if (z > LAKE.z && Math.abs(x - 30) < 4.8 + pad) return false;
  if (Math.hypot(x - BRIDGE.x, z - BRIDGE.z) < 10 + pad || Math.hypot(x - TUNNEL.x, z - TUNNEL.z) < 7 + pad)
    return false;
  if (COLLECTIBLES.some((c) => Math.hypot(x - c.x, z - c.z) < pad + 2.75)) return false;
  if (turbines.some(([wx, wz]) => Math.hypot(x - wx, z - wz) < 4 + pad)) return false;
  return eligiblePlant(x, z, pad);
}
function woodland(a: ArtBatch, solids: Solid[], rng: () => number) {
  const plots = [
    [-84, 28, 17, 12, 35],
    [-62, 58, 17, 12, 27],
    [-10, 60, 9, 13, 27],
    [48, 63, 17, 9, 27],
    [85, 7, 13, 14, 31],
    [74, -34, 16, 13, 30],
    [43, -54, 13, 10, 25],
    [-10, -65, 12, 10, 27],
    [-49, -59, 11, 10, 16],
    [-89, -9, 13, 12, 26],
    [-17, 21, 6, 6, 5],
    [35, 24, 7, 6, 11],
    [28, 3, 9, 8, 12],
    [-2, -25, 7, 7, 8],
    [-63, 1, 12, 9, 18],
    [-79, -37, 11, 6, 10],
    [43, -27, 7, 5, 12],
  ];
  const trees: { x: number; z: number; r: number }[] = [];
  for (const [cx, cz, rx, rz, count] of plots) {
    for (let j = 0; j < count * 4; j++) {
      const f = Math.sqrt(rng()),
        ang = rng() * Math.PI * 2,
        x = cx + Math.cos(ang) * f * rx,
        z = cz + Math.sin(ang) * f * rz;
      const ratio = shoreRatio(x, z);
      if (ratio > 0.91 || !clearGround(x, z, 1.7)) continue;
      const h = (5.7 + rng() * 5.7) * (ratio > 0.84 ? 0.85 : 1),
        r = h * 0.24;
      if (trees.some((t) => (t.x - x) ** 2 + (t.z - z) ** 2 < (t.r + r + 1) ** 2)) continue;
      trees.push({ x, z, r });
      const y = heightAt(x, z);
      if (rng() < 0.13) birch(a, x, y, z, h * 0.87, rng);
      else spruce(a, x, y, z, h, rng);
      solids.push({ x, z, y: y + h * 0.27, hx: h * 0.055, hy: h * 0.27, hz: h * 0.055 });
    }
  }
  for (let i = 0; i < 1150; i++) {
    const x = (rng() - 0.5) * 231,
      z = (rng() - 0.5) * 183,
      ratio = shoreRatio(x, z);
    if (ratio > 0.922 || !clearGround(x, z, 0.25)) continue;
    const y = heightAt(x, z),
      f = rng();
    if (f < 0.31) shrub(a, x, y, z, 0.66 + rng() * 0.98, rng);
    else if (f < 0.83) grass(a, x, y, z, 0.42 + rng() * 0.4, rng);
    else {
      const s = 0.3 + rng() * 1.32;
      a.stone(
        pick(['#899183', '#848879', '#a29d84', '#8b9886'], rng),
        x,
        y + s * 0.17,
        z,
        s * 1.15,
        s * 0.55,
        s * 0.79,
        rng() * 5,
      );
      if (s > 1.18) solids.push({ x, z, y: y + 0.22, hx: s * 0.68, hy: 0.31, hz: s * 0.55 });
    }
  }
}
function coastalWalk(a: ArtBatch, root: THREE.Group, solids: Solid[]) {
  const path = new Surface(),
    points = [
      [-0.8, 32.55],
      [0.5, 35],
      [5.6, 41],
      [10, 45],
      [15, 47],
      [20.2, 48.3],
      [22.9, 48.5],
    ];
  for (let i = 1; i < points.length; i++) {
    const [x, z] = points[i - 1],
      [xx, zz] = points[i],
      d = Math.hypot(xx - x, zz - z),
      nx = ((zz - z) / d) * 0.98,
      nz = (-(xx - x) / d) * 0.98;
    const p = (px: number, pz: number): [number, number, number] => [px, heightAt(px, pz) + 0.045, pz];
    path.quad(p(x - nx, z - nz), p(xx - nx, zz - nz), p(xx + nx, zz + nz), p(x + nx, z + nz), '#b4a485');
  }
  path.mesh(root, 'Walking path to the falls');
  for (let i = 0; i < 14; i++) {
    const x = 20.8 + i * 0.37,
      z = 47.9,
      y = heightAt(x, z);
    a.box(i % 3 ? '#ba9c75' : '#ad8f6c', x, y + 0.13, z, 0.34, 0.17, 2.05);
    if (i === 0 || i === 6 || i === 13) {
      a.box('#907b60', x, y + 0.47, z + 0.97, 0.14, 0.9, 0.14);
      solids.push({ x, y: y + 0.42, z: z + 0.97, hx: 0.085, hy: 0.42, hz: 0.085 });
    }
  }
  a.box('#937d61', 23.2, heightAt(23.2, 48.87) + 0.86, 48.87, 4.93, 0.13, 0.12);
  bench(a, 19.4, heightAt(19.4, 47.8), 47.8, -0.2);
}
export function createLandscape(scene: THREE.Scene, sky: SkyUniforms) {
  const ground = new Ground(sky);
  const root = new THREE.Group();
  root.name = 'Landscape';
  scene.add(root);
  const rng = seeded(0x48414c46),
    solids: Solid[] = [];
  const mat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.95, flatShading: true }),
    lights = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.8,
      emissive: '#ffce82',
      emissiveIntensity: 0.15,
    });
  const a = new ArtBatch(root, mat),
    glow = new ArtBatch(root, lights, false);
  ground.finish(buildLand(root, rng), 'turf');
  ocean(root, sky);
  shoreRocks(a, rng);
  buildRoads(root, a, glow, solids, ground);
  woodland(a, solids, rng);
  const showNearbyGrass = meadow(root, sky);
  coastalWalk(a, root, solids);
  for (const [x, z] of [
    [-72, 64],
    [-53, 75],
    [58, 61],
    [66, 57],
    [-95, 40],
    [80, -50],
  ]) {
    if (onSite(x, z, 3)) continue;
    const d = 0.9 + rng() * 1.5,
      y = heightAt(x, z);
    a.beam('#a19378', [x - d, y + 0.1, z - 0.48], [x + d, y + 0.2, z + 0.64], 0.22, 0.24);
    a.beam('#a89b7e', [x, y + 0.2, z + 0.18], [x + 0.5, y + 0.65, z + 0.48], 0.1);
  }
  const falls = lakeAndFalls(root, a, rng),
    rotors = turbines.map(([x, z], i) => {
      const { g, rotor } = turbine(mat),
        y = heightAt(x, z);
      g.position.set(x, y, z);
      g.scale.setScalar(i === 2 ? 0.87 : 1.04);
      g.rotation.y = -0.47 + i * 0.2;
      rotor.rotation.z = i * 1.43;
      root.add(g);
      solids.push({ x, z, y: y + 4, hx: 0.7, hy: 4, hz: 0.7 });
      return rotor;
    });
  for (const [x, z, port] of [
    [124, 16, 1],
    [126, 24, 0],
    [110, 48, 1],
    [106, 55, 0],
    [-58, 82, 1],
  ])
    buoy(a, x, SEA_LEVEL, z, !!port);
  const flock = gulls();
  root.add(flock);
  a.flush();
  glow.flush();
  return {
    solids,
    ground,
    showNearbyGrass,
    update(t: number, dt: number, night: number, wind: number) {
      falls(t);
      rotors.forEach((ra, i) => {
        ra.rotation.z += dt * (0.38 + Math.min(1, Math.max(0, wind)) * 1.02 + i * 0.05);
      });
      lights.emissiveIntensity = 0.09 + night * 1.2;
      const p = t * 0.0357;
      flock.position.set(55 + Math.cos(p) * 25, 18 + Math.sin(t * 0.38) * 0.51, 30 + Math.sin(p) * 17);
      flock.rotation.y = -p;
      flock.rotation.z = Math.sin(t * 0.6) * 0.042;
    },
    dispose() {
      scene.remove(root);
      ground.dispose();
      const gs = new Set<THREE.BufferGeometry>(),
        ms = new Set<THREE.Material>();
      root.traverse((o) => {
        if (o instanceof THREE.Mesh) {
          gs.add(o.geometry);
          const group = Array.isArray(o.material) ? o.material : [o.material];
          group.forEach((m) => ms.add(m));
          if (o instanceof THREE.InstancedMesh) o.dispose();
        }
      });
      gs.forEach((g) => g.dispose());
      ms.forEach((m) => m.dispose());
      root.clear();
    },
  };
}
