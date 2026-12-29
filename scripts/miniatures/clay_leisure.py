# Soft clay activity stickers, rendered by studio.py in a transparent scene.
def leisure_cord(points,r,c):
    bend(points,r,c)
    for p in (points[0],points[-1]):
        ball(p,r,c)

@toy('kite',9,16)
def leisure_kite():
    with pose((.28,0,.4),(76,-16,-8)):
        center=(0,.22)
        corners=[(0,1.24),(-1.17,.22),(0,-1.285),(1.17,.22)]
        for i,c in enumerate([lemon,aqua,pop,mango]):
            poly([center,corners[i],corners[(i+1)%4]],0,.18,c,.083)
        for pt in corners:
            ball((*pt,0),.055,snow)
        ball((*center,.086),.11,snow)
    leisure_cord([(.572,-.354,-.779),(.352,.02,-1.18),(-.222,.02,-1.18),(-.603,.02,-.737),(-1.05,.02,-.604),(-1.563,.02,-.883)],.037,teal)
    for x,z,col,ang in [(.153,-1.207,lemon,7),(-.739,-.64,mango,39),(-1.494,-.83,aqua,-29)]:
        with pose((x,0,z),(84,ang,0)):
            for i in (-1,1):
                poly([(-.064,0),(.064,0),(.152,.208*i),(-.152,.208*i)],0,.114,col,.049)
            ball(O,.077,col)

@toy('frisbee',-9,13)
def leisure_disc():
    with pose((0,0,0),(18,14,0)):
        spin([(-.149,1.036),(-.192,1.075),(-.19,1.119),(-.152,1.153),(-.045,1.164),(.039,1.138),(.095,1.063),(.124,.977),(.135,.782),(.136,0)],mango)
        arc((0,0,.138),.86,.038,lemon)
        with pose((0,0,.14),(0,0,-12)):
            poly([(cos(pi/2+i*pi/5)*(.296 if i%2 else .607),sin(pi/2+i*pi/5)*(.296 if i%2 else .607)) for i in range(10)],0,.079,snow,.039)
    for i in range(2):
        leisure_cord([(-1.92+.15*i,0,.546+.263*i),(-1.67+.17*i,0,.557+.252*i),(-1.378+.27*i,0,.52+.245*i)],.05,aqua)
    with pose((1.125,.697,.8),(0,10,0)):
        cyl((0,0,-.18),.047,1.66,teal)
        ball((0,0,.635),.066,teal)
        with pose((0,0,.536),X):
            poly([(0,.048),(.697,-.213),(0,-.498)],0,.134,pop,.062)

@toy('hammock',17,18)
def leisure_hammock():
    # A sagging woven sling with raised edges, stitched panels and a pillow.
    def cloth(u,v):
        return (u*1.56,v*(.85-.135*u*u),-.492+u*u*.79+.24*v*v+.082*u)
    for j in range(7):
        verts=[]; faces=[]
        for i in range(41):
            u=i/20-1
            for k in range(5):
                v=-1+2*(j+k/4)/7
                verts.append(cloth(u,v))
                s=i*5+k
                if i and k:faces.append((s-6,s-1,s,s-5))
        panel=custom(verts,faces,[mango,ivory,pop,ivory,pop,ivory,mango][j])
        thick=panel.modifiers.new('Plush cotton','SOLIDIFY');thick.thickness=.165
        edge=panel.modifiers.new('Piping','BEVEL');edge.width=.046;edge.segments=5;edge.limit_method='ANGLE'
    for s in (-1,1):
        x=s*1.56
        top=(s*2.176,0,1.045+s*.082)
        for f in [-1,0,1]:
            line([cloth(s,f),top],.04,tan)
        leisure_cord([(x,-.809,.474+s*.082),(x,0,.363+s*.082),(x,.809,.474+s*.082)],.088,wood)
        arc(top,.125,.05,teal,X)
        leisure_cord([cloth(i/12,s) for i in range(-12,13)],.092,mango)
    with pose((.953,.102,.114),(0,-31,0)):
        box(O,(.808,1.062,.38),aqua,.189)
        ball((0,-.218,.19),(.061,.061,.027),mint)
        ball((0,.218,.19),(.061,.061,.027),mint)

@toy('yoga',34,26)
def leisure_yoga():
    # Front-facing rolled foam, gently curling at the far side.
    box((0,0,-.544),(2.02,2.455,.143),orchid,.071)
    with pose((0,.764,.024)):
        cyl(O,.624,2.026,orchid,.064,Y)
        for s in (-1,1):
            plane=s*1.011
            cyl((plane,0,0),.529,.018,'8058d7',.007,Y)
            pts=[]
            for i in range(130):
                a=2*tau*i/129
                r=.097+.39*i/129
                pts.append((plane,r*sin(a),-r*cos(a)))
            line(pts,.055,'c3a0ff')
    with pose((0,-.64,-.456)):
        for i in (-1,1):
            ball((.272*i,-.083,.027),(.113,.27,.047),mint,(0,0,-i*63))
            ball((.135*i,.039,.035),(.099,.248,.047),snow,(0,0,-i*29))
        ball((0,.103,.052),(.105,.275,.062),pink)
    sparkle((-1.314,.434,.477),.155,lemon)

@toy('jump-rope',-6,15)
def leisure_skip():
    # One continuous cord loops down behind two chunky grips.
    leisure_cord([(-.297,-.09,.586),(-.969,-.073,.695),(-1.223,.004,-.067),(-.861,.106,-.93),(-.099,.167,-1.198),(.84,.143,-.955),(1.251,.04,-.287),(.911,.056,.213),(.444,.013,-.263),(.763,.206,-.782),(1.354,.282,-.386),(1.401,.201,.434),(.934,0,.953),(.39,-.04,.628)],.071,teal)
    for i in (-1,1):
        with pose((i*.319,-.093,.603),(4,5+i*7,0)):
            cyl((0,0,-.632),.174,1.05,mango,.082)
            cyl((0,0,-1.117),.188,.16,sun,.079)
            cyl((0,0,-.161),.192,.212,sun,.081)
            cyl((0,0,-.039),.118,.159,teal,.042)
            for z in (-.902,-.75,-.598):
                arc((0,0,z),.174,.019,lemon)

@toy('lantern',11,15)
def leisure_light():
    with pose(O,(0,13,0)):
        arc((0,0,.97),.52,.061,teal,X,0,180)
        ball(O,(1.06,1.06,1.003),sun)
        for t in range(-3,4):
            z=.223*t
            r=1.057*sqrt(1-(z/1.003)**2)
            arc((0,0,z),r,.037,lemon)
        for s in (-1,1):
            cyl((0,0,s*.927),.599,.217,pop,.091)
            cyl((0,0,s*1.021),.495,.089,teal,.042)
        ball((0,0,-1.144),.138,lemon)
        cyl((0,0,-1.384),.211,.361,pop,.074,top=.097)
        ball((-.365,-.92,.383),(.069,.075,.149),snow,(21,19,0))
    sparkle((-1.29,0,.42),.185,lemon)
    sparkle((1.344,0,-.072),.14,mango)

@toy('volunteer',-9,9)
def leisure_care():
    # A soft heart and two upturned, cupped mitten hands.
    with pose((0,-.04,.526),(88,-8,0)):
        pts=[]
        for i in range(72):
            a=i*tau/72
            pts.append((.056*16*sin(a)**3,.056*(13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a))+.083))
        poly(pts,0,.388,pop,.138)
        ball((-.449,.396,.192),(.07,.118,.029),pink,(0,0,-30))
    for i in (-1,1):
        with pose((i*.69,.016,-.442),(0,24*i,0)):
            ball(O,(.351,.294,.619),tan,(0,12*i,0))
            ball((i*.158,0,.448),(.215,.218,.556),tan,(0,-10*i,0))
            ball((-i*.23,-.174,.054),(.173,.185,.451),tan,(0,-64*i,0))
            cyl((0,0,-.57),.371,.292,teal,.082)
            cyl((0,0,-.412),.391,.143,mint,.071)
