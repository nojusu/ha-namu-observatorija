import json, sys
from PIL import Image, ImageDraw
h=json.load(open('house.json')); S=0.5
W,H=int(h['size'][0]*S)+40,int(h['size'][1]*S)+40
im=Image.new('RGB',(W,H),'white'); g=ImageDraw.Draw(im,'RGBA')
P=lambda p:(p[0]*S+20,p[1]*S+20)
cols=[(230,120,90),(90,160,230),(120,200,120),(220,200,80),(180,120,220),(80,200,200),(240,150,200),(160,160,90),(100,130,240),(240,180,100),(130,220,170),(200,100,100),(150,150,220)]
for i,r in enumerate(h['rooms']):
    g.polygon([P(p) for p in r['poly']],fill=cols[i%len(cols)]+(110,),outline=(0,0,0))
for w in h['walls']:
    g.polygon([P(p) for p in w['outer']],fill=(60,60,60))
    for ho in w['holes']: g.polygon([P(p) for p in ho],fill=(255,255,255))
for a,b in h['windows']: g.line([P(a),P(b)],fill=(0,120,255),width=3)
for r in h['rooms']:
    x,y=P(r['label']); g.text((x-20,y-6),f"{r['id']} {r['area_calc']}/{r['area']}",fill='black')
im.save('preview.png')
print(len(h['windows']))
