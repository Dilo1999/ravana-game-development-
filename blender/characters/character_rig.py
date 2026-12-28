"""Shared metric humanoid construction and embedded material maps."""
import math
from pathlib import Path
import bpy
import numpy as np
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
TEXTURES = ROOT / 'public/assets/textures'
SIDES = (('L', 1), ('R', -1))
PALETTE = {
    'skin': ((.41,.192,.097), .56, 0, 0),
    'lip': ((.30,.082,.066), .52, 0, 0),
    'crease': ((.085,.025,.019), .66, 0, 0),
    'hair': ((.038,.026,.022), .51, 0, 1),
    'iris': ((.10,.051,.026), .32, 0, 0),
    'pupil': ((.015,.013,.011), .24, 0, 0),
    'eye': ((.64,.53,.43), .37, 0, 0),
    'cloth': ((.34,.088,.038), .83, 0, 2),
    'lining': ((.19,.051,.044), .86, 0, 2),
    'leather': ((.130,.066,.035), .73, 0, 3),
    'bronze': ((.39,.203,.08), .43, .63, 3),
    'gold': ((.66,.382,.118), .39, .68, 3),
    'steel': ((.37,.38,.36), .43, .60, 3),
    'linen': ((.67,.48,.29), .83, 0, 2),
    'wood': ((.18,.091,.046), .71, 0, 1),
    'stone': ((.19,.048,.037), .35, .15, 0),
}


def atlas():
    size=512
    x,y=np.meshgrid(np.arange(256)/256,np.arange(256)/256)
    rng=np.random.default_rng(145)
    rgba=np.ones((size,size,4),dtype=np.float32)
    normal=rgba.copy()
    for slot in range(4):
        grain=rng.random((256,256))-.5
        if slot==0:
            # Low-contrast pores and mottling for skin.
            h=.12*np.sin(x*math.tau*7)*np.sin(y*math.tau*6)+grain*.14
        elif slot==1:
            h=.28*np.sin(math.tau*(x*39+.18*np.sin(y*math.tau*3)))+grain*.08
        elif slot==2:
            h=.2*np.sin(x*math.tau*45)*np.sin(y*math.tau*52)+grain*.08
        else:
            h=.18*np.sin(x*math.tau*12)*np.cos(y*math.tau*11)+grain*.3
        dx=(np.roll(h,-1,axis=1)-np.roll(h,1,axis=1))*.25
        dy=(np.roll(h,-1,axis=0)-np.roll(h,1,axis=0))*.25
        n=np.stack((-dx,-dy,np.ones_like(h)),axis=2)
        n/=np.linalg.norm(n,axis=2,keepdims=True)
        row,col=divmod(slot,2)
        rgba[row*256:(row+1)*256,col*256:(col+1)*256,:3]=(.88+h*.13)[...,None]
        normal[row*256:(row+1)*256,col*256:(col+1)*256,:3]=n*.5+.5
    for kind, pixels in [('albedo',rgba),('normal',normal)]:
        path=TEXTURES/f'characters-{kind}.png'
        if path.exists():
            continue
        image=bpy.data.images.new(f'Character atlas {kind}',size,size,alpha=False)
        image.colorspace_settings.name='sRGB' if kind=='albedo' else 'Non-Color'
        image.pixels.foreach_set(pixels.ravel())
        image.filepath_raw=str(path)
        image.file_format='PNG'
        image.save()
        bpy.data.images.remove(image)


def arm_points(side):
    return [(side*x,.012,z) for x,z in [(.177,1.445),(.242,1.314),(.280,1.209),
             (.299,1.158),(.328,1.060),(.351,.961),(.382,.871)]]


def digit_points(side,index):
    x=(.352+index*.018)*side
    reach=(.060,.086,.090,.079,.063)[index]
    if index==0:
        return [(x,.032,.920),(x-side*.023,.046,.896),(x-side*.032,.051,.877),(x-side*.037,.051,.867)]
    return [(x,.012,.879),(x+side*.009,.022,.879-reach*.46),
            (x+side*.014,.034,.879-reach*.79),(x+side*.015,.042,.879-reach)]


class Part:
    def __init__(self, owner):
        self.owner=owner
        self.verts=[]
        self.weights=[]
        self.faces=[]
        self.materials=[]
        self.tex=[]
        self.tags={}

    def loft(self, profile, material, weights, segments=24, upright=True, rounded=None, tag=None, fixed=False):
        """A ring surface following the profile, with shared bend vertices."""
        if not fixed and self.owner.slug not in ('abhaya','ravana'):
            segments=max(6,round(segments*.68))
        start=len(self.verts)
        row=len(profile)
        for j,(point,rx,ry) in enumerate(profile):
            center=Vector(point)
            if upright:
                u,v=Vector((1,0,0)),Vector((0,1,0))
            else:
                direction=Vector(profile[min(j+1,row-1)][0])-Vector(profile[max(0,j-1)][0])
                direction.normalize()
                u=Vector((0,1,0)).cross(direction).normalized()
                v=direction.cross(u).normalized()
            for i in range(segments):
                angle=i*math.tau/segments
                span=1 if rounded is None else rounded(center,angle,j)
                self.verts.append(center+span*(rx*math.cos(angle)*u+ry*math.sin(angle)*v))
                self.weights.append(weights[j] if isinstance(weights,list) else weights)
        for j in range(row-1):
            for i in range(segments):
                k=(i+1)%segments
                self.faces.append((start+j*segments+i,start+j*segments+k,
                                   start+(j+1)*segments+k,start+(j+1)*segments+i))
                self.materials.append(material)
                self.tex.append(((i/segments,j/(row-1)),((i+1)/segments,j/(row-1)),
                                 ((i+1)/segments,(j+1)/(row-1)),(i/segments,(j+1)/(row-1))))
        for end in (0,row-1):
            indices=range(segments) if end else reversed(range(segments))
            self.faces.append(tuple(start+end*segments+i for i in indices))
            self.materials.append(material)
            self.tex.append(tuple((.51+.48*math.cos(i*math.tau/segments),.5+.48*math.sin(i*math.tau/segments)) for i in range(segments)))
        if tag:
            self.tags.setdefault(tag,[]).extend(range(start,len(self.verts)))

    def oval(self, point, size, material, weight, segments=20, bands=10, tag=None):
        profile=[]
        for j in range(bands+1):
            angle=math.pi*(j/bands-.5)
            profile.append(((point[0],point[1],point[2]+size[2]*math.sin(angle)/2),
                            max(.0005,size[0]*math.cos(angle)/2),max(.0005,size[1]*math.cos(angle)/2)))
        self.loft(profile,material,weight,segments,tag=tag)

    def tube(self, points, radius, material, weight, segments=8):
        self.loft([(p,radius,radius) for p in points],material,weight,segments,False)

    def plate(self, outline, material, bone, thickness=.018):
        start=len(self.verts)
        pts=[Vector(p) for p in outline]
        offset=Vector((0,thickness,0))
        self.verts+=pts+[p-offset for p in pts]
        self.weights += [bone]*(2*len(pts))
        n=len(pts)
        face0=tuple(start+i for i in range(n))
        face1=tuple(start+n+i for i in reversed(range(n)))
        side=[(start+i,start+n+i,start+n+(i+1)%n,start+(i+1)%n) for i in range(n)]
        for face in [face0,face1]+side:
            self.faces.append(face)
            self.materials.append(material)
            self.tex.append(tuple((.5+(self.verts[k].x-pts[0].x)*2,.5+(self.verts[k].z-pts[0].z)*2) for k in face))

    def create(self,name,collection,morph=False):
        mesh=bpy.data.meshes.new(name)
        mesh.from_pydata(self.verts,[],self.faces)
        mesh.validate()
        mesh.update()
        obj=bpy.data.objects.new(name,mesh)
        collection.objects.link(obj)
        palette=list(dict.fromkeys(self.materials))
        for material in palette:
            mesh.materials.append(self.owner.material(material))
        uv=mesh.uv_layers.new(name='Character atlas')
        for face,material,coords in zip(mesh.polygons,self.materials,self.tex):
            face.material_index=palette.index(material)
            face.use_smooth=True
            tile=self.owner.palette[material][-1]
            for idx,(u,v) in zip(face.loop_indices,coords):
                uv.data[idx].uv=(tile%2*.5+.01+.48*max(0,min(1,u)),tile//2*.5+.01+.48*max(0,min(1,v)))
        groups={}
        for idx,weight in enumerate(self.weights):
            for bone,value in ({weight:1} if isinstance(weight,str) else weight).items():
                if value<.0001:
                    continue
                if bone not in groups:
                    groups[bone]=obj.vertex_groups.new(name=bone)
                groups[bone].add([idx],value,'REPLACE')
        modifier=obj.modifiers.new('Humanoid deformation','ARMATURE')
        modifier.object=self.owner.rig
        modifier.use_deform_preserve_volume=True
        obj.parent=self.owner.rig
        if morph:
            self.face_shapes(obj)
        return obj

    def face_shapes(self,obj):
        obj.shape_key_add(name='Neutral',from_mix=False)
        for name in ['Blink','Smile','Angry','Concerned','MouthOpen']:
            key=obj.shape_key_add(name=name,from_mix=False)
            key.value=0
            if name=='Blink':
                for label in ['Eye.L','Eye.R','UpperLid.L','UpperLid.R','LowerLid.L','LowerLid.R']:
                    for i in self.tags.get(label,[]):
                        p=key.data[i].co
                        p.z=1.671+(p.z-1.671)*.08
                        if label.startswith('Eye'):
                            p.y-=.005
            if name in ['Smile','MouthOpen']:
                for label in ['UpperLip','LowerLip','Mouth','Jaw']:
                    for i in self.tags.get(label,[]):
                        p=key.data[i].co
                        if name=='MouthOpen':
                            influence=max(0,min(1,(1.596-p.z)/.025)) if label=='Jaw' else 1
                            p.z-= influence*{'UpperLip':0,'LowerLip':.014,'Mouth':.007,'Jaw':.005}[label]
                        elif label!='Jaw':
                            p.x*=1.085
                            p.z+= min(abs(p.x)*.23,.008)-.002
            if name in ['Angry','Concerned']:
                for label in ['Brow.L','Brow.R','UpperLid.L','UpperLid.R']:
                    for i in self.tags.get(label,[]):
                        p=key.data[i].co
                        p.z+= (abs(p.x)-.044)*(.36 if name=='Angry' else -.42)


class Character:
    def __init__(self,slug,colors):
        self.slug=slug
        self.palette={k:(colors.get(k,values[0]),*values[1:]) for k,values in PALETTE.items()}
        self.scene=bpy.data.scenes.new(f'SIGIRIYA | {slug}')
        self.scene.unit_settings.system='METRIC'
        self.scene['forward_axis']='Blender +Y, glTF -Z'
        self.scene['design']='Original character for fictional mythology'
        self.cache={}
        self.collections={}
        self.parts={name:Part(self) for name in ['Anatomy','Face','Costume','Equipment']}

    def collection(self,name):
        if name not in self.collections:
            col=bpy.data.collections.new(name)
            self.scene.collection.children.link(col)
            self.collections[name]=col
        return self.collections[name]

    def material(self,name):
        if name in self.cache:
            return self.cache[name]
        color,rough,metal,slot=self.palette[name]
        mat=bpy.data.materials.new(name.title())
        mat.diffuse_color=(*color,1)
        mat.use_nodes=True
        ns,ls=mat.node_tree.nodes,mat.node_tree.links
        p=next(n for n in ns if n.type=='BSDF_PRINCIPLED')
        p.inputs['Roughness'].default_value=rough
        p.inputs['Metallic'].default_value=metal
        p.inputs['Base Color'].default_value=(*color,1)
        if name not in ['eye','iris','pupil','crease','stone']:
            images=[]
            for kind in ['albedo','normal']:
                t=ns.new('ShaderNodeTexImage')
                t.image=bpy.data.images.load(str(TEXTURES/f'characters-{kind}.png'),check_existing=True)
                t.image.colorspace_settings.name='sRGB' if kind=='albedo' else 'Non-Color'
                if not t.image.packed_file:
                    t.image.pack()
                images.append(t)
            mix=ns.new('ShaderNodeMix')
            mix.data_type='RGBA'
            mix.blend_type='MULTIPLY'
            mix.inputs[0].default_value=1
            mix.inputs[6].default_value=(*color,1)
            ls.new(images[0].outputs['Color'],mix.inputs[7])
            ls.new(mix.outputs[2],p.inputs['Base Color'])
            normal=ns.new('ShaderNodeNormalMap')
            normal.inputs['Strength'].default_value=.30 if name=='skin' else .58
            ls.new(images[1].outputs['Color'],normal.inputs['Color'])
            ls.new(normal.outputs['Normal'],p.inputs['Normal'])
        self.cache[name]=mat
        return mat

    def skeleton(self):
        data=bpy.data.armatures.new('Humanoid skeleton')
        rig=bpy.data.objects.new('Humanoid',data)
        self.collection('Rig and attachment sockets').objects.link(rig)
        self.rig=rig
        bpy.context.view_layer.objects.active=rig
        rig.select_set(True)
        bpy.ops.object.mode_set(mode='EDIT')
        def bone(name,head,tail,parent=None,deform=True):
            b=data.edit_bones.new(name)
            b.head=head
            b.tail=tail
            b.use_deform=deform
            if parent:
                b.parent=data.edit_bones[parent]
            return b
        bone('Root',(0,0,0),(0,0,.16),deform=False)
        bone('Pelvis',(0,0,.94),(0,0,1.065),'Root')
        bone('Spine',(0,0,1.065),(0,0,1.235),'Pelvis')
        bone('Chest',(0,0,1.235),(0,0,1.475),'Spine')
        bone('Neck',(0,0,1.475),(0,0,1.575),'Chest')
        bone('Head',(0,0,1.575),(0,0,1.79),'Neck')
        bone('Socket.Sheath',(-.153,-.056,1.002),(-.18,-.07,.89),'Pelvis')
        for side,s in SIDES:
            suffix='.'+side
            arm=arm_points(s)
            bone('Clavicle'+suffix,(s*.037,.003,1.445),arm[0],'Chest')
            bone('UpperArm'+suffix,arm[0],arm[3],'Clavicle'+suffix)
            bone('Forearm'+suffix,arm[3],arm[5],'UpperArm'+suffix)
            bone('Hand'+suffix,arm[5],arm[6],'Forearm'+suffix)
            for i,base in enumerate(['Thumb','Index','Middle','Ring','Little']):
                finger=digit_points(s,i)
                for j in range(3):
                    bone(f'{base}{j+1}{suffix}',finger[j],finger[j+1],
                         'Hand'+suffix if j==0 else f'{base}{j}{suffix}')
            bone('Thigh'+suffix,(s*.098,0,.928),(s*.101,.019,.515),'Pelvis')
            bone('Shin'+suffix,(s*.101,.019,.515),(s*.103,-.004,.13),'Thigh'+suffix)
            bone('Foot'+suffix,(s*.103,-.004,.13),(s*.104,.110,.062),'Shin'+suffix)
            bone('Toe'+suffix,(s*.104,.110,.062),(s*.104,.163,.05),'Foot'+suffix)
        bone('Socket.Sword',(-.388,.030,.864),(-.388,.035,.762),'Hand.R',False)
        bone('Socket.Shield',(.322,.051,1.106),(.353,.055,.983),'Forearm.L')
        bone('Socket.Map',(.382,.054,.860),(.382,.05,.79),'Hand.L',False)
        bpy.ops.object.mode_set(mode='OBJECT')
        rig.show_in_front=True
        return rig

