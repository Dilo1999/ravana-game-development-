"""Original metric palace asset authoring. Coordinate inputs follow the Three.js level."""
import math
import random
from pathlib import Path
from collections import defaultdict

import bpy
import numpy as np
from mathutils import Vector

ROOT = Path(__file__).resolve().parent.parent
TEX = ROOT / "public/assets/textures"
TERRACOTTA = [(0.34, .09, .044), (.40, .12, .065), (.28, .069, .035), (.44, .14, .077)]
PALETTE = {
    "Granite": ((.30, .25, .197), .87, 0, "stone"),
    "Sandstone": ((.53, .35, .226), .83, 0, "stone"),
    "Carved sandstone": ((.65, .46, .29), .79, 0, "stone"),
    "Recess": ((.18, .126, .09), .9, 0, "stone"),
    "Dark jackwood": ((.105, .047, .031), .65, 0, "timber"),
    "Oiled jackwood": ((.19, .083, .048), .57, 0, "timber"),
    "Antique bronze": ((.39, .205, .071), .51, .72, None),
    "Gilt bronze": ((.69, .40, .139), .41, .66, None),
    "Maroon textile": ((.29, .031, .047), .91, 0, "cloth"),
    "Vermilion textile": ((.46, .051, .035), .84, 0, "cloth"),
    "Woven ivory": ((.62, .48, .32), .92, 0, "cloth"),
    "Fired earthenware": ((.42, .151, .078), .79, 0, "stone"),
    "Lotus leaf": ((.11, .24, .062), .64, 0, None),
    "Lotus petal": ((.65, .205, .31), .48, 0, None),
    "Lotus pollen": ((.81, .52, .16), .7, 0, None),
    "Wet stone": ((.22, .23, .16), .66, 0, "stone"),
    "Wick": ((.063, .045, .032), .88, 0, None),
}
for index, shade in enumerate(TERRACOTTA):
    PALETTE[f"Roof tile {index}"] = (shade, .84, 0, "stone")
STONE, SAND, TRIM, DEEP = "Granite", "Sandstone", "Carved sandstone", "Recess"
WOOD, OILED, BRONZE, GOLD = "Dark jackwood", "Oiled jackwood", "Antique bronze", "Gilt bronze"
RED, MAROON, IVORY = "Vermilion textile", "Maroon textile", "Woven ivory"


def axial(point):
    return Vector((point[0], -point[2], point[1]))


def texture_set():
    """Bake tileable material relief and albedo with no Blender-only shader inputs."""
    size = 1024
    y, x = np.mgrid[0:size, 0:size].astype(np.float32) / size
    rng = np.random.default_rng(19)

    def noise(freq_x, freq_y):
        data = rng.random((freq_y, freq_x), dtype=np.float32)
        u, v = x * freq_x, y * freq_y
        i, j = u.astype(int), v.astype(int)
        a, b = u - i, v - j
        a, b = a*a*(3-2*a), b*b*(3-2*b)
        return (
            data[j, i]*(1-a)*(1-b) + data[j, (i+1)%freq_x]*a*(1-b)
            + data[(j+1)%freq_y, i]*(1-a)*b + data[(j+1)%freq_y, (i+1)%freq_x]*a*b
        )

    def save(name, values, colorspace):
        path = TEX / f"{name}.png"
        if path.exists():
            return
        image = bpy.data.images.new(name, width=size, height=size, alpha=False)
        image.colorspace_settings.name = colorspace
        rgba = np.ones((size, size, 4), dtype=np.float32)
        rgba[:, :, :3] = values
        image.pixels.foreach_set(rgba.ravel())
        image.file_format = "PNG"
        image.filepath_raw = str(path)
        image.save()
        bpy.data.images.remove(image)

    for name in ("stone", "timber", "cloth"):
        if (TEX / f"{name}-albedo.png").exists() and (TEX / f"{name}-normal.png").exists():
            continue
        grain = noise(54, 57)
        if name == "stone":
            broad = noise(7, 9)
            fine = noise(23, 27)
            pits = np.maximum(0, grain - .72)
            height = .50 + .2*broad + .10*fine - .35*pits
            shade = .73 + .26*broad + .11*fine - .36*pits
        elif name == "timber":
            warp = noise(7, 4)
            lines = np.sin(2*math.pi*(x*47 + warp*2.7))
            ribbon = noise(66, 7)
            height = .5 + .12*lines + .14*ribbon
            shade = .85 + .08*lines + .19*ribbon
        else:
            weave = np.sin(x*math.tau*102)*np.sin(y*math.tau*96)
            height = .6 + .036*weave + .07*noise(78, 76)
            shade = .91 + .096*weave + .045*grain
        dx, dy = (np.roll(height, -1, axis=k) - np.roll(height, 1, axis=k) for k in (1, 0))
        normals = np.stack((-dx*5, -dy*5, np.ones_like(height)), axis=2)
        normals /= np.linalg.norm(normals, axis=2, keepdims=True)
        save(f"{name}-albedo", np.clip(shade[..., None], 0, 1), "sRGB")
        save(f"{name}-normal", normals*.5 + .5, "Non-Color")


class Asset:
    def __init__(self, slug, origin):
        self.slug = slug
        self.origin = Vector(origin)
        self.scene = bpy.data.scenes.new(f"SIGIRIYA | {slug}")
        self.scene.unit_settings.system = "METRIC"
        self.scene["design"] = "Original Sri Lankan fantasy architecture for fictional mythology"
        self.scene["game_origin_xyz"] = list(origin)
        self.collections = {}
        self.pivots = {}
        self.materials = {}
        self.rng = random.Random(190)
        self.group = "Masonry"
        self.pivot = None

    def section(self, name):
        self.group = name
        self.pivot = None

    def collection(self, name):
        if name not in self.collections:
            col = bpy.data.collections.new(name)
            self.scene.collection.children.link(col)
            self.collections[name] = col
        return self.collections[name]

    def point(self, p):
        return axial(Vector(p)-self.origin)

    def hinge(self, name, point):
        obj = bpy.data.objects.new(name, None)
        self.collection(self.group).objects.link(obj)
        obj.location = self.point(point)
        self.pivots[name] = obj
        self.pivot = obj

    def material(self, name):
        if name in self.materials:
            return self.materials[name]
        color, roughness, metallic, family = PALETTE[name]
        mat = bpy.data.materials.new(name)
        mat.diffuse_color = (*color, 1)
        mat.use_nodes = True
        nodes, links = mat.node_tree.nodes, mat.node_tree.links
        surface = next(n for n in nodes if n.type == "BSDF_PRINCIPLED")
        surface.inputs["Base Color"].default_value = (*color, 1)
        surface.inputs["Roughness"].default_value = roughness
        surface.inputs["Metallic"].default_value = metallic
        if family:
            tint = nodes.new("ShaderNodeTexImage")
            tint.image = bpy.data.images.load(str(TEX / f"{family}-albedo.png"), check_existing=True)
            tint.image.pack()
            mix = nodes.new("ShaderNodeMix")
            mix.data_type = "RGBA"
            mix.blend_type = "MULTIPLY"
            mix.inputs[0].default_value = 1
            mix.inputs[6].default_value = (*color, 1)
            links.new(tint.outputs["Color"], mix.inputs[7])
            links.new(mix.outputs[2], surface.inputs["Base Color"])
            bump = nodes.new("ShaderNodeTexImage")
            bump.image = bpy.data.images.load(str(TEX / f"{family}-normal.png"), check_existing=True)
            bump.image.colorspace_settings.name = "Non-Color"
            bump.image.pack()
            normal = nodes.new("ShaderNodeNormalMap")
            normal.inputs["Strength"].default_value = .46 if family == "cloth" else .65
            links.new(bump.outputs["Color"], normal.inputs["Color"])
            links.new(normal.outputs["Normal"], surface.inputs["Normal"])
        if name == "Lotus pollen":
            surface.inputs["Emission Color"].default_value = (.8,.27,.04,1)
            surface.inputs["Emission Strength"].default_value = .16
        self.materials[name] = mat
        return mat

    def mesh(self, name, point, verts, faces, mat, bevel=0, smooth=False, angle=0):
        mesh = bpy.data.meshes.new(name)
        # Game x/y/z is right-handed. The Blender basis conversion preserves winding.
        mesh.from_pydata([axial(v) for v in verts], [], faces)
        mesh.update()
        uv = mesh.uv_layers.new(name="UVMap")
        for face in mesh.polygons:
            face.use_smooth = smooth
            axes = sorted(range(3), key=lambda k: abs(face.normal[k]))[:2]
            if 2 in axes and axes[0] == 2:
                axes.reverse()
            for li in face.loop_indices:
                co = mesh.vertices[mesh.loops[li].vertex_index].co
                uv.data[li].uv = tuple(co[k] * (2.2 if PALETTE[mat][-1] == "cloth" else .8) for k in axes)
        obj = bpy.data.objects.new(name, mesh)
        self.collection(self.group).objects.link(obj)
        obj.location = self.point(point)
        obj.rotation_euler.z = angle
        if self.pivot:
            obj.parent = self.pivot
            obj.location -= self.pivot.location
        mesh.materials.append(self.material(mat))
        if bevel > 0:
            modifier = obj.modifiers.new("Soft worn edges", "BEVEL")
            modifier.width = bevel
            modifier.segments = 2
            modifier.affect = "EDGES"
            modifier.harden_normals = True
        return obj

    def box(self, name, p, size, mat, bevel=.018, angle=0):
        x,y,z = [s/2 for s in size]
        verts = [(-x,-y,-z),(x,-y,-z),(x,-y,z),(-x,-y,z),
                 (-x,y,-z),(x,y,-z),(x,y,z),(-x,y,z)]
        faces = [(0,1,2,3),(7,6,5,4),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)]
        return self.mesh(name,p,verts,faces,mat,bevel,angle=angle)

    def rings(self, name, p, profile, mat, sides=16, angle=0, smooth=True):
        verts = [(rx*math.cos(i*math.tau/sides+angle), h, rz*math.sin(i*math.tau/sides+angle))
                 for h,rx,rz in profile for i in range(sides)]
        faces = [tuple(range(sides)), tuple(reversed(range(len(verts)-sides,len(verts))))]
        for j in range(len(profile)-1):
            for i in range(sides):
                a, b = j*sides+i, j*sides+(i+1)%sides
                faces.append((a,a+sides,b+sides,b))
        return self.mesh(name,p,verts,faces,mat,smooth=smooth)

    def oval(self,name,p,size,mat,sides=16):
        return self.rings(name,p,[(size[1]*.5*math.sin(a),max(.001,size[0]*.5*math.cos(a)),
                                   max(.001,size[2]*.5*math.cos(a)))
                                  for a in [math.pi*(j/8-.5) for j in range(9)]],mat,sides)

    def wire(self,name,points,radius,mat,loop=False,sides=6):
        points = [Vector(p) for p in points]
        verts,faces = [],[]
        origin=points[0]
        for i,p in enumerate(points):
            prev = points[i-1] if i or loop else p
            nxt = points[(i+1)%len(points)] if i+1<len(points) or loop else p
            tangent = (nxt-prev).normalized()
            axis = Vector((0,0,1)) if abs(tangent.z)<.85 else Vector((0,1,0))
            u = tangent.cross(axis).normalized()
            v = tangent.cross(u)
            for j in range(sides):
                angle=j*math.tau/sides
                verts.append(p-origin+radius*(u*math.cos(angle)+v*math.sin(angle)))
        for i in range(len(points) if loop else len(points)-1):
            for j in range(sides):
                a,b=i*sides,(i+1)%len(points)*sides
                faces.append((a+j,a+(j+1)%sides,b+(j+1)%sides,b+j))
        return self.mesh(name,origin,verts,faces,mat,smooth=True)

    def rosette(self,x,y,z,r,mat=GOLD,petals=8):
        pts=[]
        for i in range(petals*8):
            a=i*math.tau/(petals*8)
            d=r*(.72+.28*math.cos(a*petals))
            pts.append((x+d*math.cos(a),y+d*math.sin(a),z))
        self.wire("Lotus relief",pts,max(.008,r*.048),mat,True)
        self.oval("Lotus boss",(x,y,z+.01),(r*.57,r*.57,.05),mat,12)

    def textile(self,name,x,y,z,w,h,mat,fold=.07,pointed=False):
        cols,rows=16,8
        verts=[]
        for j in range(rows+1):
            v=j/rows
            for i in range(cols+1):
                u=i/cols
                hem=(1-abs(2*u-1))*.22 if pointed else 0
                verts.append(((u-.5)*w, -v*(h+hem), fold*math.sin(u*math.tau*3)*(v*.8+.2)))
        faces=[(j*(cols+1)+i,j*(cols+1)+i+1,(j+1)*(cols+1)+i+1,(j+1)*(cols+1)+i)
               for j in range(rows) for i in range(cols)]
        back = len(verts)
        verts += [(u,v,d-.008) for u,v,d in verts]
        faces += [tuple(back+i for i in reversed(f)) for f in faces]
        self.mesh(name,(x,y,z),verts,faces,mat,smooth=True)

    def build_export(self):
        out = ROOT / "public/assets/models/palace" / (self.slug.replace("_","-") + ".glb")
        source = ROOT / "blender/environment" / (self.slug + ".blend")
        if source.exists() or out.exists():
            raise FileExistsError(f"Preserve the existing authored asset: {self.slug}")
        win = bpy.context.window
        previous = win.scene
        win.scene = self.scene
        try:
            originals=list(self.scene.objects)
            bpy.context.view_layer.update()
            self.scene["mesh_parts"] = len(originals)
            bpy.data.libraries.write(str(source), {self.scene}, compress=True)
            batches=defaultdict(list)
            graph=bpy.context.evaluated_depsgraph_get()
            for obj in originals:
                if obj.type != "MESH":
                    continue
                name=obj.users_collection[0].name
                # Keep per-area collections and hinge pivots as separately culled runtime meshes.
                evaluated=obj.evaluated_get(graph)
                mesh=bpy.data.meshes.new_from_object(evaluated,preserve_all_data_layers=True,depsgraph=graph)
                batch=bpy.data.objects.new(name+" | "+mesh.materials[0].name,mesh)
                self.collection("Runtime batches").objects.link(batch)
                batch.matrix_world=obj.matrix_world
                if obj.parent:
                    batch.parent=obj.parent
                    batch.matrix_parent_inverse=obj.parent.matrix_world.inverted()
                batches[(name,mesh.materials[0].name,obj.parent)].append(batch)
            bpy.ops.object.select_all(action="DESELECT")
            selected=[]
            for group in batches.values():
                for obj in group:
                    obj.select_set(True)
                active=group[0]
                bpy.context.view_layer.objects.active=active
                if len(group)>1:
                    bpy.ops.object.join()
                active.select_set(False)
                selected.append(active)
            for obj in selected+list(self.pivots.values()):
                obj.select_set(True)
            bpy.ops.export_scene.gltf(filepath=str(out),export_format="GLB",use_selection=True,use_active_scene=True,
                                      export_extras=True,export_yup=True)
            print(f"Verified write: {source.name} {source.stat().st_size:,} bytes; "
                  f"{out.name} {out.stat().st_size:,} bytes; {len(selected)} draw batches")
        finally:
            win.scene = previous
            for obj in list(self.scene.objects):
                bpy.data.objects.remove(obj,do_unlink=True)
            for collection in list(self.collections.values()):
                bpy.data.collections.remove(collection)
            bpy.data.scenes.remove(self.scene)


