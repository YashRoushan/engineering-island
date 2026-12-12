import {
  AdditiveBlending,
  BufferGeometry,
  ConeGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  Scene,
} from 'three';
import { SITES, heightAt } from '../../data/world';
import type { Solid } from '../../data/world';
import { Materials, Model, releaseBuildingPrimitives } from './geometry';
import type { Block, Hinge, Motion } from './geometry';
import { aiLab, career, education, network, plaza } from './civic';
import { chatbot, chess, exchange, market, planning } from './projects';
import { circuit, harbour, quay } from './waterfront';
import type { SkyUniforms } from '../../game/Sky';
import { glazing } from '../glazing';
import { buildBillboards } from './billboards';
const builders: Record<string, (m: Model, b: Block, h: Hinge) => void> = {
  plaza,
  stock: exchange,
  tasks: planning,
  chess,
  quickcash: market,
  chatbot,
  ai: aiLab,
  network,
  career,
  education,
  race: circuit,
  harbour,
};
export function createArchitecture(scene: Scene, sky: SkyUniforms) {
  const root = new Group();
  root.name = 'Architecture';
  const materials = new Materials(),
    solids: Solid[] = [];
  glazing(materials.windows, sky);
  const motions: { object: Group; kind: Motion; x: number; y: number; phase: number }[] = [],
    beams: Mesh[] = [];
  const beamMat = new MeshBasicMaterial({
    color: '#ffe0a1',
    transparent: true,
    opacity: 0.06,
    blending: AdditiveBlending,
    depthWrite: false,
    side: DoubleSide,
  });
  function makeHinge(parent: Group): Hinge {
    return (p, kind, draw) => {
      const object = new Group();
      object.position.set(...p);
      const m = new Model(materials);
      draw(m);
      m.flush(object);
      if (kind === 'beacon') {
        const g = new ConeGeometry(1.75, 13, 12, 1, true);
        g.rotateX(-Math.PI / 2);
        g.translate(0, 0, 6.5);
        const beam = new Mesh(g, beamMat);
        beam.visible = false;
        object.add(beam);
        beams.push(beam);
      }
      parent.add(object);
      motions.push({ object, kind, x: p[0], y: p[1], phase: motions.length * 0.69 });
    };
  }
  for (const site of SITES) {
    const draw = builders[site.id];
    if (!draw) continue;
    const g = new Group(),
      ground = heightAt(site.x, site.z) + 0.035,
      sx = site.w / 12,
      sz = site.d / 9,
      sy = Math.max(0.76, Math.min(1.17, Math.sqrt(sx * sz)));
    g.name = site.id;
    g.position.set(site.x, ground, site.z);
    g.rotation.y = site.yaw;
    g.scale.set(sx, sy, sz);
    root.add(g);
    const c = Math.cos(site.yaw),
      s = Math.sin(site.yaw);
    const block: Block = (x, y, z, w, h, d, yaw = 0) =>
      solids.push({
        x: site.x + c * x * sx + s * z * sz,
        y: ground + y * sy,
        z: site.z - s * x * sx + c * z * sz,
        hx: (w * sx) / 2,
        hy: (h * sy) / 2,
        hz: (d * sz) / 2,
        yaw: site.yaw + yaw,
      });
    const m = new Model(materials);
    draw(m, block, makeHinge(g));
    m.flush(g);
  }
  const dock = new Group();
  dock.name = 'Fishing quay';
  root.add(dock);
  const pier = new Model(materials);
  quay(pier, makeHinge(dock), (x, y, z, w, h, d) =>
    solids.push({ x, y, z, hx: w / 2, hy: h / 2, hz: d / 2 }),
  );
  pier.flush(dock);
  root.add(buildBillboards(materials, solids));
  releaseBuildingPrimitives();
  scene.add(root);
  return {
    solids,
    update(t: number, _dt: number, night: number) {
      for (const { object, kind, x, y, phase } of motions) {
        if (kind === 'beacon') object.rotation.y = t * 0.69;
        if (kind === 'dish') object.rotation.y = Math.sin(t * 0.22) * 1.7;
        if (kind === 'network') object.rotation.y = t * 0.6;
        if (kind === 'scanner') object.position.y = y + Math.sin(t * 2.1) * 0.06;
        if (kind === 'chart') object.visible = Math.sin(t * 2.4) > -0.7;
        if (kind === 'board') object.position.x = x + Math.sin(t * 0.75 + phase) * 0.63;
        if (kind === 'float') {
          object.position.y = y + Math.sin(t * 1.22 + phase) * 0.085;
          object.rotation.x = Math.sin(t * 0.82 + phase) * 0.038;
          object.rotation.z = Math.sin(t * 1.08 + phase) * 0.025;
        }
      }
      beamMat.opacity = 0.016 + night * 0.072;
      for (const beam of beams) beam.visible = night > 0.12;
      materials.windows.emissiveIntensity = Math.max(0, night) * 0.8;
      materials.lamps.color.setScalar(0.75 + Math.max(0, night) * 0.5);
    },
    dispose() {
      scene.remove(root);
      const ges = new Set<BufferGeometry>();
      root.traverse((o) => {
        if (o instanceof Mesh) ges.add(o.geometry);
      });
      for (const g of ges) g.dispose();
      materials.dispose();
      beamMat.dispose();
      root.clear();
    },
  };
}
