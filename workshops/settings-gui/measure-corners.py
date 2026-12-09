"""Measure original Plotcaster PNG alpha in memory; publish only numeric metadata.
One canonical corner mirrored 4 ways; target is common to all measurable motifs.
Coordinates match card preview SVG (240x240 face, inner field rect 22,22,196,196,r19; area denominator outer silhouette).
No third-party source files or transformed artwork are saved to the repository.
"""
import json, io, urllib.request, concurrent.futures, math
from pathlib import Path
from PIL import Image, ImageDraw, ImageChops, ImageOps, ImageStat
here=Path(__file__).parent
config=json.loads((here/'card-themes.json').read_text())
N=3
clip=Image.new('L',(240*N,240*N))
ImageDraw.Draw(clip).rounded_rectangle((4*N,4*N,236*N-1,236*N-1),radius=31*N,fill=255)
area=sum(i*n for i,n in enumerate(clip.histogram()))/255
clip=Image.new('L',(240*N,240*N))
ImageDraw.Draw(clip).rounded_rectangle((22*N,22*N,218*N-1,218*N-1),radius=19*N,fill=255)
def measure(item):
    key,(label,slug,root)=item
    url='https://www.plotcaster.com/svg/'+slug+'.png'
    try:
        req=urllib.request.Request(url,headers={'User-Agent':'Zabavograd design preview/1.0'})
        with urllib.request.urlopen(req,timeout=12) as res:
            data=res.read(16_000_001)
        if len(data)>16_000_000: raise ValueError('image too large')
        im=Image.open(io.BytesIO(data)).convert('RGBA')
        a=im.getchannel('A')
        box=a.getbbox()
        if not box or a.getextrema()[0]==255: raise ValueError('transparent original required')
        cropped=a.crop(box)
        # When source does not document orientation, infer corner from the ink centroid.
        if root=='auto':
            cx,cy=ImageStat.Stat(cropped).mean[0],0
            tiny=cropped.resize((96,96),Image.Resampling.BOX)
            vals=list(tiny.getdata()); total=sum(vals)
            cx=sum(v*(i%96+.5) for i,v in enumerate(vals))/total
            cy=sum(v*(i//96+.5) for i,v in enumerate(vals))/total
            root=('t' if cy<=48 else 'b')+('l' if cx<=48 else 'r')
        if root[1]=='r':cropped=ImageOps.mirror(cropped)
        if root[0]=='b':cropped=ImageOps.flip(cropped)
        inset=28 if key=='snow' else 24
        def coverage(size):
            w,h=cropped.size; ratio=size*N/max(w,h)
            mask=Image.new('L',clip.size)
            mask.paste(cropped.resize((max(1,round(w*ratio)),max(1,round(h*ratio))),Image.Resampling.LANCZOS),(inset*N,inset*N))
            a=ImageChops.multiply(mask,clip)
            return 400*sum(i*n for i,n in enumerate(a.histogram()))/255/area
        return key,dict(width=im.width,height=im.height,bbox=list(box),root=root,inset=inset,maximum=coverage(62)),coverage
    except Exception as e:
        print('UNMEASURED',key,str(e))
        return key,dict(error=str(e)[:200],root=root if root!='auto' else 'tl'),None
with concurrent.futures.ThreadPoolExecutor(max_workers=5) as pool:
    results=list(pool.map(measure,config['motifs'].items()))
measured=[m['maximum'] for _,m,f in results if f]
# The ornament is inside the inner rounded contour, not the outer frame.
# 24+62=86; the centre remains clear; equal alpha coverage is recalculated.
target=min([2.24]+measured) if measured else None
out={}
for key,m,f in results:
    if f:
        lo,hi=0,62
        for _ in range(13):
            mid=(lo+hi)/2
            if f(mid)<target:lo=mid
            else:hi=mid
        size=round((lo+hi)/2,3)
        m.update(size=size,coverage=round(f(size),4))
        assert abs(m['coverage']-target)<.10
        print('MEASURED',key,'root',m['root'],'size',size,'coverage',m['coverage'])
    out[key]=m
(here/'card-metrics.json').write_text(json.dumps({'target':target,'motifs':out,'complete':len(measured)==len(results),'measured':len(measured),'total':len(results)},ensure_ascii=False,indent=2))
# Procedural, neutral grain across a whole card: no repeating tiles or blue cast.
import random
rng=random.Random(23)
grain=Image.new('L',(512,512))
grain.putdata([max(0,min(255,round(rng.gauss(234,7)))) for _ in range(512*512)])
for scale,strength in [(32,.22),(128,.25)]:
    layer=Image.new('L',(scale,scale));layer.putdata([max(0,min(255,round(rng.gauss(230,20)))) for _ in range(scale*scale)])
    grain=Image.blend(grain,layer.resize(grain.size,Image.Resampling.BICUBIC),strength)
grain.save(here/'card-grain.webp','WEBP',quality=92)
