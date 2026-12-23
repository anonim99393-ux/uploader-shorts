import sys,glob,os
from PIL import Image,ImageDraw
fs=sorted(glob.glob(sys.argv[1])) ; c=int(sys.argv[3]); w=int(sys.argv[4]); h=w*9//16
im=Image.new('RGB',(c*w,((len(fs)+c-1)//c)*h)); d=ImageDraw.Draw(im)
for i,f in enumerate(fs): x,y=(i%c)*w,(i//c)*h; im.paste(Image.open(f).resize((w,h)),(x,y)); d.text((x+6,y+4),os.path.basename(f)[:-4],fill=(255,255,0))
im.save(sys.argv[2])
