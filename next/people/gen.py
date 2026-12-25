"""섬 사람들(또렷한 애니메이션 비율): 3D Builds 설계 파일을 만든다. python3 gen.py <project 폴더> [사람 이름...]
서 있는 자세, 단위 mm, 얼굴은 -y를 본다. 옷과 몸은 사람마다 치수만 바꿔 같은 규칙으로 빚는다."""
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
RX,RY,RZ=164,172,194  # 머리는 매끈한 달걀꼴 하나. 얼굴은 그 위에 얹은 단순한 도형
class Body:
    def __init__(s,h=1,w=1,hs=1,fat=0):
        hs*=.72;s.h,s.w,s.hs,s.f=h,w,hs,fat;z=lambda v:v*h
        s.S=(122*w+fat*.25,0,z(955));s.E=(s.S[0]+72*h,4,z(800));s.W=(s.S[0]+132*h,-6,z(664));s.H=(66*w,0,z(520));s.K=(70*w,-3,z(300));s.A=(72*w,4,z(92));s.neck=z(1022)+10;s.c=s.neck+(RZ-22)*hs
    def p(s,x,y,z): return (x*s.hs,y*s.hs,s.c+z*s.hs)
    def d(s,v): return [q*s.hs for q in v] if isinstance(v,(list,tuple)) else v*s.hs
    def on(s,x,z,o=0): return s.p(x,-RY*math.sqrt(max(.01,1-(x/RX)**2-(z/RZ)**2))-o,z)
    def ring(s,z,rx,ry,d,b=6,cy=0,n=12): return f"limb([{', '.join(P((rx*math.sin(i*math.tau/n),cy-ry*math.cos(i*math.tau/n),z)) for i in range(n+1))}], d: [{D(d)}], blend: {f(b)})"
def flat(B,x,z,size,o,pair=True): # 얼굴 위에 납작하게 얹는 도형
    a=math.degrees(math.asin(x/RX*.96));t=math.degrees(math.asin(z/RZ*.9));return group([ball((0,0,0),B.d(size))],0,pair,at=P(B.on(x,z,o)),turn=f'[{-t:.1f} deg, 0 deg, {a:.1f} deg]')
def face(n,B,skin,eye='dot',brow='#33231c',mouth='smile',nose=26,bt=9):
    p,d=B.p,B.d;part(n+'_face','얼굴',skin,[ball(p(0,0,0),d([RX*2,RY*2,RZ*2])),ball(p(0,-74,-136),d([146,140,108]),46*B.hs),limb([B.on(0,-2,-6),B.on(0,-34,3)],[d(nose*.62),d(nose*1.05)],14*B.hs),group([ball((0,0,0),d([34,52,70])),cut(ball((13*B.hs,-6,0),d([22,30,44])),6)],8,True,at=P(p(RX-4,12,-22)),turn='[0, 0, -14 deg]'),limb([(0,4,B.neck-60),(0,2,B.neck+30)],[d(128),d(120)],16)],10,4)
    lid=lambda q,t: limb([B.on(x,z+q) for x,z in((36,2),(48,15),(62,19),(77,13),(88,1))],[d(4*t),d(8*t),d(9*t),d(9*t),d(5*t)],2,True)
    if eye=='dot': part(n+'_eye','눈','#2a1c18',[flat(B,62,-6,(31,14,42),-3),lid(0,1)],0,1.4);part(n+'_shine','눈빛','#ffffff',[flat(B,68,4,(9,8,11),4)],0,1.1)
    else: part(n+'_eye','웃는 눈','#2a1c18',[limb([B.on(x,z) for x,z in((38,-8),(50,2),(62,5),(76,1),(87,-9))],[d(5),d(8),d(9),d(8),d(5)],3,True)],2,1.4)
    part(n+'_brow','눈썹',brow,[limb([B.on(x,z) for x,z in((36,42),(60,50),(90,40))],[d(bt*.8),d(bt*1.15),d(bt*.6)],3,True)],2,1.6)
    m={'smile':[(-26,-76),(-12,-81),(0,-82),(12,-81),(26,-76)],'small':[(-17,-79),(0,-82),(17,-79)],'side':[(-20,-80),(0,-82),(25,-75)]}.get(mouth)
    if m: part(n+'_mouth','입','#9a4b40',[limb([B.on(x,z) for x,z in m],d(7.5),3)],2,1.4)
def lock(B,a,b,w,t=1.05): # 머리통을 따라 정수리에서 흘러내리는 굵은 다발. a: 방향(도, 0이 앞), b: 끝의 높이
    L=[]
    for k in range(5):
        u=k/4;z=RZ*1.02*(1-u)+b*u;rr=math.sqrt(max(0,1-(min(z,RZ*.985)/(RZ*1.02))**2)) if z>0 else 1+.03*u;A=math.radians(a);L.append(B.p(math.sin(A)*RX*t*rr,-math.cos(A)*RY*t*rr+4,z*t))
    return limb(L,[B.d([w*.6,w*.6,24]),B.d(w),B.d(w),B.d(w*.86),B.d(w*.34)],14*B.hs)
def hair(n,B,col,kind,cap=None):
    p,d=B.p,B.d;L=[ball(p(0,16,16),d([RX*2*1.09,RY*2*1.09,RZ*2*1.07])),cut(ball(p(0,-160,-66),d([306,250,300])),10*B.hs),cut(ball(p(0,-40,-215),d([520,520,250])),10*B.hs)]
    if kind in('pony','bob','short'):
        end={'pony':46,'bob':40,'short':52}[kind];L+=[lock(B,a,z,w) for a,z,w in((-66,-30,56),(-46,end-22,62),(-24,end-2,66),(-2,end+16,66),(22,end+30,60),(44,end+4,62),(64,-22,58))]
    if kind=='pony': L+=[ball(p(0,196,60),d([70,56,70]),10),limb([p(0,206,60),p(6,268,20),p(4,270,-66),p(-6,236,-136)],[d(60),d(104),d(92),d(26)],18*B.hs)]
    if kind=='bob': L+=[lock(B,a,-118+6*abs(math.sin(a)),84,1.07) for a in(80,106,132,158,180,-158,-132,-106,-80)]+[limb([p(0,60,20),p(0,64,-70)],[d([330,250,200]),d([340,240,90])],24)]
    if kind=='short': L+=[limb([p(-10,10,196),p(20,-30,226)],[d(70),d(18)],16),limb([p(30,30,194),p(52,6,220)],[d(56),d(14)],16)]
    if kind=='bun': L=[ball(p(0,16,16),d([RX*2*1.07,RY*2*1.07,RZ*2*1.05])),cut(ball(p(0,-150,-62),d([352,250,300])),12*B.hs),cut(ball(p(0,-40,-215),d([520,520,250])),10*B.hs),ball(p(0,66,206),d([150,142,128]),12)]
    if kind=='rim': L=[limb([p(168,10,-4),p(150,96,-26),p(80,160,-40),p(0,178,-44)],[d([44,70,96]),d([70,80,110]),d([90,70,110]),d([90,64,110])],24,True)]
    if cap is not None: L.append(cut(slab(poly([(-400,p(0,0,cap)[2]),(400,p(0,0,cap)[2]),(400,p(0,0,cap)[2]+500),(-400,p(0,0,cap)[2]+500)],1),900,'xz',2,at=P((0,-450,0))),2))
    part(n+'_hair','머리카락',col,L,10,4)
def coat(B,hem,top=1,flare=0,ease=1):
    z=lambda v:v*B.h;w,q=B.w,B.f;return [limb([(0,0,z(hem)),(0,-q*.2,z(690)),(0,-q*.12,z(850)),(0,0,z(940)),(0,2,z(985))],[((262*w+flare+q)*ease,(204+flare*.8+q)*ease,40),((222*w+flare*.35+q)*ease,(172+flare*.3+q)*ease,70),((262*w+q*.7)*ease,(192+q*.7)*ease,80),((240*w+q*.3)*ease,166*ease,70),((178*w)*ease,140*ease,50)],26),limb([(-B.S[0]+14,0,B.S[2]),(0,2,B.S[2]+16),(B.S[0]-14,0,B.S[2])],[86*ease,(124*ease,118*ease,88*ease),86*ease],24)]
def arms(B,e=1,end=1,puff=1): S,E,W=B.S,B.E,B.W;q=[E[i]+(W[i]-E[i])*end for i in range(3)];return [limb([S,E,q],[88*e,78*e*puff,70*e*puff],20,True)]
def cuffs(B,e=1,end=1,t=34): E,W=B.E,B.W;v=lambda k:[E[i]+(W[i]-E[i])*k for i in range(3)];return [limb([v(end-.10),v(end+.10)],[80*e,82*e],10,True)]
def hands(n,B,skin): # 손가락 없이 둥근 손과 엄지
    W=B.W;h=B.h;part(n+'_hands','손',skin,[limb([(W[0]+4,W[1],W[2]+20),(W[0]+22*h,W[1]-4,W[2]-34*h)],[48*h,(52*h,62*h,78*h)],14,True),limb([(W[0]+8*h,W[1]-26*h,W[2]-8*h),(W[0]+4*h,W[1]-50*h,W[2]-38*h)],[26*h,22*h],10,True)],10,3.4)
def pants(n,B,col,end=110,e=1,cuff=False):
    H,K,A=B.H,B.K,B.A;L=[limb([(H[0],0,H[2]+30),K,(A[0],A[1],end)],[122*e*B.w,96*e,86*e],22,True),limb([(0,0,H[2]+10),(0,0,H[2]+110*B.h)],[(226*B.w+B.f*.6,164+B.f*.6,90),(168*B.w+B.f*.6,124+B.f*.6,60)],30)]
    if cuff: L.append(limb([(A[0],A[1],end-4),(A[0],A[1],end+22)],[116*e,116*e],6,True))
    part(n+'_pants','바지',col,L,14,5)
def boots(n,B,col,sole='#3a2d26',top=150,e=1):
    x,y,_=B.A;L=[limb([(x,y,70),(x,y,top)],[92*e,104*e],14,True),limb([(x,y+14,52),(x+4,-52,50),(x+8,-92,46)],[(112*e,110,92),(124*e,116,92),(122*e,96,78)],24,True),limb([(x,y,top-6),(x,y,top+12)],[114*e,114*e],6,True),cut(ball((0,0,-60),(1200,1200,150)),2)]
    part(n+'_boots','신발',col,L,12,4.5);part(n+'_sole','밑창',sole,[limb([(x,y+16,14),(x+4,-52,14),(x+8,-94,14)],[(118*e,116,26),(130*e,122,26),(126*e,100,26)],10,True),cut(ball((0,0,-100),(1200,1200,200)),1)],6,4)
def patch(w,hh,x,z,by,both=True): return [rise(slab(poly([(-w,-hh),(w,-hh),(w,hh),(-w,hh)],14),400,'xz',2,at=P((q*x,-260,z))),by,5) for q in((1,-1) if both else (1,))]
FR=json.load(open(OUT+'/../front.json')) if os.path.exists(OUT+'/../front.json') else {}
ASK=[]
def seat(n,x,z,d,t): ASK.append([n,x,z]);return ball((x,FR.get(f'{n},{x:.0f},{z:.0f}',-110)-1,z),(d,t,d),1)
def btn(n,zs,x=0,d=26,c='#f1e4c4'): part(n+'_metal','단추',c,[seat(n,x,z,d,16) for z in zs],1,2.5)
def neckring(B,r,z,t,b=10): n=B.neck+z;return f"limb([{', '.join(P((r*.8*math.sin(i*math.tau/12),4-r*.74*math.cos(i*math.tau/12),n-14*math.cos(i*math.tau/12))) for i in range(13))}], d: [{D([q*.82 for q in t])}], blend: {f(b)})"
def new(n,B): RIGS[n]=B
SK=['#f0c3a0','#e6b48e','#d79d74','#c98a62']
@person
def hero(n='hero'):
    B=Body();new(n,B);face(n,B,SK[0],brow='#3a241c');hair(n,B,'#4a2c22','pony');hands(n,B,SK[0])
    part(n+'_coat','탐험 재킷','#cf5a3c',coat(B,535,flare=26)+arms(B,1.02)+cuffs(B,1.0)+patch(40,30,72,612,6)+[rise(limb([(0,0,715),(0,0,719)],[(700,600,14)]*2),-7,14)],12,4.5)
    btn(n,[640,780,860]);pants(n,B,'#3d4a63',150);boots(n,B,'#7a4f35',top=170)
    part(n+'_scarf','목도리','#f0bd4c',[neckring(B,92,-6,(74,74,82)),neckring(B,100,-46,(60,60,62))],12,4)
    part(n+'_pack','배낭','#6f7d4e',[limb([(0,168,700),(0,176,800),(0,166,900)],[(236,140,120),(250,156,130),(220,136,110)],26),limb([(0,252,690),(0,254,760)],[(160,60,80),(160,60,80)],12),rise(limb([(-200,250,850),(200,250,850)],16),-7,10)],16,5)
    part(n+'_roll','침낭','#e6d3a6',[limb([(-116,186,972),(116,186,972)],[92,92],8),rise(limb([(-64,186,972),(-61,186,972)],[(16,130,130)]*2),-9,8),rise(limb([(64,186,972),(61,186,972)],[(16,130,130)]*2),-9,8)],6,4.5)
    part(n+'_strap','배낭 끈','#4a372a',[limb([(74,130,930),(80,60,1000),(84,-50,975),(92,-112,880),(104,-108,760),(122,-10,690),(110,110,690)],[(34,26,26)]*7,6,True)],5,4.5)
@person
def haenyeo(n='haenyeo'):
    B=Body(.86,1.02,.98,46);new(n,B);h=.86;face(n,B,SK[1],'arc','#b7afa6',nose=30);hair(n,B,'#cdc6bb','bun');hands(n,B,SK[1])
    part(n+'_shirt','저고리','#e2899a',coat(B,560,ease=.96)+arms(B,1.04)+cuffs(B,1.0)+[neckring(B,84,-20,(54,54,44))],12,4.5)
    part(n+'_vest','누빔 조끼','#4f7f8c',coat(B,500,flare=16,ease=1.13)+[cut(limb([(B.S[0]+34,0,B.S[2]-110),(B.S[0]+34,0,B.S[2]+90)],[(96,260,60)]*2,.1,True),14),cut(ball((0,-20,B.neck+2),(180,230,110)),10)]+[rise(limb([(-400,0,z*h),(400,0,z*h)],[(12,700,12)]*2),-7,16) for z in(560,650,740,830)],12,4.5)
    btn(n,[605*h,695*h,785*h]);pants(n,B,'#7a6690',94,1.06);boots(n,B,'#f2ece0','#cbbfae',112,.98)
@person
def fisher(n='fisher'):
    B=Body(1.06,1.16,1.0,60);new(n,B);h=1.06;p,d=B.p,B.d;face(n,B,SK[2],brow='#8d8175',mouth=None,nose=44,bt=16);hair(n,B,'#a79c8f','rim');hands(n,B,SK[2])
    part(n+'_beard','수염','#b5aa9c',[limb([p(178,4,-26),p(158,-62,-84),p(96,-126,-130),p(0,-150,-146)],[d(34),d(84),d(104),d(112)],24,True),limb([p(0,-176,-52),p(40,-172,-60),p(80,-146,-76)],[d(34),d(44),d(16)],10,True),limb([p(0,-130,-150),p(0,-120,-206)],[d([150,96,90]),d([64,56,40])],24)],12,4.5)
    part(n+'_hat','털모자','#2f5d78',[ball(p(0,12,72),d([376,390,320])),cut(ball(p(0,0,-112),d([700,700,300])),4),ball(p(0,14,234),d(84),8),B.ring(p(0,0,62)[2],178*B.hs,182*B.hs,(38,38,56),10,8)]+[rise(limb([p(math.sin(a)*200,12-math.cos(a)*208,30),p(math.sin(a)*166,12-math.cos(a)*172,150),p(0,12,226)],14),-5,12) for a in [i*math.tau/14 for i in range(14)]],10,4.5)
    part(n+'_shirt','스웨터','#f0e6cf',coat(B,640,ease=.97)+arms(B,1.12)+cuffs(B,1.08)+[neckring(B,96,-8,(64,64,70))],12,5)
    part(n+'_bib','멜빵 방수복','#f0b233',coat(B,520,ease=1.05)[:1]+[cut(limb([(0,0,1010*h),(0,0,1300*h)],[(900,900,260)]*2,.1),12),cut(limb([(B.S[0]+70,0,790*h),(B.S[0]+74,0,1000*h)],[(190,700,130)]*2,.1,True),24)]+patch(54,40,0,760*h,8,False)+[limb([(76,-126,850*h),(82,-104,940*h),(84,0,1000*h),(72,104,930*h),(50,120,830*h)],[(40,26,36)]*5,6,True)],14,5)
    btn(n,[846*h],76,32,'#d8dcdf');btn(n,[846*h],-76,32,'#d8dcdf');part(n+'_metal','고리','#dfe3e5',[seat(n,x,846*h,32,18) for x in(76,-76)],1,2.5)
    pants(n,B,'#f0b233',172,1.12);boots(n,B,'#38474d','#1f282c',190,1.06)
@person
def farmer(n='farmer'):
    B=Body(1.02,1.04,1,16);new(n,B);h=1.02;p,d=B.p,B.d;face(n,B,SK[3],brow='#2e1f19',nose=34,bt=13);hair(n,B,'#3a271f','short',78);hands(n,B,SK[3]);z=p(0,0,84)[2]
    part(n+'_hat','밀짚모자','#ecca78',[ball(p(0,10,96),d([376,390,290])),cut(ball(p(0,0,-70),d([800,800,300])),4),limb([(0,10,z-4),(0,10,z)],[d([640,650,26]),d([540,550,34])],18)]+[rise(B.ring(z,r*B.hs,r*B.hs,9,3,8,20),-4,8) for r in(250,285,315)],14,4.5)
    part(n+'_hatband','모자 띠','#b34c37',[B.ring(z+22,189*B.hs,196*B.hs,(16,16,34),5,8,24)],4,4)
    part(n+'_shirt','남방','#5d9a83',coat(B,545,flare=4)+arms(B,1.06,.45)+cuffs(B,1.08,.42)+[neckring(B,86,-22,(56,56,40))],12,4.5)
    E,W=B.E,B.W;part(n+'_hands2','팔',SK[3],[limb([[E[i]+(W[i]-E[i])*t for i in range(3)] for t in(.3,1)],[70,62],10,True)],8,4.5)
    btn(n,[620*h,720*h,820*h]);part(n+'_towel','수건','#f7f1e3',[neckring(B,96,-6,(56,56,60))],10,4.5);pants(n,B,'#6d6552',182,1.06);boots(n,B,'#4d7a50','#2d4530',200)
@person
def child(n='child'):
    B=Body(.74,.86,.94,10);new(n,B);h=.74;face(n,B,SK[0],brow='#3a251c',nose=20,bt=8);hair(n,B,'#40291f','short');hands(n,B,SK[0])
    part(n+'_shirt','후드 티','#4f97c4',coat(B,530,flare=14,ease=.98)+arms(B,.9)+cuffs(B,.88)+[neckring(B,88,-14,(66,70,60)),ball((0,110,B.neck-36),(190,110,130),24)]+patch(62,34,0,590*h,8,False),12,4)
    part(n+'_cord','후드 끈','#fbf3e0',[limb([seatp(n,24,(870-v)*h) for v in(0,40,80)],[11,11,15],3,True)],2,2.5)
    H,K,A=B.H,B.K,B.A;part(n+'_pants','반바지','#dcae6a',[limb([(H[0],0,H[2]+20),(K[0],0,K[2]+16)],[118,116],20,True),limb([(0,0,H[2]+10),(0,0,H[2]+70)],[(196,150,70),(140,110,50)],24)],14,4.5)
    part(n+'_legs','다리',SK[0],[limb([(K[0],0,K[2]+50),(A[0],A[1],A[2]+20)],[74,68],10,True)],8,4.5);part(n+'_socks','양말','#fbf6ea',[limb([(A[0],A[1],A[2]+10),(A[0],A[1],A[2]+62)],[82,86],6,True)],4,4);boots(n,B,'#e0573f','#fbf6ea',92,.92)
@person
def engineer(n='engineer'):
    B=Body(1.04,1.04,1,8);new(n,B);h=1.04;p,d=B.p,B.d;face(n,B,SK[1],brow='#2b1d19',mouth='side',nose=28,bt=12);hair(n,B,'#2f211d','short',64);hands(n,B,SK[1]);z=p(0,0,70)[2]
    part(n+'_hat','안전모','#f7f5ee',[ball(p(0,10,76),d([380,394,330])),cut(ball(p(0,0,-92),d([700,700,320])),4),limb([(0,-14,z-2),(0,-14,z+4)],[d([392,440,28]),d([380,420,30])],14)],12,4.5)
    part(n+'_shirt','작업복','#3f77a8',coat(B,545,flare=4)+arms(B,1.06)+cuffs(B,1.04)+[neckring(B,88,-18,(56,56,46))],12,4.5)
    part(n+'_band','반사 띠','#f0ee9c',[B.ring(690*h,113*B.w,88,(18,18,40),4,0,24)],3,4)
    btn(n,[620*h,775*h,860*h]);pants(n,B,'#2f4e6e',146,1.02);boots(n,B,'#8a6440',top=165)
@person
def scholar(n='scholar'):
    B=Body(.99,.98,1,8);new(n,B);h=.99;p,d=B.p,B.d;face(n,B,SK[0],brow='#6b3a28',mouth='small',nose=22,bt=8);hair(n,B,'#8a4a32','bob');hands(n,B,SK[0])
    def lens(s): return f"limb([{', '.join(P(B.on(s*70+44*math.sin(a),-6+44*math.cos(a),9)) for a in [i*math.tau/16 for i in range(17)])}], d: {f(8)}, blend: {f(1)})"
    part(n+'_glasses','안경','#3a3340',[lens(1),lens(-1),limb([B.on(-27,0,9),B.on(0,5,10),B.on(27,0,9)],8,2)],2,2)
    part(n+'_coat','누빔 외투','#7fb3a2',coat(B,470,flare=30,ease=1.05)+arms(B,1.18)+cuffs(B,1.06)+[neckring(B,98,-8,(76,76,76))]+[rise(limb([(-500,0,z*h),(500,0,z*h)],[(12,800,14)]*2),-9,20) for z in(530,625,720,815)],14,4.5)
    btn(n,[578*h,672*h,768*h],0,28,'#3f5f56');pants(n,B,'#4a4652',146);boots(n,B,'#a8623f',top=165)
def seatp(n,x,z): ASK.append([n,x,z]);return (x,FR.get(f'{n},{x:.0f},{z:.0f}',-110)-2,z)
def main():
    os.makedirs(OUT,exist_ok=True);uses=[]
    for i,(n,fn) in enumerate(PEOPLE.items()):
        if ONLY and n not in ONLY: continue
        a=set(FILES);fn()
        for m in [x for x in FILES if x not in a]: uses.append((m,n,i))
    for m,t in FILES.items(): open(f'{OUT}/{m}.part.txt','w').write(t)
    X={n:(i-(len(PEOPLE)-1)/2)*800 for i,n in enumerate(PEOPLE)}
    s='partdown 3\nassembly "에너지 크로니클 섬 사람들" {\n'
    for m,n,i in uses: s+=f'  use {m} = part("{m}.part")\n'
    for n in dict.fromkeys(u[1] for u in uses): s+=f'  frame {n}_at = place(origin: {P((0 if ONLY else X[n],0,0))}, z: [0, 0, 1], x: [1, 0, 0])\n'
    for m,n,i in uses: s+=f'  joint {m}_j = fixed({n}_at, {m}.o, same_way: true)\n'
    open(f'{OUT}/main.asm.txt','w').write(s+'}\n')
    json.dump({n:{'S':b.S,'E':b.E,'W':b.W,'H':b.H,'K':b.K,'A':b.A,'neck':b.neck,'hs':b.hs,'c':b.c,'h':b.h,'top':b.c+RZ*b.hs} for n,b in RIGS.items()},open(OUT+'/../rig.json','w'));json.dump(ASK,open(OUT+'/../ask.json','w'));print(len(FILES),'parts')
main()
