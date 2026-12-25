"""섬 사람들: 3D Builds 설계 파일을 만든다. python3 gen.py <project 폴더> [사람 이름...]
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
# ── 뼈대(어른 기준). 키와 어깨는 사람마다 다르다 ──
class Body:
    def __init__(s,h=1,w=1,belly=0,head=1):
        s.h,s.w,s.b,s.hs=h,w,belly,head;s.sh=172*w;s.neck=1430*h
        s.S=(s.sh,8,1378*h);s.E=(s.sh+112,18,1150*h);s.W=(s.sh+196,-8,948*h);s.H=(98*w,6,888*h);s.K=(108*w,-4,484*h);s.A=(112*w,14,96*h);s.hc=(0,0,s.neck+158*head)
    def hp(s,x,y,z): return (x*s.hs,y*s.hs,s.hc[2]+(z-1588)*s.hs)  # 머리 좌표: 어른 머리 가운데가 z 1588
    def hd(s,d): return [v*s.hs for v in d] if isinstance(d,(list,tuple)) else d*s.hs
def head(B,jaw=1,nose=1,cheek=1,old=0,open_=1,chin=1):
    p,d=B.hp,B.hd;k=B.hs
    o=open_
    eye=lambda: group([ball(p(33,-69,1582),d(38)),cut(limb([p(14.5,-112,1578.5),p(24,-112,1582.5+2*o),p(37,-112,1583.5+2.6*o),p(51.5,-112,1581.5)],[d([3,90,4]),d([3,90,15*o]),d([3,90,15.5*o]),d([3,90,4])],.1),1.2)],6*k,True)
    L=[ball(p(0,10,1605),d([152,186,176])),ball(p(0,-14,1545),d([116*jaw,138,124]),44*k),limb([p(48*jaw,-8,1528),p(24*jaw,-56,1496)],[d(34),d(34)],26*k,True),ball(p(0,-66,1491),d([44*chin,36,34]),22*k),
       ball(p(38,-58,1548),d([50*cheek,42,44*cheek]),26*k,True),limb([p(50,-62,1602),p(28,-82,1607),p(8,-84,1602)],[d(12),d(17),d(12)],16*k,True),
       rise(ball(p(33,-88,1584),d([40,44,26])),-7*k,12*k),rise(ball(p(-33,-88,1584),d([40,44,26])),-7*k,12*k),eye(),
       limb([p(0,-82,1597),p(0,-93,1578),p(0,-107,1560)],[d(13),d(15*nose),d(19*nose)],13*k),ball(p(0,-106,1556),d([23*nose,21*nose,18*nose]),7*k),ball(p(10.5*nose,-96,1553),d([13*nose,17,13]),6*k,True),cut(ball(p(6,-105,1546),d([6,9,6])),2*k),cut(ball(p(-6,-105,1546),d([6,9,6])),2*k),
       ball(p(0,-80,1523),d([54,34,34]),18*k),limb([p(-29,-80,1530),p(-10,-96.5,1526.5),p(0,-98,1525),p(10,-96.5,1526.5),p(29,-80,1530)],[d(4),d([9,9,8]),d(8),d([9,9,8]),d(4)],4*k),limb([p(-19,-86,1519),p(0,-97,1516),p(19,-86,1519)],[d(5),d([13,11,10]),d(5)],4*k),cut(limb([p(-31,-88,1530.5),p(-11,-101,1522.4),p(0,-103,1520.6),p(11,-101,1522.4),p(31,-88,1530.5)],[d(1.4),d(2.4),d(2.4),d(2.4),d(1.4)]),1*k),
       group([ball((0,0,0),d([17,38,60])),cut(ball((9*k,-3*k,3*k),d([14,22,38])),5*k),limb([(4*k,-13*k,8*k),(7*k,2*k,14*k),(5*k,8*k,-6*k)],[d(4),d(5),d(4)],3*k)],6*k,True,at=P(p(76,12,1570)),turn='[0, -8 deg, -18 deg]'),
       limb([p(0,14,1520),(0,20,B.neck-10),(0,18,B.neck-70)],[d([104,108,104]),(106*B.w,110,104),(150*B.w,120,90)],24*k)]
    if old:
        for z,x in((1535,1),(1542,1.12)): L.append(rise(limb([p(28*x,-84,z+16),p(38*x,-74,z-6),p(37*x,-66,z-24)],d(9),pair=True),-1.7*old,6))
        L.append(rise(limb([p(-34,-84,1628),p(0,-96,1631),p(34,-84,1628)],d(8)),-1.3*old,5));L.append(rise(limb([p(-30,-84,1638),p(0,-93,1641),p(30,-84,1638)],d(8)),-1.1*old,5))
    # 손: 손바닥, 손가락 넷, 엄지
    wx,wy,wz=B.W;u=(.40,-.10,-.91);h=B.h
    def H(a,b,c): return (wx+u[0]*a*h+b*.18*h+c*.86*h,wy+u[1]*a*h-b*h,wz+u[2]*a*h+c*.38*h)
    hand=[limb([H(-30,0,0),H(6,0,0)],[(48*h,52*h,44*h),(40*h,54*h,40*h)],14,True),limb([H(20,0,0),H(62,2,0)],[(32*h,58*h,40*h),(28*h,72*h,34*h)],14,True)]
    for i,(b,l) in enumerate(((26,62),(9,72),(-9,68),(-25,54))): hand.append(limb([H(76,b,0),H(76+l*.5,b*1.06,-4),H(76+l,b*1.0,-15)],[19*h,17*h,13*h],7,True))
    hand.append(limb([H(18,26,-4),H(44,48,-10),H(74,56,-16)],[24*h,20*h,15*h],9,True))
    return L,hand
def eyes(B):
    p,d=B.hp,B.hd;return [ball(p(33,-69,1582),d(34.5),0,True)],[ball(p(32,-76.4,1583),d([26,22,26]),0,True)],[ball(p(31.8,-83.6,1583.2),d([12.5,8.6,12.5]),0,True)]
def brows(B,t=1,tilt=0): 
    p,d=B.hp,B.hd;return [limb([p(14,-91.5,1608+tilt),p(32,-89.5,1615),p(53,-72,1607-tilt)],[d([6*t,6,8*t]),d([6*t,6,7.5*t]),d([3,4,3])],2,True)]
def hair(B,kind):
    p,d=B.hp,B.hd;k=B.hs;L=[ball(p(0,16,1612),d([168,196,184]))];cr=p(0,30,1700)
    def lock(a,z0,z1,w=26,front=0):  # 정수리에서 흘러내린 머리 다발
        x,y=math.sin(a),-math.cos(a);return limb([p(x*22+4,34+y*22,1701),p(x*64,18+y*74,1674),p(x*88,16+y*101,z0),p(x*(86+front),16+y*(103+front),z1)],[d([w*.7,w*.7,12]),d(w),d(w*.92),d(w*.32)],7*k)
    face=cut(ball(p(0,-104,1560),d([132,150,128])),4*k);under=cut(ball(p(0,-40,1440),d([240,250,190])),8*k)
    if kind in('bob','pony'):
        L+=[cut(limb([p(0,-104,1508),p(0,-108,1580)],[d([128,140,90]),d([112,120,96])]),6*k)]
        lo=1520 if kind=='bob' else 1572
        for i in range(19):
            a=math.pi*(.27+1.46*i/18);L.append(lock(a,1610,lo+8*math.sin(i*2.3),30))
        for i,(a,z) in enumerate(((-.62,1606),(-.40,1617),(-.16,1624),(.08,1627),(.30,1622),(.50,1613),(.68,1602))): L.append(limb([p(-14,2,1701),p(math.sin(a)*66-6,-64,1676),p(math.sin(a)*98,-math.cos(a)*96+6,z)],[d(18),d(27),d(9)],6*k))
        L.append(limb([p(72,-46,1640),p(80,-40,1590),p(77,-42,1540)],[d(18),d(16),d(6)],6*k,True))
        if kind=='pony':
            L.append(under);L.append(ball(p(0,112,1628),d([48,42,48]),10*k))
            for i in range(5): L.append(limb([p((i-2)*7,122,1632),p((i-2)*14,164,1600),p((i-2)*15,166,1530),p((i-2)*8,146,1470+abs(i-2)*9)],[d(26),d(32),d(30),d(8)],8*k))
        else: L.insert(1,limb([p(0,46,1600),p(0,52,1530)],[d([172,150,120]),d([170,130,60])],20*k))
    elif kind=='bun':
        L+=[face,under]
        for i in range(24):
            a=-math.pi*.62+math.pi*1.24*i/23;x,y=math.sin(a),-math.cos(a);L.append(limb([p(x*80,14+y*92,1612+16*math.cos(a)),p(x*70,44+y*62,1668),p(x*20,92+y*8,1690)],[d(13),d(19),d(14)],5*k))
        L.append(ball(p(0,98,1694),d([78,74,70]),8*k))
        for i in range(4): L.append(f'limb([{P(p(-36,98,1690+i*9-12))}, {P(p(0,62+i*4,1700+i*8-10))}, {P(p(36,98,1690+i*9-12))}, {P(p(0,134-i*4,1690+i*8-10))}, {P(p(-36,98,1690+i*9-12))}], d: {f(16*k)}, blend: {f(4*k)})')
    elif kind=='short':
        L+=[face,under]
        for i in range(26):
            a=2*math.pi*i/26;fr=math.cos(a);x,y=math.sin(a),-math.cos(a);z=1640 if fr>.45 else 1592 if fr>-.2 else 1540;L.append(limb([p(x*14+10,40+y*14,1704),p(x*66+5,18+y*78,1684),p(x*86,16+y*100,z+(i%3)*5)],[d(17),d(25),d(9)],5*k))
    elif kind=='fringe':
        L=[limb([p(82,8,1600),p(78,44,1572),p(58,80,1552),p(0,96,1546)],[d([12,40,44]),d([22,50,50]),d([50,30,54]),d([60,24,54])],16*k,True)]
    return L
def beard(B):
    p,d=B.hp,B.hd;k=B.hs;L=[limb([p(68,-14,1560),p(58,-40,1520),p(34,-76,1492),p(0,-92,1480)],[d(16),d(30),d(36),d(40)],16*k,True),limb([p(0,-103,1537),p(18,-98,1533),p(31,-84,1518)],[d(11),d(14),d(8)],6*k,True)]
    for i in range(9): x=(i-4)*13;L.append(limb([p(x,-94+abs(x)*.45,1500),p(x*.85,-98+abs(x)*.4,1470),p(x*.6,-88+abs(x)*.3,1450)],[d(12),d(17),d(6)],5*k))
    return L
# ── 옷 ──
def torso(B,hem,ease=1,flare=0):
    h,w,b=B.h,B.w,B.b;z=lambda v:v*h
    return limb([(0,6,z(hem)),(0,6-b*.2,z((hem+1040)/2)),(0,4-b*.3,z(1060)),(0,6-b*.12,z(1200)),(0,10,z(1320))],[(((330+flare)*w+b*.4)*ease,(232+flare*.7+b*.7)*ease,30),((322*w+flare*.4+b*.5)*ease,(226+b)*ease,60),((292*w+b*.5)*ease,(206+b)*ease,80),((338*w+b*.2)*ease,(222+b*.4)*ease,80),((356*w)*ease,206*ease,90)],20)
def shoulders(B,e=1):
    s=B.S;return limb([(-s[0]+10,8,s[2]-16),(0,16,s[2]+20*B.h),(s[0]-10,8,s[2]-16)],[(104*e,112*e,100*e),(170*e,120*e,92*e),(104*e,112*e,100*e)],26)
def sleeves(B,e=1,end=1.0,cuff=True):
    S,E,W=B.S,B.E,B.W;q=[E[i]+(W[i]-E[i])*end for i in range(3)];L=[limb([S,[(S[i]+E[i])/2+(4,2,0)[i] for i in range(3)],E],[106*e,94*e,82*e],16,True),limb([E,[(E[i]+q[i])/2 for i in range(3)],q],[82*e,76*e,62*e],14,True)]
    if cuff: a=[E[i]+(W[i]-E[i])*(end-.02) for i in range(3)];b=[E[i]+(W[i]-E[i])*(end+.06) for i in range(3)];L.append(limb([a,b],[72*e,70*e],4,True))
    return L
def folds(B,amt=3,elbow=True,waist=True):
    S,E,W=B.S,B.E,B.W;L=[]
    if elbow:
        for t,y in((-.16,-1),(0,1),(.15,-1)): c=[E[0]+(W[0]-S[0])*t*.6,E[1],E[2]+(W[2]-S[2])*t*.6];
        for t in(-34,-6,24): L.append(rise(limb([(E[0]-46,E[1]-30,E[2]+t+14),(E[0]-14,E[1]-52,E[2]+t),(E[0]+30,E[1]-34,E[2]+t-14)],12),amt*1.3,14));L.append(rise(limb([(-E[0]+46,E[1]-30,E[2]+t+14),(-E[0]+14,E[1]-52,E[2]+t),(-E[0]-30,E[1]-34,E[2]+t-14)],12),amt*1.3,14))
    L.append(rise(limb([(0,0,B.h*860),(0,0,B.h*1340)],[(700,500,60),(700,500,60)]),amt,40,95));return L
def legs(B,e=1,end=None,waist=True):
    H,K,A=B.H,B.K,B.A;end=end or A[2]+20;L=[limb([H,((H[0]+K[0])/2+4,0,(H[2]+K[2])/2),K],[(158*B.w*e,172*e,140),(146*B.w*e,152*e,120),118*e],20,True),limb([K,((K[0]+A[0])/2,14,(K[2]+A[2])/2+30),(A[0],14,end)],[116*e,112*e,94*e],20,True)]
    if waist: L.append(limb([(0,6,H[2]-6),(0,4,H[2]+110*B.h)],[(318*B.w,220+B.b*.6,90),(298*B.w+B.b*.4,206+B.b*.9,60)],30))
    for s in(1,-1):
        for t in(-40,-8,26): L.append(rise(limb([(s*(K[0]-44),K[1]-40,K[2]+t+8),(s*K[0],K[1]-64,K[2]+t-6),(s*(K[0]+44),K[1]-36,K[2]+t+8)],12),4,14))
        L.append(rise(limb([(s*(A[0]-40),-30,end+36),(s*A[0],-46,end+26),(s*(A[0]+40),-26,end+38)],12),5,14))
    L.append(rise(limb([(0,0,A[2]),(0,0,H[2])],[(600,500,50)]*2),3,40,80));return L
def boots(B,top=230,e=1):
    A=B.A;x=A[0];return [limb([(x,14,A[2]-14),(x+1,14,top)],[88*e,100*e],10,True),limb([(x,34,42),(x+2,-40,40),(x+6,-104,34)],[(78*e,84,70),(88*e,90,68),(86*e,72,52)],26,True),limb([(x+1,14,top-10),(x+1,14,top+8)],[(112*e,112*e,20)]*2,3,True),cut(ball((0,0,-60),(900,900,120)),1)]
def soles(B,e=1): x=B.A[0];return [limb([(x,44,11),(x+1,0,11),(x+3,-60,11),(x+6,-110,11)],[(84*e,84,20),(80*e,84,20),(98*e,90,20),(92*e,70,20)],6,True),cut(ball((0,0,-100),(900,900,200)),1)]
def collar(B,r=1,z=0,t=26): n=B.neck;return f'limb([{P((0,-60*r,n-48+z))}, {P((70*r,-16,n-26+z))}, {P((62*r,52,n-4+z))}, {P((0,80*r,n+2+z))}, {P((-62*r,52,n-4+z))}, {P((-70*r,-16,n-26+z))}, {P((0,-60*r,n-48+z))}], d: [{D((t,t,t*1.9))}], blend: {f(6)})'
def buttons(ps,d=13): return [ball(p,(d,7,d),1) for p in ps]
def yfront(B,z,ease=1): # 옷 앞면의 y 어림
    return -(103+B.b*.5)*ease
def surf(s): return s[:-1]+', toward: [0, 1, 0])'
PEOPLE={};RIGS={}
def person(fn): PEOPLE[fn.__name__]=fn;return fn
SK=['#d9a37e','#c98d66','#e0ad8a','#b97b57']
def base(n,B,skin,hd,hr,hk,eye='#4a2f1d',brow=1,tilt=5,lip='#a9574c',**k):
    RIGS[n]=B;B.lip=lip
    h,hand=head(B,**k);part(n+'_face','얼굴',skin,h,10,2.2*B.hs);part(n+'_hands','손',skin,hand,8,3)
    a,b,c=eyes(B);part(n+'_white','눈',"#f4f0ea",a,1,1.6);part(n+'_iris','눈동자',eye,b,1,1);part(n+'_pupil','동공','#120d0b',c,1,.7);part(n+'_brow','눈썹',hr,brows(B,brow,tilt),2,1.3)
    if hk: part(n+'_hair','머리카락',hr,hair(B,hk),7,3)
@person
def hero(n='hero'):
    B=Body(.955,.9,0,1.13);base(n,B,SK[2],1,'#2c1d18','pony',brow=.85)
    h=B.h;J=[torso(B,800,1.09,26),shoulders(B,1.06)]+sleeves(B,1.05,.93)+[f'cut({ball((0,-150,B.neck-44),(92,190,120))[:-1]}), blend: {f(6)})',collar(B,1.02,-4,28)]+folds(B,3.2)
    J+=pockets(B,915*h,94,1.05)+patch(9,250,0,1045*h,5,False)+[rise(limb([(0,0,1040*h),(0,0,1046*h)],[(600,500,16)]*2),-6,18)]
    part(n+'_coat','탐험 재킷','#b5492f',J,10,4.5)
    part(n+'_metal','단추','#c9a76a',[surf(ball((0,-300,z*h),(17,12,17),1)) if 0 else ball((0,-128,z*h),(17,22,17),1) for z in(840,)]+[],1,3) if 0 else None
    part(n+'_pants','바지','#343c4c',legs(B,.9,190),14,5);part(n+'_boots','등산화','#5a3c28',boots(B,215,.95),10,4);part(n+'_sole','밑창','#2a2320',soles(B,.95),4,4)
    z=B.neck;ring=lambda dz,r,d:f'limb([{P((0,-78*r,z-42+dz))}, {P((76*r,-20,z-22+dz))}, {P((66*r,62,z-4+dz))}, {P((0,92*r,z+2+dz))}, {P((-66*r,62,z-4+dz))}, {P((-76*r,-20,z-22+dz))}, {P((0,-78*r,z-42+dz))}], d: {f(d)}, blend: {f(8)})'
    part(n+'_scarf','목도리','#e0b04a',[ring(8,1.0,46),ring(-24,1.14,44),rise(limb([(0,0,z-120),(0,0,z+60)],[(400,400,40)]*2),3,14,34)],8,3.5)
    q=1180*h;part(n+'_pack','배낭','#5d6140',[limb([(0,186,q-130),(0,196,q),(0,182,q+120)],[(270,150,90),(290,176,110),(250,140,80)],20),limb([(0,268,q-110),(0,274,q-20)],[(200,70,60),(196,72,60)],10),limb([(-90,180,q+150),(0,186,q+176),(90,180,q+150)],[(80,140,60)]*3,14),limb([(150,196,q-110),(150,196,q-10)],[(60,110,60)]*2,10,True),rise(limb([(-160,268,q+20),(160,268,q+20)],14),-5,8),rise(limb([(0,180,q-200),(0,180,q+200)],[(600,400,60)]*2),4,30,70)],14,5)
    S=B.S[2];part(n+'_strap','배낭 끈','#33281f',[limb([(92,150,S-10),(96,70,S+66),(98,-60,S+30),(104,-122,S-90),(116,-110,S-220),(140,-20,S-300),(130,90,S-320)],[(40,18,22),(44,22,18),(44,20,30),(42,16,40),(40,16,36),(18,40,30),(24,24,24)],4,True),limb([(-100,-129,S-120),(0,-134,S-122),(100,-129,S-120)],[(16,14,20)]*3,3)],4,4)
    part(n+'_roll','침낭','#a08a62',[limb([(-150,196,q+224),(150,196,q+224)],[86,86],4),rise(limb([(-90,196,q+224),(-88,196,q+224)],[(14,120,120)]*2),-9,8),rise(limb([(90,196,q+224),(88,196,q+224)],[(14,120,120)]*2),-9,8)],4,4)

def ringz(z,rx,ry,d,b=6,cy=8): return f"limb([{', '.join(P((rx*math.sin(i*math.pi/5),cy-ry*math.cos(i*math.pi/5),z)) for i in range(11))}], d: {D(d) if not isinstance(d,(list,tuple)) else '['+D(d)+']'}, blend: {f(b)})"
def patch(w,hh,x,z,by,both=True): return [rise(slab(poly([(-w,-hh),(w,-hh),(w,hh),(-w,hh)],9),400,'xz',2,at=P((q*x,-260,z))),by,2.5) for q in((1,-1) if both else (1,))]
def pockets(B,z,x=92,w=1): return patch(54*w,44,x,z,6)+patch(58*w,13,x,z+38,5)
FR=json.load(open(OUT+'/../front.json')) if os.path.exists(OUT+'/../front.json') else {}
ASK=[]
def seat(n,x,z,d,t): ASK.append([n,x,z]);return ball((x,FR.get(f'{n},{x:.0f},{z:.0f}',-140)-1,z),(d,t,d),1)
def btn(n,zs,x=0,d=17,c='#e8dcc0'): part(n+'_metal','단추',c,[seat(n,x,z,d,11) for z in zs],1,3)
def vneck(B,w=96,lo=0): return f'cut({ball((0,-140,B.neck-52-lo),(w,190,130+lo))[:-1]}), blend: {f(6)})'
def shoes(n,B,c='#4b3526',top=150,sole='#241f1c'): part(n+'_boots','신발',c,boots(B,top,.95),10,4);part(n+'_sole','밑창',sole,soles(B,.95),4,4)
def hat_dome(B,z=1650,e=1): p,d=B.hp,B.hd;return [ball(p(0,18,z),d([196*e,218*e,150])),cut(ball(p(0,10,z-85),d([400,400,170])),4)]
@person
def haenyeo(n='haenyeo'):  # 바닷가 할머니
    B=Body(.86,.98,40,1.12);base(n,B,SK[1],1,'#b9b4ad','bun',old=1.4,jaw=1.08,cheek=1.12,lip='#9c5146');h=B.h
    part(n+'_shirt','꽃빛 저고리','#c8667a',[torso(B,940*h,.96,0),shoulders(B)]+sleeves(B,1.06,.9)+[vneck(B),collar(B,1,-4,26)]+folds(B,3),10,4.5)
    part(n+'_vest','누빔 조끼','#4d6b78',[torso(B,870*h,1.12,16),shoulders(B,1.10),cut(limb([(B.S[0]+18,8,B.S[2]-90),(B.S[0]+22,8,B.S[2]+80)],[(70,200,60)]*2,.1,True),12),vneck(B,88,-14)]+[rise(limb([(-400,0,z*h),(400,0,z*h)],[(12,600,12)]*2),-6,12) for z in(930,1000,1070,1140,1210,1280)]+pockets(B,960*h,98,.9),10,4.5)
    btn(n,[960*h,1040*h,1120*h,1200*h],0,19);part(n+'_pants','몸뻬 바지','#6a5a78',legs(B,1.12,130*h),14,5);shoes(n,B,'#e9e4da',120*h,'#c9c2b4')
@person
def fisher(n='fisher'):  # 어부
    B=Body(1.02,1.12,60,1.12);base(n,B,SK[3],1,'#5b5148','fringe',old=.8,jaw=1.16,nose=1.18,brow=1.4,lip='#96554a');h=B.h;p,d=B.hp,B.hd
    part(n+'_beard','수염','#6d6258',beard(B),6,3);part(n+'_hat','털모자','#27465c',hat_dome(B,1652,1)+[ringz(p(0,0,1642)[2],96*B.hs,106*B.hs,(26,26,46),8,p(0,16,0)[1])]+[rise(limb([p(math.sin(a)*130,16-math.cos(a)*140,1600),p(math.sin(a)*100,16-math.cos(a)*110,1700),p(0,16,1760)],8),-3,8) for a in [i*math.pi/9 for i in range(18)]],8,3.5)
    part(n+'_shirt','스웨터','#dfd3ba',[torso(B,960*h,1.0),shoulders(B)]+sleeves(B,1.1,.95)+[collar(B,1.05,2,44)]+folds(B,4),12,5)
    ov=[torso(B,850*h,1.08),cut(limb([(0,0,1300*h),(0,0,1700*h)],[(900,900,60)]*2,.1),6),cut(limb([(200*B.w,0,1190*h),(210*B.w,0,1500*h)],[(190,700,120)]*2,.1,True),20)]+[limb([(92,-132,1262*h),(98,-104,1390*h),(100,10,1440*h),(80,112,1390*h),(50,134,1250*h)],[(40,16,30)]*5,4,True),limb([(0,6,H) if 0 else (0,6,860*h),(0,4,930*h)],[(350*B.w+20,270,80)]*2,20)]
    part(n+'_bib','멜빵 방수복','#e2a52d',ov+patch(70,50,0,1175*h,7,False)+patch(74,12,0,1218*h,5,False),12,5)
    part(n+'_metal','고리','#c8ccd0',[seat(n,x,1254*h,26,14) for x in(92,-92)],1,3);part(n+'_pants','방수 바지','#e2a52d',legs(B,1.16,210),16,5);shoes(n,B,'#2c3436',270*h)
@person
def farmer(n='farmer'):  # 들판 농부
    B=Body(.99,1.0,20,1.12);base(n,B,SK[3],1,'#33261f','short',old=.6,cheek=1.08,brow=1.2,lip='#9e5a4b');h=B.h;p,d=B.hp,B.hd;c=p(0,16,1652)
    part(n+'_hat','밀짚모자','#dcb964',hat_dome(B,1658,1.02)+[limb([(0,c[1],c[2]-6),(0,c[1],c[2])],[(400,420,12),(330,350,16)],14),rise(ringz(c[2]+60,70,80,8,4,c[1]),-2,6)]+[rise(ringz(c[2]-2,r,r*1.05,6,2,c[1]),-2.4,5) for r in(125,145,165,185)],14,3.5)
    part(n+'_hatband','모자 띠','#8c3b2c',[ringz(c[2]+16,102*B.hs,113*B.hs,(14,14,30),4,p(0,18,0)[1])],3,3.5)
    part(n+'_shirt','체크 남방','#4f7f74',[torso(B,868*h,1.05,8),shoulders(B,1.04)]+sleeves(B,1.08,.42)+[vneck(B),collar(B,1.02,-4,30)]+folds(B,3.4)+pockets(B,1235*h,84,.7),10,4.5)
    btn(n,[900*h,990*h,1080*h,1170*h,1260*h],0,14,'#efe7d2')
    S,E,W=B.S,B.E,B.W;part(n+'_hands2','팔뚝',SK[3],[limb([[E[i]+(W[i]-E[i])*t for i in range(3)] for t in(.32,.6,1)],[66,66,50],14,True)],8,5)
    part(n+'_towel','수건','#f0ebdf',[collar(B,1.12,-14,40),limb([(-50,-128,B.neck-70),(-58,-140,B.neck-240)],[(60,16,30),(66,14,20)],10)],8,4)
    part(n+'_pants','작업 바지','#5b5648',legs(B,1.05,240),14,5);shoes(n,B,'#3f5a3c',300*h)
@person
def child(n='child'):  # 학생
    B=Body(.74,.74,6,1.0);B.S=(B.S[0],8,B.S[2]);base(n,B,SK[2],1,'#2a1d17','short',nose=.8,cheek=1.12,chin=.85,jaw=.98,brow=.8,open_=1.12,lip='#b9665a');h=B.h
    part(n+'_shirt','후드 티','#3f7fa8',[torso(B,868*h,1.16,20),shoulders(B,1.02)]+sleeves(B,.96,.92)+[vneck(B,80),collar(B,1.0,0,44),ball((0,100,B.neck-46),(170,90,150),24)]+patch(78,42,0,950*h,7,False)+folds(B,3),10,4)
    part(n+'_cord','후드 끈','#f3ead6',[limb([(26,-92,B.neck-54),(30,-120,B.neck-90),(31,-128,B.neck-150)],8,3,True)],2,3)
    part(n+'_pants','반바지','#c69a5b',legs(B,.86,470*h)[:1]+[limb([(0,6,B.H[2]-6),(0,4,B.H[2]+80)],[(240,170,70),(220,160,50)],30),limb([B.H,(B.K[0]+2,0,B.K[2]+30)],[(120,132,90),(118,128,30)],16,True)],14,4.5)
    H,K,A=B.H,B.K,B.A;part(n+'_legs','다리',SK[2],[limb([(H[0]+3,0,(H[2]+K[2])/2),K,(A[0],12,A[2]+30)],[88,72,56],12,True),limb([(K[0]+1,10,(K[2]+A[2])/2+40),(A[0],14,A[2]+70)],[80,60],16,True)],10,4.5)
    part(n+'_socks','양말','#f2efe6',[limb([(A[0],14,A[2]),(A[0],14,A[2]+80)],[66,70],6,True)],4,4);shoes(n,B,'#d1493a',92,'#f3f0ea')
@person
def engineer(n='engineer'):  # 산골 발전 기사
    B=Body(1.0,1.02,8,1.12);base(n,B,SK[0],1,'#241c1a','short',jaw=1.08,brow=1.15,nose=1.05);h=B.h;p,d=B.hp,B.hd;c=p(0,16,1650)
    part(n+'_hat','안전모','#f1f0ea',[ball(p(0,16,1660),d([204,232,170])),cut(ball(p(0,10,1562),d([420,420,172])),3),limb([(0,c[1]-10,c[2]+2),(0,c[1]-10,c[2]+8)],[(222,268,10),(214,256,12)],6),limb([p(0,-86,1690),p(0,10,1752),p(0,104,1700)],d([34,24,18]),10)],10,3.5)
    part(n+'_shirt','작업복 윗옷','#2f5f8a',[torso(B,810*h,1.07,8),shoulders(B,1.05)]+sleeves(B,1.08,.94)+[vneck(B),collar(B,1.03,-2,34)]+folds(B,3.4)+pockets(B,1235*h,84,.75)+pockets(B,900*h,100,.9),10,4.5)
    part(n+'_band','반사 띠','#dfe6a0',[ringz(1085*h,166*B.w,121,(16,16,34),3,6)]+[limb([[B.E[i]*.55+B.S[i]*.45+(B.E[i]-B.S[i])*t for i in range(3)] for t in(0,.13)],[111,110],2,True)],3,4)
    btn(n,[1000*h,1160*h,1290*h],0,14,'#c9ccd0');part(n+'_pants','작업 바지','#26415c',legs(B,1.03,200),14,5);shoes(n,B,'#5d452e',220*h)
@person
def scholar(n='scholar'):  # 화산 지대 연구원
    B=Body(.95,.9,4,1.12);base(n,B,SK[0],1,'#4a2c20','bob',brow=.8,lip='#b0564e');h=B.h;p,d=B.hp,B.hd
    def lens(s): return f"limb([{', '.join(P(p(s*33+22*math.sin(a),-91+3*abs(math.sin(a)),1581+18*math.cos(a))) for a in [i*math.pi/6 for i in range(13)])}], d: {f(4)}, blend: {f(1)})"
    part(n+'_glasses','안경','#2b2a2e',[lens(1),lens(-1),limb([p(-11,-92,1584),p(0,-101,1587),p(11,-92,1584)],4,1),limb([p(54,-86,1586),p(76,-40,1586),p(82,10,1584)],4,1,True)],1.5,1.8)
    q=[torso(B,780*h,1.12,24),shoulders(B,1.10)]+sleeves(B,1.16,.93)+[vneck(B,84),collar(B,1.06,6,48)]+[rise(limb([(-500,0,z*h),(500,0,z*h)],[(12,700,14)]*2),-9,18) for z in(850,930,1010,1090,1170,1250,1330)]
    part(n+'_coat','누빔 외투','#6f9a8d',q,14,4.5);btn(n,[890*h,1050*h,1210*h],0,16,'#33453f');part(n+'_pants','바지','#3b3a42',legs(B,.92,190),14,5);shoes(n,B,'#7a4a35',230*h)
def main():
    os.makedirs(OUT,exist_ok=True);uses=[]
    for i,(n,fn) in enumerate(PEOPLE.items()):
        if ONLY and n not in ONLY: continue
        a=set(FILES);fn()
        for m in [x for x in FILES if x not in a]: uses.append((m,n,i))
    for m,t in FILES.items(): open(f'{OUT}/{m}.part.txt','w').write(t)
    X={n:(i-(len(PEOPLE)-1)/2)*900 for i,n in enumerate(PEOPLE)}
    if ONLY: X={n:0 for n in X}
    s='partdown 3\nassembly "에너지 크로니클 섬 사람들" {\n'
    for m,n,i in uses: s+=f'  use {m} = part("{m}.part")\n'
    for n in dict.fromkeys(u[1] for u in uses): s+=f'  frame {n}_at = place(origin: {P((X[n],0,0))}, z: [0, 0, 1], x: [1, 0, 0])\n'
    for m,n,i in uses: s+=f'  joint {m}_j = fixed({n}_at, {m}.o, same_way: true)\n'
    open(f'{OUT}/main.asm.txt','w').write(s+'}\n');print(len(FILES),'parts')
main()
import json
def rig():
    out={}
    for n,b in RIGS.items(): out[n]={'S':b.S,'E':b.E,'W':b.W,'H':b.H,'K':b.K,'A':b.A,'neck':b.neck,'hs':b.hs,'hc':b.hc,'top':b.hc[2]+118*b.hs,'lip':b.lip}
    json.dump(out,open(OUT+'/../rig.json','w'));json.dump(ASK,open(OUT+'/../ask.json','w'))
rig()
