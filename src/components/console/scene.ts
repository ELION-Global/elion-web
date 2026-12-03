// Three.js scene for the ELION Mission Console. Kept outside React: the React
// component owns the UI, this module owns the GPU.
//
// Scale: 1 scene unit = 1 000 km. Y is up (Earth's north pole); orbits lie in
// the X–Z plane (equatorial) unless inclined.

import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { asset } from '@/lib/constants'

export const KM = 1 / 1000
export const EARTH_RADIUS_KM = 6378.137

const COLORS = {
  background: new THREE.Color('#050810'),
  ocean: new THREE.Color('#1b5a86'),
  oceanDeep: new THREE.Color('#06182a'),
  land: new THREE.Color('#6d8296'),
  coast: new THREE.Color('#e0b85f'),
  grid: new THREE.Color('#6fa3c8'),
  atmosphere: new THREE.Color('#6fa3c8'),
}

const earthVertex = /* glsl */ `
  varying vec3 vNormalW;
  varying vec3 vPosObj;
  varying vec3 vViewDir;
  void main() {
    vPosObj = normalize(position);
    vec4 world = modelMatrix * vec4(position, 1.0);
    vNormalW = normalize(mat3(modelMatrix) * normal);
    vViewDir = normalize(cameraPosition - world.xyz);
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`

const earthFragment = /* glsl */ `
  uniform vec3 uSunDir;
  uniform vec3 uOcean;
  uniform vec3 uOceanDeep;
  uniform vec3 uLand;
  uniform vec3 uGrid;
  uniform vec3 uCoast;
  uniform sampler2D uLandMask;
  varying vec3 vNormalW;
  varying vec3 vPosObj;
  varying vec3 vViewDir;

  float gridLine(float value, float spacing, float width) {
    float f = abs(fract(value / spacing + 0.5) - 0.5) * spacing;
    float w = fwidth(value) * width;
    return 1.0 - smoothstep(0.0, w, f);
  }

  void main() {
    // Longitude 0 on +X, east towards -Z (Earth spins eastward about +Y).
    float lat = degrees(asin(clamp(vPosObj.y, -1.0, 1.0)));
    float lon = degrees(atan(-vPosObj.z, vPosObj.x));
    vec2 uv = vec2((lon + 180.0) / 360.0, (lat + 90.0) / 180.0);
    // The mask is pre-blurred, so 0.5 is the coastline: a smooth fill and an
    // anti-aliased coast band at any zoom.
    float raw = texture2D(uLandMask, uv).r;
    float edge = fwidth(raw) * 1.5 + 0.02;
    float land = smoothstep(0.5 - edge, 0.5 + edge, raw);
    float coast = 1.0 - smoothstep(0.0, edge * 1.3, abs(raw - 0.5));
    // When Earth is small on screen the band would alias into dots: fade it.
    coast *= 1.0 - smoothstep(0.05, 0.22, fwidth(raw));

    vec3 n = normalize(vNormalW);
    vec3 v = normalize(vViewDir);
    vec3 s = normalize(uSunDir);
    float light = dot(n, s);
    float day = smoothstep(-0.12, 0.25, light);

    vec3 ocean = mix(uOceanDeep, uOcean, 0.35 + 0.65 * max(light, 0.0));
    vec3 ground = uLand * (0.45 + 0.75 * max(light, 0.0));
    vec3 surface = mix(ocean, ground, land);
    vec3 night = mix(uOceanDeep * 0.22, uLand * 0.16, land);
    vec3 color = mix(night, surface, day);

    // Sun glint on the ocean only.
    vec3 h = normalize(s + v);
    float glint = pow(max(dot(n, h), 0.0), 420.0) * (1.0 - land) * day;
    color += vec3(1.0, 0.93, 0.78) * glint * 0.35;

    float grid = max(gridLine(lat, 15.0, 1.1), gridLine(lon, 15.0, 1.1));
    float equator = gridLine(lat, 180.0, 1.8);
    color += uGrid * (grid * mix(0.05, 0.12, day) + equator * 0.22);
    color += uCoast * coast * mix(0.25, 0.7, day);

    float fresnel = pow(1.0 - max(dot(n, v), 0.0), 3.0);
    color += uGrid * fresnel * 0.45 * (0.25 + 0.75 * day);
    gl_FragColor = vec4(color, 1.0);
  }
`

const atmosphereVertex = /* glsl */ `
  varying vec3 vNormalV;
  void main() {
    vNormalV = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const atmosphereFragment = /* glsl */ `
  uniform vec3 uColor;
  varying vec3 vNormalV;
  void main() {
    // Back faces of a slightly larger sphere: brightest right at Earth's limb,
    // fading outwards into space.
    float intensity = pow(clamp(-vNormalV.z * 2.6, 0.0, 1.0), 2.4);
    gl_FragColor = vec4(uColor, intensity * 0.85);
  }
`

function seededRandom(seed: number) {
  let state = seed
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296
    return state / 4294967296
  }
}

function createStars(count: number): THREE.Points {
  const random = seededRandom(20261203)
  const positions = new Float32Array(count * 3)
  const sizes = new Float32Array(count)
  for (let i = 0; i < count; i++) {
    const u = random() * 2 - 1
    const theta = random() * Math.PI * 2
    const radius = 900 + random() * 300
    const s = Math.sqrt(1 - u * u)
    positions.set([radius * s * Math.cos(theta), radius * u, radius * s * Math.sin(theta)], i * 3)
    sizes[i] = 0.6 + random() * random() * 2.2
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1))
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: /* glsl */ `
      attribute float size;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = size;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float a = smoothstep(0.5, 0.0, d);
        gl_FragColor = vec4(vec3(0.85, 0.9, 1.0), a * 0.8);
      }
    `,
  })
  return new THREE.Points(geometry, material)
}

export interface ConsoleScene {
  renderer: THREE.WebGLRenderer
  scene: THREE.Scene
  camera: THREE.PerspectiveCamera
  controls: OrbitControls
  earth: THREE.Mesh
  /** Called every frame with the frame delta in seconds. */
  onFrame: Set<(dt: number) => void>
  resize: () => void
  dispose: () => void
}

export function createConsoleScene(canvas: HTMLCanvasElement): ConsoleScene {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
  renderer.setClearColor(COLORS.background, 1)

  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 5000)
  camera.position.set(14, 9, 22)

  const controls = new OrbitControls(camera, canvas)
  controls.enableDamping = true
  controls.dampingFactor = 0.08
  controls.minDistance = 10
  controls.maxDistance = 400
  controls.enablePan = false
  controls.rotateSpeed = 0.6

  const sunDirection = new THREE.Vector3(1, 0.25, 0.6).normalize()
  // Natural Earth 1:50m land polygons (public domain), rasterised to an
  // pre-blurred equirectangular mask (WebP, ~40 KB): real geography.
  const landMask = new THREE.TextureLoader().load(asset('/console/earth-land-mask.webp'))
  landMask.wrapS = THREE.RepeatWrapping
  landMask.anisotropy = renderer.capabilities.getMaxAnisotropy()
  const earthRadius = EARTH_RADIUS_KM * KM
  const earth = new THREE.Mesh(
    new THREE.SphereGeometry(earthRadius, 128, 96),
    new THREE.ShaderMaterial({
      vertexShader: earthVertex,
      fragmentShader: earthFragment,
      uniforms: {
        uSunDir: { value: sunDirection },
        uOcean: { value: COLORS.ocean },
        uOceanDeep: { value: COLORS.oceanDeep },
        uGrid: { value: COLORS.grid },
        uLand: { value: COLORS.land },
        uCoast: { value: COLORS.coast },
        uLandMask: { value: landMask },
      },
    }),
  )
  scene.add(earth)

  const atmosphere = new THREE.Mesh(
    new THREE.SphereGeometry(earthRadius * 1.08, 96, 64),
    new THREE.ShaderMaterial({
      vertexShader: atmosphereVertex,
      fragmentShader: atmosphereFragment,
      uniforms: { uColor: { value: COLORS.atmosphere } },
      transparent: true,
      side: THREE.BackSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  )
  scene.add(atmosphere)
  scene.add(createStars(3500))

  const onFrame = new Set<(dt: number) => void>()
  let frame = 0
  let last = performance.now()
  const tick = (now: number) => {
    const dt = Math.min(0.1, (now - last) / 1000)
    last = now
    for (const callback of onFrame) callback(dt)
    controls.update()
    renderer.render(scene, camera)
    frame = requestAnimationFrame(tick)
  }

  const resize = () => {
    const width = canvas.clientWidth
    const height = canvas.clientHeight
    if (width === 0 || height === 0) return
    renderer.setSize(width, height, false)
    camera.aspect = width / height
    camera.updateProjectionMatrix()
  }

  resize()
  frame = requestAnimationFrame(tick)

  return {
    renderer,
    scene,
    camera,
    controls,
    earth,
    onFrame,
    resize,
    dispose: () => {
      cancelAnimationFrame(frame)
      controls.dispose()
      scene.traverse((object) => {
        const mesh = object as THREE.Mesh
        mesh.geometry?.dispose?.()
        const material = mesh.material as THREE.Material | THREE.Material[] | undefined
        if (Array.isArray(material)) material.forEach((item) => item.dispose())
        else material?.dispose?.()
      })
      renderer.dispose()
    },
  }
}
