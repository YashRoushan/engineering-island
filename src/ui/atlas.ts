import {
  COAST,
  LAKE,
  LOCATIONS,
  ROADS,
  SITES,
  heightAt,
  locationFor,
  shoreRatio,
  type Point,
} from '../data/world';
import { billboards, exitRoad, type Billboard } from '../data/billboards';

const paper = '#f0e8d2';
const ink = '#223d43';
const deep = '#315d69';
const sea = '#487680';
const meadow = '#b8c79c';
const coast = (radius: number) => {
  const path = new Path2D();
  COAST.forEach((p, i) => {
    if (i) path.lineTo(p.x * radius, p.z * radius);
    else path.moveTo(p.x * radius, p.z * radius);
  });
  path.closePath();
  return path;
};
function pathThrough(points: readonly Point[]) {
  const path = new Path2D();
  points.forEach((p, i) => {
    if (i) path.lineTo(p.x, p.z);
    else path.moveTo(p.x, p.z);
  });
  return path;
}

/** Draw terrain contours from the same height samples as the driving simulation. */
function contours() {
  const path = new Path2D(),
    step = 4;
  for (let z = -94; z < 94; z += step)
    for (let x = -120; x < 120; x += step) {
      if (shoreRatio(x + 2, z + 2) > 0.92) continue;
      const p = [
        [x, z],
        [x + step, z],
        [x + step, z + step],
        [x, z + step],
      ];
      const heights = p.map(([px, pz]) => heightAt(px, pz));
      for (const level of [2.6, 3.1, 3.6, 4.1, 4.6, 5.1]) {
        const hits: number[][] = [];
        for (let a = 0; a < 4; a++) {
          const b = (a + 1) % 4,
            ha = heights[a],
            hb = heights[b];
          if (ha > level === hb > level) continue;
          const t = (level - ha) / (hb - ha);
          hits.push([p[a][0] + (p[b][0] - p[a][0]) * t, p[a][1] + (p[b][1] - p[a][1]) * t]);
        }
        if (hits.length >= 2) {
          path.moveTo(hits[0][0], hits[0][1]);
          path.lineTo(hits[1][0], hits[1][1]);
        }
      }
    }
  return path;
}
function paths() {
  const roofs = new Path2D();
  for (const site of SITES) {
    const c = Math.cos(site.yaw),
      s = Math.sin(site.yaw);
    for (const [i, p] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ].entries()) {
      const lx = (p[0] * site.w) / 2,
        lz = (p[1] * site.d) / 2,
        x = site.x + lx * c + lz * s,
        z = site.z - lx * s + lz * c;
      if (i) roofs.lineTo(x, z);
      else roofs.moveTo(x, z);
    }
    roofs.closePath();
  }
  return {
    land: coast(0.987),
    shallows: coast(1.09),
    surf: coast(1.04),
    contour: contours(),
    roofs,
    roads: ROADS.map((r) => ({ width: r.width, path: pathThrough(r.points), isCircuit: r.id === 'circuit' })),
    exits: new Map(
      billboards.map((board) => [
        board,
        board.exits.map((route) => ({
          path: pathThrough(exitRoad(board, route)),
          color: locationFor(route.district).color,
        })),
      ]),
    ),
  };
}
let atlasPaths: ReturnType<typeof paths> | undefined;
const labelOffsets: Record<string, [number, number, CanvasTextAlign]> = {
  plaza: [0, 15, 'center'],
  software: [1, 16, 'center'],
  ai: [-1, -11, 'center'],
  network: [0, -10, 'center'],
  career: [10, -7, 'left'],
  education: [2, -10, 'center'],
  race: [-7, 15, 'right'],
  harbour: [8, 14, 'left'],
};
export type BillboardMarker = { x: number; y: number; board: Billboard };

/** North is negative world Z. The rover uses yaw zero facing negative Z. */
export function drawAtlas(
  canvas: HTMLCanvasElement,
  x: number,
  z: number,
  yaw: number,
  discovered: readonly string[],
  zoom = 1,
  selected?: Billboard,
): BillboardMarker[] {
  const ctx = canvas.getContext('2d');
  if (!ctx) return [];
  const rect = canvas.getBoundingClientRect(),
    w = Math.max(1, Math.round(rect.width || canvas.width || 300)),
    h = Math.max(1, Math.round(rect.height || canvas.height || 150));
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  if (canvas.width !== Math.round(w * dpr)) canvas.width = Math.round(w * dpr);
  if (canvas.height !== Math.round(h * dpr)) canvas.height = Math.round(h * dpr);
  const mini = canvas.id === 'minimap';
  const magnification = Math.max(0.65, Math.min(4, zoom)) * (mini && zoom === 1 ? 1.88 : 1);
  const scale = Math.min(w / (mini ? 244 : 275), h / (mini ? 185 : 224)) * magnification;
  const focus = magnification > 1.03 ? Math.min(1, (magnification - 1) / 0.68) : 0;
  // The minimap follows the rover. Zooming into the full map keeps the selected junction in view.
  const tx = w / 2 - (selected?.junction.x ?? x) * focus * scale,
    ty = h / 2 - (selected?.junction.z ?? z) * focus * scale;
  const dx = (worldX: number) => tx + worldX * scale,
    dy = (worldZ: number) => ty + worldZ * scale;
  const map = (atlasPaths ??= paths());
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = deep;
  ctx.fillRect(0, 0, w, h);
  ctx.setTransform(scale * dpr, 0, 0, scale * dpr, tx * dpr, ty * dpr);
  ctx.strokeStyle = '#416973';
  ctx.lineWidth = 0.35;
  ctx.beginPath();
  const left = -tx / scale,
    right = (w - tx) / scale,
    top = -ty / scale,
    bottom = (h - ty) / scale;
  for (let xx = Math.floor(left / 20) * 20; xx <= right; xx += 20) {
    ctx.moveTo(xx, top);
    ctx.lineTo(xx, bottom);
  }
  for (let zz = Math.floor(top / 20) * 20; zz <= bottom; zz += 20) {
    ctx.moveTo(left, zz);
    ctx.lineTo(right, zz);
  }
  ctx.stroke();
  ctx.fillStyle = sea;
  ctx.fill(map.shallows);
  ctx.lineWidth = 0.55;
  ctx.strokeStyle = '#719094';
  ctx.stroke(map.shallows);
  ctx.stroke(map.surf);
  ctx.fillStyle = meadow;
  ctx.fill(map.land);
  ctx.strokeStyle = '#e4d4aa';
  ctx.lineWidth = 2.25;
  ctx.stroke(map.land);
  ctx.strokeStyle = '#91a784';
  ctx.lineWidth = 0.55;
  ctx.stroke(map.contour);
  ctx.beginPath();
  ctx.ellipse(LAKE.x, LAKE.z, LAKE.rx, LAKE.rz, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#78a39e';
  ctx.fill();
  ctx.strokeStyle = '#7da29a';
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.moveTo(30, 61);
  ctx.bezierCurveTo(29, 69, 35, 74, 30, 89);
  ctx.stroke();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const road of map.roads) {
    ctx.strokeStyle = '#839486';
    ctx.lineWidth = road.width + 0.7;
    ctx.stroke(road.path);
  }
  for (const road of map.roads) {
    ctx.strokeStyle = road.isCircuit ? '#c8a180' : '#eee8cf';
    ctx.lineWidth = road.width - 0.4;
    ctx.stroke(road.path);
  }
  if (!mini) {
    for (const road of map.roads) {
      ctx.lineWidth = 0.32;
      ctx.strokeStyle = road.isCircuit ? '#8e6b59' : '#beb89e';
      ctx.stroke(road.path);
    }
  }
  ctx.fillStyle = '#839486';
  ctx.fill(map.roofs);
  ctx.strokeStyle = '#5c746e';
  ctx.lineWidth = 0.58;
  ctx.stroke(map.roofs);
  if (!mini && selected) {
    for (const leg of map.exits.get(selected) ?? []) {
      ctx.strokeStyle = ink;
      ctx.lineWidth = 3.6 / scale;
      ctx.stroke(leg.path);
      ctx.strokeStyle = leg.color;
      ctx.lineWidth = 2 / scale;
      ctx.stroke(leg.path);
    }
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const markers: BillboardMarker[] = [];
  for (const board of billboards) {
    const x = dx(board.position.x),
      y = dy(board.position.z);
    if (x < 0 || y < 0 || x > w || y > h) continue;
    if (!mini) markers.push({ x, y, board });
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(mini ? 0.64 : 1, mini ? 0.64 : 1);
    if (board === selected) {
      ctx.beginPath();
      ctx.arc(0, 0, 9, 0, 2 * Math.PI);
      ctx.fillStyle = '#fff7dd';
      ctx.fill();
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = ink;
      ctx.stroke();
    }
    ctx.fillStyle = ink;
    ctx.fillRect(-1, 1, 2, 5.5);
    ctx.fillRect(-5.5, -5, 11, 7.5);
    ctx.fillStyle = '#f4c66d';
    ctx.fillRect(-4, -3.5, 8, 4.5);
    ctx.restore();
  }
  const r = mini ? 3.0 : 4.7;
  for (const l of LOCATIONS) {
    const px = dx(l.spawn.x),
      pz = dy(l.spawn.z),
      known = discovered.includes(l.id);
    if (px < -r || pz < -r || px > w + r || pz > h + r) continue;
    ctx.beginPath();
    ctx.arc(px, pz, r + 1, 0, Math.PI * 2);
    ctx.fillStyle = ink;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(px, pz, r - 0.65, 0, Math.PI * 2);
    ctx.fillStyle = known ? l.color : paper;
    ctx.fill();
    if (!mini && w >= 250) {
      const [ox, oz, align] = labelOffsets[l.id],
        font = w < 490 ? 10 : 12;
      ctx.font = '600 ' + font + 'px system-ui, sans-serif';
      ctx.textAlign = align;
      ctx.textBaseline = 'middle';
      const text = l.short;
      const width = ctx.measureText(text).width,
        offset = align === 'right' ? width : align === 'center' ? width / 2 : 0;
      const lx = Math.max(4 + offset, Math.min(w - 4 - width + offset, px + ox)),
        lz = Math.max(7, Math.min(h - 7, pz + oz));
      ctx.strokeStyle = paper;
      ctx.lineWidth = 3.4;
      ctx.strokeText(text, lx, lz);
      ctx.fillStyle = ink;
      ctx.fillText(text, lx, lz);
    }
  }
  const px = dx(x),
    pz = dy(z);
  ctx.save();
  ctx.translate(px, pz);
  ctx.rotate(-yaw);
  const s = mini ? 0.8 : 1;
  ctx.scale(s, s);
  ctx.beginPath();
  ctx.moveTo(0, -8);
  ctx.lineTo(5.7, 6);
  ctx.lineTo(0, 3.3);
  ctx.lineTo(-5.7, 6);
  ctx.closePath();
  ctx.fillStyle = '#e57f4f';
  ctx.strokeStyle = '#233f44';
  ctx.lineWidth = 2.5;
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  if (!mini) {
    const unit = scale * 20,
      pad = 12;
    ctx.lineCap = 'butt';
    ctx.strokeStyle = paper;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(pad, h - pad - 4);
    ctx.lineTo(pad, h - pad);
    ctx.lineTo(pad + unit, h - pad);
    ctx.lineTo(pad + unit, h - pad - 4);
    ctx.stroke();
    ctx.font = '600 10px system-ui, sans-serif';
    ctx.fillStyle = paper;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'bottom';
    ctx.fillText('20 m', pad, h - pad - 4);
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';
    ctx.fillText('N', w - pad, 9);
    ctx.beginPath();
    ctx.moveTo(w - pad - 3, 22);
    ctx.lineTo(w - pad - 3, 34);
    ctx.stroke();
  }
  return markers;
}
