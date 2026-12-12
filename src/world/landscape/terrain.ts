import * as THREE from 'three';
import { heightAt, shoreRadius, LAKE, WATERFALL } from '../../data/world';
import type { SkyUniforms } from '../../game/Sky';
import { ArtBatch, Surface, clamp, pick, type V3 } from './art';
export const SEA_LEVEL = -1.35;
const TAU = 2 * Math.PI;
const greens = ['#66834f', '#708f54', '#779657', '#7c9a59', '#859f5c', '#8ba25b', '#92a461', '#98a969'];
const turf = ['#a3a375', '#a3a17a', '#9ea279', '#b3ad80'];
const sand = ['#d0b886', '#d7c394', '#cbb385', '#dbc89c', '#c5af83'];
const granite = ['#7c857a', '#8f9482', '#808a82', '#9a9a85', '#959581'];
const rock = ['#66716e', '#7d8276', '#687673', '#828578', '#738076'];
const beach = (a: number) => Math.cos(a - 0.37) + 0.91 * Math.sin(2 * a + 0.4) > 0.18;
export const coastPoint = (a: number, r: number): [number, number] => [
  115 * r * shoreRadius(a) * Math.cos(a),
  89 * r * shoreRadius(a) * Math.sin(a),
];
export function buildLand(scene: THREE.Group, rng: () => number) {
  const surf = new Surface(),
    sectors = 144;
  let before: V3[] = Array.from({ length: sectors }, () => [0, heightAt(0, 0), 0]);
  for (let j = 1; j <= 47; j++) {
    const r = j <= 35 ? (0.9 * j) / 35 : 0.9 + (j - 35) * 0.014,
      points: V3[] = [];
    for (let i = 0; i < sectors; i++) {
      const [x, z] = coastPoint((i / sectors) * TAU, r);
      points.push([x, heightAt(x, z), z]);
    }
    for (let i = 0; i < sectors; i++) {
      const next = (i + 1) % sectors,
        [x, , z] = points[i]!,
        a = (i / sectors) * TAU;
      let c: string, c2: string;
      if (r < 0.905) {
        const hue =
          0.48 +
          0.16 * Math.sin(x * 0.053 - z * 0.033) +
          0.13 * Math.cos(z * 0.081 + x * 0.044) +
          0.1 * Math.sin(z * 0.13);
        const idx = clamp(Math.floor((hue + (rng() - 0.5) * 0.1) * greens.length), 0, greens.length - 1);
        c = greens[idx]!;
        c2 = greens[clamp(idx + (rng() < 0.16 ? 1 : 0), 0, greens.length - 1)]!;
      } else {
        const palette = r < 0.926 ? turf : beach(a) ? sand : r < 0.965 ? granite : rock;
        c = pick(palette, rng);
        c2 = pick(palette, rng);
      }
      if (j > 1) surf.face(before[i]!, before[next]!, points[next]!, c);
      surf.face(before[i]!, points[next]!, points[i]!, c2);
    }
    before = points;
  }
  return surf.mesh(scene, 'Island grassland, granite cliffs and shingle');
}

export function ocean(scene: THREE.Group, sky: SkyUniforms) {
  const u = THREE.UniformsUtils.merge([
    THREE.UniformsLib.fog,
    {
      deep: { value: new THREE.Color('#164e63') },
      mid: { value: new THREE.Color('#237784') },
      shelf: { value: new THREE.Color('#75aca4') },
      foam: { value: new THREE.Color('#cfdfc4') },
      dark: { value: new THREE.Color('#213b53') },
    },
  ]);
  Object.assign(u, sky);
  const m = new THREE.ShaderMaterial({
    fog: true,
    uniforms: u,
    vertexShader: `
 varying vec2 coastXZ;
 #include <fog_pars_vertex>
 void main(){vec4 world=modelMatrix*vec4(position,1.);coastXZ=world.xz;vec4 mvPosition=viewMatrix*world;
 gl_Position=projectionMatrix*mvPosition;
 #include <fog_vertex>
 }`,
    fragmentShader: `
 uniform float uTime,uNight,uClouds,uRain,uDusk,uMist;
 uniform sampler2D uNoise;
 uniform vec3 uSun,uHorizon,uZenith;
 uniform vec3 deep,mid,shelf,foam,dark;
 varying vec2 coastXZ;
 #include <fog_pars_fragment>
 void main(){
 vec2 p=coastXZ,uv=p/vec2(115.,89.);float a=atan(uv.y,uv.x);
 float r=length(uv)/(1.+.046*sin(3.*a+.8)+.033*sin(5.*a-.6)+.021*cos(9.*a));
 float broad=sin(p.x*.048+p.y*.031+uTime*.12)*.5+.5;
 vec3 water=mix(mid,deep,smoothstep(.99,1.58,r)*(.76+.24*broad));
 water=mix(shelf,water,smoothstep(.965,1.12,r));
 float breaker=sin((r-.97)*174.-uTime*.72+sin(a*19.)*1.15);
 float fragments=.43+.32*sin(a*23.+uTime*.12)+.28*sin(a*51.-r*16.);
 float surf=smoothstep(.84,.99,breaker)*smoothstep(.18,.56,fragments)*(1.-smoothstep(1.006,1.105,r));
 float wave=sin(p.y*2.08+p.x*.22+uTime*.61+sin(p.x*.19+uTime*.13)*1.3);
 float mask=sin(p.x*.54+p.y*.09+sin(p.y*.28)+uTime*.18)*.37+sin(p.y*.41-p.x*.17)*.27;
 float glint=smoothstep(.89,1.,wave)*smoothstep(.32,.56,mask);
 float detail=1.-smoothstep(.08,.45,fwidth(p.y));
 water=mix(water,foam,.61*surf+detail*.22*glint);
 vec2 chop = texture2D(uNoise,p*vec2(.027,.061)+uTime*vec2(.013,-.027)).rb-.5;
 vec2 ripples = texture2D(uNoise,p*vec2(.083,.22)-uTime*vec2(.01,.057)).br-.5;
 vec2 slope = (chop*.33 + ripples*.14)*(1.+uRain*.9);
 vec3 normal = normalize(vec3(slope.x,1.,slope.y));
 vec3 eye = normalize(cameraPosition - vec3(p.x, -1.35, p.y));
 vec3 reflection = reflect(-eye,normal);
 float fresnel = .09+.73*pow(1.-clamp(dot(normal,eye),0.,1.),4.);
 vec3 clouds = mix(uHorizon,uZenith,smoothstep(0.,.46,reflection.y));
 float sun = max(0.,dot(reflection,uSun));
 vec3 path = mix(vec3(1.,.90,.69),vec3(1.,.42,.19),uDusk);
 path = mix(path,vec3(.22,.44,.66),uNight);
 water = mix(water*(.94+.36*chop.x-.26*uClouds),dark*.48,.94*uNight);
 water = mix(water,clouds*.69,fresnel);
 water += path*(.49*pow(sun,70.)+3.7*pow(sun,670.))*(1.-uClouds);
 gl_FragColor=vec4(water,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 #ifdef USE_FOG
   float seaFog = smoothstep(fogNear,fogFar,vFogDepth);
   gl_FragColor.rgb = mix(gl_FragColor.rgb,fogColor,seaFog * mix(.42,1.,uMist));
 #endif
 }`,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(7800, 7800), m);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = SEA_LEVEL;
  mesh.name = 'Atlantic Ocean';
  mesh.renderOrder = 3;
  scene.add(mesh);
  mesh.layers.set(1);
}

export function shoreRocks(a: ArtBatch, r: () => number) {
  for (let i = 0; i < 65; i++) {
    const ang = r() * TAU;
    if (beach(ang) && r() < 0.67) continue;
    const ratio = 0.94 + r() * 0.105,
      [x, z] = coastPoint(ang, ratio);
    if (x > 90 && z > 18 && z < 49) continue;
    const size = 1.15 + r() * 2.25;
    for (let k = 0, n = 2 + Math.floor(r() * 6); k < n; k++) {
      const px = x + (r() - 0.5) * size * 3,
        pz = z + (r() - 0.5) * size * 2.6,
        y = Math.max(SEA_LEVEL - 0.78, heightAt(px, pz)),
        s = size * (0.38 + r() * 0.78);
      a.stone(
        pick(rock, r),
        px,
        y + s * 0.13,
        pz,
        s * (0.86 + r() * 0.46),
        s * 0.53,
        s * (0.72 + r() * 0.23),
        r() * 6,
        r() * 0.24,
      );
      if (!k && ratio < 0.97)
        a.stone('#a2a17e', px - 0.13 * s, y + s * 0.46, pz, s * 0.65, s * 0.24, s * 0.59, r() * 3);
    }
  }
}
export function lakeAndFalls(scene: THREE.Group, a: ArtBatch, rng: () => number) {
  const surf = new Surface(),
    bank = new Surface(),
    cx = LAKE.x,
    cz = LAKE.z,
    top = heightAt(cx, cz) + 2.35;
  const rim = (t: number, s: number): [number, number] => [
    cx + Math.cos(t) * LAKE.rx * (1 + 0.08 * Math.sin(3 * t)) * s,
    cz + Math.sin(t) * LAKE.rz * (1 + 0.08 * Math.cos(4 * t)) * s,
  ];
  for (let i = 0; i < 48; i++) {
    const p = (i / 48) * TAU,
      q = ((i + 1) / 48) * TAU,
      [x, z] = rim(p, 1),
      [xx, zz] = rim(q, 1),
      [ox, oz] = rim(p, 1.27),
      [ox2, oz2] = rim(q, 1.27);
    surf.face([cx, top, cz], [xx, top, zz], [x, top, z], i % 8 === 0 ? '#589a91' : '#57978e');
    bank.quad(
      [x, top - 0.03, z],
      [xx, top - 0.03, zz],
      [ox2, heightAt(ox2, oz2) + 0.04, oz2],
      [ox, heightAt(ox, oz) + 0.04, oz],
      pick(granite, rng),
      pick(granite, rng),
    );
    if (i % 2 === 0 && !(p > 0.95 && p < 1.59)) {
      const s = 0.52 + rng() * 0.62;
      a.stone(pick(rock, rng), x, top + 0.08, z, s * 1.34, s * 0.5, s, rng() * 5);
    }
  }
  surf.mesh(scene, 'Headwater tarn');
  bank.mesh(scene, 'Rocky lake basin', true);
  const outx = WATERFALL.x,
    outz = WATERFALL.z + LAKE.rz * 0.43,
    brook = new Surface(),
    w = 1.67;
  let prev: V3 | undefined,
    prevW = 0;
  for (let i = 0; i <= 31; i++) {
    const f = i / 31,
      z = outz + f * 33,
      x = outx + 1.8 * Math.sin(f * 5.2) + 0.6 * f,
      y = Math.max(SEA_LEVEL + 0.012, heightAt(x, z) + 0.15);
    const width = i < 6 ? w + Math.sin(f * 8) : 1.15 + 0.6 * Math.cos(f * 3);
    if (prev)
      brook.quad(
        [prev[0] - prevW, prev[1], prev[2]],
        [prev[0] + prevW, prev[1], prev[2]],
        [x + width, y, z],
        [x - width, y, z],
        i % 4 === 0 ? '#7dab9a' : '#70a59a',
      );
    if (i % 2 === 0)
      for (const s of [-1, 1])
        a.stone(
          pick(granite, rng),
          x + s * (width + 0.45 + rng() * 0.28),
          y - 0.06,
          z,
          0.38 + rng() * 0.52,
          0.2 + rng() * 0.26,
          0.53 + rng() * 0.53,
          rng() * 3,
        );
    prev = [x, y, z];
    prevW = width;
  }
  brook.mesh(scene, 'Waterfall brook');
  const foot = heightAt(outx, outz) + 0.19,
    curtain = new Surface();
  for (let i = 0; i < 12; i++) {
    const x0 = outx - w + (2 * w * i) / 12,
      x1 = outx - w + (2 * w * (i + 1)) / 12,
      l = outz + (i % 3) * 0.025;
    curtain.quad(
      [x0, top + 0.026, l - 1.45],
      [x1, top + 0.026, l - 1.45],
      [x1, top + 0.008, l],
      [x0, top + 0.008, l],
      i % 4 === 0 ? '#a7c8b5' : '#78aa9f',
    );
    curtain.quad(
      [x0, top, l],
      [x1, top, l],
      [x1 + 0.04, foot, l + 0.58],
      [x0 + 0.04, foot, l + 0.58],
      i % 4 === 0 ? '#c5d7bf' : '#80b3a8',
    );
  }
  curtain.mesh(scene, 'Waterfall curtain', false, true);
  const drops = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(1),
    new THREE.MeshBasicMaterial({ color: '#cfddc4' }),
    14,
  );
  drops.name = 'Waterfall spray';
  drops.frustumCulled = false;
  scene.add(drops);
  const pose = new THREE.Object3D();
  return (t: number) => {
    for (let i = 0; i < 14; i++) {
      const u = (t * (0.7 + (i % 3) * 0.12) + i * 0.271) % 1;
      pose.position.set(
        outx + Math.sin(i * 17.17) * w * 0.93,
        top - u * u * (top - foot),
        outz + 0.06 + 0.62 * u,
      );
      pose.scale.set(0.035 + 0.03 * (i % 3), 0.09 + 0.06 * u, 0.045);
      pose.updateMatrix();
      drops.setMatrixAt(i, pose.matrix);
    }
    drops.instanceMatrix.needsUpdate = true;
  };
}
