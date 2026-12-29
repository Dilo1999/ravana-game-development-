import * as THREE from 'three'

export function lightWorld(scene) {
  const horizon = new THREE.Color(0xbfd1bb)
  scene.background = horizon
  scene.fog = new THREE.FogExp2(horizon, 0.0061)

  const sky = new THREE.Mesh(new THREE.SphereGeometry(390, 40, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      horizon: { value: horizon },
      zenith: { value: new THREE.Color(0x579ab4) },
      sun: { value: new THREE.Vector3(-0.65, 0.57, -0.3).normalize() },
    },
    vertexShader: `
      varying vec3 skyPosition;
      void main() {
        skyPosition = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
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
        float glow = pow(max(0.0, dot(d, sun)), 24.0);
        sky += vec3(0.27, 0.16, 0.065) * glow;
        gl_FragColor = vec4(sky, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  }))
  sky.renderOrder = -10
  scene.add(sky, new THREE.HemisphereLight(0xdceef5, 0x635a43, 1.40))
  const sunlight = new THREE.DirectionalLight(0xffe5bd, 2.42)
  sunlight.position.set(-43, 49, 5)
  sunlight.target.position.set(0, 0, -14)
  sunlight.castShadow = true
  sunlight.shadow.mapSize.set(2048, 2048)
  Object.assign(sunlight.shadow.camera, {
    left: -56, right: 56, bottom: -56, top: 56, near: 1, far: 150,
  })
  sunlight.shadow.camera.updateProjectionMatrix()
  sunlight.shadow.normalBias = 0.055
  sunlight.shadow.bias = -0.00014
  scene.add(sunlight, sunlight.target)
}
