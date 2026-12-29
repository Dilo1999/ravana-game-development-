import { atVillageHome } from '../world/village-layout.js'

export { voiceOver } from './voice-lines.js'

export const openingShots = [
  { from: [-69, 42, 62], to: [-47, 35, 39], target: [17, 22, -107], seconds: 8 },
  { from: [34, 17, 19], to: [24, 13, 0], target: [0, 4, -17], seconds: 7 },
  { from: [3, 12, -7], to: [0, 8, -19], target: [0, 4, -36], seconds: 8 },
  { from: atVillageHome([-29, 10, 38]), to: atVillageHome([-18, 5, 35]), target: atVillageHome([-13, 2.5, 24]), seconds: 5 },
  { from: atVillageHome([-13.85, 2.45, 26.6]), to: atVillageHome([-14.4, 2.22, 26.3]), target: atVillageHome([-13, 1.42, 24.1]), seconds: 6 },
  { from: [17, 22, 38], to: [13, 19, 30], target: [16, 20, -87], seconds: 4 },
]


