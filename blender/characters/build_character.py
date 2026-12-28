"""Run through Blender MCP to create a standalone character source and game export."""
import bpy
from character_rig import ROOT, Character, atlas
from character_designs import COLORS, anatomy, face, hair, outfit, equipment
from character_motion import actions, CLIPS


def build(slug):
    source=ROOT/'blender/characters'/f'{slug}.blend'
    target=ROOT/'public/assets/models/characters'/f'{slug.replace("_","-")}.glb'
    if source.exists() or target.exists():
        raise FileExistsError(f'Preserving existing character source and export: {slug}')

    datablocks=(bpy.data.actions,bpy.data.meshes,bpy.data.armatures,bpy.data.materials,bpy.data.images)
    original=[set(block.as_pointer() for block in group) for group in datablocks]
    atlas()
    c=Character(slug,COLORS[slug])
    window=bpy.context.window
    previous=window.scene
    window.scene=c.scene
    try:
        c.skeleton()
        anatomy(c)
        face(c,slug in ('ravana','kalanethra'))
        hair(c)
        outfit(c)
        equipment(c)
        for name,part in c.parts.items():
            if part.verts:
                part.create(name,c.collection(name),morph=name=='Face')
        actions(c)
        bpy.context.view_layer.update()
        for obj in c.scene.objects:
            obj.select_set(True)
        bpy.data.libraries.write(str(source),{c.scene},compress=True)
        c.scene.frame_set(1)
        bpy.ops.export_scene.gltf(filepath=str(target),export_format='GLB',use_selection=True,
                                 use_active_scene=True,export_yup=True,export_animation_mode='NLA_TRACKS',
                                 export_force_sampling=True,export_frame_step=2,
                                 export_skins=True,export_morph=True,export_morph_normal=False,
                                 export_morph_animation=False,export_extras=True)
        print(f'{slug}: {source.stat().st_size:,} byte Blender source; {target.stat().st_size:,} byte GLB')
        print(f'Named actions: {CLIPS[slug]}')
    finally:
        window.scene=previous
        for obj in list(c.scene.objects):
            bpy.data.objects.remove(obj,do_unlink=True)
        for collection in c.collections.values():
            bpy.data.collections.remove(collection)
        bpy.data.scenes.remove(c.scene)
        for group,old in zip(datablocks,original):
            for block in list(group):
                if block.as_pointer() not in old and (block.users==0 or
                   (group is bpy.data.actions and block.use_fake_user and block.users==1)):
                    group.remove(block)

