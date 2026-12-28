import { Box3, Ray, Vector3 } from 'three'

export const WORLD_LIMIT = 86
const PLAYER_RADIUS = 0.33
const PLAYER_HEIGHT = 1.86

export function createCollisionWorld() {
  const solids = new Set()
  const cameraSolids = new Set()
  const ray = new Ray()
  const hit = new Vector3()

  return {
    add(x, y, z, width, height, depth) {
      const bounds = new Box3(
        new Vector3(x - width / 2, y - height / 2, z - depth / 2),
        new Vector3(x + width / 2, y + height / 2, z + depth / 2),
      )
      const cameraBounds = bounds.clone().expandByScalar(0.18)
      function setEnabled(enabled) {
        if (enabled) {
          solids.add(bounds)
          cameraSolids.add(cameraBounds)
        } else {
          solids.delete(bounds)
          cameraSolids.delete(cameraBounds)
        }
      }
      setEnabled(true)
      return setEnabled
    },
    blocked(x, y, z) {
      if (Math.abs(x) > WORLD_LIMIT || Math.abs(z) > WORLD_LIMIT) return true
      for (const { min, max } of solids) {
        if (y < max.y && y + PLAYER_HEIGHT > min.y &&
            x > min.x - PLAYER_RADIUS && x < max.x + PLAYER_RADIUS &&
            z > min.z - PLAYER_RADIUS && z < max.z + PLAYER_RADIUS) return true
      }
      return false
    },
    ceiling(x, feetY, z, nextFeetY) {
      let limit = nextFeetY
      for (const { min, max } of solids) {
        if (feetY + PLAYER_HEIGHT <= min.y && nextFeetY + PLAYER_HEIGHT > min.y &&
            x > min.x - PLAYER_RADIUS && x < max.x + PLAYER_RADIUS &&
            z > min.z - PLAYER_RADIUS && z < max.z + PLAYER_RADIUS) {
          limit = Math.min(limit, min.y - PLAYER_HEIGHT)
        }
      }
      return limit
    },
    floor(x, feetY, z, nextFeetY) {
      let height = 0
      for (const { min, max } of solids) {
        if (feetY >= max.y && nextFeetY <= max.y &&
            x > min.x - PLAYER_RADIUS && x < max.x + PLAYER_RADIUS &&
            z > min.z - PLAYER_RADIUS && z < max.z + PLAYER_RADIUS) {
          height = Math.max(height, max.y)
        }
      }
      return height
    },
    cameraDistance(from, direction, distance) {
      ray.set(from, direction)
      for (const solid of cameraSolids) {
        if (!solid.containsPoint(from) && ray.intersectBox(solid, hit)) {
          distance = Math.min(distance, Math.max(0.1, hit.distanceTo(from) - 0.12))
        }
      }
      return distance
    },
  }
}
