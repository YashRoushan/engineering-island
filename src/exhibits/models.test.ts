import { describe, expect, it } from 'vitest';
import { chart, findRoute, initialReefs, type SearchMethod } from './routing';
import { nextGeneration, seedCulture } from './life';
import { devices, networkStates } from './network-model';
import { guideAnswer } from './guide-model';

describe('Harbour Pathfinder', () => {
  it.each(['astar', 'breadth'] as SearchMethod[])('finds contiguous shortest routes with %s', (method) => {
    const reefs = new Set([1, 6, 11]);
    const route = findRoute(5, 5, 0, 4, reefs, method);
    expect(route.path).toHaveLength(11);
    expect(route.path[0]).toBe(0);
    expect(route.path.at(-1)).toBe(4);
    expect(new Set(route.visited).size).toBe(route.visited.length);
    for (const [i, n] of route.path.entries()) {
      expect(reefs.has(n)).toBe(false);
      if (!i) continue;
      const previous = route.path[i - 1];
      expect(
        Math.abs((n % 5) - (previous % 5)) + Math.abs(Math.floor(n / 5) - Math.floor(previous / 5)),
      ).toBe(1);
    }
  });
  it('gives both methods the same route distance on the initial chart', () => {
    const A = (method: SearchMethod) =>
      findRoute(chart.columns, chart.rows, chart.start, chart.goal, initialReefs(), method);
    const a = A('astar'),
      b = A('breadth');
    expect(a.path.length).toBeGreaterThan(1);
    expect(a.path).toHaveLength(b.path.length);
    expect(a.visited.length).toBeLessThan(b.visited.length);
  });
  it('stops at an isolated start without wrapping between map rows', () => {
    expect(findRoute(3, 2, 2, 3, new Set([1, 5]), 'astar')).toEqual({ visited: [2], path: [] });
  });
});
describe('Tidepool Automaton', () => {
  it('moves a glider diagonally in four ticks', () => {
    const initial = seedCulture('glider', 15, 10);
    let live = initial;
    for (let tick = 0; tick < 4; tick++) live = nextGeneration(live, 15, 10);
    expect(live).toEqual(new Set([...initial].map((n) => n + 16)));
    expect(initial.size).toBe(5);
  });
  it('repeats the beacon every two generations', () => {
    const initial = seedCulture('beacon', 15, 10);
    const next = nextGeneration(initial, 15, 10);
    expect(next.size).toBe(6);
    expect(nextGeneration(next, 15, 10)).toEqual(initial);
  });
  it('wraps boundaries and handles extinction', () => {
    expect(nextGeneration(new Set([4, 0, 1]), 5, 5)).toEqual(new Set([20, 0, 5]));
    expect(nextGeneration(new Set([2]), 5, 5)).toEqual(new Set());
  });
});
describe('Harbour Telemetry', () => {
  it('separates local failure and lost upstream connectivity', () => {
    expect(networkStates('radio')).toEqual({
      uplink: 'up',
      core: 'up',
      kiosk: 'up',
      radio: 'down',
      gauge: 'isolated',
      buoy: 'isolated',
    });
  });
  it('restores every endpoint after an uplink outage', () => {
    const endpoints = devices.filter((d) => d.endpoint);
    expect(endpoints).toHaveLength(3);
    expect(endpoints.every((d) => networkStates('uplink')[d.id] === 'isolated')).toBe(true);
    expect(endpoints.every((d) => networkStates(null)[d.id] === 'up')).toBe(true);
  });
});
describe('Island Field Guide', () => {
  it('answers employer questions before matching generic AI and network topics', () => {
    expect(guideAnswer('What is the network role at IMP Solutions?').text).toContain('Tier 1 IT Analyst');
    const outlier = guideAnswer('Tell me about the Outlier AI work.');
    expect(outlier.matched).toBe(true);
    expect(outlier.text).toContain('Java');
    expect(outlier.text).toContain('Freelance');
    expect(outlier.text).toContain('Career Avenue');
  });

  it('matches island topics and handles unknown requests', () => {
    expect(guideAnswer('How does the network exercise work?').text).toContain('disconnected');
    expect(guideAnswer('Where are the PROJECTS?').text).toContain('Software Engineering District');
    expect(guideAnswer('Qzx!').matched).toBe(false);
  });
});
