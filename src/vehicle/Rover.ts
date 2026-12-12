import type RAPIER from '@dimforge/rapier3d-compat'
import { BufferGeometry, Group, Material, MathUtils, Mesh, MeshStandardMaterial, Object3D, Scene, SpotLight } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { RoverDynamics, WHEEL_RADIUS, WHEELS, type RoverSpawn } from './RoverDynamics'
import { RoverEffects } from './RoverEffects'
import { nearestRoad } from '../data/world'
import type { SkyUniforms } from '../game/Sky'
import { glazing } from '../world/glazing'
export type { RoverInput, RoverSpawn } from './RoverDynamics'
export { BOOST_TOP_SPEED, CRUISE_TOP_SPEED } from './RoverDynamics'

/** Links the simulated chassis to the four independently sprung wheels in the GLB. */
export class Rover extends RoverDynamics {
  readonly object: Group
  private readonly chassis: Object3D
  private readonly wheels: Object3D[]
  private readonly headLens: MeshStandardMaterial
  private readonly brakeLens: MeshStandardMaterial
  private readonly wiper: Object3D
  private wiperTime = 0
  private readonly headlight = new SpotLight(0xffdf9d, 0, 42, 0.52, 0.48, 1.65)
  private readonly effects: RoverEffects
  private readonly geometry = new Set<BufferGeometry>()
  private readonly materials = new Set<Material>()
  private readonly wheelAngles = new Float32Array(4)
  private disposed = false

  static async create(world: RAPIER.World, scene: Scene, modelUrl = `${import.meta.env.BASE_URL}models/rover.glb?v=2`) {
    const { scene: model } = await new GLTFLoader().loadAsync(modelUrl)
    return new Rover(world, scene, model)
  }

  private constructor(world: RAPIER.World, private readonly scene: Scene, model: Group) {
    super(world, (x, z) => nearestRoad(x, z).edge)
    this.object = model
    this.object.name = 'Cape Runner'
    const named = (name: string) => {
      const part = model.getObjectByName(name)
      if (!part) throw new Error(`Missing rover model part: ${name}`)
      return part
    }
    this.chassis = named('Chassis')
    this.wiper = named('RearWiper')
    this.wiper.rotation.x = -Math.atan2(.084, .436)
    this.wheels = WHEELS.map(wheel => named(wheel.name))
    this.headLens = (named('Headlamps') as Mesh<BufferGeometry, MeshStandardMaterial>).material
    this.brakeLens = (named('BrakeLamps') as Mesh<BufferGeometry, MeshStandardMaterial>).material
    this.object.traverse(part => {
      if (!(part instanceof Mesh)) return
      part.castShadow = part.receiveShadow = true
      this.geometry.add(part.geometry)
      const items: Material[] = Array.isArray(part.material) ? part.material : [part.material]
      for (const material of items) this.materials.add(material)
    })
    this.headlight.position.set(0, 1.11, -2.09)
    this.headlight.target.position.set(0, -0.45, -14)
    this.object.add(this.headlight, this.headlight.target)
    this.effects = new RoverEffects(scene, this.object)
    scene.add(this.object)
    this.reset({x: 0, y: 0, z: 0, yaw: 0})
  }

  setSky(sky: SkyUniforms) {
    if (this.chassis instanceof Mesh && this.chassis.material instanceof MeshStandardMaterial) {
      this.chassis.material.roughness = .52
      glazing(this.chassis.material, sky, true)
    }
  }

  override reset(spawn: RoverSpawn) {
    super.reset(spawn)
    this.effects.reset()
    this.wheelAngles.fill(0)
    this.chassis.rotation.set(0, 0, 0)
    this.object.position.copy(this.position)
    this.object.quaternion.copy(this.renderQuaternion)
  }

  render(alpha: number, dt: number, headlights: boolean, reducedMotion = false, wet = false) {
    const elapsed = MathUtils.clamp(dt, 0, 0.10)
    const fraction = MathUtils.clamp(alpha, 0, 1)
    this.interpolate(fraction)
    this.object.position.copy(this.position)
    this.object.quaternion.copy(this.renderQuaternion)
    const curvature = Math.tan(this.steerAngle) / (WHEELS[2].z - WHEELS[0].z)
    for (let i = 0; i < WHEELS.length; i++) {
      const wheel = this.wheels[i]
      wheel.position.y = MathUtils.lerp(this.priorWheelHeight[i], this.wheelHeight[i], fraction)
      // Both front tyres should describe arcs around the same centre of rotation.
      const radiusRatio = 1 + WHEELS[i].x * curvature
      const angle = WHEELS[i].front ? Math.atan(Math.tan(this.steerAngle) / radiusRatio) : 0
      const distance = this.speed * elapsed * radiusRatio / Math.cos(angle)
      this.wheelAngles[i] = (this.wheelAngles[i] - distance / WHEEL_RADIUS) % (2 * Math.PI)
      wheel.rotation.set(this.wheelAngles[i], angle, 0, 'YXZ')
    }
    const roll = reducedMotion ? 0 : this.lateralAcceleration * .005
    const pitch = reducedMotion ? 0 : MathUtils.clamp(this.acceleration * .004, -.048, .04)
    this.chassis.rotation.x = MathUtils.damp(this.chassis.rotation.x, pitch, 7, elapsed)
    this.chassis.rotation.z = MathUtils.damp(this.chassis.rotation.z, roll, 8, elapsed)
    // Rotate in the plane of the rear window. Park briefly between sweeps.
    this.wiperTime = wet && !reducedMotion ? (this.wiperTime + elapsed) % 1.65 : 0
    this.wiper.rotation.z = .76 * (Math.cos(Math.min(1, this.wiperTime / 1.25) * Math.PI * 2) - 1)
    this.headLens.emissiveIntensity = headlights ? 3.6 : 0.23
    this.brakeLens.emissiveIntensity = this.braking ? 8.5 : headlights ? 3.3 : 0.35
    this.headlight.intensity = headlights ? 105 : 0
    this.effects.update(elapsed, this, reducedMotion, wet, headlights)
  }

  override dispose() {
    if (this.disposed) return
    this.disposed = true
    this.scene.remove(this.object)
    this.effects.dispose()
    this.headlight.dispose()
    for (const mesh of this.geometry) mesh.dispose()
    for (const material of this.materials) material.dispose()
    super.dispose()
  }
}
