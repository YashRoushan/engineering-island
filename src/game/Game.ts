import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import { gsap } from 'gsap';
import { Rover } from '../vehicle/Rover';
import { createLandscape } from '../world/landscape';
import { createArchitecture } from '../world/architecture';
import {
  COLLECTIBLES,
  LOCATIONS,
  RACE_GATES,
  SITES,
  WATERFALL,
  heightAt,
  nearestRoad,
  shoreRatio,
  zoneAt,
  locationFor,
  type DistrictId,
  type Spawn,
} from '../data/world';
import { islandStore, award, progress, remember, visit, type Settings } from '../core/storage';
import { IslandAudio } from '../audio/IslandAudio';
import { Input } from './Input';
import { FollowCamera } from './FollowCamera';
import { Environment } from './Environment';
import { Race } from './Race';
import { initialTelemetry, type GameEvents, type Telemetry } from './types';

const STEP = 1 / 60;
let physicsReady: Promise<void> | undefined;

function ground(world: RAPIER.World) {
  const cols = 94,
    rows = 76;
  const vertices = new Float32Array((cols + 1) * (rows + 1) * 3);
  const indices = new Uint32Array(cols * rows * 6);
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i <= cols; i++) {
      const x = -136 + (i * 272) / cols,
        z = -114 + (j * 228) / rows;
      const v = j * (cols + 1) + i;
      vertices.set([x, heightAt(x, z), z], v * 3);
      if (i === cols || j === rows) continue;
      const below = v + cols + 1;
      indices.set([v, below, v + 1, v + 1, below, below + 1], (j * cols + i) * 6);
    }
  }
  world.createCollider(RAPIER.ColliderDesc.trimesh(vertices, indices).setFriction(0.78));
}

function interaction(x: number, z: number) {
  let nearby: string | undefined,
    distance = 7.3;
  for (const site of SITES) {
    const reach = site.d * 0.5 + 2.5;
    const d = Math.hypot(site.x + Math.sin(site.yaw) * reach - x, site.z + Math.cos(site.yaw) * reach - z);
    if (d < distance) {
      nearby = site.id;
      distance = d;
    }
  }
  return nearby ?? zoneAt(x, z)?.id;
}

export async function createGame(
  canvas: HTMLCanvasElement,
  events: GameEvents,
  audio: IslandAudio,
  loading: (fraction: number, label: string) => void,
) {
  loading(0.13, 'Starting the renderer');
  // Multisampling is fixed at WebGL context creation. Reserve it for the two higher presets.
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: islandStore.getState().settings.quality !== 'low',
    powerPreference: 'high-performance',
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(51, 1, 0.16, 2200);
  camera.layers.enable(1);
  const env = new Environment(scene, renderer);
  physicsReady ??= RAPIER.init();
  await physicsReady;
  const world = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
  world.timestep = STEP;
  ground(world);
  loading(0.39, 'Building the island roads');
  await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
  const land = createLandscape(scene, env.sky);
  const buildings = createArchitecture(scene, env.sky);
  const solids = [...land.solids, ...buildings.solids];
  land.ground.shade(solids);
  const sites = new Map<number, string>();
  for (const s of solids) {
    const angle = (s.yaw || 0) / 2;
    const collider = world.createCollider(
      RAPIER.ColliderDesc.cuboid(s.hx, s.hy, s.hz)
        .setTranslation(s.x, s.y, s.z)
        .setRotation({ x: 0, y: Math.sin(angle), z: 0, w: Math.cos(angle) }),
    );
    if (s.siteId) sites.set(collider.handle, s.siteId);
  }
  const follow = new FollowCamera(camera, solids);
  loading(0.72, 'Preparing the survey rover');
  const rover = await Rover.create(world, scene);
  rover.setSky(env.sky);
  // Ignore repeat impacts until the rover has moved clear of the last visit.
  let lastVisit: { id: string; x: number; z: number } | undefined;
  function buildingContact(x: number, z: number) {
    if (lastVisit && Math.hypot(x - lastVisit.x, z - lastVisit.z) > 4) lastVisit = undefined;
    let hit: string | undefined;
    for (let i = 0; i < rover.body.numColliders() && !hit; i++) {
      const part = rover.body.collider(i);
      world.contactPairsWith(part, (other) => {
        const id = sites.get(other.handle);
        if (!id || id === lastVisit?.id) return;
        world.contactPair(part, other, (contacts) => {
          if (contacts.numSolverContacts()) hit = id;
        });
      });
    }
    return hit;
  }
  const markerShape = new THREE.OctahedronGeometry(0.58);
  const markerPaint = new THREE.MeshStandardMaterial({
    color: 0xffb652,
    emissive: 0xa85615,
    emissiveIntensity: 0.38,
    flatShading: true,
  });
  const markers = COLLECTIBLES.map((p, i) => {
    const m = new THREE.Mesh(markerShape, markerPaint);
    m.position.set(p.x, heightAt(p.x, p.z) + 1.7, p.z);
    m.visible = !islandStore.getState().progress.collected.includes(i);
    scene.add(m);
    return m;
  });
  const gatePaint = new THREE.MeshBasicMaterial({ color: 0xffcf64 });
  const gateFlag = new THREE.Mesh(new THREE.ConeGeometry(0.57, 1.2, 4), gatePaint);
  gateFlag.rotation.z = Math.PI;
  gateFlag.visible = false;
  scene.add(gateFlag);
  const ghostPaint = new THREE.MeshBasicMaterial({
    color: 0xa4eff1,
    transparent: true,
    opacity: 0.29,
    depthWrite: false,
  });
  const ghost = rover.object.clone(true);
  ghost.traverse((o) => {
    if (o instanceof THREE.Mesh) {
      o.material = ghostPaint;
      o.castShadow = false;
      o.receiveShadow = false;
    }
    if (o instanceof THREE.Light || o instanceof THREE.Sprite) o.visible = false;
  });
  ghost.visible = false;
  scene.add(ghost);

  let settings = islandStore.getState().settings;
  const data: Telemetry = { ...initialTelemetry };
  const race = new Race();
  let lights: boolean | null = null;
  let paused = false,
    dead = false,
    raf = 0,
    last = performance.now(),
    accum = 0,
    clock = 0,
    fpsAvg = 60,
    uiAge = 0;
  let metres = 0,
    driftTime = 0,
    lastImpact = 0,
    checkpointSound = 0,
    ghostIndex = 0;
  let adaptiveScale = 1,
    qualityAge = 0,
    shadowAge = 0;
  const lastShadow = new THREE.Vector3(Infinity, Infinity, Infinity);
  let safe = locationFor('plaza').spawn;
  const fly = { amount: settings.reduced ? 0 : 1 };
  const abort = new AbortController();
  const input = new Input(events.action, (dx, dy) => follow.orbit(dx, dy, settings.sensitivity), canvas);
  const resize = () => {
    const w = canvas.clientWidth || innerWidth,
      h = canvas.clientHeight || innerHeight;
    const cap = settings.quality === 'high' ? 1.8 : settings.quality === 'low' ? 0.85 : 1.35;
    renderer.setPixelRatio(
      Math.min(devicePixelRatio || 1, cap) * Math.max(0.4, settings.resolution) * adaptiveScale,
    );
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Keep the road and verges in view on portrait screens.
    const roadView = 2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(26)) / camera.aspect);
    camera.fov = THREE.MathUtils.clamp(THREE.MathUtils.radToDeg(roadView), 51, 94);
    camera.updateProjectionMatrix();
    if (paused && !dead) renderer.render(scene, camera);
  };
  const apply = (s: Settings) => {
    if (s.quality !== settings.quality || s.resolution !== settings.resolution) adaptiveScale = 1;
    settings = s;
    env.settings(s);
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
    resize();
    audio.setVolumes(s.master, s.music, s.effects);
  };
  apply(settings);
  const unsubscribe = islandStore.subscribe((current, prev) => {
    if (current.settings !== prev.settings) apply(current.settings);
    if (current.progress.collected !== prev.progress.collected)
      markers.forEach((m, i) => (m.visible = !current.progress.collected.includes(i)));
  });
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  function updateData() {
    const p = rover.position,
      zone = zoneAt(p.x, p.z);
    if (zone) {
      data.district = zone.id;
      visit(zone.id);
    }
    data.x = p.x;
    data.z = p.z;
    data.yaw = rover.yaw;
    data.speed = rover.speed;
    data.boost = rover.boost;
    data.zone = interaction(p.x, p.z);
    data.method = input.method;
    data.grounded = rover.grounded;
    data.race = race.state;
    data.time = race.elapsed;
    data.next = race.next;
    data.countdown = race.countdown;
    data.draws = renderer.info.render.calls;
    data.fps = fpsAvg;
    events.change({ ...data });
  }
  function flush() {
    if (metres > 0) {
      progress({ distance: islandStore.getState().progress.distance + metres });
      metres = 0;
    }
    if (islandStore.getState().progress.distance >= 50) award('first');
  }
  function autoLights() {
    return env.night > 0.45 || settings.weather === 'rain' || settings.weather === 'fog';
  }
  function warp(target: Spawn) {
    lastVisit = undefined;
    flush();
    input.clear();
    rover.reset({ ...target, y: heightAt(target.x, target.z) + 0.1 });
    rover.render(1, 0, lights ?? autoLights(), settings.reduced, settings.weather === 'rain');
    safe = target;
    accum = 0;
    follow.reset();
    renderer.shadowMap.needsUpdate = true;
    follow.update(0.25, rover.position, rover.yaw, 0, settings.camera, 0, false, fly.amount);
    updateData();
  }
  function travel(id: DistrictId) {
    race.cancel();
    const spawn = locationFor(id).spawn;
    const landmark = id === 'software' ? SITES.find((s) => s.id === 'stock') : SITES.find((s) => s.id === id);
    const yaw =
      landmark && id !== 'race' && id !== 'plaza'
        ? Math.atan2(spawn.x - landmark.x, spawn.z - landmark.z)
        : spawn.yaw;
    warp({ ...spawn, yaw });
    if (!settings.reduced)
      canvas.animate([{ opacity: 0.6 }, { opacity: 1 }], { duration: 280, easing: 'ease-out' });
    audio.cue('select');
  }
  function recover() {
    race.cancel();
    warp(safe);
    events.notice('Rover returned to the road');
  }
  function startRace() {
    travel('race');
    race.begin();
    ghostIndex = 0;
    checkpointSound = 4;
    audio.cue('count');
    updateData();
  }
  function setPaused(value: boolean) {
    paused = value;
    input.focus(!value);
    accum = 0;
    last = performance.now();
    if (value) flush();
  }
  function finish() {
    const before = islandStore.getState().progress;
    const best = before.best === null || race.elapsed < before.best;
    progress({ last: race.elapsed, ...(best ? { best: race.elapsed, ghost: race.samples } : {}) });
    award('lap');
    if (best && before.best !== null) award('record');
    audio.cue('finish');
    events.finish();
  }
  function recordMotion(dx: number, dz: number, dt: number) {
    metres += Math.min(1.6, Math.hypot(dx, dz));
    const v = Math.abs(rover.speed);
    driftTime = rover.drifting ? driftTime + dt : 0;
    if (driftTime >= 1) award('drift');
    if (v > 80 / 3.6) award('speed');
    if (v > 1.1 && env.night > 0.7) award('night');
    if (v > 1.1 && settings.weather === 'rain') award('rain');
  }
  function ghostFrame() {
    const active = race.state === 'racing' || race.state === 'countdown';
    gateFlag.visible = active;
    ghost.visible = false;
    if (!active) return;
    const gate = RACE_GATES[race.next];
    gateFlag.position.set(gate.x, heightAt(gate.x, gate.z) + 5 + 0.25 * Math.sin(clock * 2), gate.z);
    const tape = islandStore.getState().progress.ghost;
    if (
      !settings.ghost ||
      tape.length < 2 ||
      race.state !== 'racing' ||
      race.elapsed > tape[tape.length - 1].t
    )
      return;
    while (ghostIndex < tape.length - 2 && tape[ghostIndex + 1].t < race.elapsed) ghostIndex++;
    const a = tape[ghostIndex],
      b = tape[ghostIndex + 1],
      u = THREE.MathUtils.clamp((race.elapsed - a.t) / (b.t - a.t || 1), 0, 1);
    ghost.visible = true;
    ghost.position.set(
      THREE.MathUtils.lerp(a.x, b.x, u),
      THREE.MathUtils.lerp(a.y, b.y, u),
      THREE.MathUtils.lerp(a.z, b.z, u),
    );
    ghost.rotation.set(0, a.yaw + Math.atan2(Math.sin(b.yaw - a.yaw), Math.cos(b.yaw - a.yaw)) * u, 0);
  }
  function frame(now: number) {
    if (dead) return;
    raf = requestAnimationFrame(frame);
    const wall = Math.max(0.001, (now - last) / 1000);
    last = now;
    if (document.hidden) {
      accum = 0;
      return;
    }
    const dt = Math.min(0.12, wall);
    const controls = input.sample();
    const p = rover.position;
    if (paused) {
      audio.update({
        speed: 0,
        throttle: 0,
        brake: 0,
        boost: false,
        drift: false,
        shore: 0,
        waterfall: 0,
        rain: settings.weather === 'rain',
        offRoad: 0,
        paused: true,
      });
      return;
    }
    intro.progress(
      settings.reduced || controls.throttle > 0 || controls.brake > 0
        ? 1
        : Math.min(1, (now - introAt) / 1350),
    );
    clock += dt;
    accum += dt;
    fpsAvg += (Math.min(190, 1 / wall) - fpsAvg) * Math.min(1, wall * 0.8);
    let hit: string | undefined;
    while (accum >= STEP) {
      const was = race.state,
        prev = rover.body.translation();
      rover.step(
        STEP,
        was === 'countdown' ? { throttle: 0, brake: 0, steer: 0, boost: false, handbrake: true } : controls,
        settings.weather === 'rain',
      );
      world.step();
      rover.afterStep(STEP);
      accum -= STEP;
      const pos = rover.body.translation();
      recordMotion(pos.x - prev.x, pos.z - prev.z, STEP);
      race.tick(STEP * (wall / dt), {
        x: pos.x,
        y: Math.max(heightAt(pos.x, pos.z), p.y),
        z: pos.z,
        yaw: rover.yaw,
        t: race.elapsed,
      });
      if (was === 'idle' || was === 'finished') {
        hit = buildingContact(pos.x, pos.z);
        if (hit) {
          lastVisit = { id: hit, x: pos.x, z: pos.z };
          accum = STEP;
          break;
        }
      }
      if (was === 'racing' && race.state === 'finished') {
        finish();
        break;
      }
      if (was === 'racing' && race.state === 'idle')
        events.notice('Lap cancelled · return to Beacon Circuit to restart');
      if (was === 'countdown' && Math.ceil(race.countdown) < checkpointSound) {
        checkpointSound = Math.ceil(race.countdown);
        audio.cue('count');
      }
    }
    rover.render(
      Math.min(1, accum / STEP),
      dt,
      lights ?? autoLights(),
      settings.reduced,
      settings.weather === 'rain',
    );
    if (rover.needsRecovery || shoreRatio(p.x, p.z) > 1.022 || p.y < -2.1) recover();
    env.update(clock, settings.reduced ? 0 : dt, p, settings);
    land.update(
      settings.reduced ? 0 : clock,
      settings.reduced ? 0 : dt,
      env.night,
      settings.weather === 'rain' ? 1 : 0.3,
    );
    buildings.update(settings.reduced ? 0 : clock, dt, env.night);
    for (let i = 0; i < markers.length; i++) {
      const m = markers[i],
        point = COLLECTIBLES[i];
      if (!m.visible) continue;
      if (!settings.reduced) {
        m.rotation.y = clock;
        m.position.y = heightAt(point.x, point.z) + 1.7 + Math.sin(clock * 2 + i) * 0.2;
      }
      if (Math.hypot(p.x - point.x, p.z - point.z) < 2.1 && remember('collected', i)) {
        m.visible = false;
        audio.cue('discover');
        const n = islandStore.getState().progress.collected.length;
        events.notice('Survey marker ' + n + ' / ' + COLLECTIBLES.length);
        if (n === COLLECTIBLES.length) award('collector');
      }
    }
    ghostFrame();
    follow.update(
      dt,
      p,
      rover.yaw,
      rover.speed,
      settings.camera,
      settings.shake ? rover.impact : 0,
      !settings.reduced,
      fly.amount,
    );
    if (hit) {
      // A normal chase camera can be pushed inside the rover by the facade.
      const site = SITES.find((entry) => entry.id === hit)!;
      const angle = Math.atan2(p.x - site.x, p.z - site.z) + 0.38;
      camera.position.set(p.x + Math.sin(angle) * 10, p.y + 6, p.z + Math.cos(angle) * 10);
      camera.lookAt((site.x + p.x) / 2, p.y + 1.6, (site.z + p.z) / 2);
      follow.reset();
    }
    shadowAge += dt;
    if (shadowAge > 0.15 && (lastShadow.distanceToSquared(p) > 0.16 || settings.time === 'cycle')) {
      renderer.shadowMap.needsUpdate = true;
      lastShadow.copy(p);
      shadowAge = 0;
    }
    qualityAge += wall;
    if (qualityAge > 2.4) {
      qualityAge = 0;
      const next =
        fpsAvg < 23
          ? Math.max(0.56, adaptiveScale - 0.14)
          : fpsAvg > 53
            ? Math.min(1, adaptiveScale + 0.06)
            : adaptiveScale;
      if (next !== adaptiveScale) {
        adaptiveScale = next;
        resize();
      }
    }
    land.showNearbyGrass(camera.position);
    if (settings.weather === 'rain')
      land.ground.reflect(renderer, scene, camera, heightAt(p.x, p.z) + 0.11, settings);
    renderer.render(scene, camera);
    if (rover.impact > 0.3 && clock - lastImpact > 0.5) {
      lastImpact = clock;
      audio.collision(rover.impact);
    }
    audio.update({
      speed: Math.abs(rover.speed),
      throttle: controls.throttle,
      brake: controls.brake,
      boost: rover.boosting,
      drift: rover.drifting,
      shore: THREE.MathUtils.clamp((shoreRatio(p.x, p.z) - 0.6) * 3, 0, 1),
      waterfall: Math.max(0, 1 - Math.hypot(p.x - WATERFALL.x, p.z - WATERFALL.z) / 30),
      rain: settings.weather === 'rain',
      offRoad: rover.grounded ? rover.offRoad : 0,
      paused: false,
    });
    uiAge += dt;
    if (hit || uiAge > 0.12) {
      uiAge = 0;
      const road = nearestRoad(p.x, p.z);
      if (road.distance < 2.2 && rover.grounded) safe = { x: road.x, z: road.z, yaw: rover.yaw };
      if (metres >= 10) flush();
      updateData();
    }
    if (hit) events.building(hit);
  }
  canvas.addEventListener(
    'webglcontextlost',
    (e) => {
      e.preventDefault();
      setPaused(true);
      events.lost();
    },
    { signal: abort.signal },
  );
  window.addEventListener('pagehide', flush, { signal: abort.signal });
  document.addEventListener(
    'visibilitychange',
    () => {
      last = performance.now();
      accum = 0;
      if (document.hidden) flush();
    },
    { signal: abort.signal },
  );
  warp(LOCATIONS[0].spawn);
  loading(0.94, 'Opening Welcome Plaza');
  env.update(0, 0, rover.position, settings);
  renderer.render(scene, camera);
  const introAt = performance.now();
  const intro = gsap.to(fly, { amount: 0, duration: 1, paused: true, ease: 'power2.out' });
  last = performance.now();
  raf = requestAnimationFrame(frame);
  return {
    input,
    travel,
    recover,
    startRace,
    setPaused,
    recentre: () => follow.reset(),
    cancelRace: () => {
      race.cancel();
      updateData();
    },
    toggleLights: () => {
      lights = !(lights ?? autoLights());
      return lights;
    },
    cue: () => audio.cue('select'),
    horn: () => audio.horn(),
    getTelemetry: () => ({ ...data }),
    dispose() {
      dead = true;
      cancelAnimationFrame(raf);
      flush();
      abort.abort();
      observer.disconnect();
      unsubscribe();
      intro.kill();
      input.dispose();
      rover.dispose();
      land.dispose();
      buildings.dispose();
      env.dispose();
      world.free();
      markerShape.dispose();
      markerPaint.dispose();
      gateFlag.geometry.dispose();
      gatePaint.dispose();
      ghostPaint.dispose();
      renderer.dispose();
    },
  };
}
export type Game = Awaited<ReturnType<typeof createGame>>;
