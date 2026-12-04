import * as THREE from 'three';

export function seeded(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
export function pick<T>(items: readonly T[], rng: () => number): T {
  return items[Math.min(items.length - 1, Math.floor(rng() * items.length))]!;
}
export function clamp(v: number, low = 0, high = 1) {
  return Math.max(low, Math.min(high, v));
}
export type V3 = [number, number, number];
type Instances = { geo: THREE.BufferGeometry; matrices: THREE.Matrix4[]; colours: THREE.Color[] };

/** The whole island shares one GPU draw per primitive family. */
export class ArtBatch {
  private entries = new Map<string, Instances>();
  private colours = new Map<string, THREE.Color>();
  private pose = new THREE.Object3D();
  constructor(
    private root: THREE.Group,
    private material: THREE.Material,
    private cast = true,
  ) {}
  put(
    key: string,
    make: () => THREE.BufferGeometry,
    tint: string,
    x: number,
    y: number,
    z: number,
    sx: number,
    sy: number,
    sz: number,
    yaw = 0,
    pitch = 0,
    roll = 0,
  ) {
    let e = this.entries.get(key);
    if (!e) {
      e = { geo: make(), matrices: [], colours: [] };
      this.entries.set(key, e);
    }
    this.pose.position.set(x, y, z);
    this.pose.rotation.set(pitch, yaw, roll, 'YXZ');
    this.pose.scale.set(sx, sy, sz);
    this.pose.updateMatrix();
    e.matrices.push(this.pose.matrix.clone());
    let colour = this.colours.get(tint);
    if (!colour) {
      colour = new THREE.Color(tint);
      this.colours.set(tint, colour);
    }
    e.colours.push(colour);
  }
  box(
    c: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    yaw = 0,
    pitch = 0,
    roll = 0,
  ) {
    this.put('box', () => new THREE.BoxGeometry(1, 1, 1), c, x, y, z, w, h, d, yaw, pitch, roll);
  }
  cyl(
    c: string,
    x: number,
    y: number,
    z: number,
    rx: number,
    h: number,
    rz: number,
    sides = 8,
    yaw = 0,
    pitch = 0,
    roll = 0,
  ) {
    this.put(
      'cyl' + sides,
      () => new THREE.CylinderGeometry(1, 1, 1, sides),
      c,
      x,
      y,
      z,
      rx,
      h,
      rz,
      yaw,
      pitch,
      roll,
    );
  }
  cone(
    c: string,
    x: number,
    y: number,
    z: number,
    rx: number,
    h: number,
    rz: number,
    sides = 8,
    yaw = 0,
    pitch = 0,
    roll = 0,
  ) {
    this.put(
      'cone' + sides,
      () => new THREE.ConeGeometry(1, 1, sides),
      c,
      x,
      y,
      z,
      rx,
      h,
      rz,
      yaw,
      pitch,
      roll,
    );
  }
  stone(c: string, x: number, y: number, z: number, rx: number, ry: number, rz: number, yaw = 0, pitch = 0) {
    this.put('stone', () => new THREE.IcosahedronGeometry(1, 0), c, x, y, z, rx, ry, rz, yaw, pitch);
  }
  beam(c: string, a: V3, b: V3, w: number, d = w) {
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      dz = b[2] - a[2],
      l = Math.hypot(dx, dy, dz);
    if (!l) return;
    this.box(
      c,
      (a[0] + b[0]) / 2,
      (a[1] + b[1]) / 2,
      (a[2] + b[2]) / 2,
      w,
      l,
      d,
      Math.atan2(dx, dz),
      Math.atan2(Math.hypot(dx, dz), dy),
    );
  }
  flush() {
    this.entries.forEach(({ geo, matrices, colours }, key) => {
      const m = new THREE.InstancedMesh(geo, this.material, matrices.length);
      m.name = 'Landscape ' + key;
      m.castShadow = this.cast;
      m.receiveShadow = true;
      matrices.forEach((a, i) => {
        m.setMatrixAt(i, a);
        m.setColorAt(i, colours[i]!);
      });
      m.computeBoundingSphere();
      this.root.add(m);
    });
    this.entries.clear();
    this.colours.clear();
  }
}

export class Surface {
  private pos: number[] = [];
  private colours: number[] = [];
  private cache = new Map<string, THREE.Color>();
  face(a: V3, b: V3, c: V3, hex: string) {
    let v = this.cache.get(hex);
    if (!v) {
      v = new THREE.Color(hex);
      this.cache.set(hex, v);
    }
    for (const p of [a, b, c]) {
      this.pos.push(...p);
      this.colours.push(v.r, v.g, v.b);
    }
  }
  quad(a: V3, b: V3, c: V3, d: V3, col: string, col2 = col) {
    this.face(a, b, c, col);
    this.face(a, c, d, col2);
  }
  mesh(root: THREE.Group, name: string, cast = false, unlit = false) {
    if (!this.pos.length) return;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.colours, 3));
    g.computeVertexNormals();
    g.computeBoundingSphere();
    const opt = { vertexColors: true, side: THREE.DoubleSide };
    const mesh = new THREE.Mesh(
      g,
      unlit
        ? new THREE.MeshBasicMaterial(opt)
        : new THREE.MeshStandardMaterial({ ...opt, flatShading: true, roughness: 1 }),
    );
    mesh.name = name;
    mesh.castShadow = cast;
    mesh.receiveShadow = !unlit;
    root.add(mesh);
    return mesh;
  }
}
