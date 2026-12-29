import * as THREE from 'three'

import { createSkyLighting } from './graphics.js'

export function lightWorld(scene) {
  const sunOffset = new THREE.Vector3(-43, 49, 19)
  const sunDirection = sunOffset.clone().normalize()
  const horizon = new THREE.Color(0xbfd1bb)
  const zenith = new THREE.Color(0x579ab4)
  const environment = createSkyLighting(horizon, zenith)
  scene.background = horizon
  scene.fog = new THREE.FogExp2(horizon, 0.0061)

  const sky = new THREE.Mesh(new THREE.SphereGeometry(390, 40, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      horizon: { value: horizon },
      zenith: { value: zenith },
      sun: { value: sunDirection },
    },
    vertexShader: `
      varying vec3 skyPosition;
      void main() {
        skyPosition = position;
        gl_Position = projectionMatrix * viewMatrix * vec4(position + cameraPosition, 1.0);
      }
    `,
    fragmentShader: `
      varying vec3 skyPosition;
      uniform vec3 horizon;
      uniform vec3 zenith;
      uniform vec3 sun;
      float hash(vec2 p) {
        vec3 v = fract(vec3(p.xyx) * 0.1031);
        v += dot(v, v.yzx + 33.33);
        return fract((v.x + v.y) * v.z);
      }
      float clouds(vec2 p) {
        vec2 cell = floor(p);
        vec2 f = fract(p);
        f = f*f*(3.0-2.0*f);
        return mix(mix(hash(cell), hash(cell + vec2(1,0)), f.x),
          mix(hash(cell + vec2(0,1)), hash(cell + vec2(1,1)), f.x), f.y);
      }
      void main() {
        vec3 d = normalize(skyPosition);
        vec3 sky = mix(horizon, zenith, smoothstep(0.0, 0.72, d.y));
        vec2 p = d.xz / max(0.14, d.y + 0.19) * vec2(3.7, 4.8) + vec2(2.0, 6.0);
        float banks = 0.59 * clouds(p) + 0.25 * clouds(p * 2.03 + 2.0)
          + 0.11 * clouds(p * 4.1 - 3.0) + 0.05 * clouds(p * 8.2 + 4.0);
        float cloud = smoothstep(0.48, 0.66, banks) * smoothstep(0.015, 0.22, d.y);
        vec3 cloudLight = mix(vec3(.61, .69, .70), vec3(.98, .96, .88), smoothstep(.54, .73, banks));
        sky = mix(sky, cloudLight, cloud * .93);
        float sunAngle = max(0.0, dot(d, sun));
        float glow = pow(sunAngle, 24.0);
        sky += vec3(0.27, 0.16, 0.065) * glow;
        sky += vec3(1.65, 1.26, .79) * smoothstep(.9996, .99995, sunAngle);
        gl_FragColor = vec4(sky, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  }))
  sky.renderOrder = -10
  sky.frustumCulled = false
  scene.add(sky)
  const ambient = new THREE.HemisphereLight(0xdceef5, 0x635a43, 1.24)
  scene.add(ambient)
  const sunlight = new THREE.DirectionalLight(0xffe5bd, 2.42)
  sunlight.position.copy(sunOffset)
  sunlight.castShadow = true
  const shadow = sunlight.shadow
  const shadowCamera = shadow.camera
  shadowCamera.near = 1
  shadowCamera.far = 150
  scene.add(sunlight, sunlight.target)

  const right = new THREE.Vector3(0, 1, 0).cross(sunDirection).normalize()
  const up = sunDirection.clone().cross(right)
  const focus = new THREE.Vector3()

  return {
    setQuality({ shadowSize: size, shadowExtent: extent }, mobile) {
      scene.environment = mobile ? null : environment
      scene.environmentIntensity = .44
      ambient.intensity = mobile ? 1.4 : 1.10
      if (shadow.map && shadow.map.width !== size) {
        shadow.map.dispose()
        shadow.map = null
      }
      shadow.mapSize.set(size, size)
      Object.assign(shadowCamera, { left: -extent, right: extent, bottom: -extent, top: extent })
      shadowCamera.updateProjectionMatrix()
      shadow.normalBias = mobile ? .022 : size >= 4096 ? .009 : .014
      shadow.bias = -.0001
    },
    focusShadows(position) {
      focus.set(position.x, 0, position.z)
      const texel = (shadowCamera.right - shadowCamera.left) / shadow.mapSize.x
      // Snap in light space so stationary edges stay stable as the camera moves.
      for (const axis of [right, up]) {
        const coordinate = focus.dot(axis)
        focus.addScaledVector(axis, Math.round(coordinate / texel) * texel - coordinate)
      }
      sunlight.target.position.copy(focus)
      sunlight.position.copy(focus).add(sunOffset)
    },
  }
}
