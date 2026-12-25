# Bogen aus mehreren Bildern: python zeig.py ziel.png hoehe name...
import sys
from PIL import Image
h=int(sys.argv[2]); im=[Image.open('bilder/'+n+'.png').convert('RGBA') for n in sys.argv[3:]]; im=[i.resize((round(i.width*h/i.height),h)) for i in im]
W=Image.new('RGB',(sum(i.width for i in im),h),'#9CC77A'); x=0
for i in im: W.paste(i,(x,0),i); x+=i.width
W.save('bilder/'+sys.argv[1])
