"""Original character anatomy, costumes, and bone-bound fittings."""
from math import sin, cos, pi, tau
from mathutils import Vector
from character_rig import SIDES, arm_points, digit_points

COLORS={
 'abhaya':{'cloth':(.40,.124,.046),'lining':(.165,.053,.041),'leather':(.19,.082,.044)},
 'ravana':{'skin':(.34,.151,.087),'cloth':(.39,.043,.052),'lining':(.21,.031,.036),'gold':(.77,.44,.124)},
 'kalanethra':{'skin':(.32,.146,.080),'cloth':(.16,.028,.041),'lining':(.054,.032,.034),'bronze':(.268,.142,.071)},
 'royal_guard':{'skin':(.38,.172,.080),'cloth':(.133,.205,.202),'lining':(.061,.132,.129)},
 'royal_messenger':{'skin':(.46,.215,.109),'cloth':(.206,.273,.135),'lining':(.082,.183,.096),'linen':(.67,.51,.34)},
}


def anatomy(c):
    p=c.parts['Anatomy']
    torso=[
      (.90,.109,.073,-.006,'Pelvis'),(.955,.139,.092,-.004,'Pelvis'),(1.005,.13,.082,.001,'Pelvis'),
      (1.07,.122,.080,0,{'Pelvis':.54,'Spine':.46}),(1.13,.127,.084,0,'Spine'),
      (1.205,.146,.094,-.002,{'Spine':.64,'Chest':.36}),(1.285,.165,.100,.003,'Chest'),
      (1.355,.177,.095,.006,'Chest'),(1.413,.183,.082,.002,'Chest'),(1.453,.141,.064,-.001,'Chest'),
      (1.477,.091,.053,0,{'Chest':.72,'Neck':.28}),(1.501,.054,.048,.003,'Neck'),
      (1.553,.047,.042,.012,{'Neck':.86,'Head':.14}),(1.579,.046,.041,.012,{'Neck':.44,'Head':.56})
    ]
    p.loft([((0,y,z),w,d) for z,w,d,y,b in torso],'skin',[b for z,w,d,y,b in torso],36)
    for side,s in SIDES:
        f='.'+side
        arm=arm_points(s)
        radii=[(.059,.060),(.054,.051),(.040,.041),(.033,.033),(.037,.034),(.025,.022),(.029,.015)]
        profile=[(center,rx,ry) for center,(rx,ry) in zip(arm,radii)]
        weights=[{'UpperArm'+f:.73,'Chest':.27},'UpperArm'+f,'UpperArm'+f,
                 {'UpperArm'+f:.45,'Forearm'+f:.55},'Forearm'+f,
                 {'Forearm'+f:.38,'Hand'+f:.62},'Hand'+f]
        p.loft([((s*.129,-.001,1.459),.023,.034),*profile],'skin',['Chest',*weights],24,False)
        p.oval((s*.375,.015,.911),(.077,.035,.100),'skin','Hand'+f,20)
        for i,name in enumerate(['Thumb','Index','Middle','Ring','Little']):
            points=digit_points(s,i)
            radius=.011 if i in (0,2) else .0088
            p.loft([(q,radius*(1-j*.19),radius*(.91-j*.16)) for j,q in enumerate(points)],'skin',
                   [f'{name}{min(3,j+1)}{f}' for j in range(4)],10,False)
            nail=Vector(points[-1]).lerp(Vector(points[-2]),.22)
            p.oval((nail.x,nail.y+.006,nail.z),(.012,.006,.015),'lip',f'{name}3{f}',8,5)
        profile=[(.068,.028,.033,.006,'Foot'+f),(.117,.030,.034,-.004,{'Shin'+f:.52,'Foot'+f:.48}),(.195,.039,.042,-.008,'Shin'+f),
                 (.282,.050,.054,-.011,'Shin'+f),(.384,.054,.058,-.018,'Shin'+f),
                 (.468,.046,.047,.008,'Shin'+f),(.519,.052,.052,.019,{'Shin'+f:.48,'Thigh'+f:.52}),
                 (.576,.058,.060,.013,'Thigh'+f)]
        # Omit covered upper-leg skin so the wrap and body cannot intersect as they deform.
        if c.slug in ('ravana','royal_messenger'):
            profile += [(.608,.056,.056,.01,'Thigh'+f),(.641,.041,.045,.007,'Thigh'+f)]
        else:
            profile += [(.664,.068,.067,.001,'Thigh'+f),(.696,.056,.054,-.002,'Thigh'+f),
                        (.725,.039,.041,-.004,'Thigh'+f)]
        p.loft([((s*.102,y,z),w,d) for z,w,d,y,b in profile],'skin',[b for z,w,d,y,b in profile],28)


def face(c,older=False):
    p=c.parts['Face']
    jaw_scale={'ravana':1.115,'kalanethra':1.10,'royal_guard':1.065,'royal_messenger':.91}.get(c.slug,1)
    nose_scale={'ravana':1.14,'kalanethra':1.24,'royal_guard':1.09,'royal_messenger':.89}.get(c.slug,1)
    rings=[
      (1.543,.032,.036,.026),(1.558,.048,.048,.027),(1.576,.060,.058,.023),(1.596,.067,.066,.017),
      (1.625,.075,.072,.010),(1.646,.079,.076,.007),(1.672,.076,.078,.003),(1.701,.076,.077,.002),
      (1.732,.077,.073,.004),(1.757,.065,.066,.004),(1.781,.043,.045,.002),(1.791,.005,.012,.002)
    ]
    def planes(center,angle,j):
        # Orbital recess and flattened facial planes.
        front=max(0,sin(angle))
        cheeks=1+.052*cos(angle*6)
        return 1+(cheeks-1)*front-(.073 if j in (6,7) else .012)*front**5
    p.loft([((0,y,z),w*(jaw_scale if z<1.646 else 1),d) for z,w,d,y in rings],
           'skin','Head',48,rounded=planes,tag='Jaw')
    for side,s in SIDES:
        p.oval((s*.077,.003,1.645),(.029,.039,.057),'skin','Head',16)
        p.oval((s*.085,.016,1.642),(.012,.014,.025),'lip','Head',12,7)
        x=s*.035
        p.oval((x,.074,1.671),(.041,.026,.021),'eye','Head',22,10,tag='Eye.'+side)
        p.oval((x,.0872,1.671),(.015,.0038,.016),'iris','Head',16,10,tag='Eye.'+side)
        p.oval((x,.0892,1.671),(.0061,.0018,.008),'pupil','Head',12,8,tag='Eye.'+side)
        for sign,label in [(1,'UpperLid'),(-1,'LowerLid')]:
            curve=[(x+.020*cos(j*pi/12),.081+.006*sin(j*pi/12),
                    1.671+sign*.0098*sin(j*pi/12)) for j in range(13)]
            start=len(p.verts)
            p.tube(curve,.0026 if sign==1 else .0029,'skin','Head',8)
            p.tags[label+'.'+side]=list(range(start,len(p.verts)))
        brow=[(s*(.011+j*.0049),.082-.007*(j/12),1.695+.006*sin(j*pi/12)-j*.00041) for j in range(13)]
        start=len(p.verts)
        p.tube(brow,.0034 if not older else .0045,'hair','Head',7)
        p.tags['Brow.'+side]=list(range(start,len(p.verts)))
        p.oval((s*.014*nose_scale,.095,1.623),(.016*nose_scale,.024,.016),'skin','Head',18,9)
        p.oval((s*.012*nose_scale,.105,1.618),(.008,.004,.005),'crease','Head',10,6)
        if older:
            p.tube([(s*(.054+j*.002),.072-j*.0012,1.66-j*.001) for j in range(8)],.0012,'lip','Head',5)
    p.loft([((0,y,z),w*nose_scale,d*nose_scale) for y,z,w,d in [
      (.082,1.612,.008,.016),(.098,1.620,.021,.016),(.104,1.629,.017,.022),
      (.092,1.642,.013,.021),(.080,1.667,.014,.017),(.072,1.690,.01,.010)]],'skin','Head',24)
    p.oval((0,.084,1.595),(.052,.014,.012),'crease','Head',22,9,tag='Mouth')
    p.oval((0,.090,1.600),(.056,.017,.009),'lip','Head',24,10,tag='UpperLip')
    p.oval((0,.089,1.590),(.055,.016,.009),'lip','Head',24,10,tag='LowerLip')


def hair(c):
    p=c.parts['Costume']
    role=c.slug
    hairline=1.72 if role=='royal_messenger' else 1.705
    grown=role=='ravana'
    # Hair cap has a sculpted hairline high at the brow and lower at the nape.
    start=len(p.verts)
    p.loft([((0,.001,z),w,d) for z,w,d in [
       (1.669,.079,.081),(1.701,.081,.083),(1.741,.077,.081),(1.775,.060,.065),
       (1.803,.040,.042),(1.817,.006,.009)
    ]],'hair','Head',40,fixed=True)
    for idx in range(40):
        a=idx*tau/40
        front=max(0,sin(a))
        p.verts[start+idx].z+=front*(hairline-1.669)
        p.verts[start+40+idx].z+=front*(hairline-1.686)
    for i in range(11):
        a=i*tau/11
        x=.068*cos(a)
        y=.071*sin(a)
        p.tube([(x*.16,y*.1,1.813),(x*.54,y*.54,1.803),(x*.86,y*.84,1.775),
                (x*1.04,y*1.02,1.724 if y>0 else 1.701)],.0046,'hair','Head',7)
    if role in ['abhaya','royal_messenger']:
        p.oval((-.012,-.066,1.780 if role=='abhaya' else 1.828),(.101,.096,.093),'hair','Head',26,12)
        for i in range(12):
            a=i*tau/12
            height=1.754 if role=='abhaya' else 1.802
            p.tube([(.042*cos(a)-.012,-.075+.039*sin(a),height),
                    (.033*cos(a)-.012,-.078+.029*sin(a),height+.047),
                    (-.016,-.077,height+.065)],.0038,'hair','Head',6)
    if grown:
        for i in range(15):
            angle=pi+i*pi/14
            x=.083*cos(angle)
            y=.079*sin(angle)
            p.tube([(x,y,1.755),(x*1.08,y-.012,1.673),(x*1.21,y-.021,1.539),
                    (x*1.42,y-.039,1.439+.028*sin(i))],.012,'hair','Head',8)
        p.loft([((0,y,z),w,d) for y,z,w,d in [
            (.052,1.488,.005,.019),(.060,1.511,.033,.029),(.063,1.537,.060,.032),
            (.065,1.564,.063,.035),(.059,1.585,.051,.026),(.056,1.612,.034,.013)]],
            'hair','Head',32,rounded=lambda pt,a,j:1+.027*cos(11*a))
        for s in (-1,1):
            p.tube([(s*.006,.101,1.611),(s*.018,.104,1.608),(s*.032,.092,1.598),(s*.045,.086,1.585)],
                   .0068,'hair','Head',9)


def medallion(p,x,y,z,r,metal,bone,petals=8):
    outline=[]
    for i in range(64):
        a=i*tau/64
        d=r*(.80+.20*cos(petals*a))
        outline.append((x+d*cos(a),y,z+d*sin(a)))
    p.plate(list(reversed(outline)),metal,bone,.010)
    p.oval((x,y+.008,z),(r*.69,r*.29,r*.69),'bronze' if metal=='gold' else 'gold',bone,12,7)


def outfit(c):
    p=c.parts['Costume']
    role=c.slug
    royal=role=='ravana'
    light=role=='royal_messenger'
    armor=role in ['abhaya','ravana','kalanethra','royal_guard']
    # Wrap follows hip and thigh weights, with asymmetric woven folds.
    heights=[.575,.598,.654,.721,.800,.880,.958,1.014] if royal or light else [.656,.679,.737,.792,.858,.917,.974,1.020]
    radii=[(.189,.123),(.192,.123),(.195,.118),(.197,.111),(.193,.111),(.178,.108),(.151,.104),(.140,.090)]
    def drape(center,a,j):
        return 1+.065*sin(a*12+.3*j)+.037*cos(a*6)+.018*sin(a*17+.4)
    start=len(p.verts)
    p.loft([((0,.006,z),r,d) for z,(r,d) in zip(heights,radii)],'cloth','Pelvis',48,rounded=drape,fixed=True)
    for j in range(len(heights)):
        for i in range(48):
            a=i*tau/48
            blend=max(0, .78-j*.117)
            left=(cos(a)+1)*.5
            p.weights[start+j*48+i]={'Pelvis':1-blend,'Thigh.L':blend*left,'Thigh.R':blend*(1-left)}
    p.loft([((0,.002,z),r,d) for z,r,d in [(.969,.153,.102),(1.001,.158,.105),(1.035,.146,.096)]],
           'lining','Pelvis',36)
    p.loft([((0,.004,z),r,d) for z,r,d in [(1.017,.151,.106),(1.035,.151,.105),(1.044,.143,.102)]],
           'leather','Pelvis',36)
    medallion(p,0,.116,1.003,.038,'gold','Pelvis')
    if armor:
        p.loft([((0,.008,z),r,d) for z,r,d in [
          (1.086,.126,.088),(1.185,.147,.102),(1.274,.174,.110),(1.34,.185,.105),(1.403,.168,.093)
        ]],'leather',['Spine','Spine','Chest','Chest','Chest'],36)
        for row in range(3):
            for i in range(7):
                a=pi*(.12+.125*i)
                x=.164*cos(a)
                y=.112*sin(a)+.015
                z=1.193+row*.062
                p.oval((x,y,z),(.050,.019,.054),'bronze','Chest' if row else 'Spine',14,9)
                if row==2:
                    p.oval((x,y+.017,z+.004),(.018,.012,.018),'gold','Chest',9,6)
        for side,s in SIDES:
            f='.'+side
            if role!='abhaya':
                for i in range(3):
                    p.oval((s*(.166+i*.028),.010,1.436-i*.033),
                           (.122,.139,.07),'bronze','UpperArm'+f,20,10)
            forearm=arm_points(s)
            p.loft([(q,r,d) for q,r,d in [(forearm[3],.037,.035),(forearm[4],.042,.037),
                 (forearm[5],.028,.026)]],'leather','Forearm'+f,20,False)
            p.loft([((s*x,.024,z),r,d) for x,z,r,d in [
                 (.300,1.146,.038,.039),(.318,1.100,.045,.043),(.346,.983,.031,.028)]],
                 'bronze','Forearm'+f,18,False)
            for j in range(3):
                p.oval((s*(.309+j*.014),.071,1.12-j*.044),(.015,.013,.020),'gold','Forearm'+f,10,7)
    bandpoints=[(x,y,z) for x,y,z in [(-.122,.100,1.02),(-.061,.112,1.147),
             (-.006,.122,1.262),(.062,.100,1.363),(.132,.067,1.453),(.137,-.043,1.447),
             (.050,-.091,1.295),(-.111,-.089,1.047)]]
    for offset in (-.019,0,.019):
        p.tube([(x+offset,y,z) for x,y,z in bandpoints],.014 if offset==0 else .010,
               'lining' if armor else 'linen','Chest',10)
    for side,s in SIDES:
        f='.'+side
        p.loft([((s*.103,.052 if z<.08 else .019,z),w,d) for z,w,d in [
             (.005,.046,.103),(.025,.048,.106),(.055,.046,.098),(.080,.039,.073),(.100,.03,.034)
        ]],'leather','Foot'+f,26)
        for y in [-.002,.047,.093]:
            p.tube([(s*.103+i*.013,y,.075+.02*sin(i*pi/6)) for i in range(-3,4)],.009,
                   'bronze' if royal else 'leather','Foot'+f,8)
        if royal or light:
            p.oval((s*.088,.027,1.616),(.019,.025,.041),'gold','Head',14,9)
    if royal:
        for scale,z in [(1,1.467),(.81,1.488)]:
            p.tube([(.115*scale*cos(i*tau/32),.078*scale*sin(i*tau/32),z-.073*max(0,sin(i*tau/32)))
                    for i in range(33)],.012,'gold','Chest',10)
        p.loft([((0,.005,z),w,d) for z,w,d in [
           (1.73,.083,.085),(1.76,.090,.092),(1.811,.083,.080),(1.836,.071,.072),
           (1.888,.045,.047),(1.913,.025,.027),(1.934,.003,.005)
        ]],'gold','Head',36,rounded=lambda pt,a,j:1+.058*cos(a*8))
        for x in [-.065,-.041,0,.041,.065]:
            medallion(p,x,.092-.27*abs(x),1.782+.02*(1-abs(x)/.07),.019,'bronze','Head')
        p.oval((0,.090,1.809),(.025,.021,.034),'stone','Head',18,12)
    if role=='royal_guard':
        p.loft([((0,-.008,z),w,d) for z,w,d in [
            (1.711,.084,.097),(1.733,.093,.097),(1.773,.079,.084),(1.815,.049,.057),(1.842,.004,.009)
        ]],'bronze','Head',36)
        p.tube([(-.079,.025,1.744),(-.071,.003,1.681),(-.054,.001,1.655)],.014,'bronze','Head',12)
        p.tube([(.079,.025,1.744),(.071,.003,1.681),(.054,.001,1.655)],.014,'bronze','Head',12)
        medallion(p,0,.094,1.76,.021,'gold','Head')
    if role=='kalanethra':
        p.loft([((0,.002,z),w,d) for z,w,d in [(1.705,.080,.082),(1.722,.083,.083),(1.733,.081,.080)]],
               'lining','Head',38)
        medallion(p,-.11,.104,1.368,.039,'gold','Chest')


def equipment(c):
    p=c.parts['Equipment']
    role=c.slug
    if role in ['abhaya','kalanethra']:
        p.loft([((x,y,z),w,d) for x,y,z,w,d in [
             (-.187,-.099,.437,.012,.014),(-.174,-.092,.485,.024,.016),
             (-.132,-.054,.918,.032,.020),(-.121,-.050,1.002,.03,.019)
        ]],'leather','Socket.Sheath',24,False)
        p.tube([(-.121,-.05,.976),(-.114,-.041,1.074),(-.108,-.036,1.113)],.017,'wood','Socket.Sheath',14)
        p.tube([(-.163,-.035,1.015),(-.112,-.035,1.018),(-.072,-.035,1.028)],.012,'gold','Socket.Sheath',10)
    if role=='royal_guard':
        cx,cy,cz=.329,.112,1.095
        points=[(cx+.166*cos(i*tau/40),cy,cz+.249*sin(i*tau/40)) for i in range(40)]
        p.plate(list(reversed(points)),'leather','Socket.Shield',.019)
        p.tube(points+[points[0]],.012,'bronze','Socket.Shield',10)
        p.oval((cx,cy+.027,cz),(.129,.075,.132),'bronze','Socket.Shield',22,10)
        p.oval((cx,cy+.071,cz),(.065,.041,.065),'gold','Socket.Shield',18,12)
        p.tube([(-.405,.080,.056),(-.405,.080,2.00)],.014,'wood','Hand.R',14)
        p.loft([((-.405,.08,z),w,d) for z,w,d in [
            (1.996,.018,.015),(2.068,.039,.015),(2.198,.002,.001)
        ]],'steel','Hand.R',14)
    if role=='royal_messenger':
        p.oval((-.175,-.032,.969),(.233,.118,.202),'linen','Pelvis',26,14)
        p.oval((-.176,.025,1.007),(.217,.033,.104),'lining','Pelvis',24,10)
        medallion(p,-.178,.046,.987,.020,'gold','Pelvis')
        p.loft([((-.379,.041,z),r,r) for z,r in [(.780,.021),(.796,.025),(.988,.025),(1.003,.022)]],
               'linen','Hand.R',20)
        p.tube([(-.378,.065,.794),(-.378,.067,.988)],.005,'leather','Hand.R',8)

