# Slepí snímky do jedné mřížky: python3 tools/sheet.py výstup sloupce šířka soubor…
import sys
from PIL import Image
o,c,w=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); ims=[Image.open(f).convert('RGB') for f in sys.argv[4:]]
ims=[i.resize((w,int(i.height*w/i.width)),Image.LANCZOS) if i.width!=w else i for i in ims]; h=max(i.height for i in ims); r=-(-len(ims)//c)
s=Image.new('RGB',(w*c,h*r)); [s.paste(im,((k%c)*w,(k//c)*h)) for k,im in enumerate(ims)]; s.save(o)
