# Squashy sports stickers. Curved seams sit just inside the ball surface.
def sporty_stroke(points,width,col):
    bend(points,width,col)
    for end in (points[0],points[-1]):ball(end,width,col)

def sporty_dash(col):
    sporty_stroke([(-1.21,0,.29),(-1.13,0,.55),(-.99,0,.77)],.054,col)
    sporty_stroke([(-1.49,0,.36),(-1.45,0,.51),(-1.38,0,.65)],.042,col)

@toy('basketball',5,10,False)
def clay_hoops():
    with pose((.1,0,0),(-2,-25,18),(1.035,.99,.99)):
        seam='b53819'
        ball(O,1,'ff7023')
        arc(O,.983,.051,seam)
        arc(O,.983,.051,seam,Y)
        for sign in (-1,1):
            pts=[]
            for j in range(112):
                t=j*tau/112
                z=sign*(.40+.39*cos(t)**2)
                a=sqrt(.983**2-z*z)
                pts.append((a*cos(t),a*sin(t),z))
            line(pts,.05,seam,True)
    sporty_dash('ff8d30')
    sparkle((1.06,-.13,.8),.215,sun)

def clay_pin(p,tilt):
    with pose(p,(0,tilt,0)):
        spin([(-1.13,0),(-1.13,.18),(-1.105,.30),(-1.02,.37),(-.89,.427),(-.70,.46),
              (-.52,.455),(-.32,.408),(-.07,.288),(.08,.219),(.23,.192),(.41,.192),
              (.53,.215),(.66,.28),(.78,.303),(.90,.281),(1.017,.22),(1.08,.126),(1.10,0)],snow)
        cyl((0,0,.232),.216,.173,'ff5146',.042)
        cyl((0,0,.425),.223,.084,'ff5146',.031)

@toy('bowling',4,12,False)
def clay_strike():
    clay_pin((-.83,.36,.29),-22)
    clay_pin((.12,.46,.59),13)
    center=Vector((.52,-.59,-.15))
    bowl=ball(center,1,'11cecb')
    b.context.view_layer.objects.active=bowl
    for x,z,r in [(-.35,.48,.142),(.038,.62,.145),(-.05,.23,.17)]:
        direction=Vector((x,-sqrt(1-x*x-z*z),z))
        punch=ball(center+direction*.987,r,'116975')
        mod=bowl.modifiers.new('Finger well','BOOLEAN')
        mod.operation='DIFFERENCE';mod.object=punch
        b.ops.object.modifier_apply(modifier=mod.name)
        b.data.objects.remove(punch,do_unlink=True)
    for face in bowl.data.polygons:face.use_smooth=True
    mod=bowl.modifiers.new('Rounded lip','BEVEL')
    mod.limit_method='ANGLE';mod.width=.018;mod.segments=3;mod.use_clamp_overlap=False


@toy('soccer',4,8,False)
def clay_football():
    # Each pentagon is a convex round-edged slab on the sphere. A cream gap all
    # around the panels deliberately replaces the hardware and stitching.
    with pose((.08,0,0),(-14,18,14)):
        ball(O,1,snow)
        base=primitive(bmesh.ops.create_icosphere,subdivisions=1,radius=1)
        for v in base.vertices:
            d=v.co.normalized()
            mates=[base.vertices[j].co.normalized() for e in base.edges if v.index in e.vertices for j in e.vertices if j!=v.index]
            u=d.cross(mates[0]).normalized()
            w=d.cross(u)
            mates.sort(key=lambda a:atan2(a.dot(w),a.dot(u)))
            corners=[(d*2.14+a).normalized() for a in mates]
            edges=[]
            for j,c in enumerate(corners):
                left=c.lerp(corners[j-1],.19)
                right=c.lerp(corners[(j+1)%5],.19)
                for i in range(7):
                    t=i/7
                    edges.append((left*(1-t)**2+c*(2*t*(1-t))+right*t*t).normalized())
                dest=corners[(j+1)%5].lerp(c,.19)
                for i in range(7):edges.append(right.lerp(dest,i/7).normalized())
            faces=[];m=len(edges);verts=[d*1.045]
            for row,(amount,height) in enumerate([(.31,1.041),(.67,1.033),(.9,1.023),(.98,1.015),(1,1.006),(.99,.989)]):
                for i,e in enumerate(edges):
                    verts.append(d.lerp(e,amount).normalized()*height)
                    a=row*m+i+1; k=row*m+(i+1)%m+1
                    faces.append((0,a,k) if row==0 else (a-m,a,k,k-m))
            custom(verts,faces,'244551')
    sporty_dash('26d4a4')

def clay_bat(color,other,shuttle=False):
    with pose((0,0,.45)):
        arc(O,(.70,.83),.104,color,X)
        for i in range(-2,3):
            x=.223*i
            z=.83*sqrt(1-(x/.7)**2)
            line([(x,0,-z),(x,0,z)],.029,snow)
        for i in range(-3,4):
            z=.211*i
            x=.7*sqrt(1-(z/.83)**2)
            line([(-x,0,z),(x,0,z)],.029,snow)
    if shuttle:
        cyl((0,0,-.72),.067,.73,color)
    else:
        for sign in [-1,1]:
            bend([(0,0,-1.0),(.19*sign,0,-.55),(.51*sign,0,-.13)],.085,color)
    cyl((0,0,-1.37),.154,.87,other,.072)
    cyl((0,0,-1.76),.198,.17,color,.078)
    cyl((0,0,-.96),.17,.14,color,.059)

@toy('tennis',10,14,False)
def clay_tennis():
    with pose((-.12,0,.21),(8,48,-13)):
        clay_bat('11c6c7',pink)
    with pose((1.11,-.46,-.47),(-15,29,22),.461):
        ball(O,1,'c5fa30')
        path=[]
        for j in range(128):
            t=tau*j/128
            z=.52*cos(t*2)
            rr=sqrt(.991**2-z*z)
            path.append((rr*cos(t),rr*sin(t),z))
        line(path,.059,snow,True)

@toy('racket',-8,10,False)
def clay_badminton():
    with pose((.22,0,.18),(7,-45,13)):
        clay_bat('997eff',lime,True)
    with pose((1.08,-.1,.58),(-11,21,0)):
        for i in range(8):
            with pose(O,(0,0,45*i)):
                ball((.231,0,.081),(.123,.145,.427),snow,(0,24,0))
        ball((0,0,-.294),(.227,.227,.208),flame)
        cyl((0,0,-.20),.226,.113,lemon,.041)

def clay_paddle(col):
    with pose(O,O,(1,1,1.115)):
        cyl(O,.737,.238,'ffc476',.092,X)
        for sign in [-1,1]:
            cyl((0,.114*sign,0),.72,.158,col,.066,X)
    box((0,0,-1.09),(.359,.324,.98),'ffc476',.138)
    box((0,-.115,-1.11),(.298,.164,.891),'ffe8ad',.079)
    box((0,-.196,-1.17),(.097,.039,.477),col,.019)

@toy('ping-pong',2,13,False)
def clay_pingpong():
    with pose((-.728,.32,.34),(6,-36,23)):clay_paddle('18cacc')
    with pose((.625,-.34,.124),(-4,43,-24)):clay_paddle('ff5952')
    ball((.305,-.23,1.08),.304,snow)

@toy('volleyball',14,11,False)
def clay_volleyball():
    # Six gently inflated panels, alternating between lagoon and lemon.
    with pose(O,(-28,18,-5)):
        ball(O,.985,snow)
        for i,color in enumerate((aqua,snow,lemon,aqua,snow,lemon)):
            verts=[];faces=[]
            for lat in range(34):
                phi=.032+(pi-.064)*lat/33
                for lon in range(15):
                    t=lon/14
                    a=(i+t*.966+.017)*tau/6+.68*sin(phi)
                    h=(.986+.038*sin(pi*t)**.43*sin(phi)**.5)
                    verts.append((sin(phi)*cos(a)*h,sin(phi)*sin(a)*h,cos(phi)*h))
                    k=15*lat+lon
                    if lon and lat:faces.append((k-16,k-1,k,k-15))
            custom(verts,faces,color)
    sporty_dash('30c5d8')


@toy('skateboard',12,22,False)
def clay_skate():
    # Broad belly, upturned rounded ends and oversized roller wheels.
    with pose(O,(-53,-27,-9)):
        ends=[]
        for sign in [-1,1]:
            for j in range(25):
                a=j*pi/24+pi*(1 if sign>0 else 0)
                ends.append((1.08*sign-.655*sin(a),.655*cos(a)))
        deck=poly(ends,0,.22,lime,.098)
        for v in deck.data.vertices:
            v.co.z+=.385*max(0,abs(v.co.x)-1.0)**2
        for s in [-1,1]:
            box((1.012*s,0,-.146),(.442,.47,.228),orchid,.105)
            cyl((1.012*s,0,-.304),.126,.862,'7354d2',.062,X)
            for j in [-1,1]:
                cyl((1.012*s,.555*j,-.334),.326,.37,'ff805e',.132,X)
                cyl((1.012*s,.745*j,-.334),.132,.059,'ffe499',.023,X)
        for x in [-.20,.135]:
            box((x,0,-.105),(.174,1.25,.042),snow,.02,(0,0,-16))
    sporty_stroke([(-1.77,.02,.37),(-1.60,0,.56),(-1.369,0,.708)],.048,'ff8a55')
    sporty_stroke([(-1.495,.02,.802),(-1.38,0,.89),(-1.262,0,.951)],.041,'ff8a55')

def clay_weight(c,trim):
    cyl(O,.175,1.389,c,.085,Y)
    for s in (-1,1):
        cyl((s*.681,0,0),.515,.44,c,.16,Y)
        cyl((s*.916,0,0),.404,.298,c,.133,Y)
        cyl((s*1.068,0,0),.142,.064,trim,.027,Y)

@toy('dumbbell',7,19,False)
def clay_dumbbells():
    with pose((-.311,.05,.608),(0,-31,16)):clay_weight('aa88ff',lemon)
    with pose((.286,-.35,-.514),(0,-23,-31)):clay_weight('23d5bb',snow)

@toy('sneakers',-34,19,False)
def clay_kicks():
    with pose(O,(0,14,-5)):
        box((-.028,0,-.486),(3.15,1.335,.545),snow,.266)
        box((-.025,0,-.626),(3.096,1.30,.307),'64dec6',.151)
        ball((-.671,0,-.115),(.931,.643,.40),'ff846b')
        box((.384,0,.013),(2.209,1.232,.942),'ff846b',.462)
        box((.751,0,.332),(1.371,1.209,1.18),'ff846b',.585)
        with pose((.808,0,.708),(0,-16,0)):
            arc(O,(.54,.414),.172,'ffb596')
            ball((0,0,.009),(.473,.409,.092),'ab3934')
        box((.12,0,.39),(.47,.973,.987),'ff7051',.224,(0,39,0))
        for i in range(3):
            x=-.652+i*.263; z=.245+i*.19
            sporty_stroke([(x,-.434,z-.161),(x-.047,-.282,z+.005),(x,0,z+.066),
                           (x+.06,.282,z+.005),(x,.434,z-.161)],.077,snow)
        # Puffy lightning bolt patch, inset on the outer side.
        with pose((.55,-.60,.144),(90,0,-3)):
            poly([(-.36,.114),(.046,.328),(-.025,.10),(.342,.162),(-.16,-.32),(-.064,-.06),(-.378,-.08)],0,.112,lemon,.041)
        box((1.39,0,.718),(.175,.327,.611),lemon,.082,(0,13,0))
    sporty_stroke([(1.52,0,-.12),(1.775,0,-.095),(1.978,0,-.023)],.045,lemon)
    sporty_stroke([(1.566,0,.108),(1.758,0,.136),(1.883,0,.174)],.039,mango)

@toy('cycling',17,13,False)
def clay_pedal():
    with pose(O,(0,-10,0)):
        for s in [-1,1]:
            center=(1.073*s,0,0)
            arc(center,.71,.149,'284957',X)
            arc(center,.565,.046,mint,X)
            for j in range(3):
                a=pi*j/3
                line([(center[0]+q*.576*cos(a),0,q*.576*sin(a)) for q in [-1,1]],.025,snow)
            cyl(center,.123,.286,lemon,.051,X)
        rear=(-1.073,-.101,0);front=(1.073,-.101,0)
        bottom=(-.156,-.12,.039);top=(-.369,-.112,.781);head=(.764,-.103,.873)
        frame='ff7444'
        for a,b in [(rear,top),(rear,bottom),(bottom,top),(top,head),(bottom,head)]:
            line([a,b],.082,frame)
        bend([front,(.846,-.102,.36),head,(.676,-.09,1.172)],.091,aqua)
        line([top,(-.466,-.12,1.07)],.08,aqua)
        ball((-.448,-.117,1.099),(.371,.201,.127),'254353')
        bend([(.673,-.09,1.134),(.866,-.08,1.30),(.963,-.082,1.365)],.074,aqua)
        cyl((.956,-.085,1.35),.103,.842,'284957',.048,X)
        cyl((-.156,-.16,.039),.214,.171,aqua,.063,X)
        line([(-.156,-.257,.039),(.086,-.266,-.171)],.052,snow)
        box((.086,-.271,-.171),(.243,.171,.106),lemon,.051)
