import sys,os
from PIL import Image,ImageDraw,ImageFont
out=sys.argv[1];fs=sys.argv[2:]
tw,th=900,506;cols=2
rows=(len(fs)+cols-1)//cols
S=Image.new('RGB',(tw*cols,(th+30)*rows),(30,30,30));d=ImageDraw.Draw(S)
f=ImageFont.truetype('C:/Windows/Fonts/arial.ttf',20)
for i,p in enumerate(fs):
  im=Image.open(p).convert('RGB').resize((tw,th))
  g=ImageDraw.Draw(im)
  for k in range(1,10):
    c=(255,255,0) if k==5 else (255,80,80)
    g.line([(tw*k/10,0),(tw*k/10,th)],fill=c,width=1);g.line([(0,th*k/10),(tw,th*k/10)],fill=c,width=1)
    g.text((tw*k/10+2,2),str(k),fill=(255,255,0),font=f);g.text((2,th*k/10+2),str(k),fill=(255,255,0),font=f)
  x,y=(i%cols)*tw,(i//cols)*(th+30)
  S.paste(im,(x,y+30));d.text((x+5,y+5),os.path.basename(p),fill=(255,255,255),font=f)
S.save(out,quality=88)
