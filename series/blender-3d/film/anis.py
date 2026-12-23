import sys,glob
from PIL import Image,ImageDraw
for r in range(3):
    fs=[f for f in sorted(glob.glob('film/ani/*.jpg')) if int(f.split('/')[-1][:3])*3//216==r]
    im=Image.new('RGB',(9*214,8*120)); d=ImageDraw.Draw(im)
    for f in fs:
        i=int(f.split('/')[-1][:3])-72*r; x,y=i%9*214,i//9*120; im.paste(Image.open(f).resize((214,120)),(x,y)); d.text((x+4,y+2),f.split('/')[-1][:-4],fill=(255,255,0))
    im.save(f'film/ani_{r}.png')
