/** Attach an exported Blender asset and return its animation clips to the caller. */
export async function loadModel(parent, url, { position, rotationY = 0, scale = 1, signal } = {}) {
  const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js')
  const loader = new GLTFLoader()
  let model
  if (signal) {
    const response = await fetch(url, { signal })
    if (!response.ok) throw new Error(`Model request failed (${response.status})`)
    model = await loader.parseAsync(await response.arrayBuffer(), new URL('.', url).href)
  } else {
    model = await loader.loadAsync(url)
  }
  const { scene, animations } = model
  if (position) scene.position.copy(position)
  scene.rotation.y = rotationY
  scene.scale.setScalar(scale)
  scene.traverse(object => {
    if (object.isMesh) object.castShadow = object.receiveShadow = true
  })
  parent.add(scene)
  return { scene, animations }
}
