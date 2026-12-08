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
