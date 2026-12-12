import * as T from 'three';
import type { Solid } from '../../data/world';
import type { SkyUniforms } from '../../game/Sky';
import type { Settings } from '../../core/storage';

const size = 1024;
const extent = 256;
const scale = size / extent;

type Finish = 'turf' | 'asphalt' | 'pavement' | 'paint';

const surfaces: Record<Finish, string> = {
  turf: `
    vec2 patches = texture2D(uNoise, groundXZ * .027).rb;
    float blades = grain.g;
    vec3 pasture = mix(vec3(.50,.73,.55),vec3(1.12,1.02,.74),smoothstep(.17,.82,patches.r));
    float grass = smoothstep(.002,.045,diffuseColor.g - diffuseColor.r);
    diffuseColor.rgb *= mix(vec3(1.),pasture,grass);
    diffuseColor.rgb *= .66 + .42*patches.y + .19*grain.r + .26*(blades-.5);
    diffuseColor.rgb *= 1. - .22*uRain;
  `,
  asphalt: `
    // Aggregate, resurfacing patches and the two worn tyre paths in each lane.
    float across = abs(lane.x);
    float tracks = 1. - smoothstep(.03,.11,abs(abs(across-.5)-.235));
    float edge = smoothstep(.78,1.,across);
    vec3 stains = texture2D(uNoise,groundXZ*.041).rbg;
    vec2 scuff = texture2D(uNoise,vec2(lane.x*1.9,lane.y*.009)).rb;
    float wear = tracks * smoothstep(.18,.72,scuff.r);
    float stones = grain.g;
    float specks = stains.z;
    float repair = smoothstep(.56,.60,stains.r + (grain.b-.5)*.15);
    diffuseColor.rgb *= .92 + .44*(grain.r-.5) + .54*(stains.y-.5)
      + .43*(stones-.5) + .22*(specks-.5) + edge*.15 - wear*.15 - repair*.095;
    diffuseColor.rgb += vec3(.011,.008,.005) * edge * scuff.g;
    float pool = smoothstep(.47,.60,.56*grain.b+.44*stains.r+.065*wear);
    diffuseColor.rgb *= mix(1.,.57-.32*pool,uRain);
  `,
  pavement: `
    diffuseColor.rgb *= .91+.21*(grain.g-.5)+.27*(grain.r-.5)-uRain*.38;
  `,
  paint: `
    float flakes = texture2D(uNoise,groundXZ*.086).g;
    float chips = smoothstep(.63,.81,.48*flakes+.52*grain.b);
    diffuseColor.rgb *= .93 - chips*.63 + .23*(grain.g-.5) - .14*uRain;
  `,
};

const sheen = `
  if (uRain > .0) {
    vec3 view = normalize(cameraPosition-vGround);
    float grazing = pow(1.-max(.0,view.y),3.);
    vec3 reflected = mix(uHorizon,uZenith,clamp(view.y*1.4,0.,1.));
    vec2 ripple = texture2D(uNoise, groundXZ*.26 + uTime*vec2(.19,.28)).rb - .5;
    if (uMirrorEnabled) {
      vec4 clip = uMirrorMatrix * vec4(vGround,1.);
      vec2 uv = .5 + .5 * clip.xy / max(.01,clip.w);
      uv += vec2(.009,.032) * (ripple + grain.rb - .5);
      vec2 border = smoothstep(vec2(.0),vec2(.055),min(uv,1.-uv));
      reflected = mix(reflected,texture2D(uMirror,uv).rgb,.96*border.x*border.y);
    }
    float sheen = (.018 + .22*pool + grazing*(.19+.28*pool))*(.78+.38*grain.b);
    outgoingLight = mix(outgoingLight,reflected,sheen);
  }
`;

/** Static contact shading and lamp footprints cost one lookup, even on the low preset. */
export class Ground {
  private readonly pixels = new Uint8Array(size * size * 2);
  private readonly mask = new T.DataTexture(this.pixels, size, size, T.RGFormat);
  private readonly mirrorCamera = new T.PerspectiveCamera();
  private readonly look = new T.Vector3();
  private readonly uniforms = {
    uGroundMask: { value: this.mask },
    uMirror: { value: null as T.Texture | null },
    uMirrorEnabled: { value: false },
    uMirrorMatrix: { value: new T.Matrix4() },
  };
  private mirror?: T.WebGLRenderTarget;

  constructor(private sky: SkyUniforms) {
    this.mask.magFilter = this.mask.minFilter = T.LinearFilter;
    this.mask.needsUpdate = true;
  }

  private stamp(x: number, z: number, radius: number, strength: number, channel: number) {
    const cx = x * scale + size / 2,
      cz = z * scale + size / 2,
      r = radius * scale;
    for (let j = Math.max(0, Math.floor(cz - r)); j < Math.min(size, cz + r); j++) {
      for (let i = Math.max(0, Math.floor(cx - r)); i < Math.min(size, cx + r); i++) {
        const d2 = ((i + 0.5 - cx) ** 2 + (j + 0.5 - cz) ** 2) / (r * r);
        if (d2 >= 1) continue;
        const k = (j * size + i) * 2 + channel;
        this.pixels[k] = Math.max(this.pixels[k], 255 * strength * (1 - d2) ** 3);
      }
    }
  }

  lamp(x: number, z: number) {
    this.stamp(x, z, 7.8, 1, 1);
  }

  shade(solids: Solid[]) {
    for (const { x, z, hx, hy, hz } of solids) {
      const width = Math.min(hx, hz);
      if (hy > 1.2 && width > 0.23) this.stamp(x, z, Math.min(5.3, hy * 1.52), 0.37, 0);
      this.stamp(x, z, Math.min(4, width * 2.4 + 0.44), 0.66, 0);
    }
    this.mask.needsUpdate = true;
  }

  finish(mesh: T.Mesh | undefined, finish: Finish) {
    if (!mesh || !(mesh.material instanceof T.MeshStandardMaterial)) return;
    mesh.layers.set(1);
    // Draw the top layers first, before shading the terrain beneath the street.
    mesh.renderOrder = { paint: -3, asphalt: -2, pavement: -1, turf: 0 }[finish];
    const material = mesh.material;
    const road = finish === 'asphalt';
    material.customProgramCacheKey = () => 'ground-' + finish;
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, this.sky, this.uniforms);
      shader.vertexShader =
        'varying vec3 vGround;\n' +
        (road ? 'attribute vec2 roadCoord; varying vec2 lane;\n' : '') +
        shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        vGround = (modelMatrix * vec4(position,1.)).xyz;
        ${road ? 'lane = roadCoord;' : ''}
      `,
      );
      shader.fragmentShader =
        `
        varying vec3 vGround;
        uniform sampler2D uNoise, uGroundMask;
        uniform float uRain, uNight, uTime;
        uniform vec3 uHorizon, uZenith;
        ${road ? 'varying vec2 lane; uniform bool uMirrorEnabled; uniform sampler2D uMirror; uniform mat4 uMirrorMatrix;' : ''}
      ` + shader.fragmentShader;
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
        #include <color_fragment>
        vec2 groundXZ = vGround.xz;
        vec3 grain = texture2D(uNoise,groundXZ*.139).rgb;
        vec2 lightMapRG = texture2D(uGroundMask,groundXZ/${extent.toFixed(1)}+.5).rg;
        ${surfaces[finish]}
        diffuseColor.rgb *= 1.-lightMapRG.r;
      `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
        ${road ? sheen : ''}
        outgoingLight += vec3(1.,.57,.21)*lightMapRG.g*uNight*(.22+diffuseColor.rgb*.41);
        #include <opaque_fragment>
      `,
        );
      if (road)
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <roughnessmap_fragment>',
          `
        #include <roughnessmap_fragment>
        roughnessFactor = mix(.86,.47-.22*pool,uRain);
      `,
        );
    };
  }

  // The camera below the local road plane sees the sky, buildings, trees and rover.
  // Layer 1 holds the ground itself so it never samples the active render target.
  reflect(renderer: T.WebGLRenderer, scene: T.Scene, camera: T.PerspectiveCamera, y: number, s: Settings) {
    const enabled = s.weather === 'rain' && s.quality !== 'low';
    this.uniforms.uMirrorEnabled.value = enabled;
    if (!enabled) return;
    const limit = s.quality === 'high' ? 720 : 448;
    const width = Math.max(1, Math.min(limit, Math.round(limit * camera.aspect)));
    const height = Math.max(1, Math.min(limit, Math.round(limit / camera.aspect)));
    this.mirror ??= new T.WebGLRenderTarget(width, height);
    this.mirror.setSize(width, height);
    const mirror = this.mirrorCamera;
    mirror.projectionMatrix.copy(camera.projectionMatrix);
    mirror.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
    mirror.position.copy(camera.position);
    mirror.position.y = 2 * y - camera.position.y;
    camera.getWorldDirection(this.look);
    this.look.y *= -1;
    mirror.lookAt(this.look.add(mirror.position));
    mirror.updateMatrixWorld();
    this.uniforms.uMirrorMatrix.value.multiplyMatrices(mirror.projectionMatrix, mirror.matrixWorldInverse);
    this.uniforms.uMirror.value = this.mirror.texture;
    const previous = renderer.getRenderTarget();
    renderer.setRenderTarget(this.mirror);
    renderer.render(scene, mirror);
    renderer.setRenderTarget(previous);
  }

  dispose() {
    this.mirror?.dispose();
    this.mask.dispose();
  }
}
