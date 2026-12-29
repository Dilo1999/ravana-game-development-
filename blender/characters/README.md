# SIGIRIYA character assets

The five portraits and costumes were modeled for the game's fictional mythology. Character surfaces are original, stylized humanoid meshes with sculpted features and PBR materials. They use two shared 512 × 512 albedo and normal atlases, embedded in each GLB. No external models or textures were used.

| Character | Editable Blender file | Game export | In-game preview | Triangles | GLB bytes |
| --- | --- | --- | --- | ---: | ---: |
| Abhaya | [Blend](abhaya.blend) | [GLB](../../public/assets/models/characters/abhaya.glb) | [Front](previews/abhaya-reference-front.png) · [Side](previews/abhaya-reference-side.png) · [Back](previews/abhaya-reference-back.png) | 11,624 | 1,202,904 |
| Ravana | [Blend](ravana.blend) | [GLB](../../public/assets/models/characters/ravana.glb) | [Preview](previews/ravana.jpg) | 35,550 | 2,466,944 |
| Kalanethra | [Blend](kalanethra.blend) | [GLB](../../public/assets/models/characters/kalanethra.glb) | [Preview](previews/kalanethra.jpg) | 21,626 | 1,862,872 |
| Royal Guard | [Blend](royal_guard.blend) | [GLB](../../public/assets/models/characters/royal-guard.glb) | [Preview](previews/royal-guard.jpg) | 22,848 | 1,842,464 |
| Royal Messenger | [Blend](royal_messenger.blend) | [GLB](../../public/assets/models/characters/royal-messenger.glb) | [Preview](previews/royal-messenger.jpg) | 15,568 | 1,556,208 |

The five active GLBs total 8,931,392 bytes. The separate [Tenfold Diadem Blender scene](ravana_tenfold_diadem.blend) and [GLB](../../public/assets/models/characters/ravana-tenfold-diadem.glb) contain an optional ten-face royal manifestation for future scenes. The diadem has 16,692 triangles and a 538,904-byte GLB. It is left out of the Chapter 01 loading list.

The Abhaya approval milestone uses the supplied [orthographic sheet](../references/abhaya.png) for his face, hairstyle, asymmetrical armor, costume, and horizontal-arm bind. The export has two skinned draw primitives sharing one material, with a 1024 × 1024 JPEG albedo and a 1024 × 1024 PNG normal atlas. The [previous editable source and export](fallback-source/previous-abhaya) are archived. The four NPC GLBs remain the earlier cast pending approval.

## Exported action library

- **Abhaya** — Idle, Walk, Run, Jump, Fall, Land, Talk, Bow
- **Ravana** — ThroneIdle, SeatedTalk, StandUp, Idle, Walk, Talk, RoyalGesture, PresentMap, SitDown
- **Kalanethra** — Idle, Walk, Talk, RoyalSalute, CrossedArms, SuspiciousLook, SwordDraw, SwordAttack
- **Royal Guard** — Idle, GuardIdle, Walk, Talk, BlockPath, AllowEntry, Salute
- **Royal Messenger** — Idle, Walk, Run, Talk, KnockDoor, PresentScroll, Gesture

## Rig, export, and runtime

- Each source scene uses metres, with the character facing Blender +Y and glTF -Z. The shared 56-bone rig includes individual finger joints and named sheath, shield, sword, and map sockets. Anatomy, face, costume, and equipment are in separate collections.
- Actions are in-place and named in the NLA editor. To preview another action in Blender, mute the default track and unmute the track you want. The armature and deformation weights are editable.
- NPC faces use a Neutral basis plus Blink, Smile, Angry, Concerned, and MouthOpen. Abhaya's portrait uses a baked likeness and a subtle jaw shape. The [Ravana map preview](previews/ravana-presenting-map.jpg) shows the existing parchment prop positioned at his left-hand socket.
- Gameplay continues to own translation, collisions, jump physics, and mission progression. The procedural character visuals are available as per-character fallbacks. The original implementations are archived in [fallback-source](fallback-source).
- The earlier NPC sword actions are authored body-pose clips. Equipment switching, combat mechanics, voice timing, and detailed cloth simulation can be developed in later phases.

The Python authoring files are the recipes executed through Blender MCP. They protect existing exports by default. See [the palace asset guide](../README.md) for the environment workflow.

## Game integration files

- [Character visual loader](../../src/game/character-visual.js) validates rigs and required clips, crossfades AnimationMixer states, and drives facial shape keys.
- [Player controller](../../src/player/controller.js) selects locomotion from measured movement and jump physics.
- [NPC system](../../src/game/npcs.js) assigns each model and its idle, dialogue, and permission gestures.
- [Cinematics](../../src/game/cinematics.js) selects the bow, reactions, and map presentation by dialogue beat.
- [Map prop](../../src/world/ancient-map.js) draws the physical parchment and tracks the left-hand socket during the audience.
- [Game boot](../../src/main.js) and [loading UI](../../index.html) report model loading and handle individual fallbacks.

