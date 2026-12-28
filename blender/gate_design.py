from math import cos, sin, pi
from palace_authoring import Asset, STONE, SAND, TRIM, DEEP, WOOD, OILED, BRONZE, GOLD, RED
from hall_design import column, roof


def gate():
    a=Asset("palace_gate",(0,0,0))
    a.section("01 Monumental stone portal and guardian carvings")
    for side in (-1,1):
        for z in (0,-2.10):
            column(a,side*2.9,z,5,1.22,z==0)
        for i in range(6):
            a.box("Raked sandstone jamb panel",(side*2.86,1.17+i*.46,.56),(.76,.40,.12),SAND,.03)
            a.rosette(side*2.86,1.17+i*.46,.632,.132,TRIM,8)
        x=side*4.02
        z=.45
        a.box("Guardian stepped pedestal",(x,.16,z),(.94,.32,.95),STONE,.044)
        a.box("Guard pedestal fillet",(x,.355,z),(.83,.105,.82),TRIM,.024)
        a.oval("Lotus guardian seated torso",(x,.78,z),(.68,.82,.62),SAND)
        a.oval("Guardian decorative crest",(x,1.55,z-.045),(.30,.39,.36),TRIM)
        a.oval("Guardian lion head",(x,1.28,z+.12),(.52,.50,.49),SAND)
        a.oval("Guardian muzzle",(x,1.19,z+.35),(.31,.19,.18),TRIM)
        a.oval("Guardian nose",(x,1.25,z+.429),(.10,.073,.06),DEEP)
        for d in (-1,1):
            a.oval("Guardian carved forepaw",(x+d*.18,.48,z+.24),(.20,.17,.32),TRIM,12)
            a.oval("Guardian ear",(x+d*.18,1.50,z+.06),(.16,.17,.125),TRIM,12)
            a.oval("Guardian eye",(x+d*.117,1.331,z+.314),(.052,.033,.035),DEEP,12)
            for i in range(4):
                a.rosette(x+d*(.16+.035*cos(i*.8)),.73+i*.155,z+.286,.059,TRIM,6)
    a.box("Passage threshold",(0,.031,0),(4.63,.063,.75),STONE,.015)
    a.box("Passage broad stone step",(0,.014,.61),(4.63,.041,.59),SAND,.012)
    a.box("Massive carved lintel",(0,4.77,-1.04),(7.2,.44,2.62),STONE,.045)
    a.box("Facing frieze",(0,4.82,.304),(6.60,.53,.20),TRIM,.04)
    a.rosette(0,4.84,.43,.213,BRONZE,10)
    for x in [i*.45 for i in range(-6,7) if i]:
        a.rosette(x,4.83,.431,.132,SAND,8)
    a.section("02 Front enclosure wings")
    for side in (-1,1):
        for row in range(5):
            for i in range(12):
                center=side*(3.69+1.49*i)
                a.box("Warm individual fortification ashlar",(center,.29+row*.575,-1),
                      (1.47,.55,.88),SAND if (i+row)%4 else STONE,.035)
        a.box("Continuous sandstone coping",(side*12.4,2.925,-1),(17.9,.21,1.045),TRIM,.036)
        for i in range(7):
            x=side*(4.1+i*2.55)
            a.box("Decorative wall cap block",(x,3.16,-1),(.55,.37,.97),SAND,.03)
            a.rosette(x,3.16,-.487,.108,TRIM,6)
        a.textile("Gate wing pennant",side*5.42,3.54,-.395,1,1.46,RED,.045,True)
        a.box("Pennant rail",(side*5.42,3.54,-.375),(1.2,.10,.095),BRONZE,.018)
    a.section("03 Tiled portal canopy")
    roof(a,0,-1.05,8.9,5.29,5.22,2.3,8)
    for side in (-1,1):
        a.section("04 Hinge left" if side<0 else "05 Hinge right")
        a.hinge("GateLeaf_L" if side<0 else "GateLeaf_R",(side*2.32,0,-.1))
        def point(u,y,z=-.1):
            return (side*(2.32-u),y,z)
        for plank in range(8):
            u=.145+plank*.286
            a.box("Individually fitted solid jackwood board",point(u,2.30),( .278,4.56,.265),
                  WOOD if plank%3 else OILED,.019)
        for y in (.26,1.49,3.25,4.34):
            a.box("Door bronze strap",point(1.15,y,.067),(2.28,.143,.088),BRONZE,.021)
            for u in [.135+i*.255 for i in range(9)]:
                a.oval("Hand-hammered bronze rivet",point(u,y,.126),(.057,.057,.044),GOLD,10)
        for y in (1.0,2.30,3.76):
            a.box("Shallow carved door panel",point(1.16,y,.056),(1.79,.75,.073),OILED,.047)
            a.rosette(*point(1.16,y,.106),.246,BRONZE,10)
            for u in (.47,1.84):
                a.rosette(*point(u,y,.104),.115,GOLD,6)
        a.wire("Bronze pull ring",[point(1.91+.125*cos(i*pi/16),2.105+.145*sin(i*pi/16),.213)
                 for i in range(32)],.029,BRONZE,True,8)
        a.box("Reinforced grip boss",point(1.91,2.23,.16),(.136,.146,.109),GOLD,.021)
    return a

