import { locationFor, ROADS, type DistrictId, type Point } from './world';

export type SignExit = { district: DistrictId; via: Point };
export type Billboard = {
  name: string;
  position: Point;
  junction: Point;
  /** Compass heading of traffic reading the front face. */
  heading: number;
  exits: SignExit[];
};

const point = (x: number, z: number): Point => ({ x, z });
const exit = (district: DistrictId, x: number, z: number): SignExit => ({ district, via: point(x, z) });
export const billboardWidth = 7.4;
// Every via point is the next road knot out of the junction, including on curved coastal roads.
export const billboards: Billboard[] = [
  {
    name: 'Welcome Junction',
    position: point(18, 20.6),
    junction: point(0, 13),
    heading: 101,
    exits: [exit('education', 7, -6), exit('harbour', 20, 12), exit('software', -12, 14)],
  },
  {
    name: 'Campus Crossroads',
    position: point(-24, 22.9),
    junction: point(-12, 14),
    heading: 92,
    exits: [exit('ai', -21, 3), exit('plaza', 0, 13), exit('software', -15, 31)],
  },
  {
    name: 'Foundry Junction',
    position: point(-45, 2),
    junction: point(-48, -8),
    heading: 264,
    exits: [exit('race', -55, -14), exit('software', -54, 2), exit('ai', -30, -8)],
  },
  {
    name: 'Lab Junction',
    position: point(-24, -24.8),
    junction: point(-30, -8),
    heading: 322,
    exits: [exit('network', -33, -26), exit('race', -48, -8), exit('plaza', -21, 3)],
  },
  {
    name: 'Ridge Fork',
    position: point(19, 0.4),
    junction: point(7, -6),
    heading: 18,
    exits: [exit('education', 12, -24), exit('career', 27, -11), exit('plaza', 0, 13)],
  },
  {
    name: 'Harbour Approach',
    position: point(70, 37.5),
    junction: point(66, 27),
    heading: 128,
    exits: [exit('career', 59, 3), exit('plaza', 59, 18), exit('software', 40, 43)],
  },
  {
    name: 'North Coast Road',
    position: point(2, -40),
    junction: point(11, -48),
    heading: 350,
    exits: [exit('network', -12, -45), exit('career', 32, -38), exit('plaza', 12, -24)],
  },
];

export const compassPoints = [
  'North',
  'Northeast',
  'East',
  'Southeast',
  'South',
  'Southwest',
  'West',
  'Northwest',
] as const;

/** Clockwise eighth-turns. Zero points up on a map or straight ahead for the driver. */
export function exitDirection(sign: Billboard, route: SignExit, heading = 0) {
  const bearing = (Math.atan2(route.via.x - sign.junction.x, sign.junction.z - route.via.z) * 180) / Math.PI;
  return ((Math.round((bearing - heading) / 45) % 8) + 8) % 8;
}

/** Sample the actual lane between these two junctions, in the direction of travel. */
export function exitRoad(sign: Billboard, route: SignExit): Point[] {
  for (const road of ROADS) {
    const start = road.points.findIndex((p) => p.x === sign.junction.x && p.z === sign.junction.z);
    const end = road.points.findIndex((p) => p.x === route.via.x && p.z === route.via.z);
    if (start < 0 || end < 0) continue;
    return start < end ? road.points.slice(start, end + 1) : road.points.slice(end, start + 1).reverse();
  }
  return [];
}

export function signLabel(id: DistrictId) {
  if (id === 'ai') return 'AI Lab';
  if (id === 'network') return 'Network Centre';
  return locationFor(id).name;
}

/** A longer clearance along the face normal protects the driver's view from either approach. */
export function nearBillboard(x: number, z: number, margin: number, approach = margin) {
  return billboards.some(({ position, heading }) => {
    const a = (heading * Math.PI) / 180,
      dx = x - position.x,
      dz = z - position.z;
    const across = dx * Math.cos(a) + dz * Math.sin(a);
    const depth = -dx * Math.sin(a) + dz * Math.cos(a);
    return Math.abs(across) < billboardWidth / 2 + margin && Math.abs(depth) < 0.25 + approach;
  });
}
