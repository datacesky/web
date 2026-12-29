# Koláže her (stránka Hry, úvod, konec každé hry): černobílá vystřižená fotka s tiskovým rastrem a k ní barevná kresba k tématu hry.
# Leží přímo na pozadí stránky, bez karet. Žádné hvězdy ani otazníky, dokreslené jen věci z dané hry (Adam 29. 12. 2026).
# Vedle toho malé kreslené ikony pro režimy bez omezení. Zdroje fotek: foto/zdroje.txt.
#   python3 skripty/kolaze-her/kolaze.py     → public/hry/kolaze/{hra}-360.webp, -720.webp a {ikona}-ikona.webp
# Potřebuje: numpy, scipy, pillow, opencv-python-headless, playwright (chromium).
import numpy as np, json, math, os, io, base64, cv2
from PIL import Image, ImageFilter, ImageDraw
from scipy import ndimage as nd
O,R,T,B,Y,N,K='#F0882A','#D9573F','#1F9184','#3B74B9','#F2B530','#1B2A4A','#F7F0E2'
INK=np.array([22,30,50.]); PAP=np.array([250,246,238.])
ZDE=os.path.dirname(os.path.abspath(__file__)); VEN=os.path.join(ZDE,'../../public/hry/kolaze/')
def rastr(im,bunka=8.5,gama=1.0,lo=2,hi=98,podil=.72,uhel=45):
    a=np.asarray(im.convert('RGBA')).astype(float); al=a[...,3]/255; g=a[...,:3]@[.3,.59,.11]
    q=g[al>.6]; l,h=np.percentile(q,[lo,hi]); v=np.clip((g-l)/(h-l),0,1)**gama
    v=np.clip(v+.7*(v-nd.gaussian_filter(v,6)),0,1)
    y,x=np.mgrid[:v.shape[0],:v.shape[1]]; t=math.radians(uhel); w=2*math.pi/bunka
    s=.5+.25*(np.cos((x*math.cos(t)+y*math.sin(t))*w)+np.cos((-x*math.sin(t)+y*math.cos(t))*w))
    d=np.clip(((1-v)-s*.96)*5+.5,0,1); d=np.where(v>.97,0,d); d=podil*d+(1-podil)*(1-v)
    c=INK*d[...,None]+PAP*(1-d[...,None]); al=np.clip((al-.35)/.4,0,1)
    return Image.fromarray(np.dstack([c,al*255]).astype('uint8'),'RGBA')
def poloz(pl,im,x,y,w,rot=0):
    im=im.crop(im.getchannel('A').point(lambda v:255 if v>90 else 0).getbbox()); h=round(im.height*w/im.width)
    im=im.resize((round(w),h),Image.LANCZOS)
    if rot: im=im.rotate(rot,expand=True,resample=Image.BICUBIC)
    pl.alpha_composite(im,(round(x),round(y))) if x>=0 and y>=0 else pl.paste(im,(round(x),round(y)),im)
    return im.size
# --- štětec ---
def hladka(P,krok=7,uz=False):
    P=np.array(P,float); n=len(P); out=[]
    idx=range(n if uz else n-1)
    for i in idx:
        g=lambda j:P[j%n] if uz else P[min(max(j,0),n-1)]
        a,b,c,d=g(i-1),g(i),g(i+1),g(i+2); m=max(2,int(np.hypot(*(c-b))/krok))
        for t in np.arange(m)/m: out.append(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    if not uz: out.append(P[-1])
    return np.array(out)
def sum1(n,seed,L):
    r=np.random.default_rng(seed); return np.interp(np.arange(n),np.arange(0,n+L,L),r.uniform(-1,1,len(np.arange(0,n+L,L))))
def dd(P): return 'M'+'L'.join(f'{x:.0f},{y:.0f}' for x,y in P)+'z'
def tah(P,w,f,seed=1,zac=.55,kon=.3,hl=True,x=''):
    q=hladka(P) if hl else hladka_lom(P); n=len(q); t=np.gradient(q,axis=0); t/=np.maximum(np.hypot(*t.T),1e-6)[:,None]; nn=np.c_[-t[:,1],t[:,0]]
    u=np.linspace(0,1,n); ob=np.minimum(1,np.minimum(zac+u*8*(1-zac),kon+(1-u)*7*(1-kon)))
    A=q+nn*(w/2*ob*(1+.22*sum1(n,seed,9)))[:,None]; Bb=q-nn*(w/2*ob*(1+.22*sum1(n,seed+50,11)))[:,None]
    return f'<path d="{dd(np.vstack([A,Bb[::-1]]))}" fill="{f}"{x}/>'
def hladka_lom(P):
    P=np.array(P,float); return np.vstack([np.linspace(a,b,max(2,int(np.hypot(*(b-a))/7)),endpoint=False) for a,b in zip(P,P[1:])]+[P[-1:]])
def plocha(P,f,seed=1,chv=3,ostra=True,x=''):
    P=np.array(P,float); q=hladka_lom(np.vstack([P,P[:1]])) if ostra else hladka(P,uz=True)
    n=len(q); q=q+np.c_[sum1(n,seed,8),sum1(n,seed+9,8)]*chv; return f'<path d="{dd(q)}" fill="{f}"{x}/>'
def kruh(cx,cy,r,f,seed=1,chv=.05,ry=None):
    a=np.linspace(0,2*math.pi,15)[:-1]; rr=1+chv*np.random.default_rng(seed).uniform(-1,1,14)
    return plocha(np.c_[cx+r*rr*np.cos(a),cy+(ry or r)*rr*np.sin(a)],f,seed,0,False)
def posun(s,x,y,m=1,rot=0): return f'<g transform="translate({x:.0f} {y:.0f}) rotate({rot}) scale({m})">{s}</g>'
def okraj(im,r=8,seed=1):
    a=np.asarray(im.getchannel('A')).astype(float); d=nd.distance_transform_edt(a<128); h,w=a.shape
    sum_=nd.zoom(np.random.default_rng(seed).uniform(-1,1,(h//45+2,w//45+2)),(h/(h//45+2),w/(w//45+2)),order=1)[:h,:w]
    m=np.clip(r+sum_*r*.4-d+.5,0,1); m=nd.gaussian_filter(m,.8); z_=Image.fromarray(np.dstack([np.full((h,w),c) for c in PAP]+[m*255]).astype('uint8'),'RGBA'); z_.alpha_composite(im); return z_
def nacti(f): return Image.open(f'{ZDE}/foto/{f}.webp').convert('RGBA')
def plátno(): return Image.new('RGBA',(1000,1000),(0,0,0,0))
KR={}
def uloz(j,pl,pod,nad,o=True): KR[j]=(okraj(pl) if o else pl,pod,nad)

# --- drobné kresby oborů (kolem 0,0, průměr asi 130) ---
hrad=plocha([(-58,62),(-58,-20),(-66,-20),(-66,-62),(-38,-62),(-38,-42),(-14,-42),(-14,-62),(14,-62),(14,-42),(38,-42),(38,-62),(66,-62),(66,-20),(58,-20),(58,62),(20,62),(20,22),(0,4),(-20,22),(-20,62)],R,3,2.5)
list_=plocha([(0,72),(-34,40),(-50,0),(-34,-42),(4,-76),(36,-40),(48,2),(30,42)],T,5,2,False)+tah([(2,88),(0,30),(3,-48)],9,K,4)+tah([(1,30),(24,8)],7,K,2)+tah([(1,8),(-24,-14)],7,K,3)+tah([(1,-14),(19,-32)],6,K,6)
mic=kruh(0,0,64,O,4,.02)+plocha([(0,-25),(24,-8),(15,20),(-15,20),(-24,-8)],K,2,1.5)+''.join(tah([(25*math.sin(a),-25*math.cos(a)),(60*math.sin(a),-60*math.cos(a))],8,K,i,1,.9) for i,a in enumerate(np.arange(5)*2*math.pi/5))
nota=kruh(-34,48,27,B,3,.05,21)+kruh(38,34,27,B,5,.05,21)+tah([(-14,46),(-13,-50)],14,B,1,1,1)+tah([(58,32),(59,-66)],14,B,2,1,1)+plocha([(-20,-46),(66,-72),(66,-38),(-20,-12)],B,3,2)
zub=[]; 
for i in range(8):
    a=i*math.pi/4
    for da,rr in ((-.24,46),(-.17,68),(.17,68),(.24,46)): zub.append((rr*math.cos(a+da),rr*math.sin(a+da)))
kolo=plocha(zub,Y,7,2)+kruh(0,0,21,K,2,.04)

# 1) Pětiboj: kvízový zvonek a nad ním pět oborů (ruku a bustu Adam nevybral, 29. 12. 2026)
def vejir(cx,cy,r,uhly,m,ry=None,nat=(-12,-7,0,7,8)):
    return ''.join(posun(ic,cx+r*math.sin(math.radians(u)),cy-(ry or r)*math.cos(math.radians(u)),m,n) for ic,u,n in zip([hrad,list_,mic,nota,kolo],uhly,nat))
pl=plátno(); zv=rastr(nacti('zvonek'),gama=.62,hi=99.3); bb=zv.getchannel('A').point(lambda v:255 if v>90 else 0).getbbox(); w=560; h=(bb[3]-bb[1])*w/(bb[2]-bb[0]); poloz(pl,zv,220,1000-h-8,w)
uloz('top5',pl,'',vejir(500,600,400,(-74,-38,0,38,74),1.5,452))

# 2) Letem světem: glóbus, trasa pěti letů a papírová vlaštovka
pl=plátno(); g0=np.asarray(nacti('globus')).astype(float); sy=(g0[...,2]-g0[...,0]); yy,xx=np.mgrid[:988,:988]; kou=np.hypot(xx-512,yy-390)<292; g0[...,:3]=np.where(kou[...,None],np.clip(g0[...,:3]*.75+(np.clip(sy,-90,50)*1.15+38)[...,None],0,255),g0[...,:3]); g=rastr(Image.fromarray(g0.astype('uint8'),'RGBA'),gama=.8); bb=g.getchannel('A').point(lambda v:255 if v>90 else 0).getbbox(); w=620; m=w/(bb[2]-bb[0]); x0,y0=40,1000-round((bb[3]-bb[1])*m)-6
poloz(pl,g,x0,y0,w); G=lambda x,y:(x0+(x-bb[0])*m,y0+(y-bb[1])*m)
Z=[G(372,600),G(335,385),G(500,345),G(655,370),G(765,478),(812,250)]
def oblouk(a,b,v): a,b=np.array(a),np.array(b); s=(a+b)/2; n=np.array([(b-a)[1],-(b-a)[0]]); return [a,s*.5+a*.5+n*v*.75,s+n*v,s*.5+b*.5+n*v*.75,b]
trasa=[oblouk(Z[0],Z[1],.22),oblouk(Z[1],Z[2],.36),oblouk(Z[2],Z[3],.36),oblouk(Z[3],Z[4],.36),[Z[4],(Z[4][0]+70,Z[4][1]+44),(Z[4][0]+150,Z[4][1]-10),(790,420),(782,340),(826,262)]]
nad=''.join(tah(q,17,O,i+3,.8,.8) for i,q in enumerate(trasa))+''.join(kruh(x,y,21,O,i)+kruh(x,y,10,K,i+9) for i,(x,y) in enumerate(Z[:5]))
vl=plocha([(-150,20),(150,-120),(-30,64)],'#F6A04E',2,2)+plocha([(150,-120),(-30,64),(-14,140)],'#B95A14',3,2)+plocha([(150,-120),(-14,140),(36,72)],'#D9731B',4,2)+plocha([(150,-120),(16,86),(100,120)],O,5,2)
nad+=posun(vl,838,150,1.0,4); uloz('letenky',pl,'',nad)

# 3) Spojky: strom, král a mince, všechno má korunu (oranžově)
pl=plátno(); s=np.asarray(Image.open(ZDE+'/foto/strom.webp').convert('L')).astype(float); al=np.clip((205-s)/110,0,1); al[885:,:440]=0; al[885:,560:]=0; al[912:]=0
st=Image.fromarray(np.dstack([np.full(s.shape,c) for c in INK]+[al*255]).astype('uint8'),'RGBA'); ts=570/988; tx,ty=0,30; stromek=st.resize((570,round(923*ts)),Image.LANCZOS)
kor=np.array([(40,560),(110,300),(250,130),(480,55),(720,130),(880,340),(955,590),(925,790),(740,880),(500,850),(270,895),(70,790)])*ts+[tx,ty]
pod=plocha(kor,O,5,7,False)
kl=rastr(nacti('kral'),gama=.75,hi=99.5); poloz(pl,kl,636,322,268)
mi=nacti('mince'); mk=Image.new('L',mi.size,0); ImageDraw.Draw(mk).ellipse((10,-10,887,896),fill=255); mi.putalpha(mk); mr=rastr(mi,bunka=9,gama=.62,hi=97); md=372; mx,my=186,618
pl.alpha_composite(mr.resize((md,md),Image.LANCZOS),(mx,my)); q=md/640*1.0; C=lambda P:[(mx+x*q,my+y*q) for x,y in P]
koruna=[(-150,96),(-176,-70),(-88,-6),(0,-128),(88,-6),(176,-70),(150,96)]
nad=posun(plocha(koruna,O,3,3)+plocha([(-150,70),(150,70),(150,84),(-150,84)],'#C9661A',4,1)+kruh(-176,-84,20,O,2)+kruh(0,-146,22,O,3)+kruh(176,-84,20,O,4),770,318,.98,0)
# na minci jen kreslený obrys koruny, bez výplně (Adam 29. 12. 2026)
nad+=tah(C([(152,560),(120,322),(226,404),(320,300),(414,404),(520,322),(488,560),(152,560),(146,520)]),24,O,6,1,1,False)
pl=okraj(pl); pl.alpha_composite(stromek,(tx,ty)); uloz('spojky',pl,pod,nad,False)

# 4) Kde a kdy?: foťák, blesk je ciferník (kdy) a nad ním špendlík (kde)
pl=plátno(); import cv2; f0=np.asarray(nacti('fotak')).copy(); mk2=np.zeros(f0.shape[:2],'uint8'); mk2[212:304,372:478]=255; mk2[388:456,342:502]=255; f0[...,:3]=cv2.inpaint(f0[...,:3].copy(),mk2,5,cv2.INPAINT_TELEA); f=rastr(Image.fromarray(f0),gama=.85,hi=96); bb=f.getchannel('A').point(lambda v:255 if v>90 else 0).getbbox(); w=880; m=w/(bb[2]-bb[0]); x0,y0=100,1000-round((bb[3]-bb[1])*m)-4; poloz(pl,f,x0,y0,w)
F=lambda x,y:(x0+(x+0-bb[0])*m,y0+(y-bb[1])*m); cx,cy=F(740,324); rx,ry=214*m,256*m; nad=''
for i in range(12):
    a=i*math.pi/6; k=.76 if i%3==0 else .85
    nad+=tah([(cx+rx*k*math.sin(a),cy-ry*k*math.cos(a)),(cx+rx*.95*math.sin(a),cy-ry*.95*math.cos(a))],17 if i%3==0 else 11,O,i,1,.9)
hx,hy=F(690,326); nad+=tah([(hx,hy),(hx-rx*.22,hy-ry*.42)],32,O,3,1,.7)+tah([(hx,hy),(hx+rx*.72,hy-ry*.42)],24,O,4,1,.7)+kruh(hx,hy,34,O,2)+kruh(hx,hy,12,K,2)
sp=plocha([(0,150),(-46,78),(-88,18),(-98,-36),(-74,-96),(0,-128),(74,-96),(98,-36),(88,18),(46,78)],R,6,2,False)+kruh(0,-34,36,K,3)
uloz('kdeakdy',pl,'',nad+posun(sp,232,176,1.08,-6))

# 5) Slepá mapa: prst ukazuje na stát v dokreslené Jižní Americe
J=json.load(open(ZDE+'/jizni-amerika.json')); ms=.94; ox,oy=262,10; M=lambda P:np.array(P)*ms+[ox,oy]
def zjed(P,e):
    P=np.array(P); k=[0]
    for i in range(1,len(P)):
        if np.hypot(*(P[i]-P[k[-1]]))>e: k.append(i)
    return P[k]
pod=''.join(plocha(M(zjed(P,14)),O if s!='BOL' else T,i,0,True,f' stroke="{K}" stroke-width="9" stroke-linejoin="round"') for i,(s,P) in enumerate(J['staty'].items()))
k=M(zjed(J['kontinent'],16)); kon=plocha(k,O,4,0); ck=kon.split('d="')[1].split('"')[0]; pod=f'<clipPath id="kh-ja"><path d="{ck}"/></clipPath>'+kon+f'<g clip-path="url(#kh-ja)">{pod}</g>'
pl=plátno(); h=rastr(nacti('prst'),gama=.95); bb=h.getchannel('A').point(lambda v:255 if v>90 else 0).getbbox(); w=600; m=w/(bb[2]-bb[0]); bo=M(np.array(J['staty']['BOL']).mean(0)[None])[0]
x0,y0=bo[0]-w+16,bo[1]-(183-bb[1])*m; poloz(pl,h,x0,y0,w)
uloz('vlajky',pl,pod,'')

# --- kreslené ikony režimů bez omezení (bez fotky, kolem 0,0) ---
def zvetsi(P,m,dx=0,dy=0): return [(x*m+dx,y*m+dy) for x,y in P]
sk=np.array(zjed(J['kontinent'],34)); sk=sk-sk.mean(0)
def vlajka(x,y,w,h):
    u=np.linspace(0,1,15); vl=lambda v:np.c_[x+w*u,y+h*v+np.sin(u*2*math.pi)*9*(.25+u*.75)]
    pas=lambda a,b,f,sd,o='':plocha(np.vstack([vl(a),vl(b)[::-1]]),f,sd,.8,True,o)
    kl=[tuple(vl(0)[0]),(x+w*.46,y+h*.5+3),tuple(vl(1)[0])]
    return pas(0,1,'#FFFFFF',3,' stroke="#C9BFAE" stroke-width="3" stroke-linejoin="round"')+pas(.5,1,R,4)+plocha(kl,B,5,.8)
IKONY={
 # česká vlajka ve větru a před ní blesk
 'bleskovka':vlajka(-60,-72,140,96)+tah([(-66,90),(-66,-84)],12,'#7C879C',2,1,1)+kruh(-66,-86,10,Y,3)+plocha([(30,-22),(-14,38),(14,38),(-4,92),(58,16),(28,16),(50,-22)],Y,4,1.5,True,f' stroke="{K}" stroke-width="10" stroke-linejoin="round" paint-order="stroke"'),
 'slepa-mapa':kruh(0,0,82,B,3,.03)+plocha(sk*.118+[4,2],K,5,1),
 'deskova-hra':f'<g transform="rotate(-9)">'+plocha([(-68,-68),(68,-68),(68,68),(-68,68)],R,3,3)+''.join(kruh(x,y,13,K,i) for i,(x,y) in enumerate([(-34,-34),(34,-34),(0,0),(-34,34),(34,34)]))+'</g>',
 'trenink':plocha([(-14,-52),(14,-52),(10,-34),(-10,-34)],O,2,1)+kruh(0,-60,22,O,3,.04,12)+plocha([(-70,34),(-66,0),(-44,-26),(0,-38),(44,-26),(66,0),(70,34)],O,4,2)+plocha([(-74,46),(74,46),(84,74),(-84,74)],'#C9661A',5,2),
 'archiv':plocha([(-66,-62),(66,-66),(70,72),(-64,76)],K,3,2)+plocha([(-68,-74),(68,-78),(68,-34),(-67,-30)],R,4,2)+tah(zvetsi([(-150,96),(-176,-70),(-88,-6),(0,-128),(88,-6),(176,-70),(150,96),(-150,96)],.24,2,24),10,O,6,1,1,False),
}

# --- vykreslení ---
from playwright.sync_api import sync_playwright
def data(im):
    b=io.BytesIO(); im.save(b,'PNG'); return 'data:image/png;base64,'+base64.b64encode(b.getvalue()).decode()
def usporne(im,w,q): return im.resize((w,w),Image.LANCZOS),dict(quality=q,method=6,alpha_quality=70)
with sync_playwright() as p:
    br=p.chromium.launch(); st=br.new_page(viewport={'width':1080,'height':1080})
    def snimek(svg,vb):
        st.set_content(f'<style>*{{margin:0;background:none}}svg{{display:block}}</style><svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}" width="1080" height="1080">{svg}</svg>'); st.wait_for_timeout(150)
        return Image.open(io.BytesIO(st.screenshot(omit_background=True))).convert('RGBA')
    for j,(pl,pod,nad) in KR.items():
        im=snimek(f'{pod}<image href="{data(pl)}" width="1000" height="1000"/>{nad}','-30 -55 1060 1060'); r=[]
        for w,q in ((360,74),(720,62)):
            m,k=usporne(im,w,q); c=f'{VEN}{j}-{w}.webp'; m.save(c,**k); r.append(os.path.getsize(c)//1024)
        print(j,r,'kB')
    for j,svg in IKONY.items():
        m,k=usporne(snimek(svg,'-100 -100 200 200'),168,82); m.save(f'{VEN}{j}-ikona.webp',**k)
    br.close()
