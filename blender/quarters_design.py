from palace_authoring import Asset, STONE, SAND, TRIM, DEEP, WOOD, OILED, BRONZE, MAROON, IVORY
from hall_design import roof, column, pottery, lamp
from courtyard_design import flags


def quarters():
    a=Asset("abhaya_quarters",(-13,0,23))
    a.section("01 Stone foundation and approach")
    flags(a,-13,23,6,7,1.65,1.45)
    flags(a,-8.025,29.3,6,2,1.64,1.4)
    for x in (-18,-8):
        a.box("Cut stone foundation course",(x,.195,23),(.49,.38,10.42),STONE,.041)
        a.box("Stone foundation cap",(x,.412,23),(.53,.081,10.42),TRIM,.013)
    a.box("Back cut stone foundation",(-13,.195,18),(10,.38,.49),STONE,.041)
    for x in (-16.15,-9.85):
        a.box("Front ashlar base",(x,.195,28),(3.68,.38,.51),STONE,.04)
        a.box("Front foundation cap",(x,.412,28),(3.69,.081,.56),TRIM,.017)
    a.box("Granite doorway sill",(-13,.027,28),(2.60,.067,.60),TRIM,.014)
    a.section("02 Carved timber walls and louvered windows")
    for z in (18,28):
        for i in range(25):
            x=-17.80+i*.40
            if z==28 and abs(x+13)<1.31:
                continue
            a.box("Hand-planed wall board",(x,1.79,z),(.384,2.7,.27),
                  OILED if i%4==0 else WOOD,.018)
        a.box("Longitudinal weather rail",(-13,2.92,z),(9.88,.24,.41),OILED,.029)
    for x in (-18,-8):
        for i in range(25):
            z=18.2+i*.40
            if 21.75<=z<=24.27:
                for y,h in [(.739,.60),(2.834,.60)]:
                    a.box("Window framing wall board",(x,y,z),(.275,h,.384),WOOD,.014)
            else:
                a.box("Hand-planed side wall board",(x,1.79,z),(.275,2.7,.382),
                      OILED if i%3==0 else WOOD,.018)
        for z in (21.64,24.37):
            a.box("Carved jamb",(x,1.80,z),(.44,1.94,.19),OILED,.035)
        for y in (1.035,2.534):
            a.box("Louvered window frame",(x,y,23),(.56,.165,2.88),OILED,.032)
        for j in range(11):
            a.box("Turned window baluster",(x,1.77,21.86+j*.228),(.108,1.34,.094),WOOD,.023)
        for i in range(4):
            a.box("Carved wooden shutter rail",(x,1.19+i*.42,23),(.153,.067,2.35),OILED,.015)
        for z in (18.1,27.9):
            a.box("Original timber corner post",(x,1.77,z),(.43,2.79,.43),WOOD,.037)
    for x in (-14.37,-11.63):
        a.box("Decorated carved front portal jamb",(x,1.65,28.02),(.26,3.09,.51),OILED,.044)
        for j in range(5):
            a.rosette(x,.80+j*.42,28.299,.091,BRONZE,6)
    a.box("Doorway carved lintel",(-13,2.94,28.04),(2.94,.36,.52),WOOD,.043)
    for x in [-13+i*.29 for i in range(-4,5)]:
        a.rosette(x,2.94,28.319,.108,BRONZE,8)
    for x in (-16.3,-9.7):
        column(a,x,29.1,2.9,.48)
    a.section("03 Tiled eaves and interior roof framing")
    for z in (18.3,20.6,23,25.4,27.7):
        a.box("Hand-hewn ceiling joist",(-13,3.064,z),(10.72,.227,.21),WOOD,.03)
    roof(a,-13,23,11.86,11.86,3.32,2.45,9)
    a.section("04 Abhaya's bed and handwoven cloth")
    for x in (-16.93,-14.88):
        for z in (20.00,21.01):
            a.box("Bed carved leg",(x,.245,z),(.19,.49,.19),OILED,.035)
    a.box("Bed rail and frame",(-15.9,.488,20.5),(2.60,.165,1.45),WOOD,.051)
    a.box("Bed woven sleeping mat",(-15.9,.622,20.5),(2.42,.17,1.29),IVORY,.076)
    a.box("Rolled sleeping pillow",(-16.77,.75,20.5),(.54,.15,1.10),IVORY,.068)
    a.box("Folded maroon sleeping cloth",(-15.08,.731,20.5),(.66,.065,1.29),MAROON,.022)
    a.box("Hand carved bed end board",(-17.11,.665,20.5),(.14,.51,1.40),OILED,.035)
    a.section("05 Table, storage chest, clay and oil lamps")
    for x in (-9.99,-9.12):
        for z in (19.81,20.39):
            a.box("Tapered table leg",(x,.38,z),(.122,.76,.122),WOOD,.022)
    a.box("Planed table top",(-9.55,.79,20.10),(1.27,.13,.83),OILED,.028)
    pottery(a,-9.93,.853,20.03,.87)
    lamp(a,-9.29,.853,20.23,.88)
    a.box("Jackwood storage chest",(-16.78,.303,25.36),(1.25,.50,.72),WOOD,.053)
    a.box("Slatted chest lid",(-16.78,.557,25.36),(1.29,.159,.76),OILED,.065)
    for x in (-17.19,-16.36):
        a.box("Chest hammered bronze binding",(x,.375,25.733),(.072,.35,.045),BRONZE,.01)
    a.box("Chest lock plate",(-16.78,.461,25.752),(.168,.185,.058),BRONZE,.024)
    a.oval("Chest keyhole",(-16.78,.462,25.787),(.037,.071,.015),DEEP,8)
    lamp(a,-16.96,.636,25.36,.81)
    pottery(a,-17.56,.045,25.36,.92)
    for x in (-17.37,-8.67):
        lamp(a,x,2.23,27.728,.88,True)
    return a

