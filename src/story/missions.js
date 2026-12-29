export const mapItem = { id: 'sigiriya-map', name: 'පුරාණ සීගිරි සිතියම', english: 'Ancient Sigiriya Map' }
import { QUARTERS_Z_OFFSET as villageOffset } from '../world/village-layout.js'

export const quarters = [-13, 24.1 + villageOffset, Math.PI]
export const throneApproach = [0, -37.9, 0]

export const missions = [
  {
    id: '01', title: 'රාජකීය පණිවිඩය', xp: 100,
    objectives: [
      { text: 'කුටියෙන් පිටතට පැමිණෙන්න.', location: [-15, -11, 28.8 + villageOffset, 32.5 + villageOffset],
        marker: [-13, 29.7 + villageOffset], checkpoint: quarters },
      { text: 'රාජකීය පණිවිඩකරු සමඟ කතා කරන්න.', dialogue: 'messenger',
        checkpoint: [-13, 29.25 + villageOffset, -1.2] },
      { text: 'රාජකීය මාලිගාවේ ප්‍රධාන දොරටුව වෙත යන්න.', location: [-4.75, 4.75, 0.95, 4.4],
        marker: [0, 3], route: [0, 68.6], checkpoint: [-8, 29.5 + villageOffset, -0.32] },
    ],
  },
  {
    id: '02', title: 'රාජකීය මාලිගාවට පිවිසීම', xp: 150,
    objectives: [
      { text: 'රාජකීය ආරක්ෂකයා සමඟ කතා කරන්න.', dialogue: 'guard', checkpoint: [0, 3.4, 0] },
      { text: 'රාජකීය උද්‍යානය හරහා ගමන් කරන්න.', location: [-4.2, 4.2, -21.5, -17], marker: [0, -19], checkpoint: [0, 3.4, 0] },
      { text: 'ප්‍රධාන සභා ශාලාවට ඇතුළු වන්න.', location: [-7, 7, -34.5, -29.25], marker: [0, -31.5], checkpoint: [0, -19.3, 0] },
    ],
  },
  {
    id: '03', title: 'රාවණ රජු හමුවීම', xp: 250,
    objectives: [
      { text: 'රාවණ රජු සමඟ සංවාදය සම්පූර්ණ කරන්න.', dialogue: 'audience', approach: [-2.75, 2.75, -39.1, -37], marker: [0, -38], checkpoint: [0, -31.7, 0] },
      { text: 'පුරාණ සීගිරි සිතියම ලබාගන්න.', item: mapItem.id, marker: [0, -40.2], checkpoint: throneApproach },
      { text: 'රහසිගත මෙහෙයුම භාරගන්න.', action: 'accept', marker: [0, -40.2], checkpoint: throneApproach },
    ],
  },
]

export const npcNames = {
  narrator: 'කථකයා', abhaya: 'අභය', messenger: 'රාජකීය පණිවිඩකරු',
  guard: 'රාජකීය ආරක්ෂකයා', ravana: 'රාවණ රජු', commander: 'කාලනේත්‍ර සෙන්පතියා',
}
