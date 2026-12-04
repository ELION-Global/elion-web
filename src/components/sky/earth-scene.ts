// Photo-real Earth for Live Sky, drawn with three.js (shared with the Mission
// Console, so it adds no new engine download). Imagery: NASA Blue Marble Next
// Generation, December, with topography and bathymetry; NASA Black Marble 2016
// city lights. Both are NASA works, self-hosted under public/sky/.
//
// The camera is orthographic and looks at the globe from (lat0, lon0) with
// north up, so it matches the 2D projection Live Sky uses for satellites and
// labels drawn on top: sphere radius 1 fills RADIUS_FRACTION of the canvas width.

import * as THREE from 'three'

export const RADIUS_FRACTION = 0.36

const vertexShader = /* glsl */ `
  varying vec3 vNormal;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vNormal = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const fragmentShader = /* glsl */ `
  uniform sampler2D dayMap;
  uniform sampler2D nightMap;
  uniform sampler2D landMask;
  uniform vec3 sunDir;
  uniform vec3 viewDir;
  varying vec3 vNormal;
  varying vec2 vUv;

  void main() {
    vec3 n = normalize(vNormal);
    float s = dot(n, sunDir);                       // sine of the Sun's elevation here
    float elevation = degrees(asin(clamp(s, -1.0, 1.0)));

    vec3 day = texture2D(dayMap, vUv).rgb;
    vec3 night = texture2D(nightMap, vUv).rgb;
    float land = texture2D(landMask, vUv).r;

    // Daylight: the imagery, a little brighter where the Sun is high.
    vec3 lit = day * (0.78 + 0.22 * clamp(s * 1.6, 0.0, 1.0));

    // Night follows the real twilight boundaries: civil to -6 degrees, nautical
    // and astronomical to -18 degrees, then full night with city lights.
    float dark = 0.0;
    if (elevation < 0.0 && elevation > -6.0) dark = 0.4 * (-elevation / 6.0);
    else if (elevation <= -6.0 && elevation > -18.0) dark = 0.4 + 0.42 * ((-elevation - 6.0) / 12.0);
    else if (elevation <= -18.0) dark = 0.82;
    vec3 colour = mix(lit, night * 1.35 + vec3(0.002, 0.004, 0.012), dark / 0.82);

    // Sunlight glinting on the oceans (never on land).
    vec3 halfway = normalize(sunDir + viewDir);
    float glint = pow(max(dot(n, halfway), 0.0), 160.0) * (1.0 - land) * smoothstep(0.0, 0.12, s);
    colour += vec3(1.0, 0.94, 0.82) * glint * 0.4;

    // The thin blue of the atmosphere towards the edge of the day side.
    float edge = pow(1.0 - max(dot(n, viewDir), 0.0), 3.5);
    colour = mix(colour, vec3(0.3, 0.55, 1.0) * smoothstep(-0.1, 0.4, s), edge * 0.28 * smoothstep(-0.1, 0.25, s));

    gl_FragColor = vec4(colour, 1.0);
    #include <colorspace_fragment>
  }
`

export interface EarthScene {
  render(view: { lat0: number; lon0: number }, sun: { lat: number; lon: number }): void
  resize(cssSize: number): void
  dispose(): void
}

/** Earth-fixed direction for a latitude/longitude, in the frame three.js SphereGeometry's UVs use. */
function direction(lat: number, lon: number) {
  return new THREE.Vector3(Math.cos(lat) * Math.cos(lon), Math.sin(lat), -Math.cos(lat) * Math.sin(lon))
}

function loadTexture(loader: THREE.TextureLoader, url: string, srgb: boolean) {
  return new Promise<THREE.Texture>((resolve, reject) => {
    loader.load(
      url,
      (texture) => {
        if (srgb) texture.colorSpace = THREE.SRGBColorSpace
        texture.anisotropy = 8
        resolve(texture)
      },
      undefined,
      reject,
    )
  })
}

export async function createEarthScene(canvas: HTMLCanvasElement, urls: { day: string; night: string; land: string }): Promise<EarthScene> {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
  renderer.setClearColor(0x000000, 0)

  const loader = new THREE.TextureLoader()
  const [day, night, land] = await Promise.all([loadTexture(loader, urls.day, true), loadTexture(loader, urls.night, true), loadTexture(loader, urls.land, false)])
  const maxAnisotropy = renderer.capabilities.getMaxAnisotropy()
  for (const texture of [day, night]) texture.anisotropy = Math.min(8, maxAnisotropy)

  const half = 0.5 / RADIUS_FRACTION
  const camera = new THREE.OrthographicCamera(-half, half, half, -half, 0.1, 100)
  const scene = new THREE.Scene()
  const material = new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: {
      dayMap: { value: day },
      nightMap: { value: night },
      landMask: { value: land },
      sunDir: { value: new THREE.Vector3(1, 0, 0) },
      viewDir: { value: new THREE.Vector3(1, 0, 0) },
    },
  })
  const geometry = new THREE.SphereGeometry(1, 192, 128)
  scene.add(new THREE.Mesh(geometry, material))

  return {
    render(view, sun) {
      const viewDir = direction(view.lat0, view.lon0)
      camera.position.copy(viewDir).multiplyScalar(10)
      camera.up.set(0, 1, 0)
      camera.lookAt(0, 0, 0)
      material.uniforms.viewDir.value.copy(viewDir)
      material.uniforms.sunDir.value.copy(direction(sun.lat, sun.lon))
      renderer.render(scene, camera)
    },
    resize(cssSize) {
      renderer.setSize(cssSize, cssSize, false)
    },
    dispose() {
      geometry.dispose()
      material.dispose()
      day.dispose()
      night.dispose()
      land.dispose()
      renderer.dispose()
    },
  }
}
