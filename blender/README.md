# SIGIRIYA palace assets

The architecture is original fantasy work inspired by Sri Lankan materials and ornament. The game's connection between Sigiriya and Ravana is fictional mythology. No external models, textures, or asset licenses were used.

| Editable Blender source | Game GLB | Preview |
| --- | --- | --- |
| [Ravana's throne](environment/royal_throne.blend) | [royal-throne.glb](../public/assets/models/palace/royal-throne.glb) | [Throne](previews/royal-throne.jpg) |
| [Throne hall](environment/throne_hall.blend) | [throne-hall.glb](../public/assets/models/palace/throne-hall.glb) | [Hall](previews/throne-hall.jpg) |
| [Palace gate](environment/palace_gate.blend) | [palace-gate.glb](../public/assets/models/palace/palace-gate.glb) | [Gate](previews/palace-gate.jpg) |
| [Royal courtyard](environment/royal_courtyard.blend) | [royal-courtyard.glb](../public/assets/models/palace/royal-courtyard.glb) | [Lotus pond](previews/royal-courtyard.jpg) |
| [Abhaya's quarters](environment/abhaya_quarters.blend) | [abhaya-quarters.glb](../public/assets/models/palace/abhaya-quarters.glb) | [Quarters](previews/abhaya-quarters.jpg) |

The source scenes use metres and editable collections for masonry, roof, furnishings, and ornament. The GLBs embed the baked 1024 × 1024 albedo and normal maps used by the Principled materials. The [texture directory](../public/assets/textures) also holds the reusable source maps for stone, timber, and cloth. Surface relief, baked weathering, and directional shadows provide depth.

Origins match the positions in `src/world/palace-assets.js`. When editing the gate, preserve the `GateLeaf_L` and `GateLeaf_R` pivot nodes and their children's relative transforms. Three.js attaches each leaf to its gameplay hinge. Existing level colliders remain authoritative and the new larger props have simple box colliders. The pond surface remains animated in Three.js.

The Python files in this directory record how the original assets were built through Blender MCP. They guard against overwriting the delivered source and export. To fork an asset, use Blender's Save As to create a copy before editing or exporting.

