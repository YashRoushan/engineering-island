import * as T from 'three';
import { ROADS, heightAt, shoreRatio } from '../../data/world';
import { nearOtherRoad, onSite } from './roads';
import { seeded, pick } from './art';
import type { SkyUniforms } from '../../game/Sky';

/** One mesh for the roadside grasses and small stands of coastal wildflowers. */
export function meadow(root: T.Group, sky: SkyUniforms) {
  const rng = seeded(7067);
  const patches: { x: number; z: number; first: number; end: number }[] = [];
  const positions: number[] = [],
    colours: number[] = [],
    movement: number[] = [];
  const greens = [0x92ad52, 0xb8bd61, 0x628b3e, 0xd7ba70, 0x819a4b].map((c) => new T.Color(c));
  const petals = [0xffdf82, 0xfff1cf, 0xa892e5, 0xb88bbe].map((c) => new T.Color(c));
  const rootColour = new T.Color(0x334923);
  const vertex = (x: number, y: number, z: number, colour: T.Color, sway: number) => {
    positions.push(x, y, z);
    colours.push(colour.r, colour.g, colour.b);
    movement.push(sway);
  };
  for (const road of ROADS) {
    for (let i = 1; i < road.points.length; i++) {
      const a = road.points[i - 1],
        b = road.points[i];
      const angle = Math.atan2(b.z - a.z, b.x - a.x);
      for (const side of [-1, 1]) {
        if (rng() < 0.23) continue;
        const offset = side * (road.width / 2 + 2.08 + rng() * 2.35);
        const x = a.x + Math.sin(angle) * offset,
          z = a.z - Math.cos(angle) * offset;
        if (onSite(x, z, 1.5) || nearOtherRoad(x, z, road.id, 2.05) || shoreRatio(x, z) > 0.9) continue;
        const colour = pick(greens, rng),
          bloom = pick(petals, rng),
          flowers = rng() < 0.21;
        const radius = Math.min(1.65, Math.abs(offset) - road.width / 2 - 1.26);
        const first = movement.length;
        const clusters = 5 + Math.floor(rng() * 11);
        for (let j = 0; j < clusters; j++) {
          const theta = rng() * Math.PI * 2,
            r = radius * Math.sqrt(rng());
          const px = x + Math.cos(theta) * r,
            pz = z + Math.sin(theta) * r;
          const y = heightAt(px, pz) - 0.03;
          const height = 0.17 + rng() * 0.31;
          for (let k = 0; k < 4; k++) {
            const dir = theta + k * 1.61;
            const dx = Math.sin(dir),
              dz = Math.cos(dir);
            const h = height * (0.58 + 0.42 * rng());
            vertex(px + dx * 0.085 + dz * 0.046, y, pz + dz * 0.085 - dx * 0.046, rootColour, 0);
            vertex(px + dx * 0.085 - dz * 0.046, y, pz + dz * 0.085 + dx * 0.046, rootColour, 0);
            vertex(px + dx * h * 0.58, y + h, pz + dz * h * 0.58, colour, h);
          }
          if (flowers && j % 2 === 0) {
            const h = height * 1.29;
            for (const axis of [0, Math.PI / 2]) {
              const dx = Math.cos(axis) * 0.058,
                dz = Math.sin(axis) * 0.058;
              vertex(px - dx, y + h * 0.58, pz - dz, bloom, h * 0.58);
              vertex(px + dx, y + h * 0.58, pz + dz, bloom, h * 0.58);
              vertex(px, y + h, pz, bloom, h);
            }
          }
        }
        patches.push({ x, z, first, end: movement.length });
      }
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new T.Float32BufferAttribute(colours, 3));
  geometry.setAttribute('sway', new T.Float32BufferAttribute(movement, 1));
  const material = new T.ShaderMaterial({
    side: T.DoubleSide,
    vertexColors: true,
    uniforms: { ...T.UniformsUtils.clone(T.UniformsLib.fog), ...sky },
    fog: true,
    vertexShader: `
      #include <fog_pars_vertex>
      attribute float sway;
      uniform float uTime,uRain,uNight,uClouds,uDusk;
      varying vec3 tint;
      void main(){
        vec3 p=position;
        float wind = sin(p.x*.84+p.z*.73-uTime*2.) + .45*sin(2.3*p.z+uTime*3.);
        p.x += sway*(.12+.095*uRain)*wind;
        p.y -= sway * smoothstep(32.,52.,distance(cameraPosition.xz,p.xz));
        tint = color * (1.-.83*uNight)*(1.-.31*uClouds-.32*uDusk);
        vec4 mvPosition = modelViewMatrix * vec4(p,1.);
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      varying vec3 tint;
      #include <fog_pars_fragment>
      void main(){
        gl_FragColor=vec4(tint,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
  const mesh = new T.Mesh(geometry, material);
  mesh.name = 'Verge grasses and wildflowers';
  mesh.layers.set(1);
  root.add(mesh);

  // Keep one draw call. Refresh the visible indices only after moving several metres.
  const indices = new T.BufferAttribute(new Uint32Array(movement.length), 1).setUsage(T.DynamicDrawUsage);
  geometry.setIndex(indices);
  geometry.setDrawRange(0, 0);
  let lastX = Infinity,
    lastZ = Infinity;
  return (camera: T.Vector3) => {
    if ((camera.x - lastX) ** 2 + (camera.z - lastZ) ** 2 < 36) return;
    lastX = camera.x;
    lastZ = camera.z;
    let count = 0;
    for (const patch of patches) {
      if ((patch.x - lastX) ** 2 + (patch.z - lastZ) ** 2 > 61 ** 2) continue;
      for (let i = patch.first; i < patch.end; i++) indices.array[count++] = i;
    }
    indices.clearUpdateRanges();
    if (count) indices.addUpdateRange(0, count);
    indices.needsUpdate = true;
    geometry.setDrawRange(0, count);
  };
}
