"""섬 사람들(만화식 렌더링용, 약 6등신): 3D Builds 설계 파일을 만든다. python3 gen.py <project 폴더> [사람 이름...]
서 있는 자세, 단위 mm, 얼굴은 -y를 본다. 눈·눈썹·입과 옷의 자수는 빚지 않고 src/paint.js에서 그려 넣는다. 옷과 몸은 사람마다 치수만 바꿔 같은 규칙으로 빚는다."""
import sys,os,math,json
OUT=sys.argv[1];ONLY=sys.argv[2:]
def f(v): 
    s=f'{v:.1f}'.rstrip('0').rstrip('.');return '0' if s in('-0','') else s+' mm'
def P(p): return '['+', '.join(f(v) for v in p)+']'
def D(d): return P(d) if isinstance(d,(list,tuple)) else f(d)
def ex(blend=None,pair=False,**k):
    s=''
    if blend is not None: s+=f', blend: {f(blend)}' if blend else ', blend: 0.1 mm'
    if pair: s+=', pair: true'
    for a,b in k.items(): s+=f', {a}: {b}'
    return s
def ball(p,d,*a,**k): return f'ball({P(p)}, d: {D(d)}{ex(*a,**k)})'
def limb(ps,d,*a,**k):
    d='['+', '.join(D(x) for x in d)+']' if isinstance(d,list) else D(d);return f'limb([{", ".join(P(p) for p in ps)}], d: {d}{ex(*a,**k)})'
def group(l,*a,**k): return 'group([\n    '+',\n    '.join(l)+f']{ex(*a,**k)})'
def cut(s,blend=1): return f'cut({s}, blend: {f(blend)})'
def rise(s,by,blend=6,rough=None): return f'raise({s}, by: {f(by)}, blend: {f(blend)}'+(f', rough: {f(rough)}' if rough else '')+')'
def slab(shape,t,on='xz',r=3,*a,**k): return f'slab({shape}, {f(t)}, on: {on}, round: {f(r)}{ex(*a,**k)})'
def poly(ps,c=2): return f'polygon([{", ".join(P(p) for p in ps)}], corner: {f(c)})'
def ell(a,b): return f'ellipse({f(a)}, {f(b)})'
FILES={}
def part(name,title,color,items,blend=8,detail=5,mat='PLA'):
    FILES[name]=f'partdown 3\npart "{title}" {{\n  material "{mat}"\n  made by cast\n  color "{color}"\n  // 서로 녹아드는 덩어리로 빚은 모양\n  form = sculpt([\n    '+',\n    '.join(items)+f'\n  ], blend: {f(blend)}, detail: {f(detail)})\n  frame o = place(origin: [0, 0, 0], z: [0, 0, 1], x: [1, 0, 0])\n}}\n'


PEOPLE={};RIGS={}
def person(fn): PEOPLE[fn.__name__]=fn;return fn
class Body: # h: 키, w: 어깨너비, hs: 머리 크기, f: 살집, lg: 다리 길이
    def __init__(s,h=1,w=1,hs=1,fat=0):
        s.h,s.w,s.hs,s.f=h,w,hs,fat;z=lambda v:v*h;x=112*w+fat*.3
        s.S=(x,2,z(1068));s.E=(x+66*h,8,z(872));s.W=(x+126*h,-8,z(706));s.H=(56*w+fat*.12,0,z(672));s.K=(60*w+fat*.1,-4,z(366));s.A=(62*w+fat*.1,8,z(82));s.neck=z(1118);s.c=s.neck+128*hs
    def p(s,x,y,z): return (x*s.hs,y*s.hs,s.c+z*s.hs)
    def d(s,v): return [q*s.hs for q in v] if isinstance(v,(list,tuple)) else v*s.hs
    def arm(s,k): # 0 어깨, 1 팔꿈치, 2 손목
        a,b,t=(s.S,s.E,k) if k<=1 else (s.E,s.W,k-1);return tuple(a[i]+(b[i]-a[i])*t for i in range(3))
def loop(z,rx,ry,d,b=5,n=24,cy=0,dz=0): return f"limb([{', '.join(P((rx*math.sin(i*math.tau/n),cy-ry*math.cos(i*math.tau/n),z-dz*math.cos(i*math.tau/n))) for i in range(n+1))}], d: [{D(d)}], blend: {f(b)})"
def col2(c,k=.74): return '#'+''.join(f'{int(int(c[i:i+2],16)*k):02x}' for i in(1,3,5))
# ── 몸통 단면: 높이마다 너비와 두께. 옷은 이 값에 여유를 더해 만든다
PROF=[(600,212,164),(690,204,158),(770,178,134),(850,166,122),(930,188,136),(1010,212,146),(1070,206,132),(1104,120,104)]
def prof(B,z):
    for (a,w,d),(b,W,D_) in zip(PROF,PROF[1:]):
        if z<=b: t=max(0,(z-a)/(b-a));return w+(W-w)*t,d+(D_-d)*t
    return PROF[-1][1:]
def size(B,z,e=0,flare=0,hem=0): # z는 키 1일 때 높이
    w,d=prof(B,z);k=max(0,min(1,(860-z)/max(1,860-hem))) if flare else 0;belly=B.f*(1-abs(z-820)/330 if abs(z-820)<330 else 0)
    return (w*(.35+.65*B.w)+belly*.8+e+flare*k,d*(.6+.4*B.w)+belly+e+flare*.8*k)
def torso(B,hem,e=0,flare=0,top=1104,b=24):
    zs=[hem]+[z for z in(690,770,850,930,1010,1070,1104) if hem+45<z<=top];h=B.h
    return [limb([(0,2,z*h) for z in zs],[(*size(B,z,e,flare,hem),46 if i in(0,len(zs)-1) else 74) for i,z in enumerate(zs)],b)]
def shoulders(B,e=0): S=B.S;return [limb([(-S[0]+10,2,S[2]-4),(0,4,S[2]+15*B.h),(S[0]-10,2,S[2]-4)],[66+e,(116+e,92+e,60+e),66+e],24)]
def yoke(B,x=74,e=0): S=B.S;return [limb([(-x*B.w,2,S[2]+8*B.h),(0,3,S[2]+17*B.h),(x*B.w,2,S[2]+8*B.h)],[(66+e,112+e,72+e),(110+e,108+e,72+e),(66+e,112+e,72+e)],18)]
def sleeve(B,to=2,e=0,puff=0): ks=[0,.5,1,1.5,2];ks=[k for k in ks if k<to]+[to];W=[74,64,57+puff*.6,54+puff,46+puff*.7];return [limb([B.arm(k) for k in ks],[W[int(k*2)]*(.7+.3*B.h)+e if k*2%1==0 else 54*(.7+.3*B.h)+e for k in ks],20,True)]
def cuff(B,k,d,t=.07): return limb([B.arm(k-t),B.arm(k)],[d,d],5,True)
def hem(B,z,e,flare,t=16,h0=None): w,d=size(B,z,e,flare,h0 or z);return loop(z*B.h+t*.4,w/2-1,d/2-1,(8,8,t),3,28,2)
def belt(B,z,e,t=30,thick=10): w,d=size(B,z,e);return loop(z*B.h,w/2,d/2,(thick,thick,t),3,28,2)
def collar(B,r=52,t=(26,26,44),dz=10,z=-4,b=8): return loop(B.neck+z,r,r*.92,t,b,18,6,dz)
# ── 머리: 갸름한 턱, 낮고 작은 코. 눈과 입은 그려 넣을 자리만 매끈하게 비운다
def face(n,B,skin,old=0,wide=0,ear=True):
    p,d=B.p,B.d;w=wide
    part(n+'_face','얼굴',skin,[ball(p(0,12,24),d((158+w,186,188))),ball(p(0,-26,-22),d((140+w,122,150))),ball(p(0,-38,-70),d((98+w*1.3,92,78)),34*B.hs),ball(p(0,-58,-99),d((38+w,38,30)),22*B.hs),
      limb([p(0,-84,-14),p(0,-95,-33)],[d(9),d(12+old*3)],9*B.hs),
      *([group([ball((0,0,0),d((13,32,46))),cut(ball((8*B.hs,-5*B.hs,2),d((12,18,28))),4)],5,True,at=P(p(80+w/2,14,-20)),turn='[0 deg, 0 deg, -16 deg]')] if ear else []),
      limb([p(0,10,-70),(0,8,B.neck-40)],[d(64+w),(76*B.w+w,72+w,60)],14)],14,3)
# ── 손과 장갑
def hands(n,B,skin,glove=None):
    X,Y,Z=B.W;h=.55+.45*B.h;L=[limb([(X-6,Y,Z+34),(X+3,Y,Z+4),(X+11*h,Y-2,Z-20*h)],[40*h,36*h,(30*h,56*h,46*h)],12,True)]
    for y,l,t in((-20,72,15),(-6,80,16),(8,77,15.5),(21,66,14)): L.append(limb([(X+12*h,Y+(y*.92-2)*h,Z-24*h),(X+17*h,Y+(y-2)*h,Z-(l-24)*h),(X+10*h,Y+(y-2)*h,Z-l*h)],[(t+2)*h,t*h,(t-3)*h],3.5,True))
    L.append(limb([(X+4*h,Y-20*h,Z-8*h),(X,Y-35*h,Z-30*h),(X-2*h,Y-37*h,Z-48*h)],[22*h,17*h,13*h],8,True));part(n+'_hands','손',skin,L,5,2.8)
    if glove: part(n+'_glove','장갑',glove,[limb([(X-2,Y,Z+16),(X+4*h,Y,Z),(X+11.5*h,Y-2,Z-20*h)],[48*h,43*h,(37*h,63*h,40*h)],8,True)],5,3)
# ── 하의와 신발
def pants(n,B,col,end=150,e=0,k=1):
    H,K,A=B.H,B.K,B.A;h=B.h;f=B.f*.3;L=[limb([(H[0],2,H[2]+10),(H[0]+2,0,H[2]-130*h),K,(K[0]+1,8,K[2]-90*h),(A[0],A[1],end)],[104*(.4+.6*B.w)+e+f,92*(.4+.6*B.w)+e+f,68+e+f*.4,70+e+f*.4,56+e*k],24,True),limb([(0,2,H[2]-6),(0,2,H[2]+100*h)],[(*size(B,672,e-4),84),(*size(B,772,e-6),60)],26)]
    part(n+'_pants','바지',col,L,14,4)
def boots(n,B,col,sole='#2e2420',top=250,e=0,fold=True,strap=False):
    x,y,_=B.A;q=.62+.38*B.h;L=[limb([(x,y,64),(x+.5,y+3,(top+64)/2),(x+1,y+1,top)],[64*q+e,72*q+e,82*q+e],18,True),limb([(x,y+10,36),(x+3,y-40*q,34),(x+7,y-86*q,28)],[(66*q+e,72*q,66),(78*q+e,76*q,62),(70*q+e,58*q,44)],20,True),cut(ball((0,0,-60),(1200,1200,136)),1)]
    part(n+'_boots','신발',col,L,12,3.6);T=[]
    if fold: T.append(limb([(x+1,y+1,top-20),(x+1,y+1,top)],[94*q+e,97*q+e],5,True))
    if strap: T+=[limb([(x,y+1,z-7),(x,y+1,z+7)],[t*q+e,t*q+e],3,True) for z,t in((92,78),(top*.62,86))]
    if T: part(n+'_boots2','신발 장식',col2(col,.68),T,4,3.2)
    part(n+'_sole','밑창',sole,[limb([(x,y+13,9),(x+3,y-40*q,9),(x+7,y-90*q,9)],[(74*q+e,78*q,20),(86*q+e,82*q,20),(78*q+e,60*q,20)],8,True),cut(ball((0,0,-100),(1200,1200,200)),1)],5,3.6)
# ── 머리카락: 두피를 덮는 덮개 위에 끝이 뾰족한 다발을 얹는다. a: 방향(0이 앞), b: 끝 높이
def lock(B,a,b,w,q=0,t=1.06,out=0,r0=0):
    L=[]
    for k in range(6):
        u=k/5;z=(118-r0)*(1-u)+b*u;zz=min(.985,z/122);rr=math.sqrt(1-zz*zz) if z>0 else 1+out*u*u;A=math.radians(a+q*u*u);tt=t+.05*math.sin(u*math.pi);L.append(B.p(math.sin(A)*82*tt*rr,6-math.cos(A)*98*tt*rr,8+z*t))
    return limb(L,[B.d(v*w) for v in(.55,.95,1.05,.95,.62,.1)],3.2*B.hs)
def scalp(B,low=-60,front=68): p,d=B.p,B.d;return [ball(p(0,16,30),d((176,196,196))),cut(ball(p(0,-108,front-108),d((158,168,216))),8*B.hs),cut(ball(p(0,-30,low-140),d((420,420,280))),8*B.hs)]
def cap_cut(B,z): p=B.p;q=p(0,0,z)[2];return cut(slab(poly([(-300,q),(300,q),(300,q+400),(-300,q+400)],1),700,'xz',1,at=P((0,-350,0))),1)
def hair(n,B,col,L): part(n+'_hair','머리카락',col,L,7,2.8)
FR=json.load(open(OUT+'/../front.json')) if os.path.exists(OUT+'/../front.json') else {}
ASK=[]
def on(n,x,z,o=2): ASK.append([n,x,z]);return (x,FR.get(f'{n},{x:.0f},{z:.0f}',-80)-o,z)
def strip(n,ps,d,b=3,o=0): return limb([on(n,x,z,o) for x,z in ps],[d]*len(ps),b)
def btn(n,zs,x=0,d=17,c='#e9dcc0',s=''): part(n+'_metal'+s,'단추',c,[ball(on(n,x,z,1),(d,9,d),1) for z in zs],1,2)
def buckle(n,x,z,w=34,h=36,o=9,c='#d8b25c',s='2'): part(n+'_metal'+s,'버클',c,[limb([on(n,x+v,z,o) for v in(-w/2,0,w/2)],[(6,6,h)]*3,2),cut(limb([on(n,x+v,z,o+4) for v in(-w/4,w/4)],[(6,16,h*.45)]*2,1),1)],1.5,2)
def pouch(x,y,z,w,dp,h,s=1): return [limb([(x-w*.3,y,z),(x+w*.3,y,z)],[(w*.5,dp,h)]*2,8),limb([(x-w*.3,y-dp*.12,z+h*.27),(x+w*.3,y-dp*.12,z+h*.27)],[(w*.55,dp*1.05,h*.5)]*2,4)]
def new(n,B): RIGS[n]=B
SK=['#f2c9a6','#e8b790','#d49a70','#bd7f56']
@person
def hero(n='hero'):
    B=Body(1,.93);new(n,B);face(n,B,SK[0]);hands(n,B,SK[0],'#5b3d2b');p,d=B.p,B.d
    hair(n,B,'#5a3326',scalp(B,-44)+[lock(B,a,z,w,q) for a,z,w,q in((-96,-58,30,2),(-80,-74,30,8),(-62,-34,32,8),(-44,10,34,14),(-26,26,36,20),(-8,34,34,24),(12,46,30,26),(30,40,32,22),(48,14,34,12),(66,-30,32,2),(82,-78,28,-6),(98,-56,30,-2))]+[lock(B,a,-66-12*(i%2),36,0,1.05) for i,a in enumerate((116,136,158,180,-158,-136,-116))]+[ball(p(0,112,34),d((40,34,40)),4)]+[limb([p(x*.3,114,34),p(x,156+c,16),p(x*1.5,166+c,-50),p(x*1.1,140+c,-120-q)],[d(24),d(36),d(32),d(4)],3) for x,c,q in((-17,-4,0),(0,8,22),(17,-4,8))]);part(n+'_tie','머리끈','#e2ae45',[ball(p(0,122,34),d((34,16,34)),2)],2,2.4)
    part(n+'_shirt','속셔츠','#f3ead6',sleeve(B,1.62,4,12)+[collar(B,43,(16,16,40),4,-6)]+shoulders(B,-14),10,3.4)
    part(n+'_coat','탐험 튜닉','#d2553a',torso(B,592,14,40)+shoulders(B,8)+sleeve(B,.62,14)+[cut(limb([(0,-90,1010),(0,-96,1150)],[(6,90,20),(84,120,60)],.1),4)],12,3.4)
    part(n+'_coat2','튜닉 단','#f0e2c2',[hem(B,592,16,40,16),cuff(B,.62,82,.03)],3,3)
    part(n+'_brace','팔 보호대','#6b4630',[limb([B.arm(1.42),B.arm(1.93)],[62,53],5,True)],4,3);part(n+'_brace2','보호대 끈','#3f2a1f',[cuff(B,1.55,67,.05),cuff(B,1.85,61,.05)],3,3)
    part(n+'_belt','허리띠','#5a3b29',[belt(B,824,17,30),loop(778,99,76,(9,9,22),3,28,2,10)],3,3);buckle(n,0,824);part(n+'_pack2','허리 주머니','#7b5237',pouch(-88,-52,762,54,34,58)+pouch(96,-34,762,44,34,50),5,3)
    pants(n,B,'#dccfb2',240,2);boots(n,B,'#7d5236',top=272,strap=True)
    part(n+'_scarf','목도리','#e8b545',[collar(B,60,(42,40,46),12,16,10),collar(B,72,(38,36,34),20,-12,10)],10,3.4)
    part(n+'_pack','배낭','#66764a',[limb([(0,128,820),(0,134,900),(0,126,985)],[(168,92,90),(178,104,96),(158,86,80)],20),limb([(0,186,812),(0,188,866)],[(112,36,54),(112,36,54)],9),limb([(0,136,1000),(0,176,960)],[(172,60,30),(166,30,60)],14)],10,3.8)
    part(n+'_roll','침낭','#e4d2a8',[limb([(-92,132,1052),(92,132,1052)],[62,62],6),rise(limb([(-94,132,1052),(-90,132,1052)],[(6,36,36)]*2),-5,3),rise(limb([(94,132,1052),(90,132,1052)],[(6,36,36)]*2),-5,3)],4,3.4)
    part(n+'_strap','배낭 끈','#4a3224',[limb([(58,92,1040),(62,44,1112),(68,-24,1114),(76,-66,1062),(86,-76,965),(100,-40,890),(98,60,850)],[(26,14,22),(26,14,22),(26,14,22),(26,16,26),(26,16,26),(20,24,24),(20,26,24)],4,True)]+[limb([(q*50,142,1052-30),(q*50,98,1052),(q*50,132,1088),(q*50,168,1052)],[(14,8,8)]*4,3) for q in(1,-1)],4,3.2)
@person
def haenyeo(n='haenyeo'):
    B=Body(.87,.96,.98,34);new(n,B);h=.87;face(n,B,SK[1],1,6);hands(n,B,SK[1]);p,d=B.p,B.d
    hair(n,B,'#d5cfc4',scalp(B,-50,60)+[lock(B,a,z,w,q,1.02) for a,z,w,q in((-86,-52,36,0),(-62,2,38,-16),(-36,44,40,-26),(-10,62,34,-24),(12,62,34,24),(38,44,40,26),(64,2,38,16),(88,-52,36,0))]+[ball(p(0,70,112),d((92,84,66)),4),limb([p(-34,64,118),p(0,30,136),p(34,64,122),p(0,104,112)],[d(22)]*4,3)]);part(n+'_pin','비녀','#cf9f3e',[limb([p(-72,70,112),p(72,70,118)],[d(9),d(9)],2),ball(p(74,70,118),d(19),2)],2,2)
    part(n+'_shirt','저고리','#eadfcb',sleeve(B,1.9,10,16)+shoulders(B,0)+torso(B,820,8)+[collar(B,46,(18,18,34),14,-10)],10,3.4);part(n+'_shirt2','저고리 끝동','#b9566a',[cuff(B,1.92,64,.12)],4,3)
    part(n+'_vest','누빔 배자','#4a7d88',torso(B,640,26,26,1070)+yoke(B,70,16)+[cut(limb([(0,-96,900*h),(0,-90,1130*h)],[(8,80,20),(96,120,60)],.1),5)]+[rise(limb([(-300,0,z*h),(300,0,z*h)],[(8,500,8)]*2),-4,9) for z in(720,800,880,960)],10,3.4)
    part(n+'_vest2','배자 단','#e9d9b4',[hem(B,640,27,26,14)],3,3);btn(n,[700*h,780*h,860*h],0,19,'#e3b85a')
    pants(n,B,'#6d4f7d',92,14,.5);boots(n,B,'#f0e8da','#b9ab98',96,2,False)
@person
def fisher(n='fisher'):
    B=Body(1.05,1.22,1.04,46);new(n,B);h=1.05;p,d=B.p,B.d;face(n,B,SK[2],3,14);hands(n,B,SK[2])
    hair(n,B,'#b9b0a4',[limb([p(84,8,14),p(82,30,-20),p(60,80,-40),p(0,104,-46)],[d((20,40,60)),d((30,44,70)),d((44,40,66)),d((50,34,62))],14,True)])
    part(n+'_beard','수염','#cfc7ba',[limb([p(86,-2,-22),p(78,-44,-66),p(44,-80,-98),p(0,-92,-106)],[d(20),d(44),d(54),d(60)],14,True)]+[limb([p(x,-88+abs(x)*.35,-96),p(x*.9,-98+abs(x)*.3,-130+abs(x)*.3),p(x*.6,-84,-168+abs(x)*.75)],[d(34),d(30),d(4)],4) for x in(-58,-40,-20,0,20,40,58)]+[limb([p(0,-100,-46),p(26,-100,-50),p(56,-82,-62),p(68,-70,-54)],[d(17),d(22),d(16),d(4)],5,True)],6,3)
    part(n+'_hat','털모자','#2d5f80',[ball(p(0,14,54),d((186,208,176))),cut(ball(p(0,0,-52),d((400,400,190))),3),ball(p(0,20,150),d(46),3),loop(p(0,0,46)[2],90*B.hs,101*B.hs,(22,22,40),4,28,14*B.hs)],6,3.2)
    part(n+'_shirt','스웨터','#ece1c9',torso(B,690,14)+shoulders(B,14)+sleeve(B,1.94,20,8)+[collar(B,54,(28,28,46),8,-6)],12,3.6);part(n+'_shirt2','스웨터 단','#cdbf9f',[cuff(B,1.95,66,.12)],4,3.2)
    part(n+'_bib','멜빵 방수복','#e6a92f',torso(B,610,26,14,960)+[cut(limb([(B.S[0]+44,0,860*h),(B.S[0]+30,0,1030*h)],[(100,400,120)]*2,.1,True),14)]+[limb([(58,-78,945*h),(62,-82,1030*h),(66,-26,1128*h),(62,58,1100*h),(50,86,960*h)],[(28,14,28)]*5,4,True)],12,3.6)
    part(n+'_bib2','방수복 주머니',col2('#e6a92f',.8),[strip(n,[(x,850*h) for x in(-38,-13,13,38)],(20,8,70),6),hem(B,610,27,14,13)],3,3);btn(n,[950*h],0,1);part(n+'_metal','고리','#dfe3e5',[ball(on(n,x,942*h,3),(24,10,24),1) for x in(58,-58)],1,2)
    pants(n,B,'#e6a92f',230,16);boots(n,B,'#34444c','#1c2529',282,10)
@person
def farmer(n='farmer'):
    B=Body(1.02,1.06,1,6);new(n,B);h=1.02;p,d=B.p,B.d;face(n,B,SK[3],0,5);hands(n,B,SK[3])
    hair(n,B,'#35231c',scalp(B,-40)+[lock(B,a,z,w,q) for a,z,w,q in((-96,-46,30,0),(-78,-42,30,6),(-58,-6,34,10),(-38,24,36,16),(-14,38,36,20),(12,42,36,18),(36,34,34,12),(58,-2,34,8),(78,-40,30,0),(96,-46,30,0))]+[lock(B,a,-58-10*(i%2),36,0,1.04) for i,a in enumerate((116,138,160,180,-160,-138,-116))]+[cap_cut(B,56)])
    part(n+'_hat','밀짚모자','#e6c678',[ball(p(0,14,70),d((184,206,150))),cut(ball(p(0,0,-60),d((500,500,230))),3),limb([p(0,14,56),p(0,14,60)],[d((372,392,10)),d((250,270,16))],14)],8,3.2);part(n+'_hatband','모자 띠','#a8432f',[loop(p(0,0,74)[2],91*B.hs,102*B.hs,(9,9,24),3,28,14*B.hs)],3,3)
    part(n+'_shirt','남방','#4f8f7a',torso(B,650,14,10)+shoulders(B,6)+sleeve(B,.95,14,4),12,3.4);part(n+'_shirt2','걷은 소매',col2('#4f8f7a',.78),[cuff(B,.98,76,.1),hem(B,650,15,10,12)],4,3)
    part(n+'_arms','팔',SK[3],[limb([B.arm(.9),B.arm(1.35),B.arm(1.95)],[52,50,38],12,True)],8,3.4)
    part(n+'_vest','조끼','#8a6a45',torso(B,740,24,0,1070)+yoke(B,72,16)+[cut(limb([(0,-96,730*h),(0,-96,900*h),(0,-96,1120*h)],[(58,70,30),(74,80,40),(118,120,60)],.1),5)],10,3.4);part(n+'_vest2','조끼 주머니',col2('#8a6a45',.76),[strip(n,[(q*v,800*h) for v in(46,58,70)],(16,8,44),5) for q in(1,-1)],3,3)
    btn(n,[690*h,790*h,880*h,965*h],0,15);part(n+'_belt','허리띠','#4b3426',[belt(B,735,22,22,8)],3,3)
    part(n+'_towel','수건','#f4eee0',[collar(B,66,(32,30,34),18,6),limb([(38,-66,1104*h),(40,-88,1050*h),(36,-94,975*h)],[(30,18,26),(34,14,30),(36,10,24)],6)],8,3.2);pants(n,B,'#5f5847',250,8);boots(n,B,'#44704a','#27392b',262,4)
@person
def child(n='child'):
    B=Body(.76,.86,.95,8);new(n,B);h=.76;p,d=B.p,B.d;face(n,B,SK[0],0,6);hands(n,B,SK[0])
    hair(n,B,'#4b2e22',scalp(B,-46)+[lock(B,a,z,w,q) for a,z,w,q in((-98,-52,30,0),(-80,-56,32,6),(-60,-14,34,10),(-40,18,36,16),(-20,30,36,20),(0,36,36,18),(20,38,34,16),(40,26,34,12),(60,-8,34,8),(80,-54,32,0),(98,-52,30,0))]+[lock(B,a,-66-12*(i%2),36,0,1.06,.06) for i,a in enumerate((116,138,160,180,-160,-138,-116))]+[limb([p(0,20,116),p(q*14,16,142),p(q*34,4,150+k)],[d(30),d(20),d(3)],4) for q,k in((1,2),(-1,-4),(.1,12))])
    part(n+'_shirt','후드 티','#3f8fc0',torso(B,640,24,8)+shoulders(B,10)+sleeve(B,1.9,16,14)+[collar(B,60,(34,34,38),16,2),limb([(-50,58,1105*h),(0,88,1070*h),(50,58,1105*h)],[(46,44,60),(66,46,84),(46,44,60)],16)],12,3.2);part(n+'_shirt2','후드 티 장식',col2('#3f8fc0',.76),[strip(n,[(x,740*h) for x in(-36,-12,12,36)],(18,10,54),7),hem(B,640,25,8,14),cuff(B,1.92,54,.12)],4,3)
    part(n+'_cord','후드 끈','#f7efdc',[limb([on(n,q*17,(1040-v)*h) for v in(0,35,72)],[7,7,10],2) for q in(1,-1)],2,2)
    H,K,A=B.H,B.K,B.A;part(n+'_pants','반바지','#c99b5a',[limb([(H[0],2,H[2]+8),(K[0]+2,-2,K[2]+22)],[94,88],18,True),limb([(0,2,H[2]),(0,2,H[2]+60)],[(*size(B,672,6),70),(*size(B,740,4),50)],20)],12,3.6)
    part(n+'_legs','다리',SK[0],[limb([(K[0],-2,K[2]+50),K,(K[0]+1,8,K[2]-66),(A[0],A[1],A[2]+14)],[60,52,55,42],14,True)],8,3.4);part(n+'_socks','양말','#f7f1e4',[limb([(A[0],A[1],A[2]),(A[0],A[1],A[2]+66)],[52,58],5,True)],4,3);boots(n,B,'#d9503a','#f7f1e4',84,2,False)
@person
def engineer(n='engineer'):
    B=Body(1.03,1.1,1,2);new(n,B);h=1.03;p,d=B.p,B.d;face(n,B,SK[1],0,5);hands(n,B,SK[1],'#3b3f45')
    hair(n,B,'#2c201d',scalp(B,-42)+[lock(B,a,z,w,q) for a,z,w,q in((-96,-48,30,0),(-78,-44,30,4),(-58,-2,34,8),(-36,28,34,-10),(-14,40,34,-16),(10,44,34,16),(34,30,34,14),(58,-2,34,6),(78,-44,30,0),(96,-48,30,0))]+[lock(B,a,-56-8*(i%2),36,0,1.04) for i,a in enumerate((116,138,160,180,-160,-138,-116))]+[cap_cut(B,50)])
    part(n+'_hat','안전모','#f5f2e8',[ball(p(0,14,58),d((196,220,172))),cut(ball(p(0,0,-60),d((400,400,210))),3),limb([p(0,6,46),p(0,-32,46)],[d((206,226,9)),d((150,190,9))],10),limb([p(0,-80,112),p(0,14,146),p(0,96,112)],d((30,18,12)),8)],7,3.2)
    part(n+'_shirt','작업복','#3a6e9c',torso(B,640,12,8)+shoulders(B,8)+sleeve(B,1.9,12,8)+[collar(B,48,(20,20,40),10,-8)],12,3.4);part(n+'_shirt2','작업복 단',col2('#3a6e9c',.76),[cuff(B,1.92,60,.12),hem(B,640,13,8,13)],4,3)
    part(n+'_vest','안전 조끼','#e8782c',torso(B,735,26,0,1070)+yoke(B,72,18)+[cut(limb([(0,-96,900*h),(0,-90,1130*h)],[(8,70,20),(110,120,60)],.1),5)],10,3.4)
    part(n+'_band','반사 띠','#eef0a6',[belt(B,800,29,24,7),limb([on(n,62,z*h,1) for z in(812,880,950,1020)],[(20,7,24)]*4,3),limb([on(n,-62,z*h,1) for z in(812,880,950,1020)],[(20,7,24)]*4,3)],3,3);btn(n,[840*h,880*h],0,13,'#40464d')
    part(n+'_belt','공구 허리띠','#5b3e2b',[belt(B,712,24,26,9)],3,3);part(n+'_pack2','공구 주머니','#80573a',pouch(-104,-36,672*h,48,36,66)+pouch(104,-36,676*h,44,34,58),5,3);pants(n,B,'#2f4560',236,6);boots(n,B,'#8c6238',top=250,strap=True)
@person
def scholar(n='scholar'):
    B=Body(.99,.92,1,0);new(n,B);h=.99;p,d=B.p,B.d;face(n,B,SK[0],0,0,False);hands(n,B,SK[0])
    hair(n,B,'#94492f',scalp(B,-52)+[lock(B,a,z,w,q,1.07,.05) for a,z,w,q in((-100,-104,36,4),(-82,-110,34,10),(-64,-60,32,6),(-46,6,34,-8),(-28,26,36,-10),(-8,40,32,-8),(10,40,32,12),(28,28,36,14),(46,6,34,10),(64,-58,32,-4),(82,-110,34,-10),(100,-104,36,-4))]+[lock(B,a,-112-12*(i%2),40,0,1.08,.05) for i,a in enumerate((120,140,160,180,-160,-140,-120))])
    def lens(s): return f"limb([{', '.join(P(p(s*34+25*math.sin(a),-101+abs(s*34+25*math.sin(a))*.16+(4 if s*math.sin(a)>.5 else 0),-13+21*math.cos(a))) for a in [i*math.tau/20 for i in range(21)])}], d: {f(3.6)}, blend: {f(.6)})"
    part(n+'_glasses','안경','#33293a',[lens(1),lens(-1),limb([p(-9,-99,-10),p(0,-101,-7),p(9,-99,-10)],3.6,1),limb([p(59,-88,-8),p(80,-30,-10),p(84,14,-12)],3.4,1,True)],1,1.6)
    part(n+'_shirt','속옷','#f1e7d2',[collar(B,42,(18,18,46),4,-2)]+shoulders(B,-14),8,3.4)
    part(n+'_coat','연구 외투','#5f9c8c',torso(B,470,16,70)+shoulders(B,8)+sleeve(B,1.88,12,10)+[cut(limb([(0,-90,960*h),(0,-92,1140*h)],[(6,70,20),(92,120,60)],.1),4),cut(limb([(0,-140,400*h),(0,-140,640*h)],[(50,180,20),(4,120,20)],.1),4)],12,3.4);part(n+'_coat2','외투 단','#ecdcb8',[cuff(B,1.9,66,.14)],4,3)
    btn(n,[900*h,955*h],-20,15,'#e3b85a');btn(n,[900*h,955*h],20,15,'#e3b85a','3');part(n+'_belt','허리띠','#6a4630',[belt(B,824,19,26,9)],3,3);buckle(n,0,824*h,28,32)
    part(n+'_strap','가방 끈','#7a4f33',[limb([(50,50,1106*h),(54,-10,1124*h),(58,-50,1100*h)]+[on(n,x,z*h,5) for x,z in((56,1040),(28,970),(-4,900),(-40,836),(-74,776))]+[(-118,-20,690*h)],[(22,10,22)]*9,3)],3,3);part(n+'_pack','가방','#8f5e3b',[limb([(-134,-34,640*h),(-134,34,640*h)],[(40,46,100)]*2,10),limb([(-156,-34,664*h),(-156,34,664*h)],[(9,46,52)]*2,5)],6,3.2)
    pants(n,B,'#463f4c',226,0);boots(n,B,'#8f5433',top=262)
def main():
    os.makedirs(OUT,exist_ok=True);uses=[]
    for i,(n,fn) in enumerate(PEOPLE.items()):
        if ONLY and n not in ONLY: continue
        a=set(FILES);fn()
        for m in [x for x in FILES if x not in a]: uses.append((m,n,i))
    for m,t in FILES.items(): open(f'{OUT}/{m}.part.txt','w').write(t)
    X={n:(i-(len(PEOPLE)-1)/2)*760 for i,n in enumerate(PEOPLE)}
    s='partdown 3\nassembly "에너지 크로니클 섬 사람들" {\n'
    for m,n,i in uses: s+=f'  use {m} = part("{m}.part")\n'
    for n in dict.fromkeys(u[1] for u in uses): s+=f'  frame {n}_at = place(origin: {P((0 if ONLY else X[n],0,0))}, z: [0, 0, 1], x: [1, 0, 0])\n'
    for m,n,i in uses: s+=f'  joint {m}_j = fixed({n}_at, {m}.o, same_way: true)\n'
    open(f'{OUT}/main.asm.txt','w').write(s+'}\n')
    json.dump({n:{'S':b.S,'E':b.E,'W':b.W,'H':b.H,'K':b.K,'A':b.A,'neck':b.neck,'hs':b.hs,'c':b.c,'h':b.h,'top':b.c+118*b.hs} for n,b in RIGS.items()},open(OUT+'/../rig.json','w'));json.dump(ASK,open(OUT+'/../ask.json','w'));print(len(FILES),'parts')
main()
