import type RAPIER from '@dimforge/rapier3d-compat'
import { BufferGeometry, Group, Material, MathUtils, Mesh, MeshStandardMaterial, Object3D, Scene, SpotLight } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { RoverDynamics, WHEEL_RADIUS, WHEELS, type RoverSpawn } from './RoverDynamics'
import { RoverEffects } from './RoverEffects'
export type { RoverInput, RoverSpawn } from './RoverDynamics'
export { BOOST_TOP_SPEED, CRUISE_TOP_SPEED } from './RoverDynamics'

/** Links the simulated chassis to the four independently sprung wheels in the GLB. */
export class Rover extends RoverDynamics {
  readonly object: Group
  private readonly chassis: Object3D
  private readonly wheels: Object3D[]
  private readonly headLens: MeshStandardMaterial
  private readonly brakeLens: MeshStandardMaterial
  private readonly headlight = new SpotLight(0xffdf9d, 0, 42, 0.52, 0.48, 1.65)
  private readonly effects: RoverEffects
  private readonly geometry = new Set<BufferGeometry>()
  private readonly materials = new Set<Material>()
  private wheelAngle = 0
  private disposed = false

  static async create(world: RAPIER.World, scene: Scene, modelUrl = `${import.meta.env.BASE_URL}models/rover.glb`) {
    const { scene: model } = await new GLTFLoader().loadAsync(modelUrl)
    return new Rover(world, scene, model)
  }

  private constructor(world: RAPIER.World, private readonly scene: Scene, model: Group) {
    super(world)
    this.object = model
    this.object.name = 'Cape Runner'
    const named = (name: string) => {
      const part = model.getObjectByName(name)
      if (!part) throw new Error(`Missing rover model part: ${name}`)
      return part
    }
    this.chassis = named('Chassis')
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
    this.headlight.position.set(0, 1.23, -1.7)
    this.headlight.target.position.set(0, -0.30, -17)
    this.object.add(this.headlight, this.headlight.target)
    this.effects = new RoverEffects(scene, this.object)
    scene.add(this.object)
    this.reset({x: 0, y: 0, z: 0, yaw: 0})
  }

  override reset(spawn: RoverSpawn) {
    super.reset(spawn)
    this.effects.reset()
    this.wheelAngle = 0
    this.chassis.rotation.set(0, 0, 0)
    this.object.position.copy(this.position)
    this.object.quaternion.copy(this.renderQuaternion)
  }

  render(alpha: number, dt: number, headlights: boolean, reducedMotion = false, isDirt = false) {
    const elapsed = MathUtils.clamp(dt, 0, 0.10)
    const fraction = MathUtils.clamp(alpha, 0, 1)
    this.interpolate(fraction)
    this.object.position.copy(this.position)
    this.object.quaternion.copy(this.renderQuaternion)
    this.wheelAngle = (this.wheelAngle - this.speed * elapsed / WHEEL_RADIUS) % (2 * Math.PI)
    for (let i = 0; i < WHEELS.length; i++) {
      const wheel = this.wheels[i]
      wheel.position.y = MathUtils.lerp(this.priorWheelHeight[i], this.wheelHeight[i], fraction)
      wheel.rotation.set(this.wheelAngle, WHEELS[i].front ? this.steerAngle : 0, 0, 'YXZ')
    }
    const roll = reducedMotion ? 0 : MathUtils.clamp(-this.steerAngle * this.speed * 0.012, -0.06, 0.06)
    this.chassis.rotation.z = MathUtils.damp(this.chassis.rotation.z, roll, 8, elapsed)
    this.headLens.emissiveIntensity = headlights ? 3.6 : 0.23
    this.brakeLens.emissiveIntensity = this.braking ? 5.1 : headlights ? 1.3 : 0.35
    this.headlight.intensity = headlights ? 53 : 0
    this.effects.update(elapsed, this, reducedMotion, isDirt)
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
