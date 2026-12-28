# Run in studio.py's namespace. Rounded edges, raised appliqué and intentionally
# uneven profiles keep the food legible even in the little wheel segments.

def clay_rope(pts,rad,c):
    bend(pts,rad,c)
    for p in (pts[0],pts[-1]): ball(p,(rad,rad,rad),c)

@toy('pizza',az=1,el=33)
def clay_slice():
    dough='ffad43'; sauce='ea442a'; cheese='ffdf55'
    with pose(O,(20,5,30)):
        outline=[(-.075,-1.22),(.075,-1.22),(1.08,.76),(1.01,.91),(.47,1.05),(-.36,1.06),(-1.03,.93),(-1.09,.79)]
        poly(outline,-.04,.28,dough,.112)
        poly([(x*.98,y*.97) for x,y in outline],.10,.104,sauce,.05)
        poly(outline,.202,.185,cheese,.088)
        clay_rope([(-.98,.808,.19),(-.54,.942,.22),(.16,.991,.208),(.71,.90,.206),(.985,.79,.179)],.241,dough)
        for x,y,r in [(-.426,.375,.244),(.34,.359,.272),(-.003,-.34,.233)]:
            cyl((x,y,.32),r,.118,'f33635',.056)
        # One continuous floppy drip, curled over the front edge.
        clay_rope([(-.29,-.59,.196),(-.35,-.61,.124),(-.386,-.68,-.024),(-.408,-.796,-.332)],.127,cheese)
        ball((-.408,-.796,-.333),(.14,.14,.159),cheese)
        ball((.696,.116,.305),(.071,.075,.036),'fff188')

@toy('coffee',az=9,el=28)
def clay_latte():
    mug='17c4ba'
    with pose(O,(5,-11,0)):
        arc((.928,0,.007),(.455,.42),.154,mug,X)
        spin([(-.76,0),(-.756,.39),(-.74,.511),(-.702,.611),(-.645,.704),(-.525,.82),(-.39,.904),(-.236,.963),(-.05,.997),(.309,1),(.388,.987),(.431,.961),(.453,.896),(.434,.841),(.396,.813),(.32,.807),(.192,.8),(.162,0)],mug)
        cyl((0,0,.283),.825,.122,'b96a37',.035)
        heart=[]
        for j in range(56):
            t=tau*j/56
            heart.append((.50*sin(t)**3,.073+.034*(13*cos(t)-5*cos(2*t)-2*cos(3*t)-cos(4*t))))
        poly(heart,.352,.047,'fff1ce',.018)
        for i in range(2):
            x=-.28+i*.43
            z=.62+.08*i
            clay_rope([(x,.23,z),(x+.074,.23,z+.155),(x-.018,.23,z+.355),(x+.02,.23,z+.53)],.064,'fff3dc')


def clay_cherry(p,k=1):
    with pose(p,(0,13,0),k):
        ball(O,(.263,.256,.25),'f42854')
        clay_rope([(0,0,.185),(.022,.022,.366),(.145,.044,.555)],.031,forest)
        ball((-.111,.032,.411),(.202,.089,.068),leaf,(17,19,3))

@toy('sushi',az=23,el=26)
def clay_sushi():
    # One salmon nigiri with hand-set ribbons and a little maki beside it.
    with pose((-.287,.27,.171),(5,-8,-10)):
        box((0,0,-.141),(2.03,1.047,.709),snow,.35)
        box((0,0,.262),(2.32,1.13,.381),'ff715c',.188)
        for x in (-.78,-.354,.072,.498):
            clay_rope([(x,-.561,.303),(x+.045,-.505,.401),(x+.112,-.359,.438),(x+.335,.36,.44),(x+.386,.516,.363)],.045,'ffb89d')
    with pose((.874,-.556,-.164),(18,14,20)):
        cyl(O,.573,.846,'174836',.119)
        cyl((0,0,.39),.493,.12,snow,.056)
        box((.039,-.075,.438),(.42,.29,.10),'ff795d',.049,(0,0,12))
        ball((-.16,.118,.45),(.17,.09,.052),lime,(0,0,28))
        ball((.148,.162,.45),(.098,.103,.054),leaf)

@toy('dessert',az=18,el=23)
def clay_cake():
    with pose(O,(0,-10,6)):
        v=[(-1.207,-.2),(-1.18,-.071),(.69,.901),(.86,.672),(.96,.32),(.966,-.205),(.866,-.627),(.681,-.906),(-1.17,-.326)]
        for z,h,c in [(-.485,.364,'ffbc71'),(-.271,.166,'fff0d2'),(-.145,.15,'fc6c97'),(.049,.33,'ffbc71'),(.285,.245,'fff0d2')]:
            poly(v,z,h,c,min(.104,h*.48))
        # Soft folds of frosting around the cut edge.
        for x,z in [(-.596,.154),(-.257,.219),(.45,.159)]:
            y=-.327-.314*(x+1.17)
            ball((x,y+.042,z),(.12,.097,.341-z),'fff0d2',(0,0,-17))
        ball((.308,.041,.419),(.448,.423,.134),'fff0d2')
        clay_cherry((.335,.064,.687),1.12)

@toy('ice-cream',az=12,el=20)
def clay_scoop():
    with pose(O,(3,15,-8)):
        cyl((0,0,-.425),.115,1.463,'ffb357',.103,top=.651)
        # The diamond pattern follows the cone, using just a few thick ridges.
        for direction in (-1,1):
            for i in range(5):
                pts=[]
                for j in range(28):
                    d=j/27
                    a=i*tau/5+d*direction*2.42
                    z=-.876+d*1.056
                    r=.114+(z+1.156)*.3664
                    pts.append((r*cos(a),r*sin(a),z))
                line(pts,.021,'ffd382')
        arc((0,0,.201),.62,.074,'ffbb64')
        ball((0,0,.435),(.788,.796,.765),'ff80a1')
        for i in range(8):
            t=tau*i/8
            ball((.593*cos(t),.593*sin(t),.31),(.245,.235,.177),'ff80a1')
        for x,y,z,rot,c in [(-.41,-.59,.781,28,snow),(.16,-.629,.881,-35,lemon),(.493,-.531,.694,55,snow),(-.327,-.34,1.051,8,aqua)]:
            ball((x,y,z),(.121,.044,.048),c,(0,rot,0))
        clay_cherry((.115,.026,1.284),.713)

@toy('picnic',az=20,el=23)
def clay_hamper():
    with pose(O,(0,-7,-3)):
        # Single oversized hinged handle.
        arc((0,0,.018),(.994,1.079),.101,'de812d',X,0,180)
        box((0,0,-.213),(1.954,1.284,1.022),'ffb34a',.266)
        box((0,0,.184),(2.065,1.378,.237),'f89a32',.117)
        for j in (-1,1):
            cyl((j*1.013,0,.064),.149,.136,lemon,.059,Y)
        box((-.264,.003,.286),(1.124,1.323,.184),snow,.087)
        # Gingham napkin folded over the front.
        for row in range(3):
            for col in range(5):
                c=[snow,'ffb4ae','fd5061'][row%2+col%2]
                box((-.709+.222*col,-.669,.244-row*.22),(.227,.073,.225),c,.022)
        for j in range(2):
            box((-.487+.444*j,-.01,.376),(.219,1.257,.019),'ffb4ae',.008)
        with pose((.463,-.19,.554),(0,6,0)):
            for x in (-.082,.082):
                ball((x,0,0),(.255,.293,.299),'f43c45')
            ball((0,0,.342),(.029,.03,.141),bark,(0,-13,0))
            ball((-.147,.01,.398),(.184,.078,.064),leaf,(0,19,10))

def clay_chip(p,r,k=1):
    with pose(p,r,k):
        ball(O,(.357,.29,.077),'ffbd35')
        for x in (-.136,0,.136):
            ball((x,0,.067),(.026,.18,.021),'ffdb56')

@toy('snacks',az=10,el=14)
def clay_crisps():
    with pose(O,(0,-12,0)):
        box((-.097,0,-.04),(1.586,.778,1.818),'ff594a',.37)
        for z in (-.908,.838):
            box((-.097,0,z),(1.683,.364,.277),'ffbb33',.127)
        disk((-.097,-.39,-.006),.524,'ffd638',X,.062)
        with pose((-.097,-.454,0),X):
            star=[((.399 if i%2==0 else .223)*cos(pi/2+i*pi/5),(.399 if i%2==0 else .223)*sin(pi/2+i*pi/5)) for i in range(10)]
            poly(star,0,.115,'fff4cd',.052)
        clay_chip((.92,-.723,-.596),(29,21,8),1.34)
        clay_chip((1.164,-.352,-.015),(58,-12,31))


@toy('cooking',az=18,el=17)
def clay_casserole():
    with pose(O,(0,-8,0)):
        cyl((0,0,-.286),.968,1.013,'2dcbb1',.248)
        arc((0,0,.164),.934,.085,'a5ebcb')
        for side in (-1,1):
            arc((.968*side,0,-.035),(.371,.267),.112,'2dcbb1')
        with pose((-.029,0,.431),(0,-11,0)):
            ball(O,(1.045,1.045,.255),'ffe372')
            arc(O,.97,.074,'ffcb42')
            cyl((0,0,.286),.17,.145,'ff8149',.066)
            ball((0,0,.382),(.25,.25,.139),'ff8149')
        for x,z in [(.66,.58),(.98,.489)]:
            clay_rope([(x,-.11,z),(x+.069,-.11,z+.136),(x-.011,-.11,z+.304),(x+.023,-.11,z+.448)],.056,'fff1cb')

@toy('barbecue',az=16,el=22)
def clay_grill():
    with pose(O,(0,-6,0)):
        for x,y in [(-.708,-.45),(.704,-.46),(0,.73)]:
            clay_rope([(x*.55,y*.55,0),(x,y,-1.093)],.084,'314f60')
        spin([(-.409,.018),(-.38,.313),(-.29,.578),(-.156,.758),(.036,.904),(.213,.97),(.434,.994),(.49,.938),(.436,.901),(.33,.008)],'ff5c42')
        cyl((0,0,.413),.952,.128,'48314c',.061)
        arc((0,0,.491),.953,.068,'314f60')
        for i in range(-3,4):
            x=i*.231
            y=sqrt(.91-x*x)
            clay_rope([(x,-y,.488),(x,y,.488)],.033,'8fb6bb')
        # A single bold, multicoloured skewer.
        with pose(O,(0,0,-15)):
            clay_rope([(-1.195,0,.706),(1.211,0,.706)],.046,'ebac4d')
            for x,c,i in [(-.646,'ffe264',11),(-.199,'ff6741',-8),(.224,'66d25c',18),(.625,'ffb54a',-12)]:
                box((x,0,.733),(.375,.479,.437),c,.131,(i,0,0))

@toy('restaurant',az=1,el=42)
def clay_place_setting():
    with pose(O,(18,-6,-12)):
        cyl(O,1.098,.249,'46cdd6',.12)
        cyl((0,0,.092),.923,.15,snow,.069)
        arc((0,0,.16),.816,.04,'bcf0ec')
        with pose((-.35,0,.234),(0,0,4)):
            box((0,-.335,0),(.18,.963,.151),'ff785a',.071)
            box((0,.175,.026),(.433,.358,.133),'ffb42f',.064)
            for x in (-.162,0,.162):
                clay_rope([(x,.221,.028),(x,.616,.028)],.057,'ffb42f')
        with pose((.341,0,.223),(0,0,-7)):
            box((0,-.335,0),(.206,.927,.16),'ff785a',.076)
            poly([(-.18,.025),(-.182,.251),(-.158,.448),(-.081,.616),(.042,.705),(.102,.686),(.105,.008)],.018,.147,'94bfcd',.065)

@toy('burger',az=10,el=13)
def clay_burger():
    with pose(O,(0,-7,-11)):
        bun='ffa846'
        cyl((0,0,-.567),.911,.378,bun,.171)
        # Wavy lettuce, thick patty and one softened corner of cheese.
        for i in range(8):
            a=tau*i/8
            ball((.665*cos(a),.665*sin(a),-.36+.028*sin(3*a)),(.364,.379,.114),'73cc39',(0,10,degrees(a)))
        cyl((0,0,-.159),.946,.324,'923f24',.15)
        box((0,0,.021),(1.615,1.614,.121),'ffdd42',.06,(0,0,-13))
        cyl((0,0,.141),.867,.207,'ff5041',.097)
        spin([(.229,0),(.227,.793),(.249,.908),(.314,.966),(.396,.967),(.541,.899),(.673,.747),(.749,.558),(.788,.36),(.813,.12),(.813,0)],bun)
        for x,y,z,rz in [(-.51,-.274,.754,27),(-.131,-.571,.75,104),(.326,-.463,.753,35),(.542,-.007,.76,126),(-.224,.193,.808,63),(.074,-.19,.821,27)]:
            ball((x,y,z),(.095,.047,.026),'fff1bf',(0,0,rz))

@toy('mocktail',az=14,el=22)
def clay_fizz():
    with pose(O,(0,-12,0)):
        # Strawberry cooler with a thick squishy rim and a little lime wedge.
        cyl((0,0,-.213),.513,1.454,'ff7496',.146,top=.745)
        arc((0,0,.48),.69,.072,'ffd4ba')
        cyl((0,0,.518),.64,.061,'ff625c',.029)
        for x,y,rz in [(-.142,-.245,23),(.223,-.209,-13)]:
            box((x,y,.569),(.314,.319,.212),'fff0de',.083,(9,12,rz))
        clay_rope([(-.247,.074,.51),(-.323,.076,.992),(-.403,.068,1.243),(-.749,.038,1.408)],.081,'0cb4ad')
        with pose((.498,.193,.736),(73,-14,8)):
            cyl(O,.43,.155,'82d942',.067)
            cyl((0,0,.064),.352,.076,'fff8ca',.033)
            for j in range(5):
                angles=[(j+k/10)*tau/5 for k in range(1,10)]
                poly([(.319*cos(t),.319*sin(t)) for t in angles]+[(0,0)],.109,.047,'d3f961',.022)
