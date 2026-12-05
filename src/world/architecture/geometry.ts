import * as T from 'three';

export type P = [number, number, number];
type Euler3 = [number, number, number];
export const ink = '#253e49',
  slate = '#4a6068',
  cream = '#f2e1bc',
  white = '#f4ebd1',
  wood = '#946b50',
  rust = '#b4513f',
  coral = '#df7454',
  brass = '#dfad60',
  mint = '#779f90',
  sea = '#89b4af',
  stone = '#a6a799';
const zero: P = [0, 0, 0],
  one: P = [1, 1, 1];
const shapes = new Map<string, T.BufferGeometry>(),
  colors = new Map<string, T.Color>();
function shape(key: string, make: () => T.BufferGeometry) {
  let g = shapes.get(key);
  if (!g) {
    const source = make();
    g = source.index ? source.toNonIndexed() : source;
    if (g !== source) source.dispose();
    shapes.set(key, g);
  }
  return g;
}
function matrix(p: P, s: P, r: Euler3 = zero) {
  return new T.Matrix4().compose(
    new T.Vector3(...p),
    new T.Quaternion().setFromEuler(new T.Euler(...r)),
    new T.Vector3(...s),
  );
}

export class Surface {
  pos: number[] = [];
  norm: number[] = [];
  rgb: number[] = [];
  uv: number[] = [];
  mesh(material: T.Material) {
    if (!this.pos.length) return;
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.pos, 3));
    if (this.norm.length) g.setAttribute('normal', new T.Float32BufferAttribute(this.norm, 3));
    if (this.rgb.length) g.setAttribute('color', new T.Float32BufferAttribute(this.rgb, 3));
    if (this.uv.length) g.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2));
    g.computeBoundingSphere();
    return new T.Mesh(g, material);
  }
}

type Style = 'navy' | 'green' | 'copper' | 'cream' | 'road';
const colourways: Record<Style, string[]> = {
  navy: [ink, white, brass],
  green: ['#42695d', white, '#f0c882'],
  copper: [rust, white, '#f0c882'],
  cream: [cream, ink, rust],
  road: ['#164a42', '#fff7dd', '#eac578'],
};

function drawRouteRow(
  c: CanvasRenderingContext2D,
  title: string,
  direction: number,
  fg: string,
  accent: string,
) {
  c.fillStyle = fg;
  c.font = 'bold 58px Arial, sans-serif';
  c.textAlign = 'left';
  c.textBaseline = 'middle';
  c.fillText(title, 104, 58, 389);
  c.fillStyle = accent;
  c.fillRect(86, 15, 3, 82);
  c.translate(45, 56);
  c.fillStyle = fg;
  c.beginPath();
  if (direction === 4) {
    c.strokeStyle = fg;
    c.lineWidth = 9;
    c.moveTo(18, 21);
    c.lineTo(18, -6);
    c.arc(1, -6, 17, 0, Math.PI, true);
    c.lineTo(-16, 12);
    c.stroke();
    c.beginPath();
    c.moveTo(-31, 9);
    c.lineTo(-16, 30);
    c.lineTo(-1, 9);
  } else {
    c.rotate((direction * Math.PI) / 4);
    c.moveTo(0, -30);
    c.lineTo(24, -5);
    c.lineTo(8, -5);
    c.lineTo(8, 26);
    c.lineTo(-8, 26);
    c.lineTo(-8, -5);
    c.lineTo(-24, -5);
  }
  c.closePath();
  c.fill();
}

type Tile = { l: number; r: number; t: number; b: number };
export class Materials {
  wall = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: T.DoubleSide });
  windows = new T.MeshLambertMaterial({
    vertexColors: true,
    emissive: '#f1ad61',
    emissiveIntensity: 0,
    side: T.DoubleSide,
  });
  lamps = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide });
  paint: T.MeshBasicMaterial;
  private c: CanvasRenderingContext2D;
  private tiles = new Map<string, Tile>();
  constructor() {
    const cv = document.createElement('canvas');
    cv.width = 2048;
    cv.height = 2048;
    this.c = cv.getContext('2d')!;
    const texture = new T.CanvasTexture(cv);
    texture.colorSpace = T.SRGBColorSpace;
    texture.anisotropy = 4;
    this.paint = new T.MeshBasicMaterial({ map: texture, side: T.DoubleSide });
  }
  tile(title: string, sub: string, style: Style, direction?: number): Tile {
    const key = [title, sub, style, direction].join('/'),
      cached = this.tiles.get(key);
    if (cached) return cached;
    const i = this.tiles.size,
      w = 512,
      h = 112,
      x = (i % 4) * w,
      y = Math.floor(i / 4) * h,
      c = this.c,
      [bg, fg, acc] = colourways[style];
    if (y + h > 2048) throw Error('Building signage atlas is full');
    c.fillStyle = bg;
    c.fillRect(x, y, w, h);
    if (direction !== undefined) {
      c.save();
      c.translate(x, y);
      drawRouteRow(c, title, direction, fg, acc);
      c.restore();
    } else {
      c.strokeStyle = acc;
      c.lineWidth = 2;
      c.strokeRect(x + 8, y + 8, w - 16, h - 16);
      c.fillStyle = fg;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = 'bold 57px "Trebuchet MS", Arial, sans-serif';
      c.fillText(title.toUpperCase(), x + w / 2, y + (sub ? 43 : 58), w - 40);
      if (sub) {
        c.fillStyle = acc;
        c.font = 'bold 21px Arial, sans-serif';
        c.fillText(sub.toUpperCase().split('').join(' '), x + w / 2, y + 83, w - 50);
      }
      for (const dx of [17, w - 17])
        for (const dy of [18, h - 18]) {
          c.fillStyle = acc;
          c.beginPath();
          c.arc(x + dx, y + dy, 2, 0, Math.PI * 2);
          c.fill();
        }
    }
    const tile = {
      l: (x + 1) / 2048,
      r: (x + w - 1) / 2048,
      t: 1 - (y + 1) / 2048,
      b: 1 - (y + h - 1) / 2048,
    };
    this.tiles.set(key, tile);
    this.paint.map!.needsUpdate = true;
    return tile;
  }
  dispose() {
    this.paint.map?.dispose();
    this.paint.dispose();
    this.wall.dispose();
    this.windows.dispose();
    this.lamps.dispose();
  }
}
/** Bake each surface type into one draw per landmark. */
export class Model {
  private surface = new Surface();
  private light = new Surface();
  private glass = new Surface();
  private enamel = new Surface();
  private basis = new T.Matrix4();
  constructor(private materials: Materials) {}
  within(p: P, angle: number, fn: () => void, scale: P = one) {
    const old = this.basis;
    this.basis = old.clone().multiply(matrix(p, scale, [0, angle, 0]));
    try {
      fn();
    } finally {
      this.basis = old;
    }
  }
  private add(g: T.BufferGeometry, m: T.Matrix4, tint: string, lit: boolean | 'glass' = false) {
    const mat = this.basis.clone().multiply(m),
      normal = new T.Matrix3().getNormalMatrix(mat),
      s = lit === 'glass' ? this.glass : lit ? this.light : this.surface;
    let c = colors.get(tint);
    if (!c) {
      c = new T.Color(tint);
      colors.set(tint, c);
    }
    const positions = g.getAttribute('position'),
      normals = g.getAttribute('normal'),
      p = new T.Vector3(),
      n = new T.Vector3();
    for (let i = 0; i < positions.count; i++) {
      p.fromBufferAttribute(positions, i).applyMatrix4(mat);
      n.fromBufferAttribute(normals, i).applyMatrix3(normal).normalize();
      s.pos.push(p.x, p.y, p.z);
      s.norm.push(n.x, n.y, n.z);
      s.rgb.push(c.r, c.g, c.b);
    }
  }
  box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: string,
    r: Euler3 = zero,
    lit = false,
  ) {
    this.add(
      shape('box', () => new T.BoxGeometry()),
      matrix([x, y, z], [w, h, d], r),
      c,
      lit,
    );
  }
  glaze(x: number, y: number, z: number, w: number, h: number, d: number, c: string) {
    this.add(
      shape('box', () => new T.BoxGeometry()),
      matrix([x, y, z], [w, h, d]),
      c,
      'glass',
    );
  }
  cylinder(
    x: number,
    y: number,
    z: number,
    top: number,
    base: number,
    h: number,
    n: number,
    c: string,
    r: Euler3 = zero,
    lit = false,
  ) {
    this.add(
      shape('c/' + [top, base, n].join('/'), () => new T.CylinderGeometry(top, base, 1, n)),
      matrix([x, y, z], [1, h, 1], r),
      c,
      lit,
    );
  }
  ellipsoid(x: number, y: number, z: number, s: P, c: string, r: Euler3 = zero, round = false, lit = false) {
    this.add(
      shape(round ? 'globe' : 'stone', () =>
        round ? new T.SphereGeometry(1, 12, 8) : new T.IcosahedronGeometry(1, 0),
      ),
      matrix([x, y, z], s, r),
      c,
      lit,
    );
  }
  rod(a: P, b: P, r: number, c: string, tip = r, n = 6) {
    const v = new T.Vector3(...a),
      end = new T.Vector3(...b),
      delta = end.clone().sub(v),
      len = delta.length();
    if (len < 0.001) return;
    const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), delta.normalize());
    const m = new T.Matrix4().compose(v.add(end).multiplyScalar(0.5), q, new T.Vector3(1, len, 1));
    this.add(
      shape('c/' + [tip, r, n].join('/'), () => new T.CylinderGeometry(tip, r, 1, n)),
      m,
      c,
    );
  }
  triangles(points: P[], c: string) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(points.flat(), 3));
    g.computeVertexNormals();
    this.add(g, new T.Matrix4(), c);
    g.dispose();
  }
  profile(points: [number, number][], depth: number, z: number, c: string) {
    const n = points.length,
      t: P[] = [],
      at = (i: number, back = false): P => [...points[i], z + (back ? -depth : depth) / 2];
    for (let i = 1; i < n - 1; i++)
      t.push(at(0), at(i), at(i + 1), at(0, true), at(i + 1, true), at(i, true));
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      t.push(at(i), at(i, true), at(j, true), at(i), at(j, true), at(j));
    }
    this.triangles(t, c);
  }
  sign(
    title: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    style: Style = 'navy',
    sub = '',
    direction?: number,
  ) {
    const t = this.materials.tile(title, sub, style, direction),
      m = this.basis.clone().multiply(matrix([x, y, z], [w, h, 1]));
    for (const [a, b] of [
      [-0.5, -0.5],
      [0.5, -0.5],
      [0.5, 0.5],
      [-0.5, -0.5],
      [0.5, 0.5],
      [-0.5, 0.5],
    ]) {
      const p = new T.Vector3(a, b, 0).applyMatrix4(m);
      this.enamel.pos.push(p.x, p.y, p.z);
      this.enamel.uv.push(a > 0 ? t.r : t.l, b > 0 ? t.t : t.b);
    }
  }
  flush(group: T.Group) {
    const wall = this.surface.mesh(this.materials.wall);
    if (wall) {
      wall.castShadow = true;
      wall.receiveShadow = true;
      group.add(wall);
    }
    const windows = this.glass.mesh(this.materials.windows);
    if (windows) group.add(windows);
    const lamp = this.light.mesh(this.materials.lamps),
      sign = this.enamel.mesh(this.materials.paint);
    if (lamp) group.add(lamp);
    if (sign) group.add(sign);
  }
}
export type Block = (x: number, y: number, z: number, w: number, h: number, d: number, yaw?: number) => void;
export type Motion = 'beacon' | 'dish' | 'network' | 'scanner' | 'chart' | 'board' | 'float';
export type Hinge = (anchor: P, style: Motion, draw: (m: Model) => void) => void;

// Primitive buffers have already been baked into the district batches.
export function releaseBuildingPrimitives() {
  for (const g of shapes.values()) g.dispose();
  shapes.clear();
  colors.clear();
}
