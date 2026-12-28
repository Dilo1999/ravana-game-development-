import * as THREE from 'three'

export function lightWorld(scene) {
  const horizon = new THREE.Color(0xc1d8c7)
  scene.background = horizon
  scene.fog = new THREE.FogExp2(horizon, 0.0052)

  const sky = new THREE.Mesh(new THREE.SphereGeometry(390, 40, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      horizon: { value: horizon },
      zenith: { value: new THREE.Color(0x438cb5) },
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
      float waves(vec2 p) {
        return sin(p.x)*cos(p.y) + 0.5*sin(2.05*p.y + p.x)*cos(2.13*p.x)
          + 0.25*sin(4.02*p.x - p.y)*sin(4.03*p.y);
      }
      void main() {
        vec3 d = normalize(skyPosition);
        vec3 sky = mix(horizon, zenith, smoothstep(0.0, 0.72, d.y));
        vec2 p = d.xz / max(0.12, d.y + 0.16);
        float cloud = smoothstep(0.52, 1.02, waves(p * 5.5 + vec2(0.5, 2.0)));
        cloud *= smoothstep(0.02, 0.23, d.y) * (1.0 - 0.34*d.y);
        sky = mix(sky, vec3(0.92, 0.93, 0.83), cloud * 0.79);
        float glow = pow(max(0.0, dot(d, sun)), 24.0);
        sky += vec3(0.27, 0.16, 0.065) * glow;
        gl_FragColor = vec4(sky, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  }))
  sky.renderOrder = -10
  scene.add(sky, new THREE.HemisphereLight(0xe1f0ff, 0x716043, 1.45))
  const sunlight = new THREE.DirectionalLight(0xffe4b6, 2.55)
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
