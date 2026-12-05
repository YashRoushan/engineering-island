import { describe, expect, it } from 'vitest';
import { billboardWidth, billboards, exitDirection, exitRoad } from './billboards';
import { LOCATIONS } from './world';
import { nearOtherRoad, onSite } from '../world/landscape/roads';

describe('roadside directions', () => {
  it('uses connected road segments for the signed exits and covers every district', () => {
    const destinations = new Set<string>();
    for (const board of billboards) {
      for (const route of board.exits) {
        const road = exitRoad(board, route);
        expect(road.length, board.name).toBeGreaterThan(2);
        expect(road[0]).toEqual(board.junction);
        expect(road.at(-1)).toEqual(route.via);
        destinations.add(route.district);
      }
    }
    expect(destinations).toEqual(new Set(LOCATIONS.map((place) => place.id)));
  });

  it('gives each face the corresponding turns for the same destinations', () => {
    const welcome = billboards.find((board) => board.name === 'Welcome Junction')!;
    expect(welcome.exits.map((route) => exitDirection(welcome, route, welcome.heading))).toEqual([6, 0, 4]);
    for (const board of billboards) {
      for (const route of board.exits) {
        const front = exitDirection(board, route, board.heading);
        expect(exitDirection(board, route, board.heading + 180)).toBe((front + 4) % 8);
      }
    }
  });

  it('keeps the full width of each billboard off driveable lanes and building plots', () => {
    for (const board of billboards) {
      const bearing = (board.heading * Math.PI) / 180;
      for (let i = -4; i <= 4; i++) {
        const offset = ((billboardWidth / 2) * i) / 4;
        const x = board.position.x + Math.cos(bearing) * offset;
        const z = board.position.z + Math.sin(bearing) * offset;
        expect(nearOtherRoad(x, z, '', 0.55), board.name).toBe(false);
        expect(onSite(x, z, 0.55), board.name).toBe(false);
      }
    }
  });
});
