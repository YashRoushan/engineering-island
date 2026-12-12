import * as T from 'three';
import type { Settings } from '../core/storage';
import { makeSky, skyUniforms } from './Sky';
import { seeded } from '../world/landscape/art';

const { smoothstep, lerp } = T.MathUtils;
const midday = new T.Color('#368dda');
const oceanHaze = new T.Color('#d3e9ea');
const twilight = new T.Color('#526c9c');
const amber = new T.Color('#ffb172');
const nightSky = new T.Color('#08152d');
const nightHaze = new T.Color('#38516e');
const overcast = new T.Color('#738ca6');
const rainHaze = new T.Color('#aec0cb');
const moonlight = new T.Color('#a2c8ff');
const daylight = new T.Color('#fff0d8');
const goldenHour = new T.Color('#ffad6b');
const blueSky = new T.Color('#cfe6ff');
const rainLight = new T.Color('#cedeeb');

function rainField() {
  const random = seeded(2048);
  const vertices = new Float32Array(820 * 6);
  for (let i = 0; i < vertices.length; i += 6) {
    const x = random() * 48,
      y = random() * 22,
      z = random() * 48;
    vertices.set([x, y, z, x, y, z], i);
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.BufferAttribute(vertices, 3));
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { elapsed: { value: 0 }, intensity: { value: 0 } },
    vertexShader: `
      uniform float elapsed;
      varying float alpha;
      void main() {
        vec3 span = vec3(48.,22.,48.);
        vec3 velocity = vec3(3.3,-17.-.26*position.x,-1.1);
        vec3 p = mod(position + elapsed * velocity - cameraPosition + .5*span,span) - .5*span;
        float tip = mod(float(gl_VertexID),2.);
        p += velocity * tip * (.013 + .0007*position.z);
        alpha = (.24+.76*tip) * smoothstep(.8,3.,length(p)) * (1.-smoothstep(13.,24.,length(p)));
        gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * p, 1.);
      }`,
    fragmentShader: `
      uniform float intensity;
      varying float alpha;
      void main() {
        gl_FragColor = vec4(.80,.91,1.,alpha*intensity);
        #include <colorspace_fragment>
      }`,
  });
  const rain = new T.LineSegments(geometry, material);
  rain.frustumCulled = false;
  rain.name = 'Windblown rain';
  return rain;
}

export class Environment {
  readonly sky = skyUniforms();
  private readonly dome = makeSky(this.sky);
  private readonly hem = new T.HemisphereLight(0xcfe6ff, 0xb8a78d);
  private readonly sun = new T.DirectionalLight();
  private readonly fog = new T.Fog(0xc0e5e3, 55, 215);
  private readonly rain = rainField();
  private lastShadow = 0;
  night = 0;

  constructor(
    private scene: T.Scene,
    private renderer: T.WebGLRenderer,
  ) {
    scene.add(this.hem, this.sun, this.sun.target, this.dome, this.rain);
    this.sun.castShadow = true;
    const c = this.sun.shadow.camera;
    c.left = c.bottom = -42;
    c.right = c.top = 42;
    c.near = 3;
    c.far = 235;
    this.sun.shadow.bias = -0.00022;
    this.sun.shadow.normalBias = 0.064;
    scene.fog = this.fog;
  }

  settings(s: Settings) {
    const resolution = s.quality === 'low' ? 0 : s.shadows === 'high' ? 2048 : s.shadows === 'low' ? 1024 : 0;
    this.renderer.shadowMap.enabled = resolution > 0;
    this.renderer.shadowMap.type = T.PCFSoftShadowMap;
    if (resolution && resolution !== this.lastShadow) {
      this.sun.shadow.mapSize.set(resolution, resolution);
      this.sun.shadow.map?.dispose();
      this.sun.shadow.map = null;
      this.lastShadow = resolution;
    }
    this.rain.geometry.setDrawRange(0, s.quality === 'low' ? 800 : Infinity);
  }

  update(t: number, dt: number, pos: T.Vector3, s: Settings) {
    const sky = this.sky;
    const phase = t / 32;
    const cycle = s.time === 'cycle';
    const elevation = cycle ? Math.cos(phase) : s.time === 'night' ? -1 : s.time === 'day' ? 1 : 0.09;
    const night = 1 - smoothstep(elevation, -0.28, 0.085);
    const dusk = (1 - smoothstep(Math.abs(elevation), 0.06, 0.58)) * (1 - night);
    const rain = s.weather === 'rain';
    const mist = s.weather === 'fog';
    const clouds = rain ? 1 : mist ? 0.9 : s.weather === 'cloudy' ? 0.78 : 0;
    this.night = sky.uNight.value = night;
    sky.uDusk.value = dusk;
    sky.uTime.value = s.reduced ? 0 : t;
    sky.uMist.value = mist ? 1 : 0;
    sky.uClouds.value = clouds;
    sky.uRain.value = Number(rain);
    sky.uHorizon.value.copy(oceanHaze).lerp(amber, dusk).lerp(rainHaze, clouds).lerp(nightHaze, night);
    sky.uZenith.value.copy(midday).lerp(twilight, dusk).lerp(overcast, clouds).lerp(nightSky, night);
    this.fog.color.copy(sky.uHorizon.value);
    this.fog.near = mist ? 10 : rain ? 26 : 38;
    this.fog.far = mist ? 78 : rain ? 126 : 210;

    // Sweep from the east to the west, keeping one shadow-casting key light even at night.
    const azimuth = cycle ? phase + 1.43 : s.time === 'morning' ? 0.015 : s.time === 'sunset' ? 3.3 : 0.91;
    const altitude = 0.052 + 0.8 * Math.max(0, elevation) + 0.17 * night;
    sky.uSun.value.set(
      Math.cos(azimuth) * Math.cos(altitude),
      Math.sin(altitude),
      Math.sin(azimuth) * Math.cos(altitude),
    );
    this.sun.target.position.copy(pos);
    this.sun.position.copy(pos).addScaledVector(sky.uSun.value, 110);
    this.hem.color.copy(blueSky).lerp(rainLight, clouds).lerp(moonlight, night);
    this.hem.groundColor.set(0xb1a489).lerp(nightSky, night * 0.76);
    this.hem.intensity = lerp(1.34 + clouds * 0.3 - dusk * 0.45, 0.6, night);
    this.sun.intensity = lerp(3.34 - dusk * 0.55, 0.59, night) * (1 - 0.84 * clouds);
    this.sun.color.copy(daylight).lerp(goldenHour, dusk).lerp(moonlight, night);
    this.rain.visible = rain && !s.reduced;
    if (this.rain.visible) {
      this.rain.material.uniforms.elapsed.value += dt;
      this.rain.material.uniforms.intensity.value = 0.36 - 0.13 * night;
    }
  }

  dispose() {
    this.scene.remove(this.hem, this.sun, this.sun.target, this.dome, this.rain);
    this.rain.geometry.dispose();
    this.rain.material.dispose();
    this.dome.geometry.dispose();
    this.dome.material.dispose();
    this.sky.uNoise.value.dispose();
    this.sun.dispose();
  }
}
