from math import sin, cos, pi, tau, atan2
from palace_authoring import Asset, STONE, SAND, TRIM, DEEP, WOOD, OILED, BRONZE, GOLD, RED, MAROON, IVORY


def pottery(a,x,y,z,size=1):
    a.rings("Thrown clay vessel",(x,y,z),[
        (h*size,r*size,r*size) for h,r in [(0,.13),(.045,.2),(.17,.265),(.32,.25),(.4,.18),
        (.456,.139),(.479,.165),(.50,.166),(.501,.127),(.39,.123),(.27,.14)]
    ],"Fired earthenware",18)
    for h,r in ((.16,.267),(.32,.254),(.447,.151)):
        a.rings("Incised circumferential pottery band",(x,y+h*size,z),
                [(0,r*size,r*size),(.014*size,r*size,r*size)],DEEP,18)


def lamp(a,x,y,z,size=1,wall=False):
    a.rings("Cast oil lamp bowl",(x,y,z),[(h*size,r*size,r*size) for h,r in [
        (0,.065),(.055,.092),(.10,.155),(.14,.17),(.144,.144),(.086,.09)
    ]],BRONZE,16)
    a.oval("Cotton wick",(x,y+.115*size,z+.08*size),(.032*size,.035*size,.1*size),"Wick",10)
    a.rings("Lamp flame",(x,y+.121*size,z+.09*size),[(0,.028*size,.02*size),(.08*size,.017*size,.013*size),
            (.145*size,.001,.001)],"Lotus pollen",10)
    if wall:
        a.box("Carved wall bracket",(x,y-.19*size,z-.19*size),(.16*size,.28*size,.38*size),WOOD,.022)
        a.rosette(x,y-.20*size,z+.008,.065*size,BRONZE,6)


def column(a,x,z,h,w,front=True):
    a.box("Corner chamfered footing",(x,.16,z),(w*1.33,.32,w*1.33),STONE,.045)
    a.box("Dress-cut shaft plinth",(x,.383,z),(w*.99,.165,w*.99),TRIM,.025)
    a.rings("Octagonal stone shaft",(x,.46,z),[(0,w*.47,w*.47),(.13,w*.45,w*.45),
            (h-.99,w*.42,w*.42),(h-.77,w*.49,w*.49)], SAND,8,pi/8,False)
    for y,wscale in [(h-.40,.93),(h-.24,1.04),(h-.075,1.12)]:
        a.box("Carved capital course",(x,y,z),(w*wscale,.13,w*wscale),TRIM,.027)
    if front:
        a.box("Recessed pillar medallion field",(x,h*.66,z+w*.435),(w*.55,h*.27,.043),DEEP,.017)
        for i in range(3):
            a.rosette(x,h*.66+(i-1)*h*.079,z+w*.464,w*.162,TRIM)


def roof(a,x,z,w,d,y,rise,courses):
    a.box("Dark eave fascia",(x,y-.13,z),(w,.24,d),WOOD,.043)
    a.box("Raked edge molding",(x,y+.009,z),(w+.03,.044,d+.03),OILED,.014)
    # Tile courses lie on four sloped roof planes over the timber eaves.
    top=.25
    for side in range(4):
        along = w/2 if side%2==0 else d/2
        across = d/2 if side%2==0 else w/2
        phi=side*pi/2
        def point(u,v,elevation):
            return (x+u*cos(phi)+v*sin(phi),elevation,z+v*cos(phi)-u*sin(phi))
        outline = [
            point(-along,across,y),point(along,across,y),point(along*top,across*top,y+rise),
            point(-along*top,across*top,y+rise)]
        a.mesh("Closed clay roof slope",(0,0,0),outline,[(0,1,2,3)],"Roof tile 2")
        a.mesh("Timber roof underlay",(0,0,0),[(u,h-.043,v) for u,h,v in outline],[(3,2,1,0)],WOOD)
        for j in range(courses):
            lo=j/courses
            hi=min(1,(j+1.10)/courses)
            shrink0=1-(1-top)*lo
            shrink1=1-(1-top)*hi
            count=max(5,round(2*along*shrink0/.52))
            for i in range(count):
                u0=-1+(i+.055)*2/count
                u1=-1+(i+.945)*2/count
                mid=(u0+u1)/2
                near=[point(u*along*shrink0,across*shrink0,y+lo*rise+.068+(u==mid)*.062) for u in (u0,mid,u1)]
                far=[point(u*along*shrink1,across*shrink1,y+hi*rise+.052+(u==mid)*.045) for u in (u0,mid,u1)]
                verts=[v for p in [near,far] for v in p]
                a.mesh("Overlap terracotta tile",(0,0,0),verts,[(0,1,4,3),(1,2,5,4)],
                       f"Roof tile {a.rng.randrange(4)}",smooth=True)
        a.wire("Rounded clay hip capping",[point(-along,across,y+.09),
               point(-along*top,across*top,y+rise+.09)],.105,"Roof tile 1",sides=10)
    a.box("Double crown course",(x,y+rise-.015,z),(w*top+.18,.18,d*top+.18),"Roof tile 1",.05)
    a.rings("Bronze lotus finial",(x,y+rise,z),[(0,.30,.30),(.13,.30,.30),(.28,.19,.19),
            (.39,.23,.23),(.69,.05,.05),(.84,.012,.012)],BRONZE,16)


def throne_hall():
    a=Asset("throne_hall",(0,0,-36))
    a.section("01 Paving and entrance threshold")
    a.box("Continuous granite floor foundation",(0,-.08,-36),(16.6,.19,18.0),STONE,.03)
    for row in range(13):
        z=-27.64-row*1.37
        for col in range(12):
            x=(col-5.5)*1.36
            mat= (STONE,SAND,TRIM)[(row+col*3+a.rng.randrange(3))%3] if col in (0,11) else (STONE,SAND)[a.rng.randrange(2)]
            a.box("Individual dressed floor flags",(x,.022,z),(1.343,.038,1.351),mat,.005)
    for x in (-2.12,2.12):
        a.box("Floor inlaid border",(x,.045,-35.58),(.088,.014,13.5),TRIM,.004)
        for i in range(12):
            a.box("Inlaid floor diamond",(x,.054,-29.25-i*1.09),(.13,.014,.13),DEEP,.003,pi/4)
    a.box("Royal woven aisle",(0,.062,-35.4),(3.13,.044,10.9),MAROON,.012)
    for x in (-1.48,1.48):
        a.box("Rug seam",(x,.091,-35.4),(.044,.018,10.86),BRONZE,.003)
    a.section("02 Lower stone walls and pillared galleries")
    for x in (-8.15,8.15):
        for z in (-28.6,-32.3,-36,-39.7,-43.4):
            column(a,x,z,6,.95,z in [-28.6,-43.4])
        for course in range(4):
            for j in range(10):
                a.box("Staggered side wall ashlar",(x,.223+course*.51,-29.26-j*1.49),
                      (.64,.487,1.468),STONE if (j+course)%3==0 else SAND,.029)
        a.box("Side wall ashlar cap",(x,2.23,-36),(.70,.18,14.8),TRIM,.029)
        column(a,x/2,-28.6,6,.83)
    for course in range(10):
        for j in range(12):
            a.box("Rear wall weathered ashlar",((j-5.5)*1.415,.295+course*.59,-43.7),
                  (1.393,.565,.66),STONE if (j+course)%4==0 else SAND,.027)
    a.section("03 Open ceiling beams and tiled pavilion roof")
    for z in (-28.6,-31.3,-34.0,-36.7,-39.4,-42.1,-43.4):
        a.box("Decorative cross beam",(0,5.72,z),(17.7,.37,.36),WOOD,.035)
        a.box("Cross beam gilded soffit",(0,5.52,z),(16.2,.045,.095),OILED,.01)
    for x in (-8.10,-4.05,0,4.05,8.10):
        a.box("Longitudinal carved timber",(x,5.976,-36),(.26,.33,16.8),WOOD,.034)
    roof(a,0,-36,18.65,17.13,6.16,3.18,12)
    a.section("04 Royal textile and wall lamps")
    a.textile("Royal rear tapestry",0,5.20,-43.29,4.72,4.25,MAROON,.065)
    a.box("Tapestry suspension rail",(0,5.23,-43.25),(5.06,.12,.13),BRONZE,.022)
    a.rosette(0,4.27,-43.176,.43,GOLD,10)
    for x in (-4.075,4.075):
        a.textile("Entry standard",x,5.11,-28.07,1.05,1.86,RED,.024,True)
        a.box("Standard crossbar",(x,5.15,-28.044),(1.28,.089,.12),BRONZE,.016)
        a.rosette(x,4.29,-28.026,.245,GOLD,8)
    for x in (-6.6,-4.0,4.0,6.6):
        lamp(a,x,2.06,-43.08,1.22,True)
    for x in (-6.72,6.72):
        a.textile("Rear side curtain",x,5.51,-43.13,1.25,3.11,MAROON,.128)
    return a

