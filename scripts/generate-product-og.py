"""Optional design maintenance tool (Pillow + Node + local fonts, not required for Vite).
Uses the approved logo and existing product photographs. Output JPEGs are committed.
Run from the project root: python scripts/generate-product-og.py
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageOps
import subprocess, json, os
root = Path(__file__).resolve().parent.parent
products = json.loads(subprocess.check_output(['node','--input-type=module','-e',"import {products,minPrice,packDescription} from './src/data/products.js';console.log(JSON.stringify(products.map(p=>({...p,min:minPrice(p),pack:packDescription(p)}))))"],cwd=root))
out = root/'public/og'; out.mkdir(exist_ok=True)
serif = os.environ.get('OG_SERIF_FONT','/usr/share/fonts/truetype/ebgaramond/EBGaramond12-Regular.ttf')
sans = os.environ.get('OG_SANS_FONT','/usr/share/fonts/truetype/lato/Lato-Regular.ttf')
bold = os.environ.get('OG_BOLD_FONT','/usr/share/fonts/truetype/lato/Lato-Bold.ttf')
def font(path, size): return ImageFont.truetype(path,size)
logo = Image.open(root/'public/branding/logo-horizontal.png').convert('RGBA')
logo = logo.crop(logo.getbbox()); logo.thumbnail((242,100),Image.Resampling.LANCZOS)
for p in products:
    im = Image.new('RGB',(1200,630),'#F9F5ED'); d = ImageDraw.Draw(im)
    d.rectangle((22,22,1177,607),outline='#D2B598',width=1)
    # Left editorial panel, right original product photo in a framed crop.
    photo = Image.open(root/'public'/p['image'].lstrip('/')).convert('RGB')
    # Use contain for very tall originals (DIY, rotis), keeping the whole product visible.
    if photo.height/photo.width>1.3:
        photo = ImageOps.contain(photo,(536,540),Image.Resampling.LANCZOS)
        d.rectangle((628,45,1154,585),fill='#EADAC5')
        im.paste(photo,(628+(526-photo.width)//2,45+(540-photo.height)//2))
    else:
        photo = ImageOps.fit(photo,(526,540),Image.Resampling.LANCZOS,centering=(.5,.5))
        im.paste(photo,(628,45))
    im.paste(logo,(61,51),logo)
    d.line((62,164,561,164),fill='#C68A49',width=2)
    d.text((62,188),'S H A R E   A   D E L I G H T',font=font(bold,15),fill='#85543B')
    # Wrap the actual product name at word boundaries; fit the longest names.
    size=70
    while True:
        f=font(serif,size); lines=[]; line=''
        for word in p['name'].split():
            candidate=(line+' '+word).strip()
            if d.textlength(candidate,font=f)>505 and line: lines.append(line); line=word
            else: line=candidate
        lines.append(line)
        if len(lines)<=3 and max(d.textlength(x,font=f) for x in lines)<=505 and len(lines)*size*.92<=207: break
        size-=2
    y=229
    for line in lines:
        d.text((60,y),line,font=f,fill='#5B3826',anchor='lt'); y+=int(size*.93)
    amount='Price on request' if p['min'] is None else ('From ' if p.get('variants') else '')+f"R{p['min']}"
    d.text((63,455),amount,font=font(serif,43),fill='#5B3826',anchor='lt')
    unit='Pack size to confirm' if p['min'] is None else f"Advertised per {p['pack']}"
    d.text((64,510),unit,font=font(sans,18),fill='#68564D',anchor='lt')
    d.text((64,548),'Halaal  ·  Enquire for availability & current price',font=font(sans,16),fill='#68564D',anchor='lt')
    im.save(out/(p['id']+'.jpg'),quality=90,optimize=True,subsampling=0)
print(f'Created {len(products)} 1200 × 630 product previews in {out}')
