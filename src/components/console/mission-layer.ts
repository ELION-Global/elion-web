// Mission geometry on the console scene: orbit rings, the transfer arc, burn
// markers and the spacecraft. Positions come from src/lib/mission.mjs.
//
// Orbital-plane convention: angle θ from +X towards −Z, i.e. prograde and
// eastward when seen from above the north pole (+Y).

import * as THREE from 'three'
import { Line2 } from 'three/examples/jsm/lines/Line2.js'
import { LineGeometry } from 'three/examples/jsm/lines/LineGeometry.js'
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js'
import { KM, type ConsoleScene } from './scene'
import { earthRotation, planMission, spacecraftState } from '@/lib/mission.mjs'

export type MissionPlan = ReturnType<typeof planMission>

// Lines are opaque (pre-darkened colours): transparent fat lines show bright
// 'beads' where their segments overlap.
const COLOR = {
  parking: new THREE.Color('#5d6b7a'),
  target: new THREE.Color('#aeb9c6'),
  open: new THREE.Color('#fbbf24'),
  transfer: new THREE.Color('#e0b85f'),
  spacecraft: new THREE.Color('#fff4d6'),
}

function planePoint(radiusKm: number, theta: number, inclination: number, target: THREE.Vector3): THREE.Vector3 {
  target.set(radiusKm * KM * Math.cos(theta), 0, -radiusKm * KM * Math.sin(theta))
  if (inclination !== 0) target.applyAxisAngle(new THREE.Vector3(1, 0, 0), inclination)
  return target
}

function circlePositions(radiusKm: number, inclination: number, segments = 256): number[] {
  const positions: number[] = []
  const point = new THREE.Vector3()
  for (let i = 0; i <= segments; i++) {
    planePoint(radiusKm, (i / segments) * Math.PI * 2, inclination, point)
    positions.push(point.x, point.y, point.z)
  }
  return positions
}

function transferPositions(plan: MissionPlan, segments = 200): number[] {
  const { r1, r2, raising } = plan
  const a = (r1 + r2) / 2
  const e = Math.abs(r2 - r1) / (r1 + r2)
  const p = a * (1 - e * e)
  const positions: number[] = []
  const point = new THREE.Vector3()
  for (let i = 0; i <= segments; i++) {
    const nu = raising ? (i / segments) * Math.PI : Math.PI + (i / segments) * Math.PI
    const radius = p / (1 + e * Math.cos(nu))
    planePoint(radius, raising ? nu : nu - Math.PI, 0, point)
    positions.push(point.x, point.y, point.z)
  }
  return positions
}

function makeLine(color: THREE.Color, width: number, dashed = false): Line2 {
  const material = new LineMaterial({
    color: color.getHex(),
    linewidth: width,
    transparent: false,
    dashed,
    dashSize: 1.2,
    gapSize: 0.9,
  })
  const line = new Line2(new LineGeometry(), material)
  line.renderOrder = 2
  return line
}

function setLine(line: Line2, positions: number[]) {
  line.geometry.dispose()
  const geometry = new LineGeometry()
  geometry.setPositions(positions)
  line.geometry = geometry
  line.computeLineDistances()
}

function glowTexture(): THREE.Texture {
  const size = 128
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const context = canvas.getContext('2d')!
  const gradient = context.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  gradient.addColorStop(0, 'rgba(255,244,214,1)')
  gradient.addColorStop(0.18, 'rgba(240,208,128,0.85)')
  gradient.addColorStop(0.45, 'rgba(224,184,95,0.25)')
  gradient.addColorStop(1, 'rgba(224,184,95,0)')
  context.fillStyle = gradient
  context.fillRect(0, 0, size, size)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

export type RingId = 'parking' | 'target'

export interface DragHandlers {
  /** Called continuously while a ring is dragged, with the new altitude (km). */
  onDrag: (ring: RingId, altitudeKm: number) => void
  onHover: (ring: RingId | null) => void
  onDragEnd: () => void
}

export interface MissionLayer {
  setPlan: (plan: MissionPlan) => void
  setDragHandlers: (handlers: DragHandlers) => void
  /** Re-fit the camera to the mission (after a resize or rotation). */
  reframe: () => void
  setTime: (seconds: number) => void
  /** Screen position (CSS px) of a world point, or null when behind the camera. */
  project: (world: THREE.Vector3) => { x: number; y: number } | null
  burnWorldPositions: () => THREE.Vector3[]
  spacecraftWorldPosition: () => THREE.Vector3
  dispose: () => void
}

export function createMissionLayer(consoleScene: ConsoleScene): MissionLayer {
  const { scene, camera, renderer, earth, controls } = consoleScene
  const group = new THREE.Group()
  scene.add(group)

  const parking = makeLine(COLOR.parking, 1.6)
  const target = makeLine(COLOR.target, 1.8)
  const transfer = makeLine(COLOR.transfer, 2.6)
  group.add(parking, target, transfer)

  // Comet trail behind the spacecraft: fades from gold into the background.
  const TRAIL_POINTS = 64
  const trailMaterial = new LineMaterial({ linewidth: 3.2, vertexColors: true, transparent: false })
  const trail = new Line2(new LineGeometry(), trailMaterial)
  trail.renderOrder = 3
  group.add(trail)
  const trailHead = new THREE.Color('#f0d080')
  const trailTail = new THREE.Color('#050810')
  let trailFrame = 0

  const glow = glowTexture()
  const spacecraft = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: glow, color: COLOR.spacecraft, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: false }),
  )
  spacecraft.scale.setScalar(0.045)
  spacecraft.renderOrder = 4
  group.add(spacecraft)

  const burnMarkers = [0, 1].map(() => {
    const marker = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: glow, color: COLOR.transfer, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: false, opacity: 0.9 }),
    )
    marker.scale.setScalar(0.03)
    marker.renderOrder = 3
    group.add(marker)
    return marker
  })

  let plan: MissionPlan | null = null
  let time = 0
  let pulse = 0
  const cameraGoal = new THREE.Vector3().copy(camera.position)
  let framing = false
  const scratch = new THREE.Vector3()

  // Distance at which a sphere of radius `extent` fits the tighter screen
  // dimension (portrait phones are width-limited), with a margin for the HUD.
  const framingDistance = (extent: number) => {
    const vertical = THREE.MathUtils.degToRad(camera.fov) / 2
    const horizontal = Math.atan(Math.tan(vertical) * camera.aspect)
    const limiting = Math.min(vertical, horizontal)
    return Math.max((extent * 1.2) / Math.sin(limiting), 22)
  }

  const updateResolution = () => {
    const size = renderer.getSize(new THREE.Vector2())
    for (const line of [parking, target, transfer, trail]) (line.material as LineMaterial).resolution.set(size.x, size.y)
  }
  updateResolution()

  const updateTrail = () => {
    if (!plan) return
    const span = plan.endTime * 0.05
    const positions: number[] = []
    const colors: number[] = []
    const point = new THREE.Vector3()
    const color = new THREE.Color()
    for (let i = 0; i < TRAIL_POINTS; i++) {
      const sampleTime = Math.max(0, time - (i / (TRAIL_POINTS - 1)) * span)
      const sample = spacecraftState(plan, sampleTime)
      const sampleInclination = sample.inclined && plan.planeChange ? (plan.planeChange.deg * Math.PI) / 180 : 0
      planePoint(sample.radius, sample.theta, sampleInclination, point)
      positions.push(point.x, point.y, point.z)
      color.copy(trailHead).lerp(trailTail, Math.pow(i / (TRAIL_POINTS - 1), 0.7))
      colors.push(color.r, color.g, color.b)
    }
    trail.geometry.dispose()
    const geometry = new LineGeometry()
    geometry.setPositions(positions)
    geometry.setColors(colors)
    trail.geometry = geometry
  }

  const placeSpacecraft = () => {
    if (!plan) return
    trailFrame = (trailFrame + 1) % 2
    if (trailFrame === 0) updateTrail()
    const state = spacecraftState(plan, time)
    const inclination = state.inclined && plan.planeChange ? (plan.planeChange.deg * Math.PI) / 180 : 0
    planePoint(state.radius, state.theta, inclination, spacecraft.position)
    earth.rotation.y = earthRotation(time)
  }

  const onFrame = (dt: number) => {
    pulse += dt
    const scale = 0.026 + 0.012 * (0.5 + 0.5 * Math.sin(pulse * 3))
    for (const marker of burnMarkers) marker.scale.setScalar(scale)
    if (framing) {
      camera.position.lerp(cameraGoal, Math.min(1, dt * 2.5))
      if (camera.position.distanceTo(cameraGoal) < 0.05) framing = false
    }
    updateResolution()
  }
  consoleScene.onFrame.add(onFrame)
  controls.addEventListener('start', () => {
    framing = false
  })

  // ── Direct manipulation: grab an orbit ring and drag it to a new altitude ──
  const canvas = renderer.domElement
  const raycaster = new THREE.Raycaster()
  const pointer = new THREE.Vector2()
  let handlers: DragHandlers | null = null
  let dragging: RingId | null = null
  let hovered: RingId | null = null
  const HIT_PX = 14

  const ringPlane = (ring: RingId) => {
    const inclination = ring === 'target' && plan?.planeChange ? (plan.planeChange.deg * Math.PI) / 180 : 0
    const normal = new THREE.Vector3(0, 1, 0).applyAxisAngle(new THREE.Vector3(1, 0, 0), inclination)
    return new THREE.Plane(normal, 0)
  }

  const ringRadiusKm = (ring: RingId) => (plan ? (ring === 'parking' ? plan.r1 : plan.r2) : 0)

  const screenDistanceToRing = (ring: RingId, x: number, y: number) => {
    if (!plan) return Infinity
    const inclination = ring === 'target' && plan.planeChange ? (plan.planeChange.deg * Math.PI) / 180 : 0
    const point = new THREE.Vector3()
    let best = Infinity
    for (let i = 0; i < 180; i++) {
      planePoint(ringRadiusKm(ring), (i / 180) * Math.PI * 2, inclination, point)
      // Ignore the part of the ring hidden behind Earth.
      const toCamera = camera.position.clone().sub(point)
      const occluded = new THREE.Ray(point, toCamera.normalize()).intersectsSphere(new THREE.Sphere(new THREE.Vector3(), 6.378))
      if (occluded) continue
      const screen = project(point)
      if (screen) best = Math.min(best, Math.hypot(screen.x - x, screen.y - y))
    }
    return best
  }

  const pickRing = (x: number, y: number): RingId | null => {
    const target = screenDistanceToRing('target', x, y)
    const parking = screenDistanceToRing('parking', x, y)
    if (Math.min(target, parking) > HIT_PX) return null
    return target <= parking ? 'target' : 'parking'
  }

  const altitudeAt = (ring: RingId, x: number, y: number) => {
    const rect = canvas.getBoundingClientRect()
    pointer.set((x / rect.width) * 2 - 1, -(y / rect.height) * 2 + 1)
    raycaster.setFromCamera(pointer, camera)
    const hit = new THREE.Vector3()
    if (!raycaster.ray.intersectPlane(ringPlane(ring), hit)) return null
    return hit.length() / KM - 6378.137
  }

  const highlight = (ring: RingId | null) => {
    ;(parking.material as LineMaterial).linewidth = ring === 'parking' ? 3.2 : 1.6
    ;(target.material as LineMaterial).linewidth = ring === 'target' ? 3.4 : 1.8
  }

  const localPoint = (event: PointerEvent) => {
    const rect = canvas.getBoundingClientRect()
    return { x: event.clientX - rect.left, y: event.clientY - rect.top }
  }

  const onPointerDown = (event: PointerEvent) => {
    const { x, y } = localPoint(event)
    const ring = pickRing(x, y)
    if (!ring) return
    // Take the gesture away from the camera controls.
    event.stopImmediatePropagation()
    dragging = ring
    framing = false
    controls.enabled = false
    canvas.setPointerCapture(event.pointerId)
    canvas.style.cursor = 'grabbing'
  }

  const onPointerMove = (event: PointerEvent) => {
    const { x, y } = localPoint(event)
    if (dragging) {
      const altitude = altitudeAt(dragging, x, y)
      if (altitude !== null && handlers) handlers.onDrag(dragging, altitude)
      return
    }
    const ring = pickRing(x, y)
    if (ring !== hovered) {
      hovered = ring
      highlight(ring)
      canvas.style.cursor = ring ? 'grab' : ''
      handlers?.onHover(ring)
    }
  }

  const onPointerUp = (event: PointerEvent) => {
    if (!dragging) return
    dragging = null
    controls.enabled = true
    canvas.releasePointerCapture?.(event.pointerId)
    canvas.style.cursor = hovered ? 'grab' : ''
    framing = true
    handlers?.onDragEnd()
  }

  canvas.addEventListener('pointerdown', onPointerDown, { capture: true })
  canvas.addEventListener('pointermove', onPointerMove)
  canvas.addEventListener('pointerup', onPointerUp)
  canvas.addEventListener('pointercancel', onPointerUp)

  function project(world: THREE.Vector3) {
    scratch.copy(world).project(camera)
    if (scratch.z > 1) return null
    const size = renderer.getSize(new THREE.Vector2())
    return { x: ((scratch.x + 1) / 2) * size.x, y: ((1 - scratch.y) / 2) * size.y }
  }

  return {
    setPlan(next) {
      const first = plan === null
      plan = next
      const inclination = next.planeChange ? (next.planeChange.deg * Math.PI) / 180 : 0
      setLine(parking, circlePositions(next.spec.fromKm + 6378.137, 0))
      setLine(target, circlePositions(next.spec.toKm + 6378.137, inclination))
      setLine(transfer, transferPositions(next))
      const targetMaterial = target.material as LineMaterial
      targetMaterial.dashed = next.planeChange !== null
      targetMaterial.color.copy(next.planeChange ? COLOR.open : COLOR.target)
      targetMaterial.needsUpdate = true
      planePoint(next.r1, 0, 0, burnMarkers[0].position)
      planePoint(next.r2, Math.PI, 0, burnMarkers[1].position)

      // Frame the whole mission, keeping the user's viewing direction.
      const direction = first ? new THREE.Vector3(0.42, 0.52, 0.74).normalize() : camera.position.clone().normalize()
      cameraGoal.copy(direction.multiplyScalar(framingDistance(Math.max(next.r1, next.r2) * KM)))
      if (first) camera.position.copy(cameraGoal)
      else if (!dragging) framing = true
      placeSpacecraft()
    },
    setTime(seconds) {
      time = seconds
      placeSpacecraft()
    },
    project,
    setDragHandlers(next) {
      handlers = next
    },
    reframe() {
      if (!plan || dragging) return
      cameraGoal.copy(camera.position.clone().normalize().multiplyScalar(framingDistance(Math.max(plan.r1, plan.r2) * KM)))
      framing = true
    },
    burnWorldPositions: () => burnMarkers.map((marker) => marker.position),
    spacecraftWorldPosition: () => spacecraft.position,
    dispose() {
      canvas.removeEventListener('pointerdown', onPointerDown, { capture: true })
      canvas.removeEventListener('pointermove', onPointerMove)
      canvas.removeEventListener('pointerup', onPointerUp)
      canvas.removeEventListener('pointercancel', onPointerUp)
      consoleScene.onFrame.delete(onFrame)
      scene.remove(group)
      glow.dispose()
    },
  }
}
