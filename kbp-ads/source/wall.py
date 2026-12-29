# A clapboard wall: worn, peeling paint above, fresh paint below. Made from noise, no photo.
import numpy as np
from PIL import Image
W,H=1080,1350; rng=np.random.default_rng(11)
def noise(cx,cy):
    """smooth noise with cells of cx by cy pixels, 0 to 1"""
    g=rng.random((int(H/cy)+3,int(W/cx)+3)); y=np.arange(H)/cy; x=np.arange(W)/cx
    yi=y.astype(int); xi=x.astype(int); fy=(y-yi)[:,None]; fx=(x-xi)[None,:]
    fy=fy*fy*(3-2*fy); fx=fx*fx*(3-2*fx)
    a=g[yi][:,xi]; b=g[yi][:,xi+1]; c=g[yi+1][:,xi]; d=g[yi+1][:,xi+1]
    return (a*(1-fx)+b*fx)*(1-fy)+(c*(1-fx)+d*fx)*fy
def octaves(cx,cy,n=5,k=.55):
    s=0;t=0;a=1
    for i in range(n): s=s+a*noise(max(cx/2**i,1.01),max(cy/2**i,1.01)); t+=a; a*=k
    return s/t
step=lambda e0,e1,v: (lambda t:t*t*(3-2*t))(np.clip((v-e0)/(e1-e0),0,1))
rgb=lambda h: np.array([int(h[i:i+2],16) for i in (1,3,5)],float)/255
Y,X=np.mgrid[0:H,0:W].astype(float)
B=90.0; t=(Y%B)/B; row=(Y//B).astype(int)
# how the light falls on the boards
face=.955+.06*t
under=1-.62*np.exp(-(t*B)/7.5)          # shadow the board above throws
lip=np.where(t*B>B-3.2,.52,1.0); edge=np.where((t*B>B-6.5)&(t*B<=B-3.2),1.10,1.0)
grain=1+.05*(octaves(300,3.2,4,.7)-.5)+.03*(noise(1.7,1.7)-.5)
sun=1.05-.13*(X/W)-.06*(Y/H)
shade=face*under*lip*edge*grain*sun
for r in range(int(H/B)+1):              # where two boards meet
    for x0 in rng.integers(60,W-60,1 if r%2 else 2):
        m=(row==r)&(np.abs(X-x0)<1.6); shade[m]*=.55
        m=(row==r)&(X-x0>=1.6)&(X-x0<4); shade[m]*=1.05
# old paint: chalky, dirty towards the bottom of each board, flaking off
old=rgb('#c9d3d4')[None,None]*(1-.10*(octaves(260,60,4)-.4)[...,None])
old=old*(1-.10*(step(.55,1,t)*octaves(60,14,3))[...,None])
f=octaves(120,30,6,.62)+.10*step(.45,1,t)-.05*step(.0,.25,1-t)
f=f+.12*(octaves(520,260,3)-.5)
bare=step(.625,.64,f)
wood=rgb('#8d7f70')[None,None]*(.80+.42*octaves(240,2.4,5,.75))[...,None]
def sh(m,dy,dx): return np.roll(np.roll(m,dy,0),dx,1)
lipl=np.clip(bare-sh(bare,-2,-2),0,1); lipd=np.clip(sh(bare,-3,-3)*0+bare-sh(bare,3,3),0,1)
old=old*(1-bare[...,None])+wood*bare[...,None]
old=old*(1-.55*lipd[...,None])+.0
old=np.clip(old+.30*np.clip(sh(bare,-3,-2)-bare,0,1)[...,None],0,1)
crack=step(.0,.035,np.abs(octaves(90,16,4,.6)-.5)); old*= (1-.16*(1-crack))[...,None]
# new paint
new=rgb('#0d4157')[None,None]*(1+.10*(octaves(420,26,4,.6)-.5))[...,None]
new=np.clip(new+(.055*np.exp(-((t-.62)/.20)**2)*(.6+.8*octaves(500,40,2)))[...,None],0,1)
# the brushed edge between the two
lineY=634+34*(noise(330,5000)-.5)*2+13*(noise(60,5000)-.5)*2
bristle=octaves(210,3.0,4,.72)-.5
fresh=step(-.10,.10,(Y-lineY)/62+1.15*bristle)
wet=np.exp(-((Y-lineY-26)/20)**2)*fresh
col=old*(1-fresh[...,None])+new*fresh[...,None]*(1-.18*wet[...,None])
save=lambda a,n: Image.fromarray((np.clip(a,0,1)*255+.5).astype('uint8')).save(n)
save(col,'color.png')
s=np.clip(shade/1.16,0,1); save(np.repeat(s[...,None],3,2),'shade.png')
wear=1-.26*bare*(1-fresh); a=(np.clip(wear,0,1)*255).astype('uint8')
Image.merge('RGBA',[Image.new('L',(W,H),0)]*3+[Image.fromarray(a)]).save('wear.png')
