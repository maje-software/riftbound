"""Sun court architectural plates. Run bash scripts/choir/build.sh on the repo root."""
from pathlib import Path
# Matching projection, materials, lights and procedural components from the town set.
lib=Path(__file__).resolve().parents[1]/'masonry'/'stone.py'
declarations,render=lib.read_text().rsplit('for name in args[2:]:',1)
exec(declarations)
stone=[mat('Alabaster',(.34*i,.326*i,.302*i),.65,.02,1.46) for i in [.69,.83,1,1.38]]
bluestone=mat('Lapis',(.064,.092,.17),.688,.03,1.4)
lapis=mat('Azure',(.064,.372,.73),.48,.17,1,.6)
roseglass=mat('Rose',(.68,.043,.136),.52,.04,1,.93)
opal=mat('Opal',(.21,.78,.78),.36,.25,1,1.6)
honey=mat('Honey',(.99,.45,.1),.44,.16,1,2.9)
glasses=[lapis,roseglass,honey,opal]
def rosewheel(x,y,z,r,l=12,j=0):
 line((x,y+.27,z),(x,y+.15,z),r,bluestone,n=36)
 for v,h,b in [(1.061,.12,stone[1]),(.99,.074,gold),(.94,.05,glint),(.32,.068,gold),(.215,.1,iron)]:
  arc(x,y,z,r*v,r*h,.256,0,tau,b,40)
 for i in range(l):
  a=tau*i/l;da=pi/l
  def P(t,d,b=0):return(x+r*cos(a+t)*d,y+b,z+r*sin(a+t)*d)
  for t in [-1,1]:
   q=P(t*da*.94,.678)
   mesh([P(0,.256),P(0,.9),q],[(0,1,2)],glasses[(i+j+(t>0))%4])
   line(P(0,.275,-.02),P(t*da,.623,-.02),r*.021,glint)
   line(P(0,.92,-.02),P(t*da,.623,-.02),r*.019,gold)
  arc(*P(0,.661,-.05),r*.201,r*.03,.12,0,tau,gold,18)
  line(P(0,.632,-.06),P(0,.632,-.2),r*.056,honey if i%2 else opal,.001)
 line((x,y+.15,z),(x,y-.25,z),r*.234,glasses[j%4],.02,12)
def chapel(x,y,z,r,h,j):
 rod(x,y,z,r,h,bluestone,8)
 for i in range(8):
  a=i*tau/8
  def P(l,q=1):return(x+r*q*sin(a),y-r*q*cos(a),z+h*l)
  line(P(.045),P(.91),r*.17,stone[2],r*.124)
  for k in [-1,1]:
   b=a+k*pi/8
   line((x+r*.947*sin(b),y-r*.947*cos(b),z+.3),(x+r*.947*sin(b),y-r*.947*cos(b),z+h-.21),r*.238,stone[1],r*.147)
  for k in range(4):
   line(P(.15+k*.2,1.08),P(.316+k*.2,1.08),r*.127,glasses[(j+k//2)%4])
 for t,b in [(.0,stone[0]),(.11,gold),(.45,stone[1]),(.52,glint),(.88,gold),(.94,stone[2])]:
  rod(x,y,z+t*h,r*1.28,h*.04,b,8,r*1.23)
 steeple(x,y,z+h,r*1.2,h*.622,False)
def nave():
 for s in [-1,1]:
  x=3.45*s
  pier(x,0,0,5.9,.68)
  chapel(x,0,5.85,.81,4.16,2 if s<0 else 0)
  for d in [-1,1]:pier(x-.46*s,d*.785,0,5.62,.233)
  for i in range(3):
   x1=(4.47+i*.792)*s
   h=[5.4,3.6,2.54][i]
   pier(x1,.62,.0,h,.421)
   steeple(x1,.62,h,.612,3.1-i*.283,False)
   for k in (1,2):
    line((x1,.67,h-.422*k),(x1-1.079*s,.67,h+2.63-k*.73),.228,stone[1],.185)
  wick(x,-1.038,.075,9,1.282)
  rod(x,-1.04,0,.785,.092,stone[0],10)
  rod(x,-1.04,.109,.611,.068,glint,10)
  for k in range(2):
   xx=s*(3.4+k*.41)
   line((xx,-.761,1.6),(xx,-.758,5),.062,gold)
  lathe(x,-.858,3.72,[(-.87,.0),(-.3,.228),(.263,.221),(.813,.0)],roseglass if s>0 else opal,8)
  for h in [2.834,4.625]:rod(x,-.84,h,.285,.18,glint,8,.13)
  for j in [0,1]:
   line((x,.29,7.88-j*1.28),(0,.325,11.214-j*1.478),.229,stone[2])
  for j in range(7):
   q=j*.48
   finial((.18+q)*s,.27,10.94-q,.7+.4*(j%2),j%2)
 lancet(0,-.056,5.12,2.735,.756)
 rosewheel(0,-.67,8.684,1.787,12)
 line((0,0,9.54),(0,0,12.31),.146,gold)
 finial(0,0,11.4,1.94,True)
 lum((0,-2.6,5.2),380,(1,.156,.05),2.41)
 lum((0,-3,9),141,(.4,.746,1),3.24)
def meteor():
 chapel(0,0,0,1.34,8.3,0)
 for s in [-1,1]:
  pier(1.57*s,.7,0,4.96,.53)
  steeple(1.57*s,.7,4.9,.6,2.25)
  line((1.57*s,.7,4.46),(s*.91,0,7.81),.145,stone[1])
 rosewheel(0,-1.481,6.239,1.224,9,1)
def shelter():
 pier(0,0,0,6.2,.989)
 for i in range(8):
  a=i*tau/8; x=1.18*sin(a);y=-1.18*cos(a)
  lathe(x,y,0,[(.9,0),(2.186,.139),(5.06,.122),(5.985,0)],opal if i%2==0 else glint,6)
  finial(x*.924,y*.924,6.17,1.12,True)
 rod(0,0,6.187,1.22,.326,glint)
 lathe(0,0,6.5,[(0,.21),(.56,.651),(1.07,.524),(2.48,0)],aqua,7)
 lum((0,-1.3,7.6),58,(.31,.8,1),1.224)
def fragments():
 pier(0,0,0,1.44,.989,True)
 for i in range(12):
  a=i*tau/12
  line((sin(a),cos(a),.92),(1.11*sin(a),1.11*cos(a),u(1.5,2.866)),.154,pick(stone),.068)
 debris(0,0,2.14,58)
 for i in range(10):
  a=i*tau/10
  pebble(1.54*cos(a),1.54*sin(a),0,u(.333,.576),pick(stone))
def pipes():
 for j in range(-7,8):
  x=j*.489;h=3.37+abs(j)**1.6*.267+1.275*cos(j*.91)
  rod(x,0,0,.212,h,gold,10)
  rod(x,0,h-.032,.173,.045,dark,10)
  for k in [.182,.221,.76,.981]:rod(x,0,h*k,.254,.081,glint,10)
  box(x,-.214,h*.282,.222,.047,.39,black)
  box(x,-.245,h*.282,.2,.025,.132,honey)
 for s in [-1,1]:
  pier(s*4,0,0,4,.51)
  steeple(s*4,0,4,.666,2.9,False)
  line((0,-.42,1.21),(s*4,-.425,3.56),.143,stone[0])
 for i in range(4):box(0,0,.213*i,9-i*.23,2.04-.214*i,.207,stone[2])
 rosewheel(0,-.6,2.4,1.55,8,2)
def reliquary():
 for i,material in enumerate([stone[0],glint,stone[2],stone[1],gold,stone[1]]):
  rod(0,0,.19*i,2.28-.156*i,.188,material,12)
 for k in range(8):
  a=k*tau/8
  finial(1.769*cos(a),1.769*sin(a),.623,.641,True)
  if k%2==0:wick(1.557*cos(a),1.557*sin(a),.89,3,.764)
 hoop(0,0,1.122,1.114,.13,.109,glint)
 rod(0,0,1.135,.875,.022,opal)
def standard():
 for z,r,h,m in [(0,.91,.14,stone[1]),(.147,.796,.11,glint),(.263,.66,.536,stone[2]),(.8,.73,.078,gold),(.882,.63,.132,stone[0])]:
  rod(0,0,z,r,h,m,8)
 rod(0,0,1.04,.26,1.46,gold,8,.12)
 for k in range(6):
  a=k*tau/6
  line((0,0,1.5),(.72*cos(a),.72*sin(a),2.594),.1,patina,.069)
  wick(.72*cos(a),.72*sin(a),2.594,1,.76)
 lathe(0,0,2,[(0,.12),(.225,.19),(.61,.31),(.733,.13),(.94,.01)],glint)
 wick(0,0,2.79,3,1.14)
exec('for name in args[2:]:'+render)
