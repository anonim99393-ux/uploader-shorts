from PIL import Image,ImageDraw
im=Image.new('RGBA',(720,170),(0,0,0,0)); d=ImageDraw.Draw(im)
for i,n in enumerate(('1f44d','1f4ac','2197-fe0f','1f514')):
    x=15+i*180; d.ellipse((x,10,x+150,160),fill=(18,14,40,215),outline=(255,200,63,255),width=6); e=Image.open(f'ico/package/img/twitter/64/{n}.png').convert('RGBA').resize((86,86),Image.LANCZOS); im.alpha_composite(e,(x+32,42))
im.save('ico/row.png')
