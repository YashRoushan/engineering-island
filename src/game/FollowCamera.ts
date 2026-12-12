import { PerspectiveCamera, Vector3, MathUtils, Ray, Box3, Quaternion, Euler } from 'three';
import { heightAt, type Solid } from '../data/world';
export class FollowCamera {
  private heading = 0;
  private manual = 0;
  private pitch = 0;
  private orbitAge = 0;
  private initialized = false;
  private anchor = new Vector3();
  private desired = new Vector3();
  private direction = new Vector3();
  private localStart = new Vector3();
  private localDir = new Vector3();
  private intersection = new Vector3();
  private ray = new Ray();
  private focus = new Vector3();
  private boxes;
  constructor(
    private camera: PerspectiveCamera,
    solids: Solid[],
  ) {
    this.boxes = solids
      .filter((s) => s.hy > 0.7)
      .map((s) => ({
        s,
        centre: new Vector3(s.x, s.y, s.z),
        inverse: new Quaternion().setFromEuler(new Euler(0, -(s.yaw || 0), 0)),
        box: new Box3(
          new Vector3(-s.hx - 0.32, -s.hy - 0.22, -s.hz - 0.32),
          new Vector3(s.hx + 0.32, s.hy + 0.22, s.hz + 0.32),
        ),
      }));
  }
  orbit(x: number, y: number, sensitivity: number) {
    this.manual -= x * 0.005 * sensitivity;
    this.pitch = MathUtils.clamp(this.pitch + y * 0.022 * sensitivity, -2, 5);
    this.orbitAge = 3.8;
  }
  reset() {
    this.manual = 0;
    this.pitch = 0;
    this.orbitAge = 0;
    this.initialized = false;
  }
  update(
    dt: number,
    pos: Vector3,
    yaw: number,
    speed: number,
    mode: string,
    shake: number,
    motion: boolean,
    intro: number,
  ) {
    const t = 1 - Math.exp(-5 * dt);
    if (!this.initialized) {
      this.heading = yaw;
      this.anchor.copy(pos);
      this.initialized = true;
    }
    this.heading += Math.atan2(Math.sin(yaw - this.heading), Math.cos(yaw - this.heading)) * t;
    this.orbitAge -= dt;
    if (this.orbitAge <= 0) {
      this.manual *= Math.exp(-dt * 2);
      this.pitch *= Math.exp(-dt * 2);
    }
    const angle = this.heading + this.manual + (mode === 'cinematic' ? 0.62 : 0),
      far = mode === 'overview' ? 22 : mode === 'cinematic' ? 16 : 11.6;
    this.focus.copy(pos);
    this.focus.y += 1.48;
    this.focus.x -= Math.sin(yaw) * Math.min(5.4, Math.abs(speed) * 0.11 + 2.3);
    this.focus.z -= Math.cos(yaw) * Math.min(5.4, Math.abs(speed) * 0.11 + 2.3);
    this.anchor.lerp(this.focus, 1 - Math.exp(-dt * 10));
    this.desired
      .set(
        Math.sin(angle) * (far + Math.abs(speed) * 0.13),
        (mode === 'overview' ? 17 : mode === 'cinematic' ? 6.5 : 2.84) + this.pitch + Math.abs(speed) * 0.04,
        Math.cos(angle) * (far + Math.abs(speed) * 0.13),
      )
      .add(this.anchor);
    this.direction.subVectors(this.desired, this.anchor);
    let length = this.direction.length();
    this.direction.normalize();
    for (const e of this.boxes) {
      if (
        Math.abs(e.s.x - this.anchor.x) > length + e.s.hx + e.s.hz ||
        Math.abs(e.s.z - this.anchor.z) > length + e.s.hz + e.s.hx
      )
        continue;
      this.localStart.subVectors(this.anchor, e.centre).applyQuaternion(e.inverse);
      this.localDir.copy(this.direction).applyQuaternion(e.inverse);
      this.ray.set(this.localStart, this.localDir);
      if (this.ray.intersectBox(e.box, this.intersection))
        length = Math.min(length, Math.max(1.2, this.localStart.distanceTo(this.intersection) - 0.25));
    }
    this.desired.copy(this.anchor).addScaledVector(this.direction, length);
    if (intro > 0) {
      this.desired.x += intro * 34;
      this.desired.y += intro * 30;
      this.desired.z += intro * 28;
    }
    this.desired.y = Math.max(this.desired.y, heightAt(this.desired.x, this.desired.z) + 1);
    if (motion && shake > 0.08) {
      this.desired.x += Math.sin(performance.now() * 0.068) * shake * 0.12;
      this.desired.y += Math.cos(performance.now() * 0.073) * shake * 0.09;
    }
    this.camera.position.lerp(this.desired, dt >= 0.2 ? 1 : 1 - Math.exp(-dt * 11));
    this.camera.lookAt(this.anchor);
  }
}
