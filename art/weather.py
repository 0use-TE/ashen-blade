"""Combine the CC0 surfaces into compact material maps for offline use."""
from PIL import Image,ImageDraw,ImageFilter
import numpy as np,random
random.seed(39)
rng=np.random.default_rng(39)
def byte(d):return Image.fromarray(np.clip(d,0,255).astype('uint8'))
def gray(f):
    return np.asarray(Image.open(f).convert('L').resize((1024,1024))).astype('f')
def norm(d,amp):
    return (d-d.mean())/d.std()*amp+128
def noise(n):return np.asarray(Image.fromarray(rng.normal(0,1,(n,n)).astype('f')).resize((1024,1024),Image.Resampling.BICUBIC))
field=noise(7)*13+noise(22)*14+noise(80)*10+noise(308)*9
metal=byte(norm(gray('rusty_metal_03_diff_1k.jpg'),44)+field)
d=ImageDraw.Draw(metal)
u=random.uniform
for j in range(1300):
    x,y=u(0,1024),u(0,1024)
    a=u(-1.1,1.1)
    for k in range(random.randint(1,5)):
        x+=u(-7,7);y+=u(-6,6);r=u(2,42)
        d.line((x,y,x+np.cos(a)*r,y+np.sin(a)*r),random.randint(55,243),1)
leather=byte(norm(gray('brown_leather_albedo_1k.jpg'),34)+field)
cloth=byte(norm(gray('denim_fabric_05_diff_1k.jpg'),23)+field*1.43)
Image.merge('RGB',(metal,leather,cloth)).save('patina.jpg',quality=92,subsampling=0)
d=ImageDraw.Draw(cloth)
for i in range(1024):
    h=int(895+42*np.sin(i/166)+38*np.sin(i/32)+34*np.sin(i/14)+14*np.sin(i/3)+u(0,41))
    d.line((i,h,i,1024),0,1)
for i in range(225):
    x,y=u(0,1024),1024-500*random.random()**3
    d.polygon([(x,y),(x+u(1,14),y+u(5,41)),(x+u(-5,12),y+u(16,160))],0)
cloth.save('rags.jpg',quality=92)
rock=np.array(Image.open('monastery_stone_floor_diff_2k.jpg')).astype('f')
ao=np.array(Image.open('monastery_stone_floor_arm_1k.jpg').resize((2048,2048))).astype('f')[:,:,0]/255
v=rock.mean(axis=2,keepdims=True)
byte((v*.82+rock*.18)*ao[:,:,None]**.7*1.48).save('courtyard.jpg',quality=92)
Image.open('monastery_stone_floor_nor_gl_2k.jpg').resize((1536,1536),Image.Resampling.LANCZOS).save('courtyardN.jpg',quality=91)

