"""Eastern wardrobe of stone. Blender 4.3.2: blender -t 4 -b -P sprites.py -- 900 14 gate tower king graves lamp arcade"""
import bpy,sys,os,random,math
from math import sin,cos,tau,pi,acos,atan2,radians
from mathutils import Vector,noise
from collections import defaultdict
D=os.path.dirname(os.path.abspath(__file__))
R=random.Random(10932);u=R.uniform;pick=R.choice
args=sys.argv[sys.argv.index('--')+1:]
W=int(args[0]); H=round(W*9/16)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene;sc.render.engine='CYCLES';sc.cycles.samples=int(args[1]);sc.cycles.use_denoising=False
sc.render.threads=4;sc.render.threads_mode='FIXED';sc.cycles.max_bounces=3;sc.cycles.diffuse_bounces=2;sc.cycles.glossy_bounces=1
sc.cycles.sample_clamp_indirect=.81;sc.cycles.sample_clamp_direct=4.16
sc.render.resolution_x=W;sc.render.resolution_y=H;sc.render.resolution_percentage=100;sc.render.image_settings.file_format='PNG';sc.render.image_settings.quality=97;sc.render.filepath=os.path.join(D,args[2]+'.png')
sc.view_settings.look='AgX - Medium High Contrast'
def point(name,ob,p):
 o=bpy.data.objects.new(name,ob);sc.collection.objects.link(o);o.location=p;return o
cam=bpy.data.cameras.new('Proscenium')
cam.lens=34;cam.clip_end=550
sc.camera=point('Camera',cam,(0,-20,6.2));sc.camera.rotation_euler=(radians(81),0,0)
def lum(p,e,col,r=1,kind='POINT'):
 l=bpy.data.lights.new('Emitter',kind);o=point('Light',l,p);l.energy=e;l.color=col
 if kind=='POINT':l.shadow_soft_size=r
 else:l.angle=radians(4.2);o.rotation_euler=Vector([-i for i in p]).to_track_quat('-Z','Y').to_euler()
 return o
sun=lum((-9,-5.2,11),4.5,(1,.811,.552),1,'SUN')
sc.world=bpy.data.worlds.new('Moon')
sc.world.use_nodes=True
w=sc.world.node_tree;bg=w.nodes.get('Background');bg.inputs[0].default_value=(.247,.352,.51,1);bg.inputs[1].default_value=.84
def mat(name,rgb,rough=.75,metal=0,tex=1,glow=0):
 m=bpy.data.materials.new(name);m.use_nodes=True
 t=m.node_tree;b=t.nodes.get('Principled BSDF');b.inputs['Base Color'].default_value=(*rgb,1)
 b.inputs['Roughness'].default_value=rough;b.inputs['Metallic'].default_value=metal
 m.diffuse_color=(*rgb,1)
 if glow:
  b.inputs['Emission Color'].default_value=(*rgb,1);b.inputs['Emission Strength'].default_value=glow
 if tex:
  def node(n):return t.nodes.new('ShaderNode'+n)
  def link(x,y):t.links.new(x,y)
  pos=node('NewGeometry').outputs['Position']
  def field(scale,detail):
   a=node('TexNoise');link(pos,a.inputs[0]);a.inputs['Scale'].default_value=scale;a.inputs['Detail'].default_value=detail;a.inputs['Roughness'].default_value=.63
   return a.outputs[0]
  col=node('ValToRGB');a,b0=col.color_ramp.elements
  a.position=.28;a.color=(*[j*.33 for j in rgb],1)
  b0.position=.74;b0.color=(*[j*1.57 for j in rgb],1)
  link(field(1.75*tex,5),col.inputs[0]);link(col.outputs[0],b.inputs['Base Color'])
  bump=node('Bump');bump.inputs['Strength'].default_value= .28;bump.inputs['Distance'].default_value=.036/tex
  link(field(24*tex,3.5),bump.inputs['Height']);link(bump.outputs[0],b.inputs['Normal'])
 return m
stone=[mat('Sandstone',(.172*v,.175*v,.189*v),.77) for v in [.65,.83,1,1.17]]
floor=[mat('Slate',(.144*v,.157*v,.168*v),.544) for v in [.57,.68,.77,.862,1,1.12,1.21]]
black=mat('Basalt',(.042,.041,.052),.71);dark=mat('Cracks',(.017,.015,.014),1,tex=0)
gold=mat('Oxidised bronze',(.61,.314,.084),.43,.63,1.4)
red=mat('Tatter',(.31,.018,.022),.9,0,3)
ivory=mat('Ivory',(.58,.421,.245),.73,0,0)
flame=mat('Flame',(1,.34,.054),.65,0,0,7.0)
G=defaultdict(lambda:([],[]))
def mesh(v,f,m):
 a,b=G[m];n=len(a);a.extend(v);b.extend([tuple(k+n for k in q) for q in f])
def strips(rings,m,cap=False,closed=True):
 n=len(rings[0]);N=len(rings)
 f=[(i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j) for i in range(N-1) for j in range(n-int(not closed))]
 if cap:f+=[tuple(reversed(range(n))),tuple(range((N-1)*n,N*n))]
 mesh([p for q in rings for p in q],f,m)
def slab(poly,b,h,m,bevel=.022):
 cx=sum(p[0] for p in poly)/len(poly);cy=sum(p[1] for p in poly)/len(poly)
 rings=[[(x,y,z) for x,y in poly] for z in (b,h-bevel)]
 if bevel:rings.append([(x+math.copysign(min(abs(cx-x)*.22,bevel),cx-x),y+math.copysign(min(abs(cy-y)*.22,bevel),cy-y),h) for x,y in poly])
 strips(rings,m,True)
def box(x,y,z,w,d,h,m,bev=.022):
 slab([(x+i*w*.5,y+j*d*.5) for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]],z,z+h,m,bev)
def circ(x,y,z,r,n,phi=0):
 return [(x+cos(a*tau/n+phi)*r,y+sin(a*tau/n+phi)*r,z) for a in range(n)]
def lathe(x,y,z,profile,m,n=12):
 strips([circ(x,y,z+h,r,n,pi/n) for h,r in profile],m,True)
def rod(x,y,z,r,h,m,n=12,R=None):
 lathe(x,y,z,[(0,r),(h,r if R is None else R)],m,n)
def hoop(x,y,z,r,wd,h,m,n=96):
 strips([circ(x,y,v,q,n) for q,v in [(r-wd,z),(r,z),(r,z+h),(r-wd,z+h),(r-wd,z)]],m)
def arc(x,y,z,r,wd,dep,a,b,m,steps=32):
 rings=[]
 for i in range(steps+1):
  l=a+(b-a)*i/steps
  rings.append([(x+rr*cos(l),y+yy,z+rr*sin(l)) for rr,yy in [(r,-dep*.5),(r+wd,-dep*.5),(r+wd,dep*.5),(r,dep*.5)]])
 strips(rings,m,True)
def pier(x,y,z,H,r=.8,b=False):
 def form(w,v,m):lathe(x,y,z,[(h,r*q) for h,q in w],m,v)
 form([(0,1.46),(.28,1.46),(.38,1.34),(.54,1.34),(.69,1.12),(.75,1.17),(.84,1.05),(.95,1)],8,stone[2])
 form([(.86,.95),(H,.95)],12,stone[1])
 for i in range(12):
  a=tau*i/12
  rod(x+r*.91*cos(a),y+r*.91*sin(a),z+.92,r*(.126 if i%3 else .201),H-.9,pick(stone),8)
 for i in [1.1,H*.62,H-.49]:
  form([(i-.07,1.08),(i,1.16),(i+.09,1.16),(i+.18,1.0)],12,stone[0])
  form([(i+.032,1.165),(i+.052,1.165)],12,gold)
 if not b:
  form([(H-.38,1.05),(H-.1,1.38),(H,1.48),(H+.14,1.47),(H+.24,1.33)],8,stone[3])
def lancet(x,y,z,r,w=.43,broken=False):
 for s in [-1,1]:
  for j,(t,thick,deep,sh) in enumerate([(0,.13,.57,1),(.13,.13,.78,2),(.26,.49,.85,1),(.75,.11,.93,2),(.86,.13,.9,0),(.99,.03,.98,-1),(1.02,.18,.86,1)]):
   a=0;b=pi/3
   if broken:b=u(.29,.59)
   if s==-1:a,b=pi-b,pi
   arc(x-r*s,y,z,2*r+t*w,thick*w,deep*w*2,a,b,stone[sh] if sh>=0 else gold,15)
def rose(x,y,z,r):
 arc(x,y,z,r,.111*r,.37,0,tau,stone[1],32)
 arc(x,y,z,r*.93,.07*r,.22,0,tau,stone[2],32)
 for i in range(8):
  a=i*pi/4
  arc(x+.674*r*sin(a),y,z+.674*r*cos(a),.234*r,.076*r,.15,0,tau,stone[2],14)
 arc(x,y,z,.37*r,.07*r,.2,0,tau,stone[2],20)
def flag(x,y,z,length,width,phase):
 a=x-width*.7
 box(x,y,z,.38+width,.119,.14,black)
 for s in [-1,1]:rod(x+s*(.19+.5*width),y,z-.088,.09,.285,gold)
 U,V=18,22
 def p(i,j):
  t=i/U;v=j/V
  d=.28*sin(phase+t*4)*v**2+.07*sin(3.1+v*6)*v
  ripple=sin(phase+t*17+5*v)+.24*sin(t*43+v*11)+1.8*cos(t*5+v*7)
  fall=.19*abs(t-.5)+.028*sin(t*38)+.018*sin(120*t)
  return (x+width*(t-.5)+v**2*1.4+.35*v*sin(5*v+phase)+d, y+.132*ripple*(v+.38),z-length*(v-v**7*fall-.08*v*v*sin(t*4+phase)))
 for j in range(V):
  for i in range(U):
   if (i+j)%17==1 and j>V-3:continue
   if i in [3,11,15] and j>=V-2-max(0,(i%3)):continue
   P=[p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1)]
   mesh(P,[(0,1,2,3)],gold if i==1 or i==U-2 or j==2 else red)
 for i in range(16):
  a=i*tau/16;b=a+tau/16
  v=[p(U*.5+cos(t)*r,V*.43+sin(t)*r*.56) for t,r in [(a,4),(a,4.87),(b,4.87),(b,4)]]
  mesh([(x,y-.041,z) for x,y,z in v],[(0,1,2,3)],gold)
 for a in range(3,4):
  r=.46+2.8*math.sin(pi*a/9)**3
  v=[p(U*.5-i*r,j) for i,j in [(0,5),(1,9),(0,15),(-1,9)]]
  if a<3: continue
  mesh([(x,y-.065,z) for x,y,z in v],[(0,1,2,3)],gold)
  break
def pebble(x,y,h,r,m):
 n=R.randrange(5,9);a=u(0,tau)
 v=[]
 for j in range(n):
  q=a+j*tau/n;rr=r*u(.8,1.23)
  v.append((rr*cos(q),rr*sin(q)*.76))
 L=u(.2,1.12)*r
 strips([[(x+i*l,y+k*l,h+f*L*u(.88,1.22)) for i,k in v] for f,l in [(0,.91),(.49,1),(.86,.62),(1,.17)]],m,True)
# A shared material library and silhouettes anchored at the ground.
import json
sc.render.film_transparent=True;sc.render.image_settings.color_mode='RGBA'
sc.cycles.max_bounces=2;sc.cycles.use_adaptive_sampling=False
cam.type='ORTHO'
theta=radians(38);sn=sin(theta);cs=cos(theta)
glint=mat('Antique gold',(.73,.446,.148),.39,.71,1.2)
verd=mat('Verdigris',(.049,.145,.15),.51,.45,1)
gem=mat('Blue-green glass',(.062,.64,.485),.32,.5,1,.19)
iron=mat('Iron',(.056,.059,.063),.38,.65,.93)
patina=mat('Old metal',(.23,.127,.063),.5,.71)
citron=mat('Firelit panes',(1,.286,.057),.44,.08,1.2,3.44)
def line(a,b,r,m,r2=None,n=8):
 v=Vector(a);w=Vector(b);d=(w-v).normalized()
 j=d.cross(Vector((0,1,0)) if abs(d.z)>.75 else Vector((0,0,1))).normalized()
 k=d.cross(j)
 strips([[p+(cos(i*tau/n)*j+sin(i*tau/n)*k)*q for i in range(n)] for p,q in [(v,r),(w,r if r2==None else r2)]],m,True)
def cross(x,y,z,r,m):
 rod(x,y,z,.062*r,1*r,m,7,.032*r)
 line((x-.27*r,y,z+r*.69),(x+.27*r,y,z+r*.69),r*.052,m)
 for i in [-1,1]:
  lathe(x+i*.27*r,y,z+.69*r, [(-.096*r,.01*r),(0,.088*r),(.096*r,0)],m,6)
 lathe(x,y,z+r, [(-.115*r,.02*r),(0,.079*r),(.12*r,0)],glint,6)
 arc(x,y,z+.66*r,.159*r,.033*r,.05*r,0,tau,m,16)
def finial(x,y,z,s,high=False):
 def stack(p,m):lathe(x,y,z,[(s*a,s*b)for a,b in p],m,8)
 stack([(0,.33),(.12,.35),(.19,.26),(.26,.22),(.38,.27),(.44,.24),(.56,.34),(.87,.125),(1,.10)],stone[2])
 stack([(.27,.25),(.32,.25),(.37,.21),(.55,.37),(.61,.33)],gold)
 stack([(.8,.165),(.89,.187),(.94,.15),(1.32,0)],glint if high else stone[2])
def steeple(x,y,z,r,h,full=True):
 lathe(x,y,z,[(-.18,r*.9),(-.03,r*1.08),(.09,r*1.1),(.24,r*.91)],stone[1],8)
 lathe(x,y,z,[(.125,r*1.07),(.165,r*1.1),(.21,r*.98)],glint,8)
 lathe(x,y,z,[(.24,r*.91),(.37,r*1.03),(.65,r*.86),(h*.64,r*.37),(h,r*.017)],black,8)
 for i in range(8):
  a=(i+.5)*tau/8
  for t1,t2,w1,w2 in [(.38,.65,1.05,.88),(.65,.64*h,.88,.38),(.64*h,h,.38,.026)]:
   line((x+r*w1*cos(a),y+r*w1*sin(a),z+t1),(x+r*w2*cos(a),y+r*w2*sin(a),z+t2),r*.034,gold if i%2 else verd)
 for k,a in enumerate([.4,.59,.71,.87]):
  p=.88+(.38-.88)*(a*h-.65)/(.64*h-.65) if a<.64 else .38-(a-.64)
  rod(x,y,z+h*a,r*p,.061,patina if k%2 else glint,8,r*p*.94)
 if full:cross(x,y,z+h-.18,.89,glint)
 else:finial(x,y,z+h-.2,.38,True)
def wick(x,y,z,n,scale=1):
 for j in range(n):
  h=u(.17,.54)*scale;r=u(.04,.079)*scale;a=x+scale*u(-.48,.48);b=y+scale*u(-.24,.24)
  rod(a,b,z,r,h,ivory,9)
  lathe(a,b,z+h,[(0,.014*scale),(.056*scale,.045*scale),(.215*scale,.002)],flame,7)
 lum((x,y-.15*scale,z+scale*.6),n*3.44*scale**2,(1,.221,.039),.28*scale)
def bell(x,y,z,r):
 line((x,y,z),(x,y,z+r*.67),r*.076,iron)
 lathe(x,y,z,[(r*a,r*b)for a,b in [(-1.17,.69),(-1.066,.71),(-.89,.54),(-.39,.42),(-.226,.34),(-.12,.17),(0,.11)]],patina)
 for a,b in [(-1.17,.71),(-.99,.62),(-.41,.44),(-.29,.409)]:rod(x,y,z+a*r,b*r,.048*r,glint)
 rod(x,y,z-r*1.43,.098*r,.33*r,iron)
 lathe(x,y,z-1.45*r,[(-r*.13,r*.05),(0,r*.168),(r*.16,r*.035)],gold,8)
def lattice(x,y,z,r):
 rose(x,y,z,r)
 for l,w in [(1.002,.043),(.91,.049),(.39,.041)]:
  arc(x,y-.207,z,l*r,w*r,.072,0,tau,glint,40)
 for i in range(8):
  a=i*pi/4
  s,c=sin(a),cos(a)
  arc(x+.674*r*s,y-.105,z+.674*r*c,.25*r,.034*r,.125,0,tau,glint,16)
  line((x+.14*r*s,y-.096,z+.14*r*c),(x+.44*r*s,y-.096,z+.44*r*c),.037*r,glint)
 arc(x,y-.1,z,.106*r,.055*r,.132,0,tau,gold,22)
 line((x,y-.13,z),(x,y-.26,z),r*.11,gem,.023)
def debris(x,y,r,k):
 for i in range(k):
  a=u(0,tau);q=r*u(.45,1.3)
  pebble(x+q*cos(a),y+q*.77*sin(a),0,u(.033,.229),pick(floor))
def gate():
 for s in [-1,1]:
  x=4.04*s
  for k in range(3):box(x,.02,k*.21,3.11-k*.23,3-k*.29,.218,stone[1+k%3])
  debris(x,0,1.52,30)
  pier(x,0,.59,6.06,.969)
  lathe(x,0,6.57,[(0,1.33),(.22,1.35),(.37,1.17),(.53,1.16)],black,8)
  rod(x,0,6.76,1.358,.075,gold,8)
  for i in [-1,1]:
   for j in [-1,1]:pier(x+.619*i,.55*j,6.95,2.12,.211)
  lancet(x,-.55,8.67,.62,.231)
  bell(x,0,8.84,.746)
  steeple(x,0,9.39,1.375,4.68 if s==-1 else 3.74)
  for i in [-1,1]:
   for j in [-1,1]:
    px=x+1.04*i;py=j*.85
    pier(px,py,.5,3.13,.25)
    finial(px,py,3.75,.86)
    finial(x+i*.99,j*.85,6.91,.98)
  flag(x-.11*s,-1.114,6.37,4.7 if s==-1 else 3.92,1.46,s*1.77)
  wick(x-.61*s,-1.06,.62,9,1.24)
  for xx in [3.01,3.41]:
   rod(xx*s,-.31,.6,.104,5.32,stone[0],8)
   rod(xx*s,-.31,4.99,.128,.12,gold,8)
 lancet(0,0,5.22,3.20,1.02)
 lancet(0,-.02,5.22,2.96,.25)
 # Serrated voussoirs and a rose suspended above the keystone.
 for s in [-1,1]:
  for i in range(8):
   a=i*pi/24+.008;b=a+pi/24-.015
   if s<0:a,b=pi-b,pi-a
   arc(-s*3.2,0,5.22,6.68,.41,1.86,a,b,pick(stone),5)
  for a in [.35,.54,.73,.91]:
   finial(s*(-3.2+7.57*cos(a)),0,5.22+7.57*sin(a)-.12,.55,True)
  line((s*3.13,0,9.48),(s*.26,0,11.43),.108,gold)
 lathe(0,0,10.654,[(0,.589),(.43,.705),(.75,.535),(1.11,.19)],stone[3],8)
 rod(0,0,10.92,.717,.164,gold,8)
 lattice(0,-.83,10.23,1.57)
 cross(0,-.57,11.69,1.31,glint)
 bell(0,-.32,8.81,1.02)
 for s in [-1,1]:
  line((0,-.75,9.31),(s*.92,-.62,7.21),.045,patina)
  bell(s*.91,-.63,7.16,.44)
def relic(x,y,z,k):
 box(x,y,z,k*.79,k*.58,k*1.14,black)
 box(x,y-.25*k,z+k*.17,k*.63,k*.19,k*.76,patina)
 rod(x,y,z+1.12*k,k*.556,k*.16,stone[3],8)
 finial(x,y,z+1.28*k,.63*k)
 arc(x,y-.42*k,z+k*.69,.27*k,.04*k,.075*k,0,tau,glint)
 cross(x,y-.44*k,z+.154*k,.72*k,glint)
def tower():
 for j in range(4):rod(0,0,j*.235,2.85-.18*j,.244,pick(stone),8)
 for j in range(10):
  lathe(0,0,j*.53+.925,[(0,1.94),(.466,1.94),(.512,1.909),(.533,1.88)],pick(stone[1:3]),8)
 for i in range(8):
  a=(i+.5)*tau/8
  x,y=cos(a),sin(a)
  rod(1.84*x,1.84*y,.95,.22,6.3,stone[0],8)
  rod(1.93*x,1.93*y,1.05,.117,5.3,gold,8)
  finial(1.93*x,1.93*y,6.13,1.04)
 for s in [-1,1]:
  for j in range(3):
   a,b=((.12,.65) if s==1 else (pi-.64,pi-.113))
   arc(s*1.06,0,1.49,3.41+j*.35,.33,.565 if j!=1 else .72,a,b,gold if j==0 else stone[j],16)
   arc(s*1.06,0,1.49,3.41+j*.35,.34,.565 if j!=1 else .72,a+(.25 if s==1 else -.58),b+(.58 if s==1 else -.25),stone[3-j],16)
  pier(4.74*s,0,.03,2.65,.515)
  finial(4.74*s,0,2.76,1.45)
  debris(4.74*s,0,.89,21)
  for i in range(2):pier(1.33*s,(-1 if i==0 else 1)*1.33,5.88,3,.29)
  for i in [-1,1]:
   x=1.2*s;y=1.2*i
   finial(x,y,9.22,.94)
  for j in range(3):
   x=s*(1.52+j*.94)
   finial(x,0,1.49+math.sqrt(4.35**2-(x-s*1.06)**2)-.13,.62 if j==0 else .4,True)
 lathe(0,0,5.8,[(0,1.93),(.16,2.136),(.34,2.162),(.449,2.344),(.64,2.28),(.79,1.994)],black,8)
 rod(0,0,6.26,2.34,.082,gold,8)
 rod(0,0,6.48,2.133,.051,glint,8)
 for j in [0,.62,1.26,1.85]:
  s=-1 if j in [0,1.26] else 1
  rod(s*1.72,0,6.4+j,.32,.606,stone[0],8)
 for j in [-1.33,1.33]:lancet(0,j,8.17,1.38,.47)
 bell(.015,0,9.86,1.856)
 lathe(0,0,10.22,[(0,1.996),(.33,2.298),(.44,2.369),(.78,2.369),(.88,2.225)],stone[2],8)
 # Burnt tower crown with one tall surviving lance.
 for i in range(8):
  a=(i+.5)*pi/4
  x,y=1.946*cos(a),1.946*sin(a)
  h=[2.24,3.99,3.43,1.86,1.1,0,.86,.56][i]
  if h:
   rod(x,y,10.94,.366,h*.32,stone[0],6)
   lathe(x,y,10.94+h*.32,[(0,.32),(.131,.377),(.25,.246),(h*.68,.029)],black,6)
   for j in range(3):
    q=tau*j/3
    line((x+.344*cos(q),y+.344*sin(q),11.06+h*.32),(x,y,10.94+h),.033,gold,.017)
  else:pebble(x,y,10.95,.26,black)
 cross(.09,.25,11.03,2.17,glint)
 lattice(0,-1.91,4.97,.882)
 for x in [-.59,.59]:
  box(x,-1.84,1,.11,.281,2.21,stone[3])
  wick(x,-2.227,.73,7,.8)
 box(0,-1.81,.927,1.12,.134,2.2,dark)
 box(0,-1.9,1,.77,.09,2,verd)
 lancet(0,-1.94,3.095,.59,.255)
 cross(0,-2,1.36,1.4,gold)
 flag(1.61,-1.61,6.355,4.992,1.25,1.3)
 debris(0,0,2.61,74)
def arcade():
 for i in range(11):
  x=i*.82-4.1
  for j in range(3+(1 if i<6 and i>2 else 0)):
   box(x,0,.216*j,.813,1.26-.178*j,.211,pick(stone))
  if i%2==0:debris(x,0,.85,8)
 for i,x in enumerate([-4,-1.33,1.33,4]):
  h=[3.7,3.67,2.57,1.39][i]
  pier(x,0,.55,h,.402,i>1)
  if i<2:finial(x,0,4.32,1.12,True)
  else:pebble(x,0,h+.53,.39,stone[2])
  if i==3:wick(x,0,1.994,7,.823)
 lancet(-2.665,0,3.73,1.338,.468)
 finial(-2.665,0,6.023,.56,True)
 lattice(-2.652,-.162,4.84,.54)
 for i in range(3):
  x=-3.553+i*.888
  lancet(x,0,1.56,.444,.19)
  rod(x-.444,0,.64,.081,.913,stone[1])
  rod(x,0,2.196,.075,1.92,stone[0])
 for j in range(3):
  arc(-.01,0,3.74,1.32+j*.161,.156,.73,pi-.53+j*.023,pi,stone[1] if j!=1 else gold,8)
 for j in range(6):
  pebble(u(-.7,3.3),u(-.495,.496),.66,u(.216,.519),pick(stone))
 flag(-1.31,-.52,3.93,2.754,.976,5.2)
def ell(x,y,z,w,d,h,m,n=12):
 strips([[(x+w*cos(a)*cos(i*tau/n),y+d*cos(a)*sin(i*tau/n),z+h*sin(a)) for i in range(n)] for a in [j*pi/10 for j in range(-5,6)]],m,True)
def king():
 grey=stone[3]
 for j in range(4):
  box(0,0,j*.214,4.36-j*.446,3.76-j*.385,.22,stone[j])
 for i in range(3):
  box(0,0,.855+i*.366,2.39,2.06,.358,pick(stone[:2]))
 box(0,0,1.925,2.59,2.23,.166,gold)
 box(0,0,2.08,2.98,2.5,.207,black)
 for s in [-1,1]:
  x=.582*s
  box(s*1.087,-1.018,.873,.217,.24,1.11,grey)
  ell(x,-.355,2.457,.27,.538,.224,grey)
  rod(x,-.223,2.54,.298,1.166,stone[2],8,.228)
  rod(x,-.223,2.555,.31,.173,patina,8)
  ell(x,-.341,3.389,.331,.266,.319,grey)
  for i in range(3):rod(x,-.23,3.13+i*.073,.292,.051,gold)
  line((x,-.184,3.53),(.313*s,0,4.45),.317,stone[2],.395)
 # The dead king's heavy and deeply fluted mantle.
 rings=[]
 for z,w,d,off in [(2.35,1.56,1.34,-.39),(2.516,1.422,1.294,-.39),(3.89,.977,.94,-.16),(4.95,1,.75,.03),(5.86,1.15,.672,.006),(6.33,.46,.398,-.06)]:
  row=[]
  for i in range(55):
   a=i*pi/54
   radius=1+.113*cos(18*a)
   row.append((w*cos(a)*radius,off+d*sin(a)*radius,z))
  rings.append(row)
 strips(rings[0:2],gold,False,False);strips(rings[1:],verd,False,False)
 for i in range(9):
  for j in range(1,5):
   line(rings[j][i*6],rings[j+1][i*6],.032,glint)
 for i in range(4):
  rod(0,0,3.82+i*.184,.93-i*.061,.207,stone[1] if i%2 else stone[2],10,.85-i*.058)
 lathe(0,0,4.33,[(0,.672),(.24,.683),(.34,.721),(.41,.705),(1.31,.938),(1.56,.923),(1.838,.5)],grey,10)
 lathe(0,0,4.33,[(.25,.734),(.32,.741),(.42,.716)],gold,10)
 for s in [-1,1]:
  line((s*.916,0,5.763),(s*1.108,-.56,4.824),.351,stone[1],.316)
  for j in range(3):
   x=s*(1.096-.096*j)
   lathe(x,-.046,5.405+j*.192,[(0,.561),(.246,.477),(.48,.264),(.5,.148)],stone[1+j],9)
   rod(x,-.046,5.408+j*.192,.569,.079,gold,9)
  line((s*1.102,-.56,4.91),(s*.193,-1.05,5.205),.288,grey,.227)
  line((s*.503,-.891,5.11),(s*.407,-.958,5.122),.281,gold,.286)
  ell(s*.216,-1.142,5.22,.276,.218,.218,stone[2])
  for j in range(3):
   ell(s*(.121+j*.104),-1.297,5.163,.073,.098,.144,grey,8)
  line((s*.759,-.62,5.891),(0,-.921,5.519),.075,gold)
  ell(s*.78,-.644,5.928,.139,.09,.138,glint)
 # Crowned mask, recesses under brows, layered beard.
 ell(0,-.096,6.501,.537,.498,.738,grey)
 for s in [-1,1]:
  line((s*.43,-.467,6.713),(s*.076,-.579,6.607),.094,stone[2],.087)
  ell(s*.218,-.566,6.519,.149,.043,.061,black)
  ell(s*.438,-.234,6.231,.157,.172,.342,stone[1])
  line((s*.419,-.324,6.224),(s*.144,-.632,5.751),.187,stone[2],.089)
  for j in range(3):
   line((s*(.083+j*.091),-.544,6.151),(s*(.014+j*.093),-.698,5.617+j*.106),.08,grey if j%2 else stone[1],.044)
 line((0,-.589,6.627),(0,-.686,6.305),.073,stone[3],.119)
 line((-.186,-.614,6.175),(.186,-.614,6.175),.046,stone[0])
 lathe(0,-.096,6.798,[(0,.563),(.094,.581),(.27,.615),(.35,.652)],gold)
 lathe(0,-.096,6.853,[(0,.585),(.05,.616),(.104,.565)],glint)
 for i in range(12):
  a=i*tau/12;x=cos(a);y=sin(a)
  line((x*.541,y*.541-.096,7.045),(x*.86,y*.86-.096,7.721 if i%2 else 7.437),.147,glint,.009,4)
  ell(x*.63,y*.63-.096,7.078,.065,.062,.116,gem,8)
 ell(0,-.191,7.071,.343,.324,.304,verd)
 # The kneeling oath sword
 line((0,-1.163,5.596),(0,-1.163,4.709),.112,gold)
 ell(0,-1.163,5.626,.149,.127,.186,glint)
 for s in [-1,1]:
  line((0,-1.14,4.803),(s*.716,-1.14,4.833),.086,gold,.116)
  finial(s*.703,-1.136,4.732,.266,True)
  mesh([(0,-1.311,4.78),(s*.235,-1.163,4.78),(s*.152,-1.163,2.66),(0,-1.171,2.285),(0,-1.311,2.648)],[(0,1,2,3,4)],stone[3] if s<0 else stone[0])
 line((0,-1.317,4.751),(0,-1.318,2.676),.021,glint)
 arc(0,-1.178,1.393,.386,.071,.114,0,tau,gold)
 cross(0,-1.255,.986,.665,glint)
 for s in [-1,1]:
  wick(s*.929,-1.372,.444,11,1)
  debris(s*1.943,0,1.066,21)
def streetlight(x,y,z,r):
 def shape(profile,m):
  lathe(x,y,z,[(h*r,q*r)for h,q in profile],m,6)
 shape([(-1.55,.018),(-1.29,.114),(-1.13,.392),(-1.045,.377),(-1.025,.29)],patina)
 shape([(-1.085,.399),(-1.027,.421),(-.976,.32)],glint)
 shape([(-1.012,.308),(-.371,.408)],citron)
 for i in range(6):
  a=tau*(i+.5)/6
  def p(h,q,a=a):return(x+r*q*cos(a),y+r*q*sin(a),z+h*r)
  line(p(-1,.311),p(-.364,.426),.044*r,iron)
  for s in [-1,1]:line(p(-.86,.33),p(-.568,.343,a+s*pi/6),r*.022,gold)
 shape([(-.44,.484),(-.33,.483),(-.25,.285),(-.06,.081),(0,.059)],iron)
 shape([(-.415,.489),(-.381,.489)],glint)
 lum((x,y-r*.57,z-r*.74),8.65*r*r,(1,.271,.038),.385*r)
def lamp():
 debris(0,0,.722,14)
 for i in range(3):rod(0,0,i*.176,.764-.13*i,.186,stone[2-i],8)
 lathe(0,0,.535,[(0,.435),(.213,.342),(.35,.386),(.436,.32),(.771,.286),(.817,.349),(1.18,.161),(3.98,.121)],iron,8)
 for h,r in [(1.32,.361),(1.6,.241),(2.84,.22),(3.91,.22),(4.269,.233)]:
  lathe(0,0,h,[(0,r*.814),(.052,r),(.094,r),(.167,r*.7)],glint,8)
 for s in [-1,1]:
  line((s*.13,0,4.226),(s*1.376,0,4.226),.081,iron,.062)
  arc(s*.148,0,3.348,.713,.081,.11,0 if s>0 else pi/2,pi/2 if s>0 else pi,patina,17)
  line((s*.139,0,3.513),(s*.966,0,4.2),.049,gold)
  line((s*1.23,0,4.26),(s*1.23,0,3.957),.049,iron)
  streetlight(s*1.23,0,3.978,.953 if s<0 else .791)
  finial(s*1.33,0,4.221,.385,True)
 cross(0,0,4.395,.948,glint)
 wick(.049,-.476,.375,4,.63)
def graves():
 for i in range(5):
  for j in range(3):
   x=(i-2)*1.01;y=(j-1)*1.24
   box(x,y,0,1,1.212,u(.103,.154),pick(floor))
 for s in [-1,1]:
  for v in [-1,1]:
   x=s*2.31;y=v*1.633
   rod(x,y,0,.313,.263,stone[1],8)
   rod(x,y,.247,.223,.81,stone[0],8,.192)
   finial(x,y,.989,.799)
   debris(x,y,.45,12)
  for i in range(2):
   if s==1:
    line((-2.29,1.62,.396+i*.43),(2.29,1.62,.396+i*.43),.051,iron)
   line((s*2.29,-1.611,.391+i*.406),(s*2.29,1.62,.39+i*.406),.056,iron)
  for i in range(10):
   x=s*2.29;y=1.326-.298*i
   h=u(.949,1.162)
   rod(x,y,.13,.043,h,iron,6)
   lathe(x,y,h+.093,[(-.07,.042),(.072,.098),(.231,0)],gold,5)
  for i in range(8):
   x=(.137+i*.255)*s
   rod(x,1.649,.162,.04,1.051,iron)
   rod(x,1.649,1.023,.102,.251,gold,5,.008)
 for i,x in enumerate([-1.431,-.071,1.366]):
  h=[1.519,2.28,1.448][i];y=u(.172,.463)
  box(x,y,.11,1.126,.75,.238,stone[1])
  box(x,y,.333,.981,.537,.134,stone[2])
  box(x,y,.434,.911,.322,h-.435,pick(stone))
  arc(x,y,h-.026,.287,.169,.343,0,pi,stone[1],16)
  arc(x,y-.113,h-.026,.273,.048,.161,0,pi,gold,16)
  box(x,y-.17,.654,.722,.086,h-.774,black)
  cross(x,y-.229,.692,h*.471,patina if i!=1 else glint)
  if i==1:cross(x,y,h+.207,1.05,stone[2])
  box(x,y-1,.16,.946,1.367,.11,pick(floor))
  wick(x,y-.721,.277,5 if i!=1 else 11,.637)
  debris(x,y-.958,.524,17)
for name in args[2:]:
 G.clear()
 R.seed(389+sum(map(ord,name)))
 for o in list(sc.objects):
  if o not in (sun,sc.camera):bpy.data.objects.remove(o,do_unlink=True)
 globals()[name]()
 for m,(v,f) in G.items():
  m.cycles.emission_sampling='NONE'
  surf=bpy.data.meshes.new(m.name);surf.from_pydata(v,[],f);surf.update()
  o=point(m.name,surf,(0,0,0));surf.materials.append(m)
 X=[v[0] for verts,_ in G.values() for v in verts]
 V=[v[2]*cs+v[1]*sn for verts,_ in G.values() for v in verts]
 ww=(max(X)-min(X))*1.045;hh=(max(V)-min(V))*1.045
 center=(max(V)+min(V))*.5;cx=(max(X)+min(X))*.5
 h=W if name!='arcade' else round(W*.78)
 w=round(h*ww/hh)
 sc.camera.location=(cx,center*sn-56*cs,center*cs+56*sn);sc.camera.rotation_euler=(radians(52),0,0)
 cam.ortho_scale=max(ww,hh)
 sc.render.resolution_x=w;sc.render.resolution_y=h
 sc.render.filepath=os.path.join(D,name+'.png')
 bpy.ops.render.render(write_still=True)
 data={'x':round(.5-cx/ww,5),'y':round(.5+center/hh,5),'w':w,'h':h,'unit':round(w/ww,5)}
 with open(os.path.join(D,name+'.json'),'w') as h:json.dump(data,h)
