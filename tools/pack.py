"""Denoises the bakes and packs them for the web. RANGE and GAMMA must match src/viewer/baked.ts."""
import sys, os, json, numpy as np
from PIL import Image
src,b,out=sys.argv[1:4]; modes=sys.argv[4].split(',') if len(sys.argv)>4 else ['day','night']; RANGE,GAMMA=6.0,3.0; os.makedirs(out,exist_ok=True)
enc=lambda a:(np.clip(a/RANGE,0,1)**(1/GAMMA)*255+.5).astype(np.uint8)
S=json.load(open(src+'/scene.json')); raw=np.fromfile(src+'/geo.bin',dtype=np.float32)
P=[];K=0
for i,p in enumerate([q for q in S['parts'] if q['vlit']]):
    n=p['n'];o=p['off']//4; P.append(np.column_stack([np.full(n,i),np.round(raw[o:o+3*n].reshape(-1,3)*400),np.round(raw[o+3*n:o+6*n].reshape(-1,3)*2)]).astype(np.int32))
_,inv=np.unique(np.concatenate(P),axis=0,return_inverse=True); inv=inv.ravel(); cnt=np.bincount(inv)
for m in modes:
    f=f'{b}/v-{m}.npy'
    if os.path.exists(f):
        v=np.nan_to_num(np.load(f).astype(np.float64)); w=np.stack([np.bincount(inv,v[:,c])/cnt for c in range(3)],1)
        # corners buried inside a neighbouring part bake to black: borrow light from the visible corners around them
        tri=inv.reshape(-1,3); lim=.02 if m=='day' else .006
        for _ in range(3):
            lum=w.mean(1); dark=lum<lim; s=np.zeros_like(w); n=np.zeros(len(w))
            for a in range(3):
                for b_ in range(3):
                    if a!=b_: k=dark[tri[:,a]]&~dark[tri[:,b_]]; np.add.at(s,tri[k,a],w[tri[k,b_]]); np.add.at(n,tri[k,a],1)
            k=n>0; w[k]=s[k]/n[k,None]*.85
        w=w[inv]; enc(w).tofile(f'{out}/irr-{m}.bin'); print(m,'corners',len(v),'mean',v.mean(0).round(3),'p99',np.percentile(v,99).round(2))
    f=f'{b}/lm-{m}.npy'
    if os.path.exists(f):
        import pyoidn; a=np.nan_to_num(np.load(f).astype(np.float32)); a=np.ascontiguousarray(a); d=pyoidn.denoise(a,filter_type='RTLightmap') if 'filter_type' in pyoidn.denoise.__code__.co_varnames else None
        if d is None: raise SystemExit('lightmap filter unavailable')
        # outer party-wall faces: strips where a slab edge was flush with the wall baked to black
        d=np.array(d); N=d.shape[0]
        for q in S['parts']:
            if not q.get('uv1') or q['mat']!='white': continue
            n=q['n'];o=q['off']//4; X=raw[o:o+3*n].reshape(-1,6,3); U=raw[o+8*n:o+10*n].reshape(-1,6,2)
            for x,u in zip(X,U):
                e=x[:,0]
                if np.ptp(e)>1e-4 or min(abs(e[0]),abs(e[0]-8))>1e-3: continue
                a0,b0=np.floor(u.min(0)*N).astype(int); a1,b1=np.ceil(u.max(0)*N).astype(int); r=d[b0-1:b1+1,a0-1:a1+1]; l=r.mean(2); md=np.percentile(l,70)
                if md>.01: r[l<.55*md]=np.median(r[l>=.55*md],axis=0)
        im=Image.fromarray(enc(np.asarray(d))[::-1]); im.save(f'{out}/lm-{m}-4k.webp',quality=86,method=5); im.resize((2048,2048),Image.LANCZOS).save(f'{out}/lm-{m}-2k.webp',quality=86,method=5); print(m,'lm p50/99',np.percentile(d,[50,99]).round(3))
json.dump({f:os.path.getsize(f'{out}/{f}') for f in os.listdir(out) if not f.endswith('json')},open(out+'/sizes.json','w'))
