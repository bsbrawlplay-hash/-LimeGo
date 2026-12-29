# Small keepsakes for indoor and outdoor plans.
@toy('chess',az=12,el=15)
def clay_checkmate():
    # A pair of weighty roly-poly pieces, each tipping slightly outward.
    for king in (True,False):
        c='4c64c5' if king else 'fff8de'
        with pose((-.513,.156,-.942) if king else (.538,-.351,-.987),(0,-9 if king else 13,0)):
            spin([(0,0),(.001,.45),(.022,.52),(.073,.568),(.139,.589),(.193,.581),(.236,.55),(.267,.481),(.304,.436),(.365,.391),(.47,.333),(.611,.281),(.708,.254),(.814,.252),(.884,.301),(.889,0)],c)
            arc((0,0,.30),.411,.059,c)
            cyl((0,0,.907),.428,.19,c,.093)
            if king:
                spin([(.924,.265),(.991,.283),(1.094,.374),(1.216,.469),(1.326,.484),(1.405,.461),(1.468,.368),(1.488,.255),(1.489,0)],c)
                arc((0,0,1.344),.423,.074,lemon)
                box((0,0,1.696),(.202,.213,.644),gold,.097)
                box((0,0,1.751),(.558,.214,.201),gold,.098)
            else:
                ball((0,0,1.297),(.429,.429,.424),c)

@toy('fort',az=16,el=12)
def clay_pillowfort():
    # A single flexible throw runs from armrest to armrest, draped across
    # the ridge. Its rounded hem follows exactly the same folds as the roof.
    box((0,.04,-.538),(2.65,1.42,.58),teal,.282)
    box((0,-.185,-.374),(2.391,1.285,.43),mint,.213)
    with pose((0,.591,0),X):
        poly([(-1.445,-.17),(1.445,-.17),(1.445,.13),(.02,1.509),(-.035,1.509),(-1.445,.13)],0,.082,'c3b0fb',.034)
    box((0,.446,-.045),(2.041,.412,.912),aqua,.201)
    for s in (-1,1):
        box((s*1.154,-.04,-.249),(.45,1.471,.866),aqua,.224)
    def cloth(u,v):
        radius=sqrt(u*u+.008)
        ripple=.031*sin(v*5*pi+.6*u)*abs(u)
        x=1.467*u+ripple*u
        y=-.812+1.593*v+.049*cos(4*pi*u)*(1-v)**3
        z=1.52-1.474*radius+.113*u*u+.05*cos(v*2*pi)+ripple
        return (x,y,z)
    cols=65
    rows=36
    vertices=[cloth(2*i/(cols-1)-1,j/(rows-1)) for j in range(rows) for i in range(cols)]
    faces=[(k,k+1,k+cols+1,k+cols) for k in range(cols*(rows-1)) if (k+1)%cols]
    throw=custom(vertices,faces,'9a7aef')
    thick=throw.modifiers.new('Quilted velvet','SOLIDIFY')
    thick.thickness=.145;thick.offset=0
    bevel=throw.modifiers.new('Soft corners','BEVEL')
    bevel.width=.062;bevel.segments=5;bevel.limit_method='ANGLE'
    for s in (-1,1):
        line([cloth(s,j/48) for j in range(49)],.089,'baa2ff')
        ball(cloth(s,0),.105,'d2baff')
    line([cloth(i/48-1,0) for i in range(97)],.105,'d2baff')
    # A strand of big glowing baubles and comfortable reading cushions.
    bend([(-.845,-.89,.736),(0,-.901,.534),(.845,-.89,.736)],.019,'674991')
    for side in (-1,1):ball((side*.845,-.89,.736),.025,'674991')
    for j in range(-2,3):
        x=.322*j
        ball((x,-.91,.506+.279*x*x),.069 if j else .085,lemon if j%2 else ivory)
    for x,tilt,c in [(-.443,-15,lemon),(.34,14,peach)]:
        box((x,-.363,.117),(.737,.371,.623),c,.182,(-14,tilt,-4))
        ball((x,-.535,.129),(.056,.036,.056),sun if x<0 else pop)

@toy('balloon',az=10,el=12)
def clay_balloons():
    for i,(x,y,z,c,tilt,k) in enumerate([(-.559,.146,.328,'ff759c',-18,.87),(.542,.175,.176,sky,23,.843),(-.036,-.142,.473,lemon,-3,.94)]):
        with pose((x,y,z),(0,tilt,0),k):
            spin([(-.741,0),(-.687,.122),(-.543,.309),(-.338,.487),(-.139,.578),(.038,.61),(.204,.596),(.389,.528),(.558,.366),(.632,.221),(.666,.121),(.673,0)],c)
            cyl((0,0,-.768),.125,.19,c,.039,top=.048)
            ball((-.322,-.453,.289),(.053,.026,.125),snow,(0,23,-22))
        bend([(x-.78*k*sin(radians(tilt)),y,z-.78*k*cos(radians(tilt))),(x*.41,y*.55,-.596),(.006,0,-.833),(-.096+.094*i,.018,-1.156)],.023,teal)
    ball((0,0,-.849),(.109,.094,.103),pop)

def clay_sprig(p,angle,k,c):
    with pose(p,(6,angle,0),k):
        # Smooth asymmetric leaf with a matching raised central vein.
        ball((0,0,.39),(.239,.146,.438),c)
        bend([(0,-.08,.085),(.024,-.141,.342),(.004,-.134,.554)],.021,'94e68e')

@toy('plant',az=14,el=19)
def clay_potted():
    with pose(O,(0,8,-3)):
        cyl((0,0,-.443),.468,.865,mango,.126,top=.683)
        arc((0,0,-.074),.621,.112,'ff9563')
        cyl((0,0,-.027),.563,.067,bark,.033)
        clay_sprig((.019,.104,.012),-14,1.225,teal)
        clay_sprig((-.096,.017,.003),-58,1.039,leaf)
        clay_sprig((.087,.014,-.035),42,1.109,leaf)
        clay_sprig((0,-.225,.014),12,.736,'65d269')
        # Tiny flower appliqué on the pot.
        for i in range(5):
            a=i*tau/5
            ball((.105*cos(a),-.568-.023*sin(a),-.432+.106*sin(a)),(.077,.038,.081),snow)
        ball((0,-.602,-.43),(.076,.044,.078),gold)

@toy('park',az=15,el=13)
def clay_green():
    with pose(O,(0,-6,0)):
        ball(O,(1.266,.584,.259),'9bdf51')
        with pose((-.203,.026,.138),(0,-7,0)):
            cyl((0,0,.468),.159,.946,'ba6938',.081,top=.11)
            for side in (-1,1):
                bend([(0,-.064,.318),(.128*side,-.078,.489),(.343*side,-.012,.678)],.077,'ba6938')
            ball((-.316,0,1.017),(.483,.435,.509),leaf)
            ball((.296,.018,1.016),(.506,.434,.512),leaf)
            ball((.017,-.034,1.363),(.545,.486,.585),leaf)
        with pose((.685,-.168,.181),(0,11,0)):
            bend([(0,0,0),(.034,0,.254),(.03,0,.473)],.044,'13a25b')
            ball((-.082,-.02,.153),(.173,.083,.065),'13a25b',(0,26,0))
            for i in range(6):
                a=tau*i/6
                ball((.033+.171*cos(a),0,.519+.171*sin(a)),(.125,.087,.128),snow)
            ball((.033,-.084,.519),(.139,.077,.138),gold)

@toy('museum',az=14,el=19)
def clay_amphora():
    # A museum's Greek urn reimagined in soft baked apricot and cobalt.
    with pose(O,(0,-12,0)):
        clay='ff9151'
        pigment='4456b4'
        for side in (-1,1):
            arc((side*.595,0,.456),(.343,.339),.101,clay,X)
        spin([(-.996,0),(-.99,.369),(-.951,.431),(-.877,.439),(-.814,.349),(-.784,.263),(-.712,.248),(-.6,.337),(-.442,.492),(-.239,.629),(-.04,.709),(.159,.738),(.285,.696),(.41,.588),(.475,.433),(.537,.359),(.653,.336),(.761,.371),(.816,.466),(.848,.491),(.93,.506),(.982,.467),(.992,.373),(.953,.327),(.878,.313),(.498,.244),(.449,.011)],clay)
        arc((0,0,-.868),.382,.053,pigment)
        arc((0,0,.887),.451,.067,pigment)
        arc((0,0,.248),.694,.052,'ffe592')
        arc((0,0,-.193),.644,.052,'ffe592')
        for j in range(12):
            with pose(r=(0,0,j*30)):
                box((0,-.719,.032),(.194,.079,.194),pigment,.037,(0,45,0))
