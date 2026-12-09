from PIL import Image, ImageFilter
from pathlib import Path
src=Path('public/assets/words/lisa-20261127.webp')
im=Image.open(src).convert('RGBA')
im.thumbnail((384,384))
a=im.getchannel('A')
# The library artwork is transparent; preserve its exact visible outer boundary.
if a.getextrema()[0] == 255:
    raise RuntimeError('Demo artwork must have a transparent background')
m=a.point(lambda p:255 if p>60 else 0)
outer=m.filter(ImageFilter.MaxFilter(5))
inner=m.filter(ImageFilter.MinFilter(5))
from PIL import ImageChops
edge=ImageChops.subtract(outer,inner)
out=Image.new('RGBA',im.size,(56,49,39,0));out.putalpha(edge)
out.save('workshops/settings-gui/outline.webp','WEBP',lossless=True)

# Paper001 by ambientCG (CC0): actual material maps, not the old game background.
# Neutral micro-relief, with the theme tint and large-scale illumination applied in CSS.
import io, zipfile, urllib.request, time
from PIL import ImageOps, ImageStat, ImageChops, ImageEnhance
url='https://ambientcg.com/get?file=Paper001_1K-JPG.zip'
for attempt in range(3):
    try:
        req=urllib.request.Request(url,headers={'User-Agent':'Zabavograd material preparation/1.0'})
        with urllib.request.urlopen(req,timeout=45) as response:
            data=response.read(25_000_001)
        if len(data)>25_000_000:raise ValueError('Paper001 archive too large')
        with zipfile.ZipFile(io.BytesIO(data)) as z:
            def load_map(suffix):
                name=next(n for n in z.namelist() if n.lower().endswith(suffix.lower()+'.jpg'))
                return Image.open(io.BytesIO(z.read(name))).convert('RGB')
            diffuse=load_map('_Color')
            normal=load_map('_NormalGL')
        break
    except Exception:
        if attempt==2:raise
        time.sleep(3)
diffuse=diffuse.convert('L')
diffuse.thumbnail((1536,1536),Image.Resampling.LANCZOS)
normal=normal.resize(diffuse.size,Image.Resampling.LANCZOS)
# Remove large-scale colour/shadows from the diffuse map; retain fibres and use
# the normal map for a subtle upper-left raking-light response.
detail=ImageChops.subtract(diffuse,diffuse.filter(ImageFilter.GaussianBlur(12)),scale=1,offset=128)
nx,ny,nz=normal.split()
relief=ImageChops.add(ImageChops.invert(nx),ny,scale=2)
detail_mean=ImageStat.Stat(detail).mean[0]
relief_mean=ImageStat.Stat(relief).mean[0]
paper=Image.new('L',diffuse.size)
paper.putdata([max(170,min(255,round(243+1.65*(d-detail_mean)+.48*(r-relief_mean)))) for d,r in zip(detail.getdata(),relief.getdata())])
paper.save('workshops/settings-gui/paper-grain.webp','WEBP',quality=94)
print('PAPER_SOURCE ambientCG Paper001 CC0',paper.size,'range',paper.getextrema(),'stddev',round(ImageStat.Stat(paper).stddev[0],3))
# Source colours remain unchanged. Report alpha and chroma for the preview illustration.
opaque=im.getchannel('A').point(lambda v:255 if v>=245 else 0)
hsv=im.convert('RGB').convert('HSV')
print('ILLUSTRATION_SOURCE',src,'alpha extrema',im.getchannel('A').getextrema(),'opaque pixels',opaque.histogram()[255],'mean opaque saturation',round(ImageStat.Stat(hsv.getchannel('S'),opaque).mean[0],2))

# Transparent fibre relief: pixels only darken/lighten locally; no grey sheet
# is composited over a saturated card colour. Use the same material on tabs.
fibres=Image.new('RGBA',detail.size)
pixels=[]
for d,r in zip(detail.getdata(),relief.getdata()):
    v=1.5*(d-detail_mean)+.5*(r-relief_mean)
    c=255 if v>=0 else 0
    pixels.append((c,c,c,min(52,round(abs(v)*1.5))))
fibres.putdata(pixels)
fibres.save('workshops/settings-gui/paper-relief.webp','WEBP',lossless=True)
print('PAPER_RELIEF_ALPHA',fibres.getchannel('A').getextrema())

# A separate signed pencil/paper microtexture for cards, at the scale of a card.
# Light and dark marks have transparent alpha: the selected pigment is retained.
import random, math
from PIL import ImageDraw
rng=random.Random(238)
S=512
grain=Image.new('L',(S,S))
grain.putdata([max(0,min(255,round(rng.gauss(128,25)))) for _ in range(S*S)])
coarse=Image.new('L',(128,128))
coarse.putdata([max(0,min(255,round(rng.gauss(128,30)))) for _ in range(128*128)])
grain=Image.blend(grain,coarse.resize((S,S),Image.Resampling.BICUBIC),.47)
strokes=Image.new('L',(S,S),128)
draw=ImageDraw.Draw(strokes)
for _ in range(9000):
    x,y=rng.randrange(S),rng.randrange(S)
    length=rng.randint(3,11)
    tone=rng.choice([90,101,111,145,154,164])
    draw.line((x,y,x+length,y+round(length*.55)),fill=tone,width=1)
grain=Image.blend(grain,strokes,.48)
material=Image.new('RGBA',(S,S))
material.putdata([(255 if v>=128 else 0,)*3+(min(88,round(abs(v-128)*3.1)),) for v in grain.getdata()])
material.save('workshops/settings-gui/card-pencil.webp','WEBP',lossless=True)
# Fine horizontal grain for wooden window frames only, repeatable in both axes.
wood=Image.new('RGBA',(640,160))
phases=[rng.random()*math.tau for _ in range(3)]
wood.putdata([(255 if v>=0 else 0,)*3+(min(63,round(abs(v)*2.2)),) for y in range(160) for x in range(640) for v in [10*math.sin(math.tau*y/160*15+1.1*math.sin(math.tau*x/640+phases[0]))+6*math.sin(math.tau*y/160*39+.5*math.sin(math.tau*x/640*2+phases[1]))+3*math.sin(math.tau*y/160*61+phases[2])]])
wood.save('workshops/settings-gui/window-wood.webp','WEBP',lossless=True)
print('CARD_PENCIL_ALPHA',material.getchannel('A').getextrema(),'WOOD_ALPHA',wood.getchannel('A').getextrema())
