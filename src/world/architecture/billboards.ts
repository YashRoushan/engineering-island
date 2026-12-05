import { Group } from 'three';
import { billboards, billboardWidth, exitDirection, signLabel } from '../../data/billboards';
import { heightAt, type Solid } from '../../data/world';
import { Materials, Model } from './geometry';

/** The front and reverse receive their own lettering and arrows, baked into the existing sign atlas. */
export function buildBillboards(materials: Materials, solids: Solid[]) {
  const group = new Group();
  group.name = 'Roadside billboards';
  const model = new Model(materials);
  for (const board of billboards) {
    const { x, z } = board.position;
    const y = heightAt(x, z),
      yaw = (-board.heading * Math.PI) / 180;
    model.within([x, y, z], yaw, () => {
      for (const side of [-1, 1]) {
        const offset = side * billboardWidth * 0.32;
        model.box(offset, 1.32, 0, 0.24, 3.15, 0.27, '#53655b');
        model.box(offset, 0.14, 0, 0.56, 0.52, 0.53, '#abae99');
        solids.push({
          x: x + Math.cos(yaw) * offset,
          z: z - Math.sin(yaw) * offset,
          y: y + 0.95,
          hx: 0.2,
          hy: 1.15,
          hz: 0.2,
          yaw,
        });
      }
      model.box(0, 3.57, 0, billboardWidth, 3.56, 0.25, '#203c36');
      model.box(0, 5.36, 0, billboardWidth + 0.14, 0.13, 0.36, '#c9a769');
      solids.push({ x, z, y: y + 3.57, hx: billboardWidth / 2, hy: 1.78, hz: 0.13, yaw });
      for (const side of [0, 1]) {
        model.within([0, 0, 0], side * Math.PI, () => {
          model.sign(board.name, 0, 4.97, 0.14, billboardWidth - 0.22, 0.59, 'cream');
          board.exits.forEach((route, i) => {
            const direction = exitDirection(board, route, board.heading + side * 180);
            model.sign(
              signLabel(route.district),
              0,
              4.18 - i * 0.94,
              0.145,
              billboardWidth - 0.22,
              0.89,
              'road',
              '',
              direction,
            );
          });
        });
      }
    });
  }
  model.flush(group);
  return group;
}
