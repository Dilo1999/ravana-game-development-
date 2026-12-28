"""Five original palace modules for the Chapter 01 level."""
from math import sin, cos, pi, tau
from palace_authoring import Asset, texture_set, STONE, SAND, TRIM, DEEP, WOOD, OILED, BRONZE, GOLD, RED, MAROON, IVORY


def throne():
    a = Asset("royal_throne", (0,0,-40.8))
    a.section("01 Granite dais and carved frieze")
    for i, (width, depth, height, front) in enumerate([
        (5,2.98,.12,-39.31),(4.72,2.78,.12,-39.43),(4.49,2.55,.12,-39.54),(4.26,2.28,.12,-39.67)
    ]):
        a.box("Dressed granite course",(0,.06+i*.12,front-depth/2),(width,height,depth),STONE,.026)
        a.box("Stone fascia",(0,.095+i*.12,front-.003),(width-.15,.032,.021),TRIM,.005)
    for x in [i*.256 for i in range(-8,9)]:
        a.rosette(x,.296,-39.535,.052,TRIM,6)
    a.section("02 Carved jackwood and upholstered seat")
    for x in (-.85,.85):
        for z in (-41.69,-40.60):
            a.rings("Turned wooden leg",(x,.48,z),[(0,.17,.17),(.07,.18,.18),(.16,.11,.11),
                    (.28,.11,.11),(.40,.15,.15),(.68,.13,.13)],WOOD,12)
            for y in (.55,.68,.89):
                a.rings("Bronze leg collar",(x,y,z),[(0,.158,.158),(.024,.165,.165),(.04,.147,.147)],BRONZE,12)
    a.box("Seat framing",(0,1.07,-41.18),(2.02,.23,1.42),WOOD,.095)
    a.box("Carved apron",(0,1.075,-40.453),(1.85,.14,.082),OILED,.024)
    for x in [i*.24 for i in range(-3,4)]:
        a.rosette(x,1.08,-40.406,.064,GOLD,6)
    a.box("Crimson seat cushion",(0,1.27,-41.105),(1.64,.2,1.13),RED,.097)
    a.wire("Hand stitched seat piping",[(-.72,1.33,-40.61),(.72,1.33,-40.61),(.77,1.33,-40.69),
           (.77,1.33,-41.54),(-.77,1.33,-41.54),(-.77,1.33,-40.69)],.018,GOLD,True)
    a.section("03 Ornate back and lion armrests")
    a.box("Carved backboard",(0,2.13,-41.86),(1.98,2.02,.28),WOOD,.094)
    a.box("Upholstered backrest",(0,1.98,-41.685),(1.43,1.35,.14),MAROON,.065)
    a.rosette(0,2.86,-41.674,.27,GOLD,10)
    a.wire("Gilt crown arch",[(.9*cos(i*pi/32),2.67+.65*sin(i*pi/32),-41.705)
                            for i in range(33)],.037,GOLD)
    for row in range(4):
        for col in range(3):
            a.oval("Upholstery bronze tack",((col-1)*.37,1.55+row*.27,-41.60),(.044,.044,.032),BRONZE,9)
    for side in (-1,1):
        x=side*.91
        a.rings("Lotus-tipped back post",(x,1.31,-41.77),[(0,.087,.11),(1.53,.087,.11),
                (1.61,.16,.15),(1.73,.14,.13),(1.88,.036,.035)],OILED,12)
        for y in (1.42,1.89,2.43,2.81,2.99):
            a.rosette(x,y,-41.631,.068,BRONZE)
        a.box("Sculpted arm rail",(side*.91,1.48,-41.134),(.29,.16,1.23),OILED,.06)
        a.oval("Lion mane",(x,1.49,-40.60),(.40,.41,.34),BRONZE)
        a.oval("Lion brow",(x,1.52,-40.46),(.31,.28,.24),GOLD)
        a.oval("Lion muzzle",(x,1.44,-40.34),(.245,.132,.18),BRONZE)
        for d in (-1,1):
            a.oval("Lion ear",(x+d*.133,1.65,-40.51),(.08,.11,.09),GOLD,12)
            a.oval("Lion eye",(x+d*.07,1.543,-40.364),(.042,.026,.025),DEEP,10)
        for i in range(9):
            angle=i*tau/9
            a.oval("Chased mane lock",(x+.172*cos(angle),1.50+.16*sin(angle),-40.474),
                   (.071,.087,.054),GOLD,10)
        a.oval("Lion nose",(x,1.475,-40.242),(.082,.052,.036),DEEP,12)
        a.wire("Lion mouth",[(x-.081,1.421,-40.27),(x,1.412,-40.244),(x+.081,1.421,-40.27)],.012,DEEP)
    return a

