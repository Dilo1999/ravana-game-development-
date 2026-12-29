"""Build an editable T-bind Abhaya and export the browser asset."""
from math import atan2
import bpy
from mathutils import Matrix, Quaternion, Vector
from character_rig import Character, ROOT
from character_motion import AXES, BODY, LIMBS, LENGTH, motion
from abhaya_reference_build import CLIPS, make_atlas, character_geometry, portrait


def rebind_arms(character,body):
    rig=character.rig
    before={bone.name:bone.matrix_local.to_quaternion() for bone in rig.data.bones}
    transforms={}
    arm_names=['UpperArm','Forearm','Hand','Thumb','Index','Middle','Ring','Little']
    for side,sign in [('L',1),('R',-1)]:
        upper=rig.data.bones['UpperArm.'+side]
        elbow=upper.tail_local
        shoulder=upper.head_local
        delta=elbow-shoulder
        angle=-sign*atan2(-delta.z,abs(delta.x))
        turn=Matrix.Rotation(angle,4,'Y')
        transforms[side]=Matrix.Translation(shoulder)@turn@Matrix.Translation(-shoulder)
    bpy.context.view_layer.objects.active=rig
    bpy.ops.object.mode_set(mode='EDIT')
    for b in rig.data.edit_bones:
        side=b.name[-1]
        if side in transforms and b.name.startswith(tuple(arm_names)):
            b.transform(transforms[side],scale=False,roll=True)
        elif b.name=='Socket.Sword':
            b.transform(transforms['R'],scale=False,roll=True)
        elif b.name in ('Socket.Shield','Socket.Map'):
            b.transform(transforms['L'],scale=False,roll=True)
        elif b.name=='Socket.Sheath':
            b.head.x=.139
            b.tail.x=.166
    bpy.ops.object.mode_set(mode='OBJECT')
    for i,v in enumerate(body.verts):
        weights=body.weights[i]
        weights={weights:1} if isinstance(weights,str) else weights
        moved=v.copy()
        for b,w in weights.items():
            side=b[-1]
            if side in transforms and b.startswith(tuple(arm_names)):
                moved+=((transforms[side]@v)-v)*w
        body.verts[i]=moved
    return before


def make_actions(c,rest):
    rig=c.rig
    animation=rig.animation_data_create()
    post={b.name:b.matrix_local.to_quaternion() for b in rig.data.bones}
    names=CLIPS
    for name in names:
        action=bpy.data.actions.new('Abhaya reference | '+name)
        action.use_fake_user=True
        animation.action=action
        frames=round(LENGTH[name]*30)
        for frame in sorted(set(range(1,frames+2,3))|{frames+1}):
            pose,location=motion(name,(frame-1)/frames,'abhaya')
            for bone_id in BODY+LIMBS:
                b=rig.pose.bones[bone_id]
                angles=pose.get(bone_id,(0,0,0))
                if bone_id.startswith('UpperArm') and name in ['Idle','Talk']:
                    sign=1 if bone_id.endswith('.L') else -1
                    angles=(angles[0],angles[1]+sign*8,angles[2])
                rotation=Quaternion()
                for axis,value in zip(AXES,angles):
                    rotation=Quaternion(axis,value*3.14159265359/180)@rotation
                basis=rest[bone_id]
                local=basis.inverted()@rotation@basis
                if bone_id.startswith('UpperArm'):
                    local=post[bone_id].inverted()@basis@local
                b.rotation_mode='QUATERNION'
                b.rotation_quaternion=local
                b.keyframe_insert('rotation_quaternion',frame=frame,group=bone_id)
            hips=rig.pose.bones['Pelvis']
            hips.location=rest['Pelvis'].inverted()@Vector(location)
            hips.keyframe_insert('location',frame=frame,group='Pelvis')
        animation.action=None
        track=animation.nla_tracks.new()
        track.name=name
        strip=track.strips.new(name,1,action)
        strip.action_slot=action.slots[0]
        track.mute=name!='Idle'
    c.scene.render.fps=30
    c.scene.frame_end=100
    c.scene.frame_set(1)


def build():
    source=ROOT/'blender/characters/abhaya.blend'
    target=ROOT/'public/assets/models/characters/abhaya.glb'
    if source.exists() or target.exists():
        raise FileExistsError('Archive the previous Abhaya source and binary before exporting.')
    images=make_atlas()
    c=Character('abhaya',{})
    win=bpy.context.window
    previous=win.scene
    win.scene=c.scene
    try:
        c.scene['reference']='blender/references/abhaya.png'
        c.scene['bind_pose']='Horizontal upper-arm bind, adapted from the reference T-pose'
        c.skeleton()
        body=character_geometry(c)
        face=portrait(c,body)
        rest=rebind_arms(c,body)
        mat=bpy.data.materials.new('Abhaya | Baked 1024 atlas')
        mat.use_nodes=True
        nodes,links=mat.node_tree.nodes,mat.node_tree.links
        shader=next(n for n in nodes if n.type=='BSDF_PRINCIPLED')
        shader.inputs['Roughness'].default_value=.72
        for index,image in enumerate(images):
            tex=nodes.new('ShaderNodeTexImage')
            tex.image=image
            if index==0:
                links.new(tex.outputs['Color'],shader.inputs['Base Color'])
            else:
                bump=nodes.new('ShaderNodeNormalMap')
                bump.inputs['Strength'].default_value=.56
                links.new(tex.outputs['Color'],bump.inputs['Color'])
                links.new(bump.outputs['Normal'],shader.inputs['Normal'])
        c.material=lambda name:mat
        body.create_merged('Abhaya body and equipment',c.collection('Atlas mesh and equipment'),mat)
        face.create_merged('Abhaya portrait',c.collection('Portrait expression shapes'),mat,True)
        make_actions(c,rest)
        bpy.context.view_layer.update()
        for obj in c.scene.objects:
            obj.select_set(True)
        bpy.data.libraries.write(str(source),{c.scene},compress=True)
        bpy.ops.export_scene.gltf(filepath=str(target),export_format='GLB',use_selection=True,
             use_active_scene=True,export_yup=True,export_animation_mode='NLA_TRACKS',export_force_sampling=True,
             export_frame_step=3,export_skins=True,export_morph=True,export_morph_normal=False,
             export_morph_animation=False,export_extras=True)
        print(f'Abhaya {source.stat().st_size:,} bytes Blender / {target.stat().st_size:,} bytes GLB')
    finally:
        win.scene=previous
        for obj in list(c.scene.objects):
            bpy.data.objects.remove(obj,do_unlink=True)
        for col in c.collections.values():
            bpy.data.collections.remove(col)
        bpy.data.scenes.remove(c.scene)

