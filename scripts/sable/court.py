"""Render ironwork, worn marble, alabaster, bronze and ash. Run scripts/sable/build.sh."""
import os
D=os.path.dirname(os.path.abspath(__file__))
# Reuse the same orthographic projection, physically shaded material library and anchor writer as the towns.
tools=open(os.path.join(D,'../masonry/stone.py')).read().split('for name in args[2:]:')
exec(tools[0])
sun.data.color=(.89,.91,1)
bg.inputs[0].default_value=(.35,.365,.67,1)
sc.cycles.samples=int(args[1])
obs=[mat('Night marble',(.059*v,.051*v,.094*v),.6,.04,1.17) for v in [.6,.75,.89,1,1.04,1.3]]
rosemetal=mat('Pale electrum',(.62,.431,.251),.45,.69,1.2)
lilac=mat('Amethyst',(.353,.073,.5),.33,.15,2,1.1)
rune=mat('Cold flame',(.05,.6,.93),.34,.2,1,1.49)
limestone=mat('Dusk bone',(.528,.42,.368),.59,.08,1.54)
shroud=mat('Ash velvet',(.16,.018,.044),.87,0,2)
def fin(x,y,h,r,s):
 lathe(x,y,0,[(0,r),(.16*h,r),(.18*h,.78*r),(.44*h,.82*r),(.47*h,.61*r),(.66*h,.77*r),(.82*h,.52*r),(h,0)],pick(obs),7)
 for k in [.143,.435,.62]:
  lathe(x,y,0,[(k*h,r*(1.02 if k<.3 else .89)),((k+.02)*h,r*.83)],rosemetal,7)
 line((x,y-r*.75,h*.48),(x+s*.05,y-r*.63,h*.79),.068,rune,.009)
def dais():
 n=16
 lathe(0,0,-.14,[(0,9.94),(.17,10)],black,128)
 # Broken sectors run inwards to an eclipse cast in bronze.
 for j,(r0,r1,segments) in enumerate([(0,1.25,8),(1.26,2.05,24),(2.06,2.37,24),(2.38,3.96,32),(3.97,4.47,48),(4.48,5.8,48),(5.81,7.24,48),(7.25,8.77,64),(8.78,9.18,64),(9.19,9.73,80),(9.74,10,96)]):
  for i in range(segments):
   a=tau*(i+(.5 if j%2 else 0))/segments
   poly=[]
   for r,d in [(r0,1),(r1,-1)]:
    for u0 in range(4):
     b=a+d*(u0/3-.5)*(tau/segments-.0025)
     poly.append((r*cos(b),r*sin(b)))
   slab(poly,0,u(.103,.15),pick(obs) if j not in (2,4,8,10) else pick(stone[:2]),.022)
 for k in [1.26,1.96,2.37,4.45,8.77,9.1,9.73,9.97]:hoop(0,0,.117,k,.025 if k<7 else .044,.048,patina if k in (1.26,8.77,9.1) else gold,160)
 for i in range(n):
  a=tau*i/n
  def polar(r,b):return (r*sin(b),r*cos(b))
  for j in [-1,1]:
   rr=8.29 if i%4==0 else 7.3 if i%2==0 else 4.93
   v=[polar(rr,a),polar(3.03,a+.13*j),polar(2.41,a+.065*j),polar(3.42,a+.042*j)]
   slab(v,.117,.17,patina if j==1 else iron,.01)
   line((*v[0],.172),(*v[1],.172),.023,rosemetal)
   b=a+.192*j
   slab([polar(8.82,b),polar(8.97,b+.016),polar(9.08,b),polar(8.97,b-.016)],.121,.19,lilac if i%2==0 else rosemetal,.016)
 for i in range(44):
  a=tau*i/44
  line((1.5*cos(a),1.5*sin(a),.167),(1.84*cos(a),1.84*sin(a),.167),.023,rosemetal,.035)
 for i in range(250):
  a=u(-pi,pi);r=u(9.78,10.17)
  rod(cos(a)*r,sin(a)*r,.035,u(.02,.21),u(.06,.172),pick(obs),5)
def tribunal():
 for i in range(11):
  x=(i-5)*1.48;y=-x*x*.05;h=4.93-abs(i-5)*.54
  box(x,y,.02,1.46,2.41,h,pick(obs))
  for z in [.33,.51,h-.64,h]:
   box(x,y,z,1.56,2.59,.12,stone[0])
  fin(x+.64,y-1.28,h+u(.3,2.2),.29,1)
  if abs(i-5)>1:
   line((x-.51,y-1.25,h-.46),(x+.51,y-1.25,h-.46),.043,rosemetal)
   mesh([(x-.46,y-1.31,h-.47),(x+.46,y-1.31,h-.47),(x+.4,y-1.35,.82),(x,y-1.35,.45),(x-.4,y-1.35,.82)],[(0,1,2,3,4)],shroud)
   line((x,y-1.38,h-.61),(x,y-1.38,.71),.054,gold,.006)
 for i in [1,-1]:
  x=1.62*i
  pier(x,-2.05,0,5.11,.45);finial(x,-2.05,5.24,1.55,True)
  for k in range(7):
   a=k*.201
   arc(0,-2.4,5.5,1.43,.28,.37,pi*.5+i*a,pi*.5+i*(a+.181),pick(obs),5)
  for j in range(7):
   line((i*(.81+j*.04),-2.41,3.91-j*.38),(i*(2.1+j*.68),-2.73-j*.24,7.26-j*.52),.32,rosemetal if j in (0,5) else iron,.004,6)
 for r,w,m in [(1.12,.19,glint),(1.32,.065,rosemetal),(.93,.08,lilac),(.83,.076,patina)]:arc(0,-2.52,4.74,r,w,.23,0,tau,m,54)
 for j in range(16):
  a=tau*j/16
  line((cos(a)*1.39,-2.53,4.74+sin(a)*1.39),(cos(a)*1.78,-2.53,4.74+sin(a)*1.78),.093,gold,.006)
 for r,h,col in [(.73,1.39,rosemetal),(.53,1.02,lilac),(.23,.65,rune)]:
  mesh([(0,-2.7,4.74+h),(-r,-2.7,4.74),(0,-2.7,4.74-h),(r,-2.7,4.74),(0,-2.94,4.74)],[(0,1,4),(1,2,4),(2,3,4),(3,0,4)],col)
 for i in range(6):box(0,-3.5+i*.22,.17*i,5.7-.53*i,.63,.21,pick(obs))
def pylon():
 for i in [-1,1]:fin(i*.68,0,4.81,.33,i)
 fin(0,.4,6,.72,1)
 for r,h,m in [(1.31,.4,black),(1.22,.5,patina),(1.16,.7,stone[0])]:rod(0,0,0,r,h,m,8)
 lathe(0,-.67,.65,[(0,.72),(.42,.45),(1.16,.39),(1.31,.95),(1.55,1)],iron,12)
 lathe(0,-.67,2.08,[(0,1.09),(.12,1.09),(.19,.85)],gold,12)
 lathe(0,-.67,2.25,[(0,.79),(.12,.52),(.76,0)],lilac,12)
 for j in range(8):
  a=tau*j/8;x=.76*cos(a);y=-.67+.76*sin(a)
  line((x,y,1.87),(x*1.36,y,2.77),.124,rosemetal,.008)
def pillar():
 for k in range(6):
  a=tau*k/6
  fin(1.12*cos(a),1.1*sin(a),u(2,5),u(.46,.76),1)
 fin(0,0,6.79,.92,1)
 debris(0,0,2,23)
def orrery():
 for j in range(6):
  lathe(0,0,j*.19,[(0,2.3-.13*j),(.12,2.27-.13*j),(.16,2.15-.13*j)],pick(stone),12)
 for j in range(12):
  a=tau*j/12;x=cos(a)*1.57;y=sin(a)*1.57
  rod(x,y,1,.101,.83,glint,6,.015)
 for r,w,m in [(2,.126,gold),(1.81,.063,rosemetal),(1.13,.072,lilac),(.77,.112,iron)]:arc(0,0,3.5,r,w,.25,0,tau,m,64)
 for i in range(20):
  a=tau*i/20;rr=2.62 if i%5 else 2.99
  line((2*cos(a),0,3.5+2*sin(a)),(rr*cos(a),0,3.5+rr*sin(a)),.14,glint,.008)
 for j in range(12):
  a=tau*j/12
  line((1.1*cos(a),0,3.5+1.1*sin(a)),(1.81*cos(a+.47),0,3.5+1.81*sin(a+.47)),.07,rosemetal,.08)
 lathe(0,0,2.41,[(0,.01),(1.04,.57),(2.04,0)],rune,6)
 for d in [-1,1]:
  pier(1.91*d,0,0,2.29,.36)
  finial(1.91*d,0,2.31,1.27,True)
def censer():
 for j in range(4):
  lathe(0,0,j*.18,[(0,2.9-.19*j),(.11,2.89-.19*j),(.16,2.73-.19*j)],pick(obs),16)
 for j in range(16):
  a=tau*j/16;x=cos(a)*2.26;y=sin(a)*2.26
  rod(x,y,.61,.18,.82 if j%4 else 1.68,iron,5,.046)
  if not j%4:
   lathe(x,y,2.29,[(0,.36),(.11,.4),(.8,0)],lilac,8)
  for s in (.69,1.13):
   line((cos(a)*1.4,sin(a)*1.4,s),(x,y,s),.042,gold,.066)
 for r,m in [(1.73,rosemetal),(1.56,lilac),(1.28,rosemetal)]:hoop(0,0,.79,r,.08,.17,m)
if 'dais' in args:
 sn=1;cs=0
exec('for name in args[2:]:'+tools[1].replace('radians(52)','0 if name=="dais" else radians(52)'))
