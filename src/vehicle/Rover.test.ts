import { readFile } from 'node:fs/promises'
import RAPIER from '@dimforge/rapier3d-compat'
import { Scene } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { Rover } from './Rover'
import { RoverDynamics, type RoverInput } from './RoverDynamics'

const neutral: RoverInput = {throttle: 0, brake: 0, steer: 0, handbrake: false, boost: false}
const dt = 1 / 60
let world: RAPIER.World
let car: RoverDynamics
function drive(frames: number, controls: Partial<RoverInput> = {}) {
  const input = {...neutral, ...controls}
  let strongest = 0
  for (let n = 0; n < frames; n++) {
    car.step(dt, input)
    world.step()
    car.afterStep(dt)
    strongest = Math.max(strongest, car.impact)
  }
  car.interpolate(1)
  return strongest
}
beforeAll(async () => { await RAPIER.init() })
beforeEach(() => {
  world = new RAPIER.World({x: 0, y: -9.81, z: 0})
  world.timestep = dt
  world.createCollider(RAPIER.ColliderDesc.cuboid(200, 0.3, 400).setTranslation(0, -0.3, 0))
  car = new RoverDynamics(world)
  car.reset({x: 0, y: 0, z: 0, yaw: 0})
  drive(60)
})
afterEach(() => {
  vi.restoreAllMocks()
  car.dispose()
  world.free()
})
describe('four-wheel Rapier vehicle', () => {
  it('settles on four tyres and remains still on level ground', () => {
    expect(car.grounded).toBe(true)
    expect([...car.wheelContact]).toEqual([1, 1, 1, 1])
    expect(Math.abs(car.position.y)).toBeLessThan(0.035)
    expect(Math.abs(car.speed)).toBeLessThan(0.12)
  })
  it('accelerates north, turns right and reverses after braking', () => {
    drive(110, {throttle: 1})
    expect(car.speed).toBeGreaterThan(9)
    expect(car.position.z).toBeLessThan(-9)
    drive(55, {throttle: 1, steer: 1})
    expect(car.position.x).toBeGreaterThan(1.4)
    expect(car.yaw).toBeLessThan(-0.3)
    drive(200, {brake: 1})
    expect(car.speed).toBeLessThan(-3)
  })
  it('consumes boost and detects controlled handbrake drifts', () => {
    drive(110, {throttle: 1, boost: true})
    expect(car.boosting).toBe(true)
    expect(car.boost).toBeLessThan(.7)
    expect(car.speed).toBeGreaterThan(18)
    drive(15, { throttle: 1, steer: -.85, handbrake: true })
    expect(car.drifting).toBe(true)
    expect(car.braking).toBe(true)
  })
  it('collides with a wall, identifies an obstruction and recovers at the safe spawn', () => {
    world.createCollider(RAPIER.ColliderDesc.cuboid(10, 3, .3).setTranslation(0, 3, -20))
    expect(drive(650, {throttle: 1})).toBeGreaterThan(.3)
    expect(car.position.z).toBeGreaterThan(-20)
    expect(car.needsRecovery).toBe(true)
    car.reset({x: 9, y: 0, z: 10, yaw: Math.PI / 2})
    expect(car.needsRecovery).toBe(false)
    expect(car.position.x).toBeCloseTo(9)
    expect(car.position.z).toBeCloseTo(10)
    expect(car.yaw).toBeCloseTo(Math.PI/2)
    expect(car.speed).toBe(0)
    drive(90, {throttle: 1})
    expect(car.position.x).toBeLessThan(4)
  })
  it('asks for recovery after falling below the world', () => {
    car.reset({x: 230, y: -10, z: 0, yaw: 0})
    drive(2)
    expect(car.needsRecovery).toBe(true)
  })
  it('parses the shipping GLB and articulates the named wheel and lamp nodes', async () => {
    const buffer = new Uint8Array(await readFile(new URL('../../public/models/rover.glb', import.meta.url)))
    const gltf = await new GLTFLoader().parseAsync(buffer.buffer, '')
    vi.spyOn(GLTFLoader.prototype, 'loadAsync').mockResolvedValueOnce(gltf)
    car.dispose()
    const scene = new Scene()
    const rover = await Rover.create(world, scene, 'model')
    car = rover
    drive(65, {throttle: 1, steer: .45})
    rover.render(.7, dt, true)
    expect(rover.object.getObjectByName('WheelFL')?.rotation.x).not.toBe(0)
    expect(rover.object.getObjectByName('WheelFL')?.rotation.y).toBeLessThan(0)
    expect(rover.object.getObjectByName('BrakeLamps')).toBeDefined()
    expect(scene.children).toContain(rover.object)
    rover.dispose()
    expect(scene.children).toHaveLength(0)
  })
})
