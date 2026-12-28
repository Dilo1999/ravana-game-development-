from math import cos, sin, tau
from palace_authoring import Asset, STONE, SAND, TRIM, DEEP, WOOD, OILED, BRONZE
from hall_design import pottery, lamp, column


def flags(a,x,z,nx,nz,dx,dz):
    a.box("Compacted foundation",(x,.001,z),(nx*dx,.023,nz*dz),DEEP,0)
    for i in range(nx):
        for j in range(nz):
            xx=x+(i-(nx-1)/2)*dx
            zz=z+(j-(nz-1)/2)*dz
            a.box("Dressed stone paving flag",(xx,.027,zz),
                  (dx-.034,.027,dz-.038),(STONE,SAND,TRIM)[a.rng.randrange(3)],.007)


def lotus(a,x,z,size,bloom):
    h=.209
    a.rings("Floating veined lotus leaf",(x,h,z),[(0,.30*size,.24*size),(.017,.29*size,.235*size),
            (.025,.11*size,.081*size)],"Lotus leaf",14)
    for i in range(6):
        phi=i*tau/6
        a.wire("Leaf vein",[(x,h+.027,z),
            (x+.21*size*cos(phi),h+.024,z+.176*size*sin(phi))],.004,"Wet stone",sides=4)
    if bloom:
        a.rings("Lotus stem",(x,h,z),[(0,.015,.015),(.23*size,.012,.012)],"Lotus leaf",8)
        for level in range(2):
            for i in range(7):
                phi=(i+level*.5)*tau/7
                r=(.101-level*.047)*size
                a.oval("Layered pink lotus petal",(x+cos(phi)*r,h+(.218+level*.055)*size,z+sin(phi)*r),
                      ((.08+level*.017)*size,(.126+level*.034)*size,.086*size),"Lotus petal",8)
        a.oval("Seedpod",(x,h+.308*size,z),(.094*size,.084*size,.094*size),"Lotus pollen",9)


def courtyard():
    a=Asset("royal_courtyard",(0,0,-14))
    a.section("01 Gate approach and central flagstones")
    flags(a,0,15,4,20,1.55,1.5)
    flags(a,0,-14,5,15,1.55,1.65)
    for x in (-3.98,3.98):
        for j in range(14):
            a.box("Inset path edge",(x,.040,-3-j*1.68),(.128,.073,1.64),TRIM,.009)
    for side in (-1,1):
        a.section("02 West pond" if side<0 else "03 East pond")
        x=10*side
        a.box("Garden bedding",(x,.048,-14),(10.6,.11,16),"Wet stone",.027)
        for dx in (-3.98,3.98):
            for j in range(10):
                z=-19.20+j*1.153
                a.box("Pond side masonry",(x+dx,.203,z),(.516,.406,1.135),STONE,.024)
                a.box("Pond rim coping",(x+dx,.417,z),(.535,.086,1.133),TRIM,.026)
        for dz in (-5.54,5.54):
            for j in range(7):
                xx=x+(j-3)*1.072
                a.box("Pond end masonry",(xx,.203,-14+dz),(1.055,.406,.511),STONE,.024)
                a.box("Pond end coping",(xx,.417,-14+dz),(1.06,.086,.533),TRIM,.027)
        for i in range(22):
            lx=x+(a.rng.random()-.5)*6.6
            lz=-14+(a.rng.random()-.5)*9.35
            lotus(a,lx,lz,.73+a.rng.random()*.57,i%3==0)
        for z in (-21.4,-6.6):
            for dx in (-1.15,1.15):
                a.box("Royal stone seat support",(x+dx,.247,z),(.59,.485,.77),STONE,.047)
                a.rosette(x+dx,.24,z+.414,.127,TRIM,6)
            a.box("Royal stone seating slab",(x,.57,z),(3.41,.19,.98),TRIM,.073)
            pottery(a,x+1.13,.66,z,.72)
            lamp(a,x-1.16,.67,z,.86)
    for side in (-1,1):
        a.section("04 West enclosure" if side<0 else "05 East enclosure")
        for row in range(5):
            for j in range(27):
                a.box("Garden enclosure stone course",(side*21.25,.286+row*.576,-1.88-j*1.795),
                      (.878,.552,1.768),STONE if (row+j)%4==0 else SAND,.023)
        a.box("Garden enclosure coping",(side*21.25,2.934,-25.25),(1.074,.213,48.5),TRIM,.035)
        for z in (-6.7,-13,-19.5,-26,-32.5,-39,-45.4):
            column(a,side*21.00,z,3.13,.71,False)
    a.section("06 Rear enclosure")
    for row in range(5):
        for j in range(25):
            a.box("Weathered enclosure block",((j-12)*1.73,.286+row*.576,-49.5),
                  (1.704,.552,.88),STONE if (row+j)%3==0 else SAND,.022)
    a.box("Rear enclosure coping",(0,2.934,-49.5),(43.3,.213,1.05),TRIM,.034)
    return a

