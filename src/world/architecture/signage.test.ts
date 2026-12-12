import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { Mesh, Scene } from 'three';
import { experience } from '../../data/portfolio';
import { SITES } from '../../data/world';
import { skyUniforms } from '../../game/Sky';
import { Materials } from './geometry';
import { createArchitecture } from './index';

describe('island signage', () => {
  const scene = new Scene();
  const titles: string[] = [];
  const employers = new Set(experience.map((job) => job.organisation));
  let buildings: ReturnType<typeof createArchitecture>;

  beforeAll(() => {
    // Build the real geometry and collision shapes, skipping only canvas lettering in Node.
    vi.stubGlobal('document', { createElement: () => ({ getContext: () => ({}) }) });
    vi.spyOn(Materials.prototype, 'tile').mockImplementation((title) => {
      titles.push(title);
      return { l: 0, r: 1, t: 1, b: 0 };
    });
    const sky = skyUniforms();
    buildings = createArchitecture(scene, sky);
    sky.uNoise.value.dispose();
  });

  afterAll(() => {
    buildings?.dispose();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('keeps one nameplate per building and extra plaques only on Career Avenue', () => {
    for (const site of SITES) {
      let signs = 0;
      scene.getObjectByName(site.id)!.traverse((part) => {
        if (part instanceof Mesh && part.material.map?.isCanvasTexture) {
          signs += part.geometry.getAttribute('uv').count / 6;
        }
      });
      expect(signs, site.id).toBe(1 + (site.id === 'career' ? employers.size : 0));
    }
    expect(titles).toHaveLength(SITES.length + employers.size);
  });

  it('shows every employer once, including employers with more than one role', () => {
    for (const employer of employers) {
      expect(
        titles.filter((label) => employer.startsWith(label)),
        employer,
      ).toHaveLength(1);
    }
  });

  it('leaves no junction panels or invisible posts at the former billboard sites', () => {
    expect(scene.getObjectByName('Roadside billboards')).toBeUndefined();
    const formerSites = [
      [18, 20.6],
      [-24, 22.9],
      [-45, 2],
      [-24, -24.8],
      [19, 0.4],
      [70, 37.5],
      [2, -40],
    ];
    for (const [x, z] of formerSites) {
      // The two posts were 2.37 m either side of each panel centre.
      expect(
        buildings.solids.some((s) => Math.hypot(s.x - x, s.z - z) < 2.5),
        [x, z].join(','),
      ).toBe(false);
    }
  });
});
