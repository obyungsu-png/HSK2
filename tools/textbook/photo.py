"""Fetch one Pexels photo by its number and save it as a 480×360 JPEG (4:3) for the textbook pages.
Usage: python3 tools/textbook/photo.py <pexels_id> <out.jpg> [fx fy]
  fx fy: where to keep the middle of the crop, 0–1 across and down (default 0.5 0.5). Use it to keep faces in the frame.
Find photos with a web search limited to pexels.com; the number is the last part of the photo page address
(https://www.pexels.com/photo/<words>-<number>/). Pexels photos may be used without credit (pexels.com/license).
Keep the number in PHOTOS (lNN.py) so the source can be found again."""
import sys,io,urllib.request
from PIL import Image

def fetch(pid,out,fx=.5,fy=.5):
    url=f'https://images.pexels.com/photos/{pid}/pexels-photo-{pid}.jpeg?auto=compress&cs=tinysrgb&w=1200'
    data=urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'textbook-photo/1.0'}),timeout=30).read()
    im=Image.open(io.BytesIO(data)).convert('RGB');w,h=im.size;t=4/3
    if w/h>t:
        nw=round(h*t);x=min(max(round(w*fx-nw/2),0),w-nw);im=im.crop((x,0,x+nw,h))
    else:
        nh=round(w/t);y=min(max(round(h*fy-nh/2),0),h-nh);im=im.crop((0,y,w,y+nh))
    im.resize((480,360),Image.LANCZOS).save(out,'JPEG',quality=82,optimize=True,progressive=True)
    return (w,h)

if __name__=='__main__':
    a=sys.argv[1:]
    if len(a) not in (2,4): sys.exit(__doc__)
    size=fetch(int(a[0]),a[1],*(float(x) for x in a[2:4]))
    print(a[1],'from',size)
