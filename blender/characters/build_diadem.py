"""Optional symbolic manifestation. This model is not used in the Chapter 01 cast."""
from math import cos, sin, pi, tau
import bpy
from palace_authoring import Asset, ROOT, GOLD, BRONZE


def build():
    source=ROOT/'blender/characters/ravana_tenfold_diadem.blend'
    target=ROOT/'public/assets/models/characters/ravana-tenfold-diadem.glb'
    if source.exists() or target.exists():
        raise FileExistsError('Preserving existing diadem files')
    a=Asset('ravana_tenfold_diadem',(0,0,0))
    a.section('Crown band and sun wheel')
    a.wire('Tenfold bronze aura',[(.37*cos(i*tau/80),.11+.37*sin(i*tau/80),.06)
           for i in range(80)],.018,BRONZE,True,10)
    a.wire('Inner sun ring',[(.273*cos(i*tau/64),.11+.273*sin(i*tau/64),.05)
           for i in range(64)],.011,GOLD,True,10)
    a.rosette(0,.11,.085,.092,GOLD,10)
    a.section('Ten stylized faces')
    for i in range(10):
        ang=i*tau/10+pi/2
        x,y=.37*cos(ang),.11+.37*sin(ang)
        a.oval('Repoussé face plaque',(x,y,.086),(.132,.166,.064),BRONZE,18)
        a.oval('Gilt fanned crest',(x,y+.066,.089),(.123,.055,.059),GOLD,16)
        for side in (-1,1):
            a.oval('Incised eye',(x+side*.029,y+.017,.119),(.027,.014,.012),GOLD,12)
        a.oval('Nose ridge',(x,y-.002,.122),(.021,.049,.02),GOLD,12)
        a.wire('Mouth relief',[(x-.03,y-.040,.113),(x,y-.044,.121),(x+.03,y-.040,.113)],
               .005,GOLD,False,6)
    window=bpy.context.window
    previous=window.scene
    window.scene=a.scene
    try:
        bpy.context.view_layer.update()
        bpy.data.libraries.write(str(source),{a.scene},compress=True)
        for obj in a.scene.objects:
            obj.select_set(True)
        bpy.ops.export_scene.gltf(filepath=str(target),export_format='GLB',use_selection=True,
                                 use_active_scene=True,export_animations=False,export_yup=True)
        print(f'Diadem saved: {source.name}, {target.name}')
    finally:
        window.scene=previous
        for obj in list(a.scene.objects):
            bpy.data.objects.remove(obj,do_unlink=True)
        for coll in a.collections.values():
            bpy.data.collections.remove(coll)
        bpy.data.scenes.remove(a.scene)

