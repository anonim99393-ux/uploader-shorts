import glob,sys
from PIL import Image,ImageDraw
fs=sorted(glob.glob(sys.argv[1])); c=int(sys.argv[2]); per=int(sys.argv[3]); w=int(sys.argv[4]); h=w*9//16
for p in range(0,len(fs),per):
    q=fs[p:p+per]; im=Image.new('RGB',(c*w,((len(q)+c-1)//c)*h)); d=ImageDraw.Draw(im)
    for i,f in enumerate(q): x,y=(i%c)*w,(i//c)*h; im.paste(Image.open(f).resize((w,h)),(x,y)); d.text((x+4,y+2),f.split('/')[-1][:-4],fill=(255,255,0))
    im.save(f'film/pg{p//per}.png')
