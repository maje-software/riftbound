"""Build the flooded pier and sea lantern. Run bash scripts/crown/build.sh in the project root."""
from pathlib import Path
import sys
# Share the camera, bevels and physically based material library of the open world.
source = (Path(__file__).parent.parent/'masonry'/'stone.py').read_text()
common,driver=source.split('for name in args[2:]:',1)
exec(common)
slates=[mat('Wet granite',(.122*k,.176*k,.194*k),.5,.06,3) for k in [.64,.82,.93,1.04,1.17]]
turquoise=mat('Bioflame',(.037,.78,.61),.34,.08,1,2.3)
def span():
 # Five stone courses with narrow bronze channels between iron expansion joints.
 box(0,0,-.24,20,7.9,.22,dark)
 for i in range(10):
  x=-9+i*2
  for j in range(-2,3):
   y=j*1.35
   box(x,y,-.02,1.96,1.32,u(.089,.113),pick(slates),.053)
  for s in [-1,1]:
   y=s*3.64
   box(x,y,0,1.97,.54,.15,verd)
   for d in [-1,1]:box(x,y+.24*d,.144,1.96,.044,.031,gold)
   for d in [-1,1]:
    line((x,y-s*.99,.112),(x+.868*d,y-s*.43,.112),.023,gold)
   for v in (-.85,.85):
    rod(x+v,y,.143,.067,.08,glint,8)
   line((x-.71,y,.136),(x+.71,y,.136),.053,black)
   line((x-.71,y,.16),(x+.71,y,.16),.026,gem)
   for d in [-1,1]:
    line((x,y,.19),(x+d*.32,y,.18),.082,glint,.003)
  if i%2==1:
   hoop(x,0,.097,.421,.047,.023,patina,32)
   for d in [-1,1]:line((x+.21,0,.14),(x-.12,d*.255,.14),.055,gold,.054)
 for i in range(-8,9,2):
  for s in [-1,1]:
   y=s*3.65
   rod(i,y,.142,.43,.07,patina,8,.37)
   rod(i,y,.21,.32,.053,glint,8,.29)
   rod(i,y,.262,.27,.08,verd,8,.25)
   lathe(i,y,.34,[(0,.155),(.094,.14),(.16,.032)],gem,8)
def lantern():
 for v,r,h,c in [(0,1.65,.22,black),(.22,1.47,.22,gold),(.44,1.39,.38,slates[2]),(.82,1.29,.18,glint),(1,1.23,.36,iron)]:
  rod(0,0,v,r,h,c,10)
 pier(0,0,1.14,3.18,.96)
 for i in range(8):
  t=tau*i/8
  dx,dy=cos(t),sin(t)
  x,y=dx*1.08,dy*1.08
  rod(x,y,1.25,.19,2.78,verd,8,.14)
  rod(x,y,1.26,.22,.37,glint)
  rod(x,y,3.72,.19,.45,gold)
  rod(x,y,1.88,.07,1.7,gem,6)
  a=(1.27*dx,1.27*dy,4.9);b=(1.67*dx,1.67*dy,5.77);e=(2.06*dx,2.06*dy,7.36)
  line((dx,dy,3.4),a,.23,gold,.21)
  line(a,b,.27,verd,.21)
  line(b,e,.22,gold,.017)
  line(b,(dx*1.29,dy*1.29,6.94),.134,glint,.012)
  rod(*b,.24,.09,glint)
 rod(0,0,4.36,1.39,.21,gold,10,1.47)
 rod(0,0,4.54,1.48,.08,glint,10)
 rod(0,0,4.62,1.48,.59,verd,10,1.2)
 rod(0,0,5.21,1.22,.097,glint,10)
 hoop(0,0,5.3,1.14,.11,.16,patina,32)
 lathe(0,0,5.4,[(0,.29),(.83,.64),(2.63,0)],turquoise,7)
 lum((0,-1,6.4),117,(.09,.98,.9),.72)
 for s in [-1,1]:
  line((s*1.1,-1.2,4.3),(0,-1.53,2.95),.049,gold)
  line((s*.89,-1.2,4.3),(0,-1.52,3.25),.044,glint)
 lathe(0,-1.5,3.72,[(-.53,.05),(0,.31),(.52,.006)],gem,6)
exec('for name in args[2:]:'+driver)
