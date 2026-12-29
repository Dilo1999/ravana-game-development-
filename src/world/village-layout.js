export const QUARTERS_Z_OFFSET = 38

export function atVillageHome([x, y, z]) {
  return [x, y, z + QUARTERS_Z_OFFSET]
}

export function inVillage(x, z) {
  return (Math.abs(x) < 39 && z > 51 && z < 84) ||
    (x >= 39 && x < 81 && z > 51 && z < 84)
}

export function onVillageRoad(x, z) {
  return (Math.abs(x) < 3.4 && z > 29 && z < 69) ||
    (x > -34 && x < 78.5 && Math.abs(z - 68.6) < 2.2)
}

export function villageLocation(x, z) {
  if (x < -7 && x > -20 && z > 17 + QUARTERS_Z_OFFSET && z < 34 + QUARTERS_Z_OFFSET) {
    return 'Abhaya’s Home'
  }
  if (x > 38 && x < 78.5 && z > 62 && z < 77) return 'Village Market'
  if (inVillage(x, z)) return 'Forest Village'
  if (onVillageRoad(x, z)) return 'Forest Road to the Palace'
  return null
}
