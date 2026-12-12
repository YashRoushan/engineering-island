import {
  AdditiveBlending, BufferAttribute, BufferGeometry, Color, ConeGeometry, DataTexture, DoubleSide,
  DynamicDrawUsage, Group, LinearFilter, Mesh, MeshBasicMaterial, PlaneGeometry,
  Points, RGBAFormat, Scene, ShaderMaterial, Sprite, SpriteMaterial, Vector3,
} from 'three'
import { RoverDynamics, WHEEL_RADIUS, WHEELS } from './RoverDynamics'

const DUST_COUNT = 36
const MARK_COUNT = 100
const MARK_TTL = 12
const OFF = -999

function glowTexture() {
  const size = 48
  const data = new Uint8Array(size * size * 4)
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = (x + 0.5) / size * 2 - 1
    const v = (y + 0.5) / size * 2 - 1
    const fade = Math.max(0, 1 - (u * u + v * v))
    const i = (y * size + x) * 4
    data[i] = data[i + 1] = data[i + 2] = 255
    data[i + 3] = Math.round(255 * fade ** 1.4)
  }
  const texture = new DataTexture(data, size, size, RGBAFormat)
  texture.minFilter = LinearFilter
  texture.magFilter = LinearFilter
  texture.needsUpdate = true
  return texture
}

const fragmentDust = `
  varying float strength;
  uniform vec3 tint;
  void main() {
    vec2 p = gl_PointCoord - .5;
    float alpha = max(0., 1. - 4. * dot(p, p)) * strength;
    if (alpha < .01) discard;
    gl_FragColor = vec4(tint, alpha * .45);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`

/** Fixed world-space pools for contact marks and dust, reused for the entire drive. */
export class RoverEffects {
  private readonly root = new Group()
  private readonly blobMap = glowTexture()
  private readonly blob = new Mesh(new PlaneGeometry(3.65, 5.72), new MeshBasicMaterial({
    color: 0x091417, map: this.blobMap, transparent: true, opacity: 0.77, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
  }))
  private readonly tailGlow = new SpriteMaterial({
    map: this.blobMap, color: 0xff3021, transparent: true, blending: AdditiveBlending, depthWrite: false, toneMapped: false,
  })
  private readonly jetGeometry = new ConeGeometry(0.112, 1.07, 5, 1, true)
  private readonly jetMaterial = new MeshBasicMaterial({color: 0xff9e52, transparent: true, opacity: 0.85, blending: AdditiveBlending, depthWrite: false, toneMapped: false})
  private readonly exhaust: Mesh[] = []
  private readonly positions = new Float32Array(DUST_COUNT * 3)
  private readonly births = new Float32Array(DUST_COUNT).fill(OFF)
  private readonly dustGeo = new BufferGeometry()
  private readonly dustMaterial = new ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { clock: { value: 0 }, tint: { value: new Color(0xe2b482) }, spray: { value: 0 } },
    vertexShader: `
      attribute float born;
      uniform float clock, spray;
      varying float strength;
      void main() {
        float age = clock - born;
        vec3 p = position + vec3(.57*sin(born*13.), .68 + spray*(1.8-4.*age), .50*cos(born*18.)) * age;
        vec4 mv = modelViewMatrix * vec4(p,1.);
        strength = clamp(1.-age / mix(.95,.50,spray),0.,1.) * (1.-.22*spray);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp((3.+age*5.) * 11. / max(1.,-mv.z),1.,24.);
      }`,
    fragmentShader: fragmentDust,
  })
  private readonly strips = new Float32Array(MARK_COUNT * 18)
  private readonly stripTimes = new Float32Array(MARK_COUNT * 6).fill(OFF)
  private readonly stripsGeo = new BufferGeometry()
  private readonly stripMaterial = new ShaderMaterial({
    uniforms: { clock: {value: 0}, tint: {value: new Color(0x283439)} },
    transparent: true, depthWrite: false, side: DoubleSide, polygonOffset:true, polygonOffsetFactor:-3, polygonOffsetUnits:-3,
    vertexShader: `
      attribute float born;
      varying float strength;
      uniform float clock;
      void main() {
        strength = clamp((${MARK_TTL.toFixed(1)}-(clock-born))/2.,0.,1.);
        gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      varying float strength;
      uniform vec3 tint;
      void main() {
        if(strength < .01) discard;
        gl_FragColor=vec4(tint,strength*.52);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  private readonly previousContacts = [new Vector3(),new Vector3()]
  private readonly contact = new Vector3()
  private readonly side = new Vector3()
  private connected = false
  private dustCursor = 0
  private markCursor = 0
  private clock = 0
  private nextDust = 0
  private nextMark = 0

  constructor(private readonly scene: Scene, owner: Group) {
    const dynamic = (a: Float32Array, n: number) => new BufferAttribute(a,n).setUsage(DynamicDrawUsage)
    this.dustGeo.setAttribute('position', dynamic(this.positions,3))
    this.dustGeo.setAttribute('born',dynamic(this.births,1))
    this.stripsGeo.setAttribute('position',dynamic(this.strips,3))
    this.stripsGeo.setAttribute('born',dynamic(this.stripTimes,1))
    const points = new Points(this.dustGeo, this.dustMaterial)
    const stripes = new Mesh(this.stripsGeo, this.stripMaterial)
    points.frustumCulled = stripes.frustumCulled = false
    this.root.add(points,stripes)
    scene.add(this.root)
    this.blob.rotation.x = -Math.PI/2
    this.blob.renderOrder = 1
    owner.add(this.blob)
    for (const x of [-.779,.779]) {
      const glow = new Sprite(this.tailGlow)
      glow.scale.set(.48,.36,1)
      glow.position.set(x,1.082,1.89)
      owner.getObjectByName('Chassis')?.add(glow)
    }
    for (const x of [-.56,.56]) {
      const jet = new Mesh(this.jetGeometry, this.jetMaterial)
      jet.rotation.x = Math.PI/2
      jet.position.set(x,.60,2.25)
      jet.visible = false
      this.exhaust.push(jet)
      owner.add(jet)
    }
  }

  reset() { this.connected = false }

  update(dt: number, car: RoverDynamics, reduced: boolean, wet: boolean, headlights: boolean) {
    this.clock += dt
    this.dustMaterial.uniforms.clock.value = this.clock
    this.stripMaterial.uniforms.clock.value = this.clock
    this.tailGlow.opacity = car.braking ? .64 : headlights ? .25 : 0
    this.blob.visible = car.grounded
    this.blob.position.y = (car.wheelHeight[0]+car.wheelHeight[1]+car.wheelHeight[2]+car.wheelHeight[3])/4 - WHEEL_RADIUS + 0.03
    for (const jet of this.exhaust) {
      jet.visible = car.boosting
      if (jet.visible) jet.scale.y = reduced ? .67 : .76 + .24*Math.sin(this.clock*31 + jet.position.x)
    }
    const skid = car.drifting && car.grounded && !reduced && !wet && car.offRoad < .5
    const dust = (wet || car.offRoad > .12) && car.grounded && Math.abs(car.speed)>3 && !reduced
    this.dustMaterial.uniforms.tint.value.set(wet ? 0xaac7da : 0xd1b282)
    this.dustMaterial.uniforms.spray.value = wet ? 1 : 0
    if (!skid) this.connected = false
    const addDust = dust && this.clock >= this.nextDust
    const addMark = skid && this.clock >= this.nextMark
    if (!addDust && !addMark) return
    this.side.set(.112,0,0).applyQuaternion(car.renderQuaternion)
    for (let i=0; i<2; i++) {
      const wheel=WHEELS[i+2]
      this.contact.set(wheel.x,car.wheelHeight[i+2]-WHEEL_RADIUS+.026,wheel.z).applyQuaternion(car.renderQuaternion).add(car.position)
      if (addDust) {
        const dst=this.dustCursor++ % DUST_COUNT
        this.contact.toArray(this.positions,dst*3)
        this.births[dst]=this.clock
      }
      if (addMark && this.connected) {
        const last=this.previousContacts[i]
        const dist=last.distanceToSquared(this.contact)
        if (dist>.004 && dist<16) this.mark(last, this.contact)
      }
      if (addMark) this.previousContacts[i].copy(this.contact)
    }
    if (addDust) {
      this.dustGeo.attributes.position.needsUpdate = true
      this.dustGeo.attributes.born.needsUpdate = true
      this.nextDust = this.clock + (wet ? .033 : .071)
    }
    if (addMark) {
      this.connected = true
      this.stripsGeo.attributes.position.needsUpdate = true
      this.stripsGeo.attributes.born.needsUpdate = true
      this.nextMark = this.clock + .035
    }
  }

  private mark(a: Vector3, b: Vector3) {
    const slot = this.markCursor++ % MARK_COUNT
    const base = slot*18
    for (let i=0; i<6; i++) {
      const p=i===0||i===1||i===3 ? a : b
      const s=i===0||i===3||i===5 ? -1 : 1
      this.strips[base+i*3]=p.x+s*this.side.x
      this.strips[base+i*3+1]=p.y+s*this.side.y
      this.strips[base+i*3+2]=p.z+s*this.side.z
      this.stripTimes[slot*6+i]=this.clock
    }
  }

  dispose() {
    this.scene.remove(this.root)
    this.tailGlow.dispose()
    this.blobMap.dispose()
    this.blob.geometry.dispose()
    this.blob.material.dispose()
    this.jetGeometry.dispose()
    this.jetMaterial.dispose()
    this.dustGeo.dispose()
    this.dustMaterial.dispose()
    this.stripsGeo.dispose()
    this.stripMaterial.dispose()
  }
}
