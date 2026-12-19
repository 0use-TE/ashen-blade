"""Bake the original sky paintings and basalt surface. Run from the art directory."""
import numpy as np, math, random
from PIL import Image,ImageDraw,ImageFilter
rng=np.random.default_rng(22)
random.seed(15)
u=random.uniform
def noise(w,h,k,aspect=1):
    a=Image.fromarray(rng.normal(0,1,(max(2,int(h/k*aspect)),max(2,int(w/k)))).astype('f'))
    return np.asarray(a.resize((w,h),Image.Resampling.BICUBIC))
def fract(w,h,k,a,n=7):
    return sum(noise(w,h,k/2**i,a)*(.63**i) for i in range(n))
def clip(a):return np.clip(a,0,1)
def out(c):return Image.fromarray(np.clip(c,0,255).astype('uint8'))
def mix(a,b,t):
    return a+(np.array(b,dtype='f')-a)*clip(t)[:,:,None]
w,h=4096,1440
y,x=np.mgrid[0:h,0:w].astype('f')
cx,cy=w//2,628
r=np.hypot(x-cx,y-cy)
clouds=fract(w,h,360,2.6,8)
wisps=fract(w,h,156,6,6)
water=fract(w,h,98,1,6)
fog=fract(w,h,360,6,6)
# The jagged ridge lines come from subdivided, displaced height profiles.
def ridge(span,amp):
    xs=np.arange(0,w+span,span)
    z=rng.normal(0,amp,len(xs))
    return np.interp(np.arange(w),xs,z)
def pine(d,X,Y,H,c):
    d.line((X,Y,X,Y-H),c,max(1,H//14))
    for j in range(8):
        a=(j+1)/9
        for side in (1,-1):
            b=a*H*u(.12,.27)*side
            y1=Y-H+H*a
            d.polygon([(X,y1-H*.22),(X+b,y1+H*u(-.04,.07)),(X,y1-H*.03)],c)
def pagoda(d,X,Y,s,n,c):
    def p(points,col=c):
        d.polygon([(X+a*s,Y+b*s) for a,b in points],col)
    p([(-24,0),(-16,-35),(16,-35),(24,0)])
    for i in range(n):
        k=1-i*.07
        a=-22-i*25
        p([(-20*k,a),(20*k,a),(19*k,a-26),(-19*k,a-26)])
        for j in range(-3,4):
            p([(j*5*k-1,a-6),(j*5*k+1,a-6),(j*5*k+1,a-12),(j*5*k-1,a-12)],(244,162,81,235) if u(0,1)<.55 else (24,31,43,255))
        for side in (-1,1):
            q=k*side
            p([(0,a-16),(31*q,a-14),(38*q,a-23),(29*q,a-20),(16*q,a-23),(0,a-37)])
            p([(37*q,a-20),(37*q,a-29),(38*q,a-22)])
            p([(0,a-2),(24*q,a-2),(27*q,a-5),(0,a-5)])
    p([(-2,a-33),(0,a-64),(2,a-33)])
    for j in range(5):
        p([(-4+j*.5,a-38-j*4),(4-j*.5,a-38-j*4),(0,a-34-j*4)])
layers=[]
for i in range(5):
    line=760+i*57+sum(ridge(300//2**j,65*.55**j) for j in range(8))+np.sin(np.arange(w)/158+i*2)*53
    line+=np.exp(-((np.arange(w)-cx)/230)**2)*120
    layer=Image.new('RGBA',(w,h))
    d=ImageDraw.Draw(layer)
    d.polygon([(0,h)]+list(zip(range(w),line.astype(int)))+[(w,h)],(255,255,255,255))
    if i>=1:
        for X in range(0,w,5):
            pine(d,X,int(line[X])+4,int(u(4,9+i*7)),(255,255,255,255))
    if i in [1,2,3]:
        for X,s,n in [[(1660,.87,6),(2260,.51,4),(2560,.73,6),(1220,.71,4)],[(2415,1.17,6),(1520,1.32,5),(1930,.51,3)],[(2670,1.7,5),(1310,1.8,6)]][i-1]:
            pagoda(d,X,line[X]+19,s,n,(255,255,255,255))
            for j in range(12):
                a=X+int(u(-110,110))
                pagoda(d,a,line[a]+10,u(.25,.69),random.choice([1,1,2]),(255,255,255,255))
    layers.append((layer,line))
for idx,(night,haze,orb,deep,lit) in enumerate([
    ([6,11,27],[144,178,202],[238,249,245],[6,12,25],[82,124,156]),
    ([24,6,22],[246,103,55],[255,210,131],[26,6,18],[173,48,43]),
    ([25,35,56],[255,202,144],[255,247,206],[17,25,35],[161,126,104])
]):
    c=mix(np.array(night,'f'),haze,((y/h)*1.64)**2*.76+clouds*.061)
    lum=np.exp(-r/285)
    c=mix(c,orb,lum*1.04)
    c=mix(c,orb,(146-r)*2)
    c-=((np.maximum(0,water+clouds*.42+.7)*8+6)*clip((146-r)*.09))[:,:,None]
    if idx==1:
        c=mix(c,[41,6,18],(135-r)*2)
    thick=clip((clouds+wisps*.22+.24)*.61)*clip((r-65)/140+(.5 if idx!=1 else .1))*clip((860-y)/230)
    c=mix(c,night,thick*.78)
    c+=((clip((wisps+clouds*.47)*.16)*(.25+lum)*70))[:,:,None]
    for i,(layer,line) in enumerate(layers):
        a=np.asarray(layer)
        rock=mix(np.array(haze,'f'),deep,.48+i*.125+water*.033+clouds*.028)
        rock=mix(rock,[250,158,78],(255-a[:,:,1].astype('f'))*.01)
        c=mix(c,rock,a[:,:,3]/255.)
        c=mix(c,lit,clip((y-line[None,:]+fog*36-3)/160)*(.61-i*.059))
    c=mix(c,deep,(y-1030)/230)
    c+=rng.normal(0,1.7,(h,w,1))
    im=out(c)
    d=ImageDraw.Draw(im)
    for j in range(890):
        X,Y=u(0,w),u(0,670)
        if math.hypot(X-cx,Y-cy)>170:d.point((X,Y),fill=(165,172,188))
    for j in range(24):
        X=cx+u(-330,-110);Y=cy+u(-3,90)+(X-cx)*.24;s=u(.4,1.5)
        d.line([(X-5*s,Y-3*s),(X-2*s,Y-2*s),(X,Y),(X+s,Y-2*s),(X+5*s,Y-s)],fill=(22,29,40),width=2)
    im.crop((320,180,w-320,h)).save('sky%d.jpg'%idx,quality=90,optimize=True)
w=h=1536
y,x=np.mgrid[0:h,0:w].astype('f')
rough=fract(w,h,180,1.8,8)
stone=fract(w,h,29,1,5)
n=8
xx=(x+(y//(h/n)%2)*w/n/2+stone*.49)%(w/n)
yy=(y+stone*.54)%(h/n)
edge=np.minimum(np.minimum(xx,w/n-xx),np.minimum(yy,h/n-yy))
g=rng.normal(0,11,(n,n))[(y//(h/n)).astype(int),((x//(w/n)+(y//(h/n)%2)*.5)%n).astype(int)]
a=117+rough*10+stone*5+g+rng.normal(0,5,(h,w))+18*clip(1-abs(edge-2.8))
a*=.22+.78*clip((edge-1.3)/1.8)
b=out(a)
d=ImageDraw.Draw(b)
def crack(x,y,t,k):
    for j in range(k):
        nx=x+math.cos(t)*u(2,7);ny=y+math.sin(t)*u(2,7)
        d.line((x,y,nx,ny),random.randint(15,70),1)
        if u(0,1)<.035:crack(x,y,t+.9,8)
        t+=u(-.78,.78)
        x=nx;y=ny
for i in range(83):crack(u(0,w),u(0,h),u(0,6.28),random.randint(14,70))
b.save('stone.jpg',quality=89)

