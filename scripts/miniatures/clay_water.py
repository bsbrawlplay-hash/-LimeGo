# Rounded outdoor stickers. Each inflatable stripe follows the tube surface.
def summer_ring(shell,trim):
    arc(O,.837,.338,shell)
    for j in range(4):
        points=[];faces=[]
        for a in range(14):
            angle=j*pi/2+(a/13-.5)*.529+.164
            thickness=.325+.021*max(0,sin(pi*a/13))**.18
            for b in range(48):
                t=tau*b/48
                r=.837+thickness*cos(t)
                points.append((r*cos(angle),r*sin(angle),thickness*sin(t)))
                if a:
                    i=48*a+b;h=48*a+(b+1)%48
                    faces.append((i-48,i,h,h-48))
        custom(points,faces,trim)

def summer_drop(p,az,size):
    with pose(p,(0,az,0),size):
        spin([(-1,0),(-.972,.215),(-.875,.437),(-.707,.57),(-.468,.64),
              (-.206,.598),(.065,.517),(.566,.277),(.955,.115),(1,0)],'29c9fb')

@toy('swimming',12,22,False)
def clay_pool_day():
    with pose(O,(20,-28,17)):
        summer_ring('ff7d51',snow)
    summer_drop((.03,.13,1.21),-19,.285)
    summer_drop((.607,.095,1.304),35,.195)

def summer_canopy():
    cyl((0,0,-.498),.064,1.833,'ffb15b',.031)
    for j in range(8):
        color='ff7054' if j%2==0 else 'fff0c7'
        verts=[];faces=[]
        for i in range(17):
            f=i/16
            rad=.012+1.314*sin(f*1.384)
            for k in range(17):
                u=k/16
                a=(j+u)*tau/8
                wave=sin(pi*u)
                z=.723*cos(f*1.384)+.06*wave**.5*sin(f*pi)-.18*wave**.68*f**5
                verts.append((rad*cos(a),rad*sin(a),z))
                ix=i*17+k
                if i and k:faces.append((ix-18,ix-1,ix,ix-17))
        part=custom(verts,faces,color)
        thick=part.modifiers.new('Plump canopy','SOLIDIFY')
        thick.thickness=.078
        rim=part.modifiers.new('Rolled edge','BEVEL')
        rim.limit_method='ANGLE';rim.width=.036;rim.segments=4
    ball((0,0,.705),(.129,.129,.147),sun)

@toy('beach',11,19,False)
def clay_shore():
    with pose((.1,.16,.32),(-8,-18,14),.946):
        summer_canopy()
    with pose((.24,-.096,-.813),(4,10,-5),.786):
        summer_ring('19d3c4',snow)

@toy('fishing',4,12,False)
def clay_fish():
    # A fat toy rod with a bent tip, a simple reel, and one round little catch.
    bend([(-1.067,0,-1.159),(-.846,0,.04),(-.536,0,.867),(-.095,0,1.178),(.42,0,1.211),(.815,0,.976)],.068,'ff8a42')
    with pose((-.995,0,-.784),(0,11,0)):
        cyl(O,.149,.94,'2b5562',.073)
        cyl((0,0,-.416),.157,.14,sun,.067)
        cyl((0,0,.408),.155,.122,sun,.057)
    with pose((-.763,-.012,-.36)):
        cyl(O,.31,.283,'14c3b4',.111,X)
        cyl((0,-.155,0),.215,.081,'196f6c',.038,X)
        cyl((.081,-.215,.081),.093,.09,sun,.038,X)
    ball((.815,0,.963),.095,'214450')
    bend([(.815,0,.933),(.852,0,.58),(.751,0,.17),(.444,-.011,-.27)],.022,'3a7280')
    with pose((.59,-.07,-.481),(0,-14,0)):
        ball(O,(.687,.325,.47),'1bd6bf')
        for s in [-1,1]:
            ball((.707,0,.146*s),(.306,.119,.162),sun,(0,-s*40,0))
        ball((0,0,.379),(.29,.102,.144),'11aaa9',(0,-12,0))
        ball((.108,-.30,-.036),(.231,.081,.126),'0da3a7',(0,23,0))
        ball((-.321,-.296,.103),.071,'173b43')
        ball((-.305,-.345,.131),.021,snow)
        ball((-.395,-.26,-.036),(.077,.036,.05),peach)

def summer_pine():
    cyl((0,0,-.476),.146,.539,'aa5430',.056)
    for j in range(3):
        col=['159d74','25c487','63df90'][j]
        with pose((0,0,-.403+j*.413),O,1-.111*j):
            spin([(-.09,0),(-.09,.402),(-.054,.485),(.018,.50),(.167,.42),
                  (.746,.102),(.824,.054),(.836,0)],col)

def summer_tent_piece(front,back,points,col,r):
    # The triangular end of the tent faces the viewer.
    with pose(O,X):
        poly(points,-(front+back)/2,back-front,col,r)

@toy('camping',28,17,False)
def clay_pitch():
    with pose((-.155,0,0),(0,-3,0)):
        summer_tent_piece(-.826,.892,[(-1.303,-.858),(1.303,-.858),(0,1.198)],'ff894a',.179)
        summer_tent_piece(-.884,-.697,[(-.812,-.786),(.812,-.786),(0,.666)],'19615d',.087)
        for s in [-1,1]:
            a=(1.116*s,-.816,-.728)
            end=(.012*s,-.817,1.027)
            line([a,end],.099,'ffd574')
            for p in (a,end):ball(p,.099,'ffd574')
        box((0,0,-.805),(2.518,1.913,.225),'ff6742',.11)
    with pose((1.093,.378,-.163),(0,6,0),.948):summer_pine()
    sparkle((-.945,-.015,.92),.244,sun)
