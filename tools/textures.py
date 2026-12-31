"""Procedural, tileable PBR textures. Colour + normal maps, 1024 px."""
import numpy as np, sys, os
from PIL import Image
OUT=os.path.join(os.path.dirname(__file__),'../public/textures'); N=1024
rng=np.random.default_rng(7)
def noise(beta=2.0,sx=1.0,sy=1.0,lo=0,seed=None):
    r=np.random.default_rng(seed) if seed is not None else rng
    f=np.fft.fft2(r.normal(size=(N,N))); fy=np.fft.fftfreq(N)*N*sy; fx=np.fft.fftfreq(N)*N*sx
    k=np.sqrt(fx[None]**2+fy[:,None]**2); k[0,0]=1; a=k**(-beta); a[k<lo]=0; a[0,0]=0
    n=np.real(np.fft.ifft2(f*a)); return n/n.std()
def warp(img,dx,dy):
    y,x=np.mgrid[0:N,0:N]; X=(x+dx)%N; Y=(y+dy)%N; x0=X.astype(int)%N; y0=Y.astype(int)%N; fx=X-np.floor(X); fy=Y-np.floor(Y)
    x1=(x0+1)%N; y1=(y0+1)%N
    return (img[y0,x0]*(1-fx)+img[y0,x1]*fx)*(1-fy)+(img[y1,x0]*(1-fx)+img[y1,x1]*fx)*fy
def col(*h): return np.array([[int(c[i:i+2],16)/255 for i in (0,2,4)] for c in h])
def ramp(t,stops):
    t=np.clip(t,0,1)*(len(stops)-1); i=np.minimum(t.astype(int),len(stops)-2); f=(t-i)[...,None]; return stops[i]*(1-f)+stops[i+1]*f
def save(n,a,q=88): Image.fromarray((np.clip(a,0,1)*255).astype('uint8')).save(f'{OUT}/{n}.jpg',quality=q)
def normal(n,h,s):
    dx=(np.roll(h,-1,1)-np.roll(h,1,1))*s; dy=(np.roll(h,-1,0)-np.roll(h,1,0))*s
    v=np.dstack([-dx,dy,np.ones_like(h)]); v/=np.linalg.norm(v,axis=2,keepdims=True); save(n,v*.5+.5,90)
sig=lambda x:1/(1+np.exp(-x))
def wood(seed,stops,rings=9):
    base=noise(1.8,6,1,seed=seed); fine=noise(.9,40,1,seed=seed+1); y=np.mgrid[0:N,0:N][0]/N
    g=np.sin(2*np.pi*(y*rings+base*.55)); t=.5+.17*g+.10*base+.07*fine
    pores=(noise(.5,60,2.0,seed=seed+2)>1.9)*.12
    return ramp(t,stops)*(1-pores[...,None]),t
W=col('3f2817','5c3d25','775236','946b49'); O=W
c,t=wood(11,W); save('walnut',c); normal('walnut_n',t,1.2)
def planks(rows,seed,stops,cols=1):
    out=np.zeros((N,N,3)); h=np.ones((N,N)); ph=N//rows; r=np.random.default_rng(seed)
    c,t=wood(seed,stops,rings=14)
    for i in range(rows):
        s=r.integers(0,N); br=r.uniform(.82,1.12); src=np.roll(np.roll(c,s,1),r.integers(0,N),0)[:ph]; j=r.integers(0,N)
        out[i*ph:(i+1)*ph]=src*br; out[i*ph:(i+1)*ph,(np.arange(N)-j)%N>N//2]*=r.uniform(.86,1.1)
        for a in (j,(j+N//2)%N): h[i*ph:(i+1)*ph,a%N]=0
        h[i*ph:i*ph+2]=0
    return out*(.55+.45*h[...,None]),h
c,h=planks(8,21,col('5a3e28','775539','8f6b4a','a98460')); save('planks',c); normal('planks_n',h,.7)
# marble, light grey with soft veins
def marble(seed,base,vein,s=1.0):
    dx,dy=noise(2.1,seed=seed)*70,noise(2.1,seed=seed+1)*70; v=np.zeros((N,N))
    for k,(b,wd,am) in enumerate([(1.9,.05,.75),(1.7,.03,.4),(1.5,.02,.22)]):
        n=warp(noise(b,1,1.6,seed=seed+5+k),dx,dy); v+=am*np.exp(-np.abs(n)/wd)*np.clip(noise(2,seed=seed+20+k)*.6+.55,0,1.3)
    cloud=noise(2.2,seed=seed+40)*.1+.22
    return ramp(np.clip(cloud+v*s,0,1),np.vstack([base,vein]))
save('marble',marble(31,col('f0eeea','e2dfda'),col('b7b3ad','85817b')))
save('marble_dark',marble(61,col('d9d5cf','c4bfb8'),col('948f88','6a655f'),.8))
# limestone floor, 0.9 m tiles, 2 x 2 per repeat
def tiles(nx,ny,seed,stops,amp=.09,joint=2,var=.03,vein=(1,3)):
    n=noise(1.7,*vein,seed=seed)*.5+noise(1.2,seed=seed+1)*.5; c=np.zeros((N,N,3)); h=np.ones((N,N)); r=np.random.default_rng(seed); w,l=N//nx,N//ny
    for i in range(ny):
        for j in range(nx):
            m=np.roll(n,(r.integers(N),r.integers(N)),(0,1))[:l,:w]; c[i*l:i*l+l,j*w:j*w+w]=ramp(.5+m*amp*2,stops)*r.uniform(1-var,1+var)
    for i in range(ny): h[i*l:i*l+joint]=0
    for j in range(nx): h[:,j*w:j*w+joint]=0
    return c*(.8+.2*h[...,None]),h,n
c,h,n=tiles(2,2,71,col('cfc3b1','dcd2c2','e6dece')); save('limestone',c); normal('limestone_n',h,.35)
c,h,n=tiles(1,2,81,col('b9a893','cbbca7','d9ccb9'),amp=.13,vein=(1,9)); save('travertine',c); normal('travertine_n',h*1.0+np.clip(n,-3,0)*.05,.5)
c,h,n=tiles(1,1,91,col('6b6964','7b7873','8b8882'),amp=.2,joint=0,vein=(1,1)); g=noise(.4,seed=92)*.05; save('andesite',c+g[...,None]); normal('andesite_n',n*.15+g,1.2)
# ledgestone cladding: 2.0 m x 2.0 m, irregular courses
def ledge(seed,stops):
    r=np.random.default_rng(seed); c=np.zeros((N,N,3)); h=np.zeros((N,N)); y=0; surf=noise(1.3,1,2,seed=seed+1); grain=noise(.7,seed=seed+2)
    while y<N:
        ch=int(r.choice([38,50,62,78])); ch=ch if N-y-ch>36 else N-y; x0=r.integers(0,N); x=0
        while x<N:
            bw=int(r.uniform(110,330)); bw=bw if N-x-bw>90 else N-x; X=(np.arange(x,x+bw)+x0)%N; ys=np.arange(y,y+ch)
            ex=np.minimum(np.arange(bw),np.arange(bw)[::-1])[None]; ey=np.minimum(np.arange(ch),np.arange(ch)[::-1])[:,None]; e=np.clip(np.minimum(ex,ey)/5.,0,1)**.6
            ix=np.ix_(ys,X); lvl=r.uniform(.45,1); h[ix]=e*(lvl+surf[ix]*.12+grain[ix]*.03)
            c[ix]=ramp(np.clip(r.uniform(.1,.9)+surf[ix]*.13+grain[ix]*.05,0,1),stops)*(.35+.65*e[...,None]); x+=bw
        y+=ch
    return c,h
c,h=ledge(101,col('8d7c67','a99882','c2b39c','d3c7b4','b5aba0')); save('ledgestone',c); normal('ledgestone_n',h,2.6)
# fabrics
def weave(seed,k=128):
    y,x=np.mgrid[0:N,0:N]; a=np.sin(2*np.pi*x*k/N); b=np.sin(2*np.pi*y*k/N); w=np.where((np.floor(x*k/N)+np.floor(y*k/N))%2==0,np.abs(a),np.abs(b)); return w+noise(1,seed=seed)*.12
w=weave(111); normal('fabric_n',w,1.0); save('fabric',np.repeat((.86+.08*w+.03*noise(1.2,seed=112))[...,None],3,2))
p=noise(1.0,seed=121); normal('plaster_n',p*.12,.6)
gr=noise(.8,seed=131)*.10+noise(2,seed=132)*.12+.5; save('grass',ramp(gr,col('2c4216','466224','5f7d31','7d9444'))); normal('grass_n',noise(.6,seed=133)*.3,1.2)
rg=noise(.9,14,1,seed=141)*.05+noise(2,seed=142)*.03; save('rug',np.clip(col('d8cdbb')[0]+rg[...,None],0,1)); normal('rug_n',noise(.5,seed=143)*.35,1.2)
wv=noise(1.9,lo=3,seed=151); normal('water_n',wv,2.2)
as_=noise(.5,seed=161)*.05+noise(2,seed=162)*.02+.27; save('asphalt',np.repeat(as_[...,None],3,2))
b=noise(1.3,1,8,seed=171)*.1+.5; save('bark',ramp(b,col('5a4b3d','7d6c5b','9c8b78'))); normal('bark_n',b*4,1.5)
