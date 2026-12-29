"""Reference-led, low-poly Abhaya export. Builds only the approved milestone character."""
from math import cos, sin, pi, tau, atan2
import bpy
import numpy as np
from mathutils import Matrix, Quaternion, Vector
from character_rig import Character, Part, ROOT, SIDES
from character_motion import AXES, BODY, LIMBS, LENGTH, motion

CLIPS = ['Idle','Walk','Run','Jump','Fall','Land','Talk','Bow']
TILES = ['skin','hair','cloth','border','leather','bronze','gold','crest','linen','lip','iris','wood']
COLORS = [(169,105,65),(27,24,24),(111,36,48),(119,51,48),(67,42,30),(101,75,52),
          (173,124,63),(116,83,51),(45,38,34),(113,61,49),(51,34,22),(65,44,33)]


def make_atlas():
    # The face uses a tightly masked diffuse projection of the supplied front view.
    # Cloth, metalwork, and surface relief are authored patterns, including the sun badge.
    reference = bpy.data.images.load(str(ROOT/'blender/references/abhaya.png'),check_existing=True)
    w,h=reference.size
    raw=np.empty(w*h*4,dtype=np.float32)
    reference.pixels.foreach_get(raw)
    raw=raw.reshape(h,w,4)
    size=1024
    image=np.ones((size,size,4),dtype=np.float32)
    normal=image.copy()
    normal[:,:,:3]=(.5,.5,1)
    rng=np.random.default_rng(218)
    u,v=np.meshgrid(np.linspace(0,1,256),np.linspace(0,1,256))
    for idx,name in enumerate(TILES):
        x,y=idx%4*256,idx//4*256
        grit=rng.random(u.shape)-.5
        shade=np.tile(np.array(COLORS[idx],dtype=float)/255,(256,256,1))
        ridge=np.sin(tau*(7*u+1.2*np.sin(v*tau)))
        height=.09*ridge
        shade*= (1+.09*ridge+.055*grit)[...,None]
        if name in ['cloth','border','linen']:
            weave=np.sin(tau*u*70)*np.sin(tau*v*76)
            height=.13*weave+.16*ridge
            shade*= (1+.045*weave)[...,None]
        if name=='hair':
            strands=np.sin(tau*(42*u+2.4*np.sin(v*tau*1.8)))
            height=.26*strands+.12*ridge
            shade*= (1+.29*strands+.16*ridge)[...,None]
        if name=='border':
            engraving=(abs(v-.16)<.05)|(abs(v-.81)<.045)|((abs(np.sin(tau*u*8))>.78)&(v>.25)&(v<.72))
            shade[engraving]=(.67,.45,.245)
            height+=engraving*.23
        if name=='crest':
            X,Y=(u-.5)*2,(v-.5)*2
            r=np.hypot(X,Y)
            a=np.arctan2(Y,X)
            motif=(r<.22)|((r>.25)&(r<.30))|((r>.34)&(r<(.57+.14*np.cos(13*a)))&(np.cos(13*a)>.22))
            edge=(abs(r-.89)<.015)|(abs(r-.92)<.019)
            shade[motif|edge]=(.74,.53,.28)
            shade[r<.18]=(.84,.63,.36)
            height+=.5*motif+.3*edge
        gx=np.roll(height,-1,1)-np.roll(height,1,1)
        gy=np.roll(height,-1,0)-np.roll(height,1,0)
        n=np.stack((-gx*.30,-gy*.30,np.ones_like(gx)),axis=-1)
        n/=np.linalg.norm(n,axis=-1,keepdims=True)
        image[y:y+256,x:x+256,:3]=np.clip(shade,0,1)
        normal[y:y+256,x:x+256,:3]=np.round((n*.5+.5)*47)/47
    U,V=np.meshgrid(np.linspace(0,1,512),np.linspace(0,1,256))
    ang=tau*U
    sample_x=206+34*np.cos(ang)
    sample_y=np.interp(V,[0,.10,.21,.33,.43,.54,.64,.78,.92,1],[187,180,170,163,154,144,135,123,111,105])
    sample=raw[np.clip(h-1-np.rint(sample_y).astype(int),0,h-1),np.clip(np.rint(sample_x).astype(int),0,w-1),:3]
    # bpy image pixels from a loaded color PNG are display-encoded for byte storage.
    front=np.clip((np.sin(ang)-.38)/.55,0,1)
    # Hide the backdrop and hairline at the boundaries with the warm skin ground.
    chroma=sample[:,:,0]-sample[:,:,2]
    mask=np.clip((chroma-.018)/.10,0,1)*front
    common=np.array([.62,.395,.259])
    shade=sample*mask[...,None]+common*(1-mask[...,None])
    image[768:,:512,:3]=np.clip(shade,0,1)
    result=[]
    for suffix,pixels in [('albedo',image),('normal',normal)]:
        label=f'Abhaya reference {suffix} 1024'
        tex=bpy.data.images.new(label,size,size,alpha=False)
        tex.colorspace_settings.name='sRGB' if suffix=='albedo' else 'Non-Color'
        tex.pixels.foreach_set(pixels.ravel())
        ext='jpg' if suffix=='albedo' else 'png'
        path=ROOT/'public/assets/textures'/f'abhaya-reference-{suffix}.{ext}'
        tex.filepath_raw=str(path)
        tex.file_format='JPEG' if suffix=='albedo' else 'PNG'
        tex.save()
        bpy.data.images.remove(tex)
        packed=bpy.data.images.load(str(path))
        packed.colorspace_settings.name='sRGB' if suffix=='albedo' else 'Non-Color'
        packed.pack()
        result.append(packed)
    return result


class BudgetPart(Part):
    def loft(self, profile, material, weights, segments=16, upright=True, rounded=None, tag=None, fixed=False):
        if not fixed:
            segments=max(5,round(segments*.59))
        start=len(self.faces)
        super().loft(profile,material,weights,segments,upright,rounded,tag,True)
        if material=='portrait':
            for f in range(start,len(self.faces)):
                self.tex[f]=tuple((u,max(0,min(1,(self.verts[i].z-1.54)/.24)))
                                  for i,(u,v) in zip(self.faces[f],self.tex[f]))

    def create_merged(self,name,collection,mat,face=False):
        # Retain UV islands and skin weights while sharing one material across both meshes.
        palette=self.owner.palette
        used=set(self.materials)
        for key in used:
            palette.setdefault(key,palette['skin'])
        obj=super().create(name,collection,morph=face)
        uv=obj.data.uv_layers.active
        for polygon,key,coords in zip(obj.data.polygons,self.materials,self.tex):
            polygon.material_index=0
            for loop,(u,v) in zip(polygon.loop_indices,coords):
                u,v=max(0,min(1,u)),max(0,min(1,v))
                if key=='portrait':
                    x,y=.004+u*.491,.754+v*.242
                else:
                    index=TILES.index(key)
                    x,y=index%4*.25+.004+.242*u,index//4*.25+.004+.242*v
                uv.data[loop].uv=(x,y)
        obj.data.materials.clear()
        obj.data.materials.append(mat)
        return obj


def band(p, name, points, radius, finish, weights):
    p.tube(points,radius,finish,weights,6)


def character_geometry(c):
    from character_designs import anatomy
    body=BudgetPart(c)
    c.parts['Anatomy']=body
    anatomy(c)
    # Short black trousers and asymmetrical maroon wrap with gold woven edging.
    for side,s in SIDES:
        k='.'+side
        body.loft([((s*.102,.005,z),rx,ry) for z,rx,ry in [
            (.542,.058,.058),(.598,.066,.063),(.72,.070,.062),(.824,.068,.062),(.918,.058,.055)
        ]],'linen','Thigh'+k,20)
    n=28
    wrap=[(.596,.200,.129),(.642,.204,.135),(.732,.207,.130),(.83,.195,.126),(.921,.176,.115),(.985,.148,.105)]
    start=len(body.verts)
    body.loft([((0,.002,z),r,d) for z,r,d in wrap],'cloth','Pelvis',n,
              rounded=lambda pt,a,j:1+.046*cos(8*a+.46*j),fixed=True)
    for j in range(len(wrap)):
        for i in range(n):
            a=i*tau/n
            idx=start+j*n+i
            body.verts[idx].z+=(.030*cos(a+.75)+.026*cos(a*2))*max(0,1-j/5)
            mix=max(0,.83-j*.166)
            left=(cos(a)+1)/2
            body.weights[idx]={'Pelvis':1-mix,'Thigh.L':mix*left,'Thigh.R':mix*(1-left)}
    for i in range(n):
        body.materials[i+len(body.faces)-(len(wrap)-1)*n-2]='border'
    # Front folded hanging panel drops off-center, matching the front/back silhouette.
    for side,s in SIDES:
        p=[(s*.018,.132,.967),(s*.063,.137,.88),(s*.090,.148,.77),(s*.054,.153,.625),
           (s*.010,.149,.56),(-s*.014,.138,.62)]
        body.plate(list(reversed(p)) if s==1 else p,'cloth','Thigh'+'.'+side,.015)
        band(body,'panel edge',[(x,y+.004,z) for x,y,z in p[2:]],.0048,'gold','Thigh'+'.'+side)
    body.loft([((0,0,z),r,d) for z,r,d in [(.964,.153,.109),(1.016,.151,.107),(1.058,.137,.097)]],
              'leather','Pelvis',26)
    for offset in (0,.032):
        band(body,'belt',[((.150-offset*.03)*cos(a*tau/24),.105*sin(a*tau/24),.978+offset+.008*cos(a*tau/24))
                          for a in range(25)],.008,'leather','Pelvis')
    body.oval((0,.116,1.001),(.073,.02,.070),'gold','Pelvis',18,8)
    # Bare upper arms and back, with a diagonal burgundy garment and bronze half cuirass.
    start_face=len(body.faces)
    shirt_segments=20
    body.loft([((0,.019,z),r,d) for z,r,d in [
        (1.06,.133,.088),(1.13,.147,.097),(1.25,.174,.106),(1.34,.184,.107),(1.40,.164,.098)
    ]],'cloth',['Pelvis','Spine','Spine','Chest','Chest'],shirt_segments,fixed=True)
    # Preserve the exposed back in the turnaround. The harness covers the upper cut edges.
    keep=[i for i in range(start_face,len(body.faces)-2)
          if 0<=(i-start_face)%shirt_segments<shirt_segments//2]
    for group in [body.faces,body.materials,body.tex]:
        group[start_face:]=[group[i] for i in keep]
    armor=[(-.018,.115,1.284),(.012,.113,1.417),(.119,.091,1.464),(.174,.080,1.412),
           (.176,.093,1.348),(.132,.113,1.255),(.089,.128,1.227)]
    armor=[(x,y+.024,z) for x,y,z in armor]
    body.plate(armor,'bronze','Chest',.022)
    band(body,'rim',armor+[armor[0]],.008,'gold','Chest')
    crest=[(.083+.047*cos(i*tau/18),.161,1.354+.053*sin(i*tau/18)) for i in range(18)]
    body.plate(list(reversed(crest)),'crest','Chest',.005)
    # Fit full emblem UVs rather than relying on the generic small plate UVs.
    for index in range(len(body.faces)-len(crest)-2,len(body.faces)):
        body.tex[index]=tuple((.5+(body.verts[i].x-.083)/.094,.5+(body.verts[i].z-1.354)/.106)
                              for i in body.faces[index])
    body.oval((.142,.018,1.458),(.106,.164,.063),'bronze','Chest',18,7)
    for shift in [-.013,.010]:
        band(body,'crossed leather harness',[(x+shift,y,z) for x,y,z in [
             (-.125,.085,1.156),(-.073,.111,1.210),(.088,.103,1.359),(.131,.048,1.458),
             (.127,-.057,1.453),(.084,-.098,1.364),(-.073,-.102,1.259),(-.124,-.081,1.203)]],
             .016,'leather','Chest')
        band(body,'maroon cross back',[(x+shift,y,z) for x,y,z in [
             (-.150,.042,1.452),(-.151,-.047,1.449),(-.104,-.099,1.361),
             (-.023,-.103,1.265),(.077,-.086,1.164),(.110,-.081,1.073)]],.025,'cloth','Chest')
    from character_rig import arm_points
    for side,s in SIDES:
        f='.'+side
        arm=arm_points(s)
        body.oval((s*.179,.011,1.422),(.108,.108,.112),'skin','UpperArm'+f,15,7)
        body.loft([(arm[3],.038,.036),(arm[4],.045,.043),(arm[5],.031,.029)],
                  'bronze','Forearm'+f,22,False)
        for q,rx,ry in [(arm[3],.041,.039),(arm[5],.033,.031)]:
            body.oval(q,(rx*2,.064,ry*1.75),'leather','Forearm'+f,13,5)
        for d in range(3):
            body.oval((s*(.309+d*.013),.052,1.13-d*.045),(.017,.019,.021),'gold','Forearm'+f,10,5)
        body.loft([((s*.103,.048 if z<.075 else .013,z),w,d) for z,w,d in [
            (.006,.046,.111),(.020,.049,.113),(.043,.043,.095),(.059,.039,.072)
        ]],'leather','Foot'+f,23)
        body.oval((s*.104,.064,.059),(.077,.141,.045),'skin','Foot'+f,17,7)
        for y in (.015,.079):
            band(body,'sandal strap',[(s*.103+.042*cos(a*pi/9),y,.043+.044*sin(a*pi/9)) for a in range(10)],
                 .008,'leather','Foot'+f)
        band(body,'ankle band',[(s*.103+.031*cos(i*tau/16),.003+.032*sin(i*tau/16),.102) for i in range(17)],
             .008,'leather','Foot'+f)
    # Sheathed blade on the left hip, opposite the exposed right arm.
    sc=[(.184,-.022,.521),(.170,-.013,.643),(.147,.012,.830),(.139,.025,1.007)]
    body.loft([(p,w,d) for p,w,d in zip(sc,[.009,.025,.028,.030],[.013,.017,.018,.019])],
              'leather','Socket.Sheath',20,False)
    for point in [sc[0],sc[-1],sc[1]]:
        body.oval(point,(.045,.036,.047),'gold','Socket.Sheath',13,5)
    band(body,'sword grip',[(.139,.024,.998),(.128,.030,1.088),(.121,.032,1.122)],.014,'leather','Socket.Sheath')
    band(body,'sword guard',[(.102,.029,1.025),(.140,.028,1.029),(.181,.029,1.018)],.009,'gold','Socket.Sheath')
    body.oval((.120,.031,1.122),(.044,.036,.045),'gold','Socket.Sheath',14,7)
    return body


def portrait(c,body):
    p=BudgetPart(c)
    # Brow, cheek, nasal bridge, lips and jaw are built into the diffuse-mapped head surface.
    rings=[(1.543,.031,.032,.020),(1.554,.045,.043,.023),(1.566,.055,.053,.023),
           (1.581,.064,.062,.016),(1.597,.070,.067,.012),(1.616,.075,.070,.010),
           (1.630,.076,.070,.007),(1.644,.076,.071,.006),(1.657,.076,.073,.005),
           (1.672,.075,.073,.004),(1.688,.075,.076,.004),(1.708,.075,.076,.003),
           (1.73,.073,.072,.002),(1.751,.063,.061,.001),(1.774,.034,.044,-.007),
           (1.785,.006,.013,-.010)]
    n=40
    p.loft([((0,y,z),r,d) for z,r,d,y in rings],'portrait','Head',n,fixed=True,tag='Jaw')
    for row,(z,r,d,y) in enumerate(rings):
        for i in range(n):
            a=i*tau/n
            front=max(0,sin(a))
            vert=p.verts[row*n+i]
            vert.y+=(.036*np.exp(-((z-1.628)/.019)**2)+.020*np.exp(-((z-1.654)/.033)**2))*front**37
            vert.y+=.008*np.exp(-((z-1.586)/.014)**2)*front**14
            # Subtle orbital recess and a broader cheek plane.
            vert.y-=.008*np.exp(-((z-1.669)/.011)**2)*max(0,1-abs(abs(vert.x)-.034)*65)*front
    for side,s in SIDES:
        p.oval((s*.076,.004,1.641),(.026,.036,.054),'skin','Head',16,8)
    # Dark wavy crown, swept sides, soft curls at the nape, and no topknot.
    profile=[(1.650,.076,.075,-.010),(1.695,.084,.087,-.009),(1.730,.087,.082,-.01),
             (1.772,.075,.073,-.009),(1.803,.056,.060,-.005),(1.823,.029,.034,-.013),(1.828,.006,.009,-.020)]
    start=len(body.verts)
    body.loft([((0,y,z),w,d) for z,w,d,y in profile],'hair','Head',30,
              rounded=lambda pt,a,j:1+.06*sin(a*7+.8*j)+.032*cos(a*11),fixed=True)
    for i in range(30):
        a=i*tau/30
        front=max(0,sin(a))
        body.verts[start+i].z+=.075*front**1.1+.012*cos(a*3)
        body.verts[start+30+i].z+=.043*front
    for i,s in enumerate([-1,1]):
        for j in range(4):
            a=(j-.2)*.42
            x=s*(.086-.008*j)
            y=.045-.027*j
            z=1.692+.015*sin(j+1)
            body.oval((x,y,z),(.028,.037,.064),'hair','Head',13,7)
    for j in range(6):
        a=j*tau/6
        band(body,'swept waved lock',[(.048*cos(a),.062*sin(a),1.754),(.055*cos(a+.3),.063*sin(a+.3),1.783),
             (.044*cos(a+.62),.053*sin(a+.62),1.806),(.022*cos(a+1),.031*sin(a+1),1.823)],.006,'hair','Head')
    return p

