# A small group of conversation games used to inherit a dice or microphone icon.
def speech_bubble(p,k,c,side):
    with pose(p,(0,-side*8,0),k):
        box(O,(2,.65,1.56),c,.322)
        with pose((side*.515,0,-.714),(90,0,side*5)):
            poly([(-.33,.208),(.334,.208),(.29*side,-.48)],0,.44,c,.121)

@toy('quiz',19,15)
def quiz_card():
    speech_bubble(O,1,orchid,-1)
    points=[(-.343,-.325,.236),(-.244,-.336,.434),(.111,-.355,.492),(.331,-.36,.32),(.291,-.35,.114),(.037,-.345,-.062),(.016,-.345,-.152)]
    bend(points,.114,lemon)
    for end in (points[0],points[-1]):ball(end,.114,lemon)
    ball((0,-.355,-.474),.132,lemon)
    sparkle((1.126,-.165,.792),.207,sun)

@toy('chat',-16,14)
def conversations():
    speech_bubble((-.516,.151,.436),.93,aqua,-1)
    speech_bubble((.58,-.361,-.222),.827,mango,1)
    for i in [-1,0,1]:
        ball((-.532+.38*i,-.194,.5),.124,snow)
    for i in [-1,1]:
        y=i*.133-.193
        length=[.509,.732][(i+1)//2]
        box((.58,-.658,y),(length,.136,.112),snow,.055,(0,-8,0))

@toy('slides',-22,12)
def film_slides():
    with pose(O,(0,-6,0)):
        box(O,(2.72,.32,1.865),pool,.159)
        box((0,-.148,0),(2.508,.171,1.654),snow,.082)
        for s in (-1,1):
            box((s*.749,.124,-1.051),(.157,.169,.884),navy,.078,(0,-s*21,0))
        cyl((-.569,-.234,0),.464,.133,mango,.048,X)
        with pose((-.515,-.354,0),X):
            poly([(-.14,-.242),(.24,0),(-.14,.242)],0,.096,ivory,.041)
        for i in [-1,0,1]:
            box((.469,-.241,.254*i),(.813-.102*abs(i),.121,.137),teal if i<=0 else lime,.059)
        box((0,0,.941),(2.828,.37,.226),navy,.112)
        sparkle((1.424,-.16,.54),.25,lemon)
