import * as T from 'three';
import { seeded } from '../world/landscape/art';

// Pack a periodic cloud field, fine grain and a softer independent mask into one mipmapped tile.
function makeNoise() {
  const size = 256;
  const random = seeded(501);
  const bytes = new Uint8Array(size * size * 4);
  const field = new Float32Array(size * size);
  const blend = (x: number) => x * x * (3 - 2 * x);
  function octave(count: number, amplitude: number) {
    const samples = Float32Array.from({ length: count * count }, () => (random() - 0.5) * amplitude);
    const sample = (i: number, j: number) => samples[(j % count) * count + (i % count)];
    for (let y = 0; y < size; y++) {
      const v = (y * count) / size,
        row = Math.floor(v),
        fy = blend(v - row);
      for (let x = 0; x < size; x++) {
        const u = (x * count) / size,
          col = Math.floor(u),
          fx = blend(u - col);
        const a = T.MathUtils.lerp(sample(col, row), sample(col + 1, row), fx);
        const b = T.MathUtils.lerp(sample(col, row + 1), sample(col + 1, row + 1), fx);
        field[y * size + x] += T.MathUtils.lerp(a, b, fy);
      }
    }
  }
  for (const channel of [0, 2]) {
    field.fill(0.5);
    for (let i = 0; i < 6; i++) octave(4 << i, 0.62 * 0.59 ** i);
    field.forEach((v, i) => (bytes[i * 4 + channel] = T.MathUtils.clamp(v * 255, 0, 255)));
  }
  for (let i = 0; i < field.length; i++) {
    bytes[i * 4 + 1] = random() * 256;
    bytes[i * 4 + 3] = 255;
  }
  const texture = new T.DataTexture(bytes, size, size);
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.minFilter = T.LinearMipmapLinearFilter;
  texture.magFilter = T.LinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

export function skyUniforms() {
  return {
    uNoise: { value: makeNoise() },
    uTime: { value: 0 },
    uNight: { value: 0 },
    uDusk: { value: 0 },
    uClouds: { value: 0 },
    uRain: { value: 0 },
    uMist: { value: 0 },
    uHorizon: { value: new T.Color() },
    uZenith: { value: new T.Color() },
    uSun: { value: new T.Vector3() },
  };
}

export type SkyUniforms = ReturnType<typeof skyUniforms>;

export function makeSky(uniforms: SkyUniforms) {
  const material = new T.ShaderMaterial({
    uniforms,
    side: T.BackSide,
    depthWrite: false,
    toneMapped: false,
    vertexShader: `
      varying vec3 vDirection;
      void main(){
        vDirection = position;
        vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.);
        gl_Position = p.xyww;
      }`,
    fragmentShader: `
      varying vec3 vDirection;
      uniform sampler2D uNoise;
      uniform vec3 uHorizon, uZenith, uSun;
      uniform float uNight, uDusk, uTime, uClouds, uMist;
      void main() {
        vec3 dir = normalize(vDirection);
        float y = max(0., dir.y);
        float facing = max(0., dot(dir, uSun));
        float halo = pow(facing, 10.);
        vec3 sky = mix(uHorizon, uZenith, 1. - exp(-6.2 * y));
        vec3 glow = mix(vec3(1.,.88,.61), vec3(.34,.58,1.), uNight);
        float clarity = (1. - .88 * uClouds) * (1. - uMist);
        sky += glow * clarity * (halo * (.14 + .36*uDusk) + .38*pow(facing, 180.));
        float disc = 1. - smoothstep(.012,.016,length(dir-uSun));
        sky = mix(sky, mix(vec3(1.,.99,.85),vec3(.84,.94,1.),uNight),disc * clarity);

        // Perspective projection onto two independently drifting cloud decks.
        vec2 st = dir.xz / (y + .105);
        vec2 drift = uTime * vec2(.0017,-.0006);
        vec2 uv = st * .116 + drift;
        vec3 n = texture2D(uNoise, uv).rgb;
        float veil = texture2D(uNoise, st * .061 + drift * .56).b;
        float cloud = n.r + .35*(texture2D(uNoise,uv*2.4 - drift*.6).b-.5);
        float density = smoothstep(.525,.68,cloud + .26 * uClouds);
        float rim = smoothstep(.456,.62,cloud + .22*uClouds);
        vec3 silver = mix(vec3(.98,.99,1.), vec3(1.,.59,.38), uDusk);
        vec3 shade = mix(vec3(.52,.67,.81),vec3(.45,.29,.34),uDusk);
        vec3 lit = mix(silver, shade, smoothstep(.52,.81,cloud+.18*uClouds));
        lit = mix(lit, mix(vec3(.46,.55,.63),vec3(.16,.22,.29),density*.72+n.b*.27),uClouds);
        lit = mix(lit,vec3(.031,.058,.102) * (.59 + veil*.7 + halo),uNight);
        sky = mix(sky,lit, (.70*density+.24*rim+.14*smoothstep(.46,.72,veil)) * smoothstep(.003,.10,y));

        if(uNight > .01) {
          vec2 cell = dir.xz / (y + 1.) * 340.;
          float star = fract(sin(dot(floor(cell),vec2(12.9898,78.233)))*43758.5453);
          float dotSize = 1.-smoothstep(0.,.22,length(fract(cell)-.5));
          sky += vec3(.8,.9,1.) * step(.988,star) * dotSize * uNight * (1.-density) * clarity * smoothstep(.03,.23,y);
        }

        // Distant headlands sit behind the playable coast.
        vec2 bearing = dir.xz / max(.01,length(dir.xz));
        vec2 ridge = texture2D(uNoise,bearing*1.31).rb;
        vec2 detail = texture2D(uNoise,bearing*6.2).rb;
        vec2 h = (ridge-.37)*.125 + (detail-.4)*.026;
        float farHills = smoothstep(-.002,.001,h.x-y);
        float nearHills = smoothstep(-.002,.001,h.y*.7-y);
        float waterline = smoothstep(-.004,.002,dir.y);
        vec3 haze = mix(uHorizon * vec3(.45,.61,.72), uHorizon, halo*.38);
        sky = mix(sky,haze,farHills*waterline*.73);
        sky = mix(sky,haze*vec3(.64,.79,.86),nearHills*waterline*.87);
        sky = mix(sky,uHorizon,uMist * (1.-smoothstep(0.,.6,y)));
        gl_FragColor = vec4(sky,1.);
        #include <colorspace_fragment>
      }`,
  });
  const dome = new T.Mesh(new T.BoxGeometry(2, 2, 2), material);
  dome.name = 'Atlantic sky and distant headlands';
  dome.frustumCulled = false;
  dome.renderOrder = 10;
  return dome;
}
