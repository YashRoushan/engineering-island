import RAPIER from '@dimforge/rapier3d-compat'
import { MathUtils, Quaternion, Vector3 } from 'three'

export interface RoverInput {
  throttle: number
  brake: number
  /** Left is -1, right is +1. */
  steer: number
  handbrake: boolean
  boost: boolean
}
export interface RoverSpawn {
  x: number
  /** Height of the road at the spawn point. */
  y: number
  z: number
  /** Three.js rotation around +Y. Zero points towards -Z. */
  yaw: number
}

export const WHEELS = [
  { name: 'WheelFL', x: -0.985, z: -1.17, front: true },
  { name: 'WheelFR', x: 0.985, z: -1.17, front: true },
  { name: 'WheelRL', x: -0.985, z: 1.13, front: false },
  { name: 'WheelRR', x: 0.985, z: 1.13, front: false },
] as const
const UP = new Vector3(0, 1, 0)
const ZERO = new Vector3()
const MOUNT_Y = 0.22
const REST_LENGTH = 0.954
const CAST_LENGTH = REST_LENGTH + 0.16
const CENTRE_HEIGHT = 0.64
export const WHEEL_RADIUS = 0.458
export const BOOST_TOP_SPEED = 33
export const CRUISE_TOP_SPEED = 24

/** Fixed-step four-point spring/damper suspension and arcade tyre forces. */
export class RoverDynamics {
  readonly body: RAPIER.RigidBody
  /** Interpolated asset origin at wheel-contact level. */
  readonly position = new Vector3()
  readonly renderQuaternion = new Quaternion()
  readonly wheelHeight = new Float32Array(4).fill(WHEEL_RADIUS)
  readonly priorWheelHeight = new Float32Array(4).fill(WHEEL_RADIUS)
  readonly wheelContact = new Uint8Array(4)
  readonly velocity = new Vector3()
  yaw = 0
  speed = 0
  steerAngle = 0
  boost = 1
  boosting = false
  drifting = false
  braking = false
  grounded = false
  impact = 0
  needsRecovery = false

  private readonly lastPosition = new Vector3()
  private readonly nextPosition = new Vector3()
  private readonly lastRotation = new Quaternion()
  private readonly nextRotation = new Quaternion()
  private readonly up = new Vector3()
  private readonly forward = new Vector3()
  private readonly right = new Vector3()
  private readonly normal = new Vector3()
  private readonly contactNormal = new Vector3()
  private readonly offset = new Vector3()
  private readonly mount = new Vector3()
  private readonly force = new Vector3()
  private readonly angular = new Vector3()
  private readonly beforeCollision = new Vector3()
  private readonly ray = new RAPIER.Ray(new Vector3(), new Vector3(0, -1, 0))
  private overturnedFor = 0
  private stuckFor = 0
  private boostLock = false

  constructor(protected readonly world: RAPIER.World) {
    this.body = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setCcdEnabled(true)
      .setCanSleep(false).setLinearDamping(0.025).setAngularDamping(2.4).setAdditionalSolverIterations(2))
    // A dense chassis and light cab keep mass low while the cab still hits obstacles.
    world.createCollider(RAPIER.ColliderDesc.roundCuboid(0.85, 0.29, 1.79, 0.10)
      .setTranslation(0, 0.13, 0).setFriction(0.25).setRestitution(0.04).setMass(680), this.body)
    world.createCollider(RAPIER.ColliderDesc.roundCuboid(0.73, 0.34, 1.00, 0.08)
      .setTranslation(0, 0.90, 0.51).setFriction(0.3).setRestitution(0.03).setMass(26), this.body)
  }

  reset(spawn: RoverSpawn) {
    this.nextPosition.set(spawn.x, spawn.y + CENTRE_HEIGHT + 0.025, spawn.z)
    this.nextRotation.setFromAxisAngle(UP, spawn.yaw)
    this.body.setTranslation(this.nextPosition, true)
    this.body.setRotation(this.nextRotation, true)
    this.stop()
    this.lastPosition.copy(this.nextPosition)
    this.lastRotation.copy(this.nextRotation)
    this.wheelHeight.fill(WHEEL_RADIUS)
    this.priorWheelHeight.fill(WHEEL_RADIUS)
    this.wheelContact.fill(0)
    this.boosting = this.drifting = this.grounded = this.braking = false
    this.impact = this.overturnedFor = this.stuckFor = this.steerAngle = 0
    this.needsRecovery = false
    this.yaw = spawn.yaw
    this.interpolate(1)
  }

  stop() {
    this.body.setLinvel(ZERO, true)
    this.body.setAngvel(ZERO, true)
    this.body.resetForces(true)
    this.body.resetTorques(true)
    this.velocity.set(0, 0, 0)
    this.beforeCollision.set(0, 0, 0)
    this.speed = 0
    this.boosting = this.drifting = false
  }

  private springForces(dt: number, mass: number) {
    let contacts = 0
    this.normal.set(0, 0, 0)
    for (let i = 0; i < WHEELS.length; i++) {
      const wheel = WHEELS[i]
      this.offset.set(wheel.x * 0.91, MOUNT_Y, wheel.z).applyQuaternion(this.nextRotation)
      this.mount.copy(this.nextPosition).add(this.offset)
      this.ray.origin.x = this.mount.x
      this.ray.origin.y = this.mount.y
      this.ray.origin.z = this.mount.z
      this.ray.dir.x = -this.up.x
      this.ray.dir.y = -this.up.y
      this.ray.dir.z = -this.up.z
      const hit = this.world.castRayAndGetNormal(this.ray, CAST_LENGTH, true, RAPIER.QueryFilterFlags.EXCLUDE_SENSORS, undefined, undefined, this.body)
      this.wheelContact[i] = 0
      this.wheelHeight[i] = 0.32
      if (!hit || hit.normal.y < 0.43 || this.up.y < 0.4) continue
      const length = hit.timeOfImpact
      this.wheelHeight[i] = MathUtils.clamp(CENTRE_HEIGHT + MOUNT_Y - length + WHEEL_RADIUS, 0.32, 0.66)
      if (length > REST_LENGTH + 0.025) continue
      contacts++
      this.wheelContact[i] = 1
      this.contactNormal.copy(hit.normal).normalize()
      this.normal.add(this.contactNormal)
      const normalSpeed = this.force.crossVectors(this.angular, this.offset).add(this.velocity).dot(this.contactNormal)
      const support = MathUtils.clamp(105 * (REST_LENGTH - length) - 12 * normalSpeed, 0, 48)
      this.force.copy(this.contactNormal).multiplyScalar(support * mass * 0.25 * dt)
      this.body.applyImpulseAtPoint(this.force, this.mount, true)
    }
    this.grounded = contacts >= 2
    if (contacts) this.normal.normalize()
    else this.normal.copy(UP)
    return contacts
  }

  /** Call immediately before world.step(). */
  step(dt: number, input: RoverInput) {
    this.lastPosition.copy(this.nextPosition)
    this.lastRotation.copy(this.nextRotation)
    this.priorWheelHeight.set(this.wheelHeight)
    this.velocity.copy(this.body.linvel())
    this.angular.copy(this.body.angvel())
    this.up.set(0, 1, 0).applyQuaternion(this.nextRotation)
    const mass = this.body.mass()
    const contacts = this.springForces(dt, mass)
    this.forward.set(0, 0, -1).applyQuaternion(this.nextRotation)
    this.right.crossVectors(this.forward, this.normal).normalize()
    this.forward.crossVectors(this.normal, this.right).normalize()
    const forwardSpeed = this.velocity.dot(this.forward)
    const sideSpeed = this.velocity.dot(this.right)
    const steering = MathUtils.clamp(input.steer, -1, 1)
    const throttle = MathUtils.clamp(input.throttle, 0, 1)
    const brake = MathUtils.clamp(input.brake, 0, 1)
    const speed = Math.abs(forwardSpeed)

    if (!input.boost || this.boost > 0.28) this.boostLock = false
    this.boosting = input.boost && !this.boostLock && this.boost > 0.005 && throttle > 0.15 && forwardSpeed >= -0.3 && this.grounded
    this.boost = MathUtils.clamp(this.boost + dt * (this.boosting ? -0.255 : 0.10), 0, 1)
    if (this.boost < 0.006 && this.boosting) this.boostLock = true
    const steerLimit = MathUtils.lerp(0.56, 0.235, Math.min(1, speed / CRUISE_TOP_SPEED))
    this.steerAngle = MathUtils.damp(this.steerAngle, -steering * steerLimit, 9, dt)
    this.braking = input.handbrake || (brake > 0.05 && forwardSpeed >= -0.2) || (throttle > 0.05 && forwardSpeed < -0.7)
    this.drifting = this.grounded && input.handbrake && speed > 4 && (Math.abs(steering) > 0.15 || Math.abs(sideSpeed) > 1.7)

    if (contacts) {
      const grip = Math.min(1, contacts / 3)
      const limit = this.boosting ? BOOST_TOP_SPEED : CRUISE_TOP_SPEED
      let drive = 0
      if (throttle && !brake) {
        drive = forwardSpeed < -0.6 ? 16 * throttle :
          (this.boosting ? 18 : 10.7) * throttle * MathUtils.clamp((limit - forwardSpeed) / 5.25, 0, 1)
      }
      if (brake) {
        drive = forwardSpeed > 0.45 ? -17 * brake :
          -6.5 * brake * MathUtils.clamp((7.5 + forwardSpeed) / 2.5, 0, 1)
      }
      const coast = throttle || brake ? 0.08 : 1.30
      const rolling = Math.sign(forwardSpeed) * Math.min(speed / dt, coast + 0.10 * speed + 0.0016 * speed * speed)
      const handDrag = input.handbrake ? Math.sign(forwardSpeed) * Math.min(speed / dt, 5.1) : 0
      const lateralGrip = input.handbrake && speed > 3 ? 2.2 : 9.5
      const lateral = MathUtils.clamp(-sideSpeed * (1 - Math.exp(-lateralGrip * dt)) / dt, -18, 18)
      this.force.copy(this.forward).multiplyScalar(drive - rolling - handDrag).addScaledVector(this.right, lateral)
      this.body.applyImpulse(this.force.multiplyScalar(mass * dt * grip), true)
      const yaw = MathUtils.clamp(forwardSpeed * Math.tan(this.steerAngle) / 2.85, -1.5, 1.5) * (this.drifting ? 1.16 : 1)
      this.angular.addScaledVector(this.normal, (yaw - this.angular.dot(this.normal)) * (1 - Math.exp(-8.8 * dt)) * grip)
      this.body.setAngvel(this.angular, true)
    }
    const stuck = this.grounded && (throttle > 0.65 || brake > 0.65) && !input.handbrake && speed < 0.46
    this.stuckFor = stuck ? this.stuckFor + dt : 0
    this.beforeCollision.copy(this.body.linvel())
  }

  /** Read the solver's transforms and the actual contact-induced velocity impulse. */
  afterStep(dt: number) {
    this.nextPosition.copy(this.body.translation())
    this.nextRotation.copy(this.body.rotation()).normalize()
    this.velocity.copy(this.body.linvel())
    this.forward.set(0, 0, -1).applyQuaternion(this.nextRotation)
    this.speed = this.forward.dot(this.velocity)
    this.yaw = Math.atan2(-this.forward.x, -this.forward.z)
    const delta = Math.hypot(this.velocity.x - this.beforeCollision.x, this.velocity.z - this.beforeCollision.z)
    this.impact = Math.max(0, this.impact - dt * 2.8, MathUtils.clamp((delta - 1.6) / 10, 0, 1))
    this.up.set(0, 1, 0).applyQuaternion(this.nextRotation)
    this.overturnedFor = this.up.y < 0.32 ? this.overturnedFor + dt : 0
    this.needsRecovery = this.nextPosition.y < -9 || this.overturnedFor > 2.15 || this.stuckFor > 4.6
  }

  interpolate(alpha: number) {
    this.renderQuaternion.slerpQuaternions(this.lastRotation, this.nextRotation, alpha)
    this.position.lerpVectors(this.lastPosition, this.nextPosition, alpha)
    this.up.set(0, 1, 0).applyQuaternion(this.renderQuaternion)
    this.position.addScaledVector(this.up, -CENTRE_HEIGHT)
  }
  dispose() { this.world.removeRigidBody(this.body) }
}
