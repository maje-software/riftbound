"""Material library and projected buildings. Use bash scripts/masonry/build.sh to render."""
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
# Settlements are built at the same pitch as the mountain passes. Every wall starts at the door sill.
wood = mat("Chestnut",(.21,.079,.031),.8,0,2.5)
beam = mat("Oiled oak",(.074,.028,.009),.69,0,2)
sawn = mat("Fresh wood",(.38,.16,.064),.71,0,2)
lime = mat("Limewash",(.72,.49,.26),.89,0,1)
lead=mat("Lead",(.07,.098,.15),.58,.32,1)
aqua=mat("Moonstone",(.06,.68,.95),.27,.12,1,.64)
moss=mat("Ivy",(.15,.27,.045))
roofs=[[mat('Clay',tuple(v*i for i in col),.81,0,3) for v in [.72,.9,1,1.15,1.27]] for col in [(.45,.089,.035),(.58,.316,.087),(.076,.16,.224),(.098,.218,.098),(.22,.052,.14)]]
def roof(x,y,z,w,d,h,i):
 # Two slopes with staggered runs of hand-split shingles.
 w*=.5
 for s in [-1,1]:
  def at(q,k,e=0):return (x+s*w*q,y+k,z+h*(1-q)**1.24+e)
  a,b,c,d0=at(0,-d/2),at(1,-d/2),at(1,d/2),at(0,d/2)
  for k in [0,1]:
   mesh([at(0,(k-.5)*d),at(1,(k-.5)*d),(x,y+(k-.5)*d,z)],[(0,1,2)],wood)
  for j in range(10):
   t=j*.10
   for n in range(13):
    p=(n-.5*(j%2))*d/12-d/2
    q=min(p+d/12,d/2)
    if q<=-d/2 or p>=d/2:continue
    p=max(p,-d/2)
    a,b,c,e=at(t,p,.03),at(t,q,.03),at(t+.1,q,.107),at(t+.1,p,.107)
    mesh([a,b,c,e,at(t+.1,q,0),at(t+.1,p,0)],[(0,1,2,3),(3,2,4,5),(0,3,5),(1,2,4)],pick(roofs[i]))
  for k in [-d/2,d/2]:
   for j in range(10):
    line(at(j*.1,k,.041),at((j+1)*.1,k,.041),.109,beam)
   line(at(.94,k), (x,k+y,z),.093,beam)
   line(at(.04,k), (x,k+y,z),.086,beam)
  box(x+s*w,y,z-.036,.19,d+.23,.18,beam)
 line((x,y-d*.55,z+h+.044),(x,y+d*.55,z+h+.044),.142,patina,n=10)
def dwelling(i):
 w,d,h=[(6,3.9,3.95),(6.6,3.2,2.86),(5.7,3.5,4.9),(5.4,3.3,3.55),(5.8,3.84,3.71)][i]
 for j in range(3):
  for k in range(9):
   box((k-4)*w/9,d*.5,(j)*.27,w/9-.012,d,.263,pick(stone),.039)
 box(0,d*.5,.74,w-.27,d-.24,h-.74,lime)
 for k in [-1,1]:
  for x in [w*.5-.19,.85]:
   box(x*k,d/2,.69,.24,d+.07,h-.65,beam)
  for j in range(2 if h>3.8 else 1):
   z=1.27+1.65*j;x=k*(w/4+.36)
   box(x,.01,z-.1,1.14,.26,1.47,wood)
   box(x,-.144,z,.86,.09,1.13,citron)
   box(x,-.17,z+.51,1.08,.11,.086,beam)
   box(x,-.17,z,.079,.1,1.19,beam)
   box(x,-.24,z-.14,1.46,.42,.18,sawn)
   for l in range(11):
    q=x+u(-.68,.68);rod(q,-.32,z-.097,u(.07,.21),u(.15,.37),moss,6,.04)
    if l%3==0:rod(q,-.34,z+.087,.048,.094,red,6)
  line((k*.86,-.047,h-.86),(k*(w*.5-.21),-.047,h),.097,beam)
 for z in [.8,h-1.48,h]:
  if z>1.6 or z==.8:box(0,d/2,z,w+.03,d+.09,.17,wood)
 box(0,-.07,.21,1.65,.26,2.05,beam)
 arc(0,-.086,2.22,.61,.25,.19,0,pi,beam)
 for k in range(-4,5):
  box(k*.14,-.225,.244,.125,.16,1.924+.55*(1-(k/5)**2)**.5,wood)
 for j in [0,1]:
  box(0,-.324,.65+j*1.36,1.35,.05,.089,iron)
  box(0,-.337+.22*j,.18*j,2.4-.35*j,.97,.17,stone[2])
 rod(.42,-.35,1.21,.083,.16,gold)
 if i!=1:
  for j in range(5):
   box(0,-.27-j*.175,2.87-.081*j,1.98,.204,.079,pick(roofs[i]))
 roof(0,d*.5,h+.08,w+.77,d+.92,2.12+i*.16,i)
 # Brick chimney with an iron hood.
 for j in range(10):
  box(-w*.31,d*.76,h+j*.278,.79,.73,.269,pick(stone))
 box(-w*.31,d*.76,h+2.78,.93,.86,.14,iron)
 box(-w*.31,d*.76,h+2.91,.68,.51,.027,dark)
 if i in (0,2,4):
  # Pitched dormer on a small side room.
  x=w*.48
  box(x,1.72,.02,1.98,2.91,1.95,wood)
  box(x,.24,.63,1.05,.19,.93,flame)
  for v in [-.41,0,.41]:box(x+v,.067,.59,.14,.27,1,beam)
  roof(x,1.72,1.94,2.8,3.47,1.45,i)
  debris(x,-.09,.64,8)
def tilehall():dwelling(0)
def inn():dwelling(1)
def guild():dwelling(2)
def bough():dwelling(3)
def wineshop():dwelling(4)
def crystal():
 for i in range(14):
  a=tau*i/14
  r=u(.6,1.5);s=u(.38,.83)
  pebble(r*cos(a),r*sin(a),s,s,pick(floor))
 for i,(x,y,h,a) in enumerate([(-.53,.17,2.8,-.41),(.22,.69,3.4,.13),(.65,-.34,2.14,.66),(0,-.31,1.72,-.23),(-.7,-.48,1.7,-.48)]):
  c=[mat('Crystal',(.16,.85,.86),.31,.18,.64,.41),aqua,verd,gem]
  rings=[circ(x+a*z,y,z,r,6,pi/6) for z,r in [(0,.28),(.48,.47),(h*.85,.41),(h,.029)]]
  for k in range(6):
   q=(k+1)%6
   for j in range(3):
    mesh([rings[j][k],rings[j][q],rings[j+1][q],rings[j+1][k]],[(0,1,2,3)],c[(k+int(i*.66)+j//2)%4])
def tooth():
 for i in range(3):
  x=[0,.43,-.63][i];r=[.84,.46,.31][i];h=[3.4,1.6,1.27][i]
  base=u(-.42,.42);rings=[]
  for t,k in [(0,1),(.13,.91),(.38,.65),(.72,.41),(.9,.13),(1,.014)]:
   rings.append([(x+cos(j*tau/9)*r*k*u(.76,1.23)+t*base,.18*i+sin(j*tau/9)*r*k*u(.83,1.29),h*t*u(.87,1)) for j in range(9)])
  strips(rings,stone[0] if i==0 else stone[1],True)
 debris(0,0,1.03,26)
def archway():
 for k in [-1,1]:
  pier(k*2.74,0,0,3.05,.64)
  for i in range(3):
   x=k*(3.06+.27*i)
   rod(x,.017,.04,.422,3.8-i*.97,stone[i],7,.12)
  wick(k*2.5,-.66,.57,7)
  lum((k*2.18,-1,1.1),33,(1,.39,.09),.43)
 for j in range(17):
  arc(0,0,3.06,2.19,u(1,1.44),1.1,j*pi/17,(j+1)*pi/17-.008,pick(stone),4)
 arc(0,-.58,3.06,2.25,.17,.1,0,pi,gold)
 for k in [-1,1]:debris(k*3.35,-.36,.91,22)
def solgate():
 for s in [-1,1]:
  for j in range(3):
   x=s*(3.75+1.65*j)
   y=j*.48;h=7.31-1.23*j
   pier(x,y,0,h,.84)
   steeple(x,y,h+.14,1,3.91-j*.33)
   for k in range(3):rod(x+(k-1)*.25,y-.83,1.6,.066,h*.52,citron)
  box(s*5.4,1,.2,3.63,.84,3.75,stone[1])
  line((3.85*s,.2,6.5),(6.97*s,1.11,5.36),.15,gold)
  wick(s*3.24,-.72,.36,13)
  lum((s*3.25,-1,1.34),63,(1,.48,.18),.45)
 for j in range(23):arc(0,0,4.98,3,1.75,1.2,j*pi/23,(j+1)*pi/23-.005,pick(stone),3)
 for a in (3,3.39,4.36,4.77):arc(0,-.61,4.98,a,.078,.16,0,pi,glint)
 for k in range(16):
  a=pi*k/16
  line((3.45*cos(a),-.57,4.98+3.45*sin(a)),(4.27*cos(a),-.59,4.98+4.27*sin(a)),.073,gold)
 rose(0,-.73,9.08,1.63)
 finial(0,0,10.68,1.12,True)
def watch():
 lathe(0,1,0,[(0,2.4),(.41,2.5),(.6,2.21),(2.7,2.04),(3,2.37),(3.29,2.37)],stone[2],8)
 for j in range(8):
  x=2.11*cos(tau*(j+.5)/8)
  y=1+2.11*sin(tau*(j+.5)/8)
  rod(x,y,3.26,.168,3.66,wood)
  rod(x,y,5.11,.218,.146,gold)
 for z in [3.22,4.03,6.28]:rod(0,1,z,2.41,.22,beam,8)
 rod(0,1,6.5,2.97,2.97,lead,8,.04)
 for i in range(11):rod(0,1,6.47+i*.26,3.05-i*.256,.071,patina,8)
 finial(0,1,9.32,.81,True)
 rod(0,1,4.33,.41,1.21,citron)
 lum((0,1,5.19),127,(1,.47,.12))
def cart():
 canvas=mat('Hemp canvas',(.42,.064,.037),.92)
 for j in range(11):
  box(-2.5+j*.5,.27,1,.485,2.83,.31,wood)
  box(-2.5+j*.5,-1.04,1.13,.49,.14,.9,pick([beam,wood,sawn]))
 for h in [1.12,1.81]:
  box(0,-1.165,h,5.63,.17,.11,iron)
 for s in [-1,1]:
  # Spoked wheel with a strapped steel tire
  x=s*1.9
  arc(x,-1.36,.87,.73,.18,.31,0,tau,wood)
  arc(x,-1.36,.87,.9,.07,.35,0,tau,iron)
  for j in range(12):
   a=tau*j/12;line((x,-1.38,.87),(x+.79*cos(a),-1.38,.87+.79*sin(a)),.062,sawn)
  line((x,-1.84,.87),(x,-1.1,.87),.206,patina)
  line((x,-1.91,.87),(x,-1.84,.87),.14,glint)
  for j in [-1,1]:rod(s*2.57,1.02*j,1.08,.142,2.62,beam)
  line((s*2.91,-1.52,3.91),(s*2.91,-1.52,2.37),.055,brassMetal)
  rod(s*2.91,-1.52,2.2,.22,.45,citron)
  for h in [2.2,2.65]:rod(s*2.91,-1.52,h,.28,.135,patina,8,.16)
  lum((s*2.84,-1.68,2.39),12,(1,.45,.12))
 for j in range(13):
  x=(j-6)*.465
  col=canvas if j%2==0 else ivory
  box(x,-1.47,3.34,.465,.04,.48,col)
  for i in range(18):
   a=i*pi/18;b=(i+1)*pi/18
   mesh([(x+s*.234,.27+cos(q)*1.75,3.8+sin(q)*1.4) for s,q in [(-1,a),(1,a),(1,b),(-1,b)]],[(0,1,2,3)],col)
  for q in range(3):
   rod(x,u(-.66,1),1.29,.164,u(.65,1.52),pick([gem,verd,patina,red,sawn,brassMetal]))
 box(0,.99,1.44,5.03,.11,2.68,wood)
 for j in range(4):box(-1.62+j*1.07,-.86,1.41,.57,.4,u(.57,1.41),pick([patina,sawn,wood]))
brassMetal=mat('Brushed brass',(.47,.23,.06),.42,.69)
def coffer(isOpen=False):
 for j in range(5):
  box(0,0,j*.32,3.8,2.05,.29,wood)
 for z in [.09,1.4]:box(0,0,z,3.88,2.11,.128,gold)
 for s in [-1,1]:
  box(s*1.31,0,.03,.314,2.2,1.54,iron)
  for j in range(3):line((s*1.31,-1.09,j*.52+.21),(s*1.31,-1.18,j*.52+.21),.078,glint)
 box(0,-1.17,.89,.67,.12,.87,gold)
 line((0,-1.29,1.32),(0,-1.34,1.32),.14,black)
 if not isOpen:
  line((-1.9,0,1.57),(1.9,0,1.57),1.05,wood,n=18)
  for x in [-1.76,-1.28,1.28,1.76]:
   line((x-.12,0,1.57),(x+.12,0,1.57),1.12,gold if abs(x)>1.5 else iron,n=20)
 else:
  box(0,0,1.54,3.53,1.93,.025,dark)
  box(0,.96,1.55,3.9,.11,2.09,sawn)
  box(0,.87,1.68,3.57,.11,1.81,leatherBox)
  for x in [-1.78,1.78]:box(x,.79,1.58,.15,.19,2.14,iron)
leatherBox=mat('Lining',(.07,.019,.008))
def lockbox():coffer(False)
def unsealed():coffer(True)
def beacon():
 for z,r,h,m in [(0,2.54,.26,stone[2]),(.26,2.33,.15,gold),(.41,2.16,.41,stone[1]),(.82,1.73,.17,glint),(.99,1.68,.11,verd)]:
  rod(0,0,z,r,h,m,12)
 for i in range(8):
  a=tau*i/8
  x,y=2.22*cos(a),2.22*sin(a)
  rod(x,y,.12,.31,.76,stone[2],8)
  rod(x,y,.88,.33,.12,glint,8)
  line((x,y,.99),(x*1.04,y*1.04,1.45),.28,verd,.035)
 rod(0,0,1.12,1.16,.056,iron,32)
 hoop(0,0,1.18,.88,.16,.054,aqua,32)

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
