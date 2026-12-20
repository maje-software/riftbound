"""Lantern country / Riftbound, a transparent 38 degree projection kit. blender -b -t 4 -P wilds.py -- 22"""
import bpy,os,json,sys,math,random
from mathutils import Vector as V
from collections import defaultdict
from math import sin,cos,pi,tau,radians
D=os.path.dirname(os.path.abspath(__file__))
args=sys.argv[sys.argv.index('--')+1:]
R=random.Random(1017)
u=R.uniform;pick=R.choice
bpy.ops.wm.read_factory_settings(use_empty=True)
S=bpy.context.scene
S.render.engine='CYCLES';S.cycles.samples=int(args[0]);S.cycles.use_denoising=False;S.cycles.max_bounces=2;S.cycles.diffuse_bounces=1;S.cycles.glossy_bounces=1
S.cycles.adaptive_threshold=.057
S.cycles.sample_clamp_indirect=1.24;S.cycles.sample_clamp_direct=3.8
S.render.film_transparent=True
S.render.image_settings.file_format='PNG';S.render.image_settings.color_mode='RGBA'
S.render.resolution_percentage=100;S.view_settings.look='AgX - Medium High Contrast'
def obj(name,data,pos):
 o=bpy.data.objects.new(name,data); S.collection.objects.link(o);o.location=pos
 return o
cam=bpy.data.cameras.new('The old road');cam.type='ORTHO';S.camera=obj('camera',cam,(0,-32,30));S.camera.rotation_euler=(radians(52),0,0)
sun=bpy.data.lights.new('winter',type='SUN');sun.energy=3.45;sun.color=(1,.813,.62);sun.angle=radians(8.5)
l=obj('sun',sun,(-10,2.2,10.7));l.rotation_euler=(-l.location).to_track_quat('-Z','Y').to_euler()
w=S.world=bpy.data.worlds.new('slate');w.use_nodes=True
bg=w.node_tree.nodes['Background'];bg.inputs[0].default_value=(.24,.40,.59,1);bg.inputs[1].default_value=.97
def material(name,rgb,m=0,rough=.71,t=0):
 a=bpy.data.materials.new(name);a.use_nodes=True;tree=a.node_tree;b=tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(*rgb,1);b.inputs['Metallic'].default_value=m;b.inputs['Roughness'].default_value=rough
 if t:
  nodes=tree.nodes;link=tree.links.new
  pos=nodes.new('ShaderNodeNewGeometry').outputs['Position']
  tex=nodes.new('ShaderNodeTexNoise');link(pos,tex.inputs[0]);tex.inputs['Scale'].default_value=t;tex.inputs['Detail'].default_value=3.2
  col=nodes.new('ShaderNodeValToRGB')
  for i,v in enumerate((.52,1.43)):
   e=col.color_ramp.elements[i];e.position=.33+.34*i;e.color=(*(x*v for x in rgb),1)
  link(tex.outputs[0],col.inputs[0]);link(col.outputs[0],b.inputs['Base Color'])
  n=nodes.new('ShaderNodeBump');n.inputs['Strength'].default_value=.63;n.inputs['Distance'].default_value=.047
  link(tex.outputs[0],n.inputs['Height']);link(n.outputs[0],b.inputs['Normal'])
 return a
def mats(n,base,ratios,t=3,m=0,r=.72):return [material(n,[v*q for v in base],m,r,t) for q in ratios]
wood=mats('Bog oak',(.127,.086,.068),[.49,.78,1.12,1.55],5)
bone=mats('Pale ash',(.29,.266,.209),[.5,.86,1,1.54],4)
moss=mats('Moss',(.122,.151,.079),[.49,.81,1,2.3],9)
stone=mats('Slate',(.13,.147,.168),[.43,.72,.95,1.33,1.85],3.5)
wine=mats('Garnet',(.32,.028,.023),[.4,.74,1.29,1.99],0)
needle=mats('Witch pine',(.032,.122,.115),[.34,.55,.85,1.41,2.3],0)
gold=mats('Patina',(.55,.307,.101),[.58,1,1.81],3,.71,.39)
steel=material('wrought iron',(.055,.044,.04),.55,.78)
sand=mats('Calcite',(.46,.311,.192),[.61,.75,.93,1.23,1.54],3)
gem=mats('Heliodor',(.82,.33,.044),[.43,.71,1.12,1.62,2.12],0,.18,.22)
ivory=material('Pale yellow',(.97,.65,.239),.25,.26)
reeds=mats('Rushes',(.31,.207,.113),[.41,.66,1,1.55],0)
lichen=mats('Lichen',(.148,.257,.166),[.53,.89,1.1,1.4],10)
G=defaultdict(lambda:([],[]))
def mesh(pts,fs,mat):
 v,f=G[mat];n=len(v);v.extend(pts);f.extend(tuple(n+i for i in q) for q in fs)
def face(pts,m):mesh(pts,[range(len(pts))],m)
def strips(rows,m,cap=True):
 n=len(rows[0]);N=len(rows);mv=isinstance(m,list)
 for i in range(N-1):
  for j in range(n):
   k=(j+1)%n
   face([rows[i][j],rows[i][k],rows[i+1][k],rows[i+1][j]],m[j] if mv else m)
 if cap:
  face(rows[0][::-1],m[0] if mv else m);face(rows[-1],m[-1] if mv else m)
Z=V((0,0,1))
def polar(a,r=1,z=0):return V((r*cos(a),r*sin(a),z))
def orient(v):
 x=v.normalized();y=x.orthogonal().normalized()
 return y,x.cross(y).normalized()
def ring(p,r,n=9,phi=0,aspect=1):
 return [p+V((cos(a)*r,sin(a)*r*aspect,0)) for a in [phi+i*tau/n for i in range(n)]]
def lathe(p,prof,m,n=13):strips([ring(p+Z*h,r,n,pi/n) for h,r in prof],m)
def twig(p,q,r,t,m,n=5):
 A,B=orient(q-p)
 def f(o,w):return [o+(A*cos(j*tau/n)+B*sin(j*tau/n))*w for j in range(n)]
 strips([f(p,r),f(q,t)],m,False)
def rock(p,w,d,h,m,n=7,stretch=0):
 a=u(-pi,pi)
 xy=[polar(i*tau/n+a+u(-.146,.146),u(.78,1.16)) for i in range(n)]
 top=[u(.94,1.12) for i in range(n)]
 strips([[p+V((v.x*r*w+stretch*z,v.y*d*r,h*z*t)) for v,t in zip(xy,top)] for z,r in [(-.08,.93),(.67,1),(.96,.812),(1,.67)]],m)
def grass(p,s,mm=reeds,count=14):
 for _ in range(count):
  a=u(0,tau);h=s*u(.38,1.5);m=pick(mm);pos=p+polar(a,s*u(.05,.33));dx=polar(a+pi*.5,s*u(.025,.083));k=polar(a,h*u(.15,.87))
  face([pos-dx,pos+dx,pos+k*.33+Z*h*.68+dx*.63,pos+k+Z*h,pos+k*.33+Z*h*.68-dx*.63],m)
def mossy(p,r,n=6):
 for i in range(n):
  pos=p+polar(tau*i/n,u(.51,1.25)*r);s=u(.2,.7)*r
  rock(pos,s,s*.75,s*u(.35,.93),pick(moss[:3]),5)
  if i%2==0:grass(pos,s*.61,lichen,8)
def foot(r=1,M=stone):
 for i in range(20):
  a=u(0,tau);p=polar(a,r*u(.33,1));s=u(.08,.29)*r
  rock(p,s,s*.8,s*u(.4,1.06),pick(M[:3]),5)
  if i%4==0:grass(p,s*1.61)
 for i in range(8):mossy(polar(i*tau/8,r*.68),r*.24,4)
def limb(line,rads,mm,rug=.18,tip=False):
 P=[V(p) for p in line];n=14 if rads[0]>.23 else (9 if rads[0]>.092 else 6)
 bands=[pick(mm[1:]) if i%2==0 else pick(mm[:2]) for i in range(n)];scs=[u(.93,1.12) if i%2==0 else u(.74,1) for i in range(n)]
 out=[]
 for j,p in enumerate(P):
  v=(P[min(j+1,len(P)-1)]-P[max(0,j-1)]).normalized()
  if j==0:A,B=orient(v)
  A=(A-A.dot(v)*v).normalized();B=v.cross(A).normalized()
  row=[]
  for i in range(n):
   a=tau*i/n+.093*j;r=rads[j]*scs[i]*u(1-rug,1+rug)
   row.append(p+r*(cos(a)*A+sin(a)*B))
  out.append(row)
 strips(out,bands)
 if tip:face(out[-1],bone[2])
def bell(p,s):
 q=p-Z*s*u(.77,1.7);twig(p,q,.018,.018,steel)
 for i in [.18,.68,.81]:
  lathe(p.lerp(q,i),[(0,.031),(.072,.036)],gold[1],7)
 lathe(q,[(h*s,r*s) for h,r in [(-.63,.31),(-.56,.318),(-.48,.235),(-.34,.183),(-.19,.161),(-.134,.11),(-.1,.055),(.03,.055)]],gold[1],15)
 for z,r in [(-.55,.316),(-.327,.186),(-.192,.171)]:lathe(q,[(z*s,r*s),((z+.027)*s,r*s)],gold[2],15)
 lathe(q,[(-.797*s,.042*s),(-.75*s,.071*s),(-.69*s,.071*s),(-.62*s,.03*s)],gold[0])
 for f in range(9):
  a=tau*f/9;d=polar(a,s*.212);v=polar(a+pi*.5,s*.029);r=q+d-Z*s*.42
  face([r-v,r+Z*s*.06-d*.09,r+v,r-Z*s*.055+d*.12],steel)
def clump(p,w,mm,count):
 for j in range(count):
  a=u(0,tau);s=u(.45,.94)*w;v=polar(a,s,u(-.5,.42)*s);x=p+polar(a,u(.05,1.21)*w,u(-.5,.42)*w)
  d=polar(a+1.57,s*u(.18,.38));b=x+v*.5
  face([x,b+d,x+v-Z*s*.41,b-d],pick(mm))
def fork(p,a,length,up,w,lvl,mm,style):
 count=R.randint(4,6);P=[p];rads=[w*1.12]
 az=a
 for i in range(count):
  az+=u(-.52,.52)
  vz=up+(i/count-.45)*.75+u(-.4,.4)
  if style==2:vz-=.34
  d=polar(az,1,vz).normalized()*length/count*u(.82,1.21)
  q=P[-1]+d
  if q.z<.4:q.z=.4+u(.1,.3)
  P.append(q);rads.append(max(.011,w*(1-.89*(i+1)/count)**.85))
 limb(P,rads,mm,.12)
 if lvl:
  for j in range(R.randint(2,3)):
   k=min(count-1,max(1,int(count*(j+1)/3)))
   fork(P[k],a+((-1)**j)*u(.55,1.31),length*u(.34,.7),u(-.11,1.1),max(.019,rads[k]*u(.52,.78)),lvl-1,mm,style)
 elif style==3 and u(0,1)>.24:clump(P[-1],u(.14,.34),wine,14)
 elif style==2 and u(0,1)<.46:
  q=P[-1]
  for i in range(3):
   x=q+polar(u(0,tau),.08);v=x-Z*u(.16,.49);twig(x,v,.013,.008,lichen[1],4)
   clump(v,.06,lichen,5)
 return P
def trunk(style,mm,line,radii):
 foot(1.07 if style!=2 else 1.49)
 for i in range(9):
  a=i*tau/9+u(-.2,.2);s=u(1.12,1.72)
  limb([V(line[1]),polar(a,.51,.55),polar(a+.18,s*.59,.27),polar(a-.08,s*.78,.15),polar(a+.17,s,.01)],[.26,.281,.17,.091,.021],mm)
 limb(line,radii,mm,.121,True)
def oak(style):
 mm=bone if style==2 else wood
 if style==0:
  P=[(0,0,.01),(.12,0,.7),(-.21,.16,1.84),(-.06,0,2.4),(-.38,.21,3.31),(.12,.12,4.17),(.31,-.18,4.86),(.04,0,5.63),(.29,.18,6.19)]
  r=[.65,.57,.47,.56,.38,.28,.2,.127,.082]
 elif style==2:
  P=[(0,0,.02),(-.39,0,.73),(-.51,.29,1.43),(-.12,.14,1.92),(.8,.1,2.07),(1.6,-.1,2.52),(2.17,0,2.87),(2.39,.03,3.88),(2.14,.08,4.55)]
  r=[.72,.65,.58,.56,.52,.39,.3,.17,.081]
 else:
  P=[(0,0,.01),(.19,.08,.85),(.16,.18,1.72),(-.37,.22,2.53),(-.76,.18,3.48),(-.62,.0,4.02),(-.94,.18,4.78),(-1.18,.12,5.21),(-1.53,.48,5.66)]
  r=[.53,.51,.41,.4,.315,.256,.187,.126,.048]
 trunk(style,mm,P,r)
 for i in range(12):
  k=2+i//2;a=i*2.42+.22*style
  if style==2 and i<2:a=pi+(i-.5)
  if style==0 and i<2:a=[-.24,3.16][i]
  branches=fork(V(P[k]),a,u(2.2,3.32)*(1-(k-2)*.069),u(.03,.6)+.057*(k-2),min(r[k]*.72,.296),2,mm,style)
  if style==0 and i in [0,1,5,7]:bell(branches[-2],u(.61,.92))
 if style==0:
  for i in range(3):lathe(V((-.18+.036*i,.13,1.94+.12*i)),[(0,.543),(.061,.544)],steel if i!=1 else gold[1],17)
 if style==2:
  for p in P[3:7]:mossy(V(p)+Z*.38,.38,8)
def pine():
 P=[(0,0,.01),(.1,.1,.83),(.03,.1,1.72),(.21,.15,2.53),(.16,.2,3.37),(.09,.27,4.25),(-.12,.24,5.41),(-.22,.18,6.21),(-.5,.24,7.12),(-.5,.04,7.94),(-.38,0,8.32)]
 trunk(1,wood,P,[.482,.357,.29,.266,.231,.185,.146,.106,.081,.048,.019])
 for i in range(48):
  j=2+i/6.35;k=int(j);a=i*2.39
  p=V(P[k]).lerp(V(P[k+1]),j-k)
  s=u(.7,1.13)*(2.94-.288*k)
  A=polar(a);B=polar(a+pi/2);q=p+A*s*.46-Z*s*.23;tip=p+A*s-Z*s*u(.06,.36)
  limb([p,q,tip],[s*.041,s*.03,.011],wood,.08)
  for d in range(8):
   n=d/8;sign=(-1)**d
   x=p.lerp(q,2*n) if n<.5 else q.lerp(tip,2*n-1)
   t=x+(A*.42+B*sign*.37-Z*u(.14,.58))*s*(1-.57*n)
   twig(x,t,.022,.009,wood[1],4)
   if i<5 or i%9==0:continue
   for z in range(10):
    h=x.lerp(t,u(.04,1));r=u(.09,.24)*s+.056;angle=a+sign*u(-.3,1.44)
    f=polar(angle,r,-u(.21,1.67)*r)
    v=polar(angle+pi/2,.34*r)
    face([h-v*.18,h+v,h+f,h-v*.37+f*.4],pick(needle[0:3] if z<5 else needle[1:]))
    face([h-Z*.04,h+Z*.082,h+f],pick(needle))
 clump(V(P[-1]),.25,needle,19)
 for i in range(8):
  a=i*tau/8;pos=V(P[-1])+polar(a,.09)
  face([pos,pos+Z*u(.24,.48),pos+polar(a+pi/2,.07)],needle[2])
def crags(kind):
 foot(1.68 if kind!='peat' else 1.38)
 if kind=='cairn':
  for i in range(6):
   z=i*.4;rad=1.34-i*.174;x=.064*sin(i*2.6)
   rock(V((x,.1,z)),rad,rad*.65,.48,pick(stone[1:]),7)
  for i in range(4):rock(polar(i*1.63,1.26),.46,.5,.67,stone[i])
  for i in range(7):mossy(polar(i*1.1,.91,.32),.271,4)
  lathe(V((.06,.04,2.44)),[(0,.19),(.22,.16),(.51,.045)],gold[0],7)
 elif kind=='slate':
  for i in range(8):
   x=u(-1.95,1.5);y=u(-.5,1.08);h=u(.9,2.3)+y*.54;v=V((x,y,0));d=u(.46,.93);w=u(.56,.84)
   rock(v,w,d,h,pick(stone[1:]),7,stretch=h*.29)
   mossy(v+Z*h+V((h*.29,0,0)),.33,6)
  for i in range(16):
   p=polar(u(pi,tau),1.6);s=u(.12,.44)
   rock(p,s,s*.85,s,stone[3],6);grass(p,s*1.45,moss)
 else:
  for i in range(12):
   pos=polar(i*.731,u(.12,1.62));d=u(.13,.46);h=u(.28,.86)
   rock(pos,d,d,h,pick(stone[:2]),6)
   mossy(pos+Z*h,d*.46,5)
   grass(pos,h*1.45,reeds,14)
  for i in range(13):
   v=polar(i*tau/13,1.65);grass(v,u(.25,.67),lichen,16)
   for j in range(3):
    q=v+polar(j*2.7,.16,u(.05,.31))
    lathe(q,[(0,.047),(.21,.025)],bone[1],6)
    lathe(q,[(.21,.127),(.24,.127),(.287,.067),(.3,.017)],wine[i%4],6)
def shard(p,vec,s,n=6):
 d=vec.normalized();x,y=orient(d);t=u(.61,.9)
 strips([[p+vec*h+s*r*(x*cos(k*tau/n)+y*sin(k*tau/n)) for k in range(n)] for h,r in [(0,.72),(.19,1),(t,.86),(1,.035)]],[pick(gem) if i!=0 else ivory for i in range(n)])
def sunshard():
 foot(1.66,sand)
 for i in range(13):
  a=i*2.41;h=(4.4-i*.265)*u(.8,1.1)
  p=polar(a,i*.088);vec=polar(a,h*(.11+i*.065),h)
  shard(p,vec,u(.27,.58),pick([4,5,6]))
 for i in range(23):
  p=polar(i*2.21,u(1.01,1.62));s=u(.17,.49)
  rock(p,s,s*.86,s*1.26,pick(sand),6)
def relic():
 foot(1.81,sand)
 p=V((-.54,.26,0))
 for h,r,m in [(0,1.18,sand[1]),(.38,1.04,sand[2]),(.52,.91,sand[3]),(.67,.81,gold[1]),(.79,.83,sand[2])]:
  lathe(p,[(h,r),(h+.1,r),(h+.14,r-.041)],m,8)
 lathe(p,[(.86,.755),(3.22,.736)],sand[1],16)
 for j in range(14):
  k=tau*j/14;q=p+polar(k,.73);z=3.47+.35*cos(k*2)+u(-.06,.17)
  lathe(q,[(.85,.126),(z-.08,.119),(z,.063)],sand[j%3+1],8)
 for h in [1.05,2.58]:
  lathe(p,[(h,.848),(h+.05,.877),(h+.17,.85)],gold[1],16)
  for i in range(14):
   k=tau*i/14;q=p+polar(k,.878,h+.082);v=polar(k+pi/2,.11)
   face([q-v,q+Z*.071,q+v,q-Z*.071],gold[2])
 for i in range(6):
  q=p+polar(2.44*i,.46,2.98)
  shard(q,polar(2.44*i,.41,u(.83,1.92)),u(.13,.33))
 for i in range(7):
  q=V((u(.62,1.54),u(-1.1,.4),0));r=u(.28,.63)
  rock(q,r,r*.83,r*u(.74,2),pick(sand),5)
  if i%2:shard(q,polar(i*1.85,.58,u(.85,1.77)),.248)
# The Teeth of the King. Bedrock courses are displaced together along the
# thrust direction. Recessed terraces follow the split, including the snow line.
rhyolite=mats('Rhyolite',(.11,.138,.167),[.49,.63,.81,.99,1.24,1.53],1.35)
calcite=mats('Ironstone',(.414,.219,.107),[.54,.71,.91,1.05,1.34,1.75],1.25)
granite=mats('Gneiss',(.23,.26,.29),[.41,.62,.81,1,1.27,1.54],1.7)
ice=mats('Rime',(.644,.66,.67),[.72,.89,1,1.19],1.78)
def massif(p,w,d,h,lean,kind,glacier=False):
 mm=[rhyolite,calcite,granite][kind]
 if kind==0:
  tiers=[(-.02,1.14),(.09,.91),(.27,.802),(.31,.735),(.39,.76),(.61,.49),(.66,.38),(.74,.395),(.92,.21),(1,.05)]
 elif kind==1:
  tiers=[(-.04,1.17),(.21,.987),(.224,.856),(.282,.883),(.3,.816),(.327,.864),(.59,.763),(.611,.738),(.719,.623),(.807,.691),(.846,.672),(.853,.594),(.892,.641),(.966,.609),(1,.49)]
 else:
  tiers=[(-.023,1.16),(.19,.81),(.31,.74),(.44,.562),(.5,.51),(.52,.491),(.68,.39),(.72,.317),(.81,.223),(.875,.201),(.954,.117),(1,.019)]
 n=R.randrange(12,20);phi=u(0,tau)
 ridges=[]
 for j in range(n):
  a=phi+(j+u(-.23,.23))*tau/n;v=u(.9,1.15)*(1 if j%2 else .85)
  ridges.append((a,v,u(.948,1.037) if kind==1 else u(.911,1.04),u(-.11,.1),R.randint(-1,1)))
 rings=[]
 for f,r in tiers:
  row=[]
  for j,(a,v,q,angle,col) in enumerate(ridges):
   a+=angle*f
   vz=f*q+sin(a)*(.044 if kind==1 else .062)*f
   p0=p+V((lean*f**1.25 if f>0 else 0,.16*f*h,h*vz))
   t=r*v*u(.964,1.036)
   row.append(p0+V((w*t*cos(a),d*t*sin(a),0)))
  rings.append(row)
 for i,(layer,nxt) in enumerate(zip(rings,rings[1:])):
  upper=tiers[i+1][0];diff=tiers[i][1]-tiers[i+1][1]
  for j in range(n):
   k=(j+1)%n;color=max(0,min(5,2+ridges[j][4]+R.choice([0,0,0,1,-1])))
   if kind==1:
    if i in (2,4,10):color=0
    if i in (1,6,12):color=4
    if i==13:color=5
   elif kind==0 and i in (3,6):color=max(0,color-1)
   ringcolor=mm[color]
   a,b,c,e=layer[j],layer[k],nxt[k],nxt[j]
   if not kind==1 and u(0,1)<.64:facets=[(a,b,c),(a,c,e)]
   else:facets=[(a,b,c,e)]
   for v in facets:
    normal=(v[1]-v[0]).cross(v[2]-v[0]).normalized()
    cover=glacier and upper>.49 and normal.z+upper*.65+u(-.07,.07)>.988
    face(v,pick(ice) if cover else ringcolor)
 centre=sum(rings[-1],V((0,0,0)))/n+Z*h*(.011 if kind==1 else .03)
 for j,pt in enumerate(rings[-1]):
  face([pt,rings[-1][(j+1)%n],centre],ice[2] if glacier else mm[4])
def mountain(kind):
 mm=[rhyolite,calcite,granite][kind]
 if kind==0:
  crown=[(-.72,.44,3.4,2.35,9.91,2.08),(-2.37,.84,1.84,1.71,6.73,.44),(1.54,1.43,1.94,1.68,8.15,2.39),(.51,-1.37,1.82,1.68,5.28,.24),(-1.74,-.97,1.39,1.42,7.28,2.1)]
 elif kind==1:
  crown=[(-1.07,1.01,3.27,2.39,6.28,-.61),(1.36,.73,2.26,2.16,5.49,.56),(.71,-1.17,1.86,1.49,4.45,.62),(-2.4,-.52,1.48,1.58,3.76,-.72)]
 else:
  crown=[(.43,.63,3.69,3.28,9.16,-1.19),(-2.51,.44,1.8,2.65,5.69,-.81),(2.19,.51,2.36,1.82,6.8,-.46),(.61,-1.1,1.93,1.94,4.48,1.47)]
 for x,y,w,d,h,lean in crown:massif(V((x,y,.0)),w,d,h,lean,kind,kind==2)
 for i in range(17):
  a=tau*(i+u(-.36,.36))/17;v=polar(a,u(2.88,3.43));v.y*=.83
  w=u(.61,1.42);h=u(1.6,3.73)
  if kind==0:lean=u(.29,1.18);h*=u(.78,1.39)
  elif kind==1:lean=u(-.2,.3);h*=.8
  else:lean=u(-.58,.36)
  massif(v,w,u(.72,1.41),h,lean,kind,kind==2 and i%2==0)
 for i in range(113):
  a=tau*i/113;r=u(3.37,5.22);p=polar(a,r);p.y*=.78;s=u(.12,.61)*(1.32-.37*(r-3.34))
  rock(p,s,s*u(.5,1.26),s*u(.41,1.67),pick(mm),pick([5,6,7]),stretch=.158)
  if i%6==0:grass(p,s*u(.7,1.13),moss if kind!=1 else reeds,9)
  if kind==2 and i%5==0:rock(p,.51,.43,.42,pick(ice),6)
 if kind==1:
  for base in [V((2.14,-2.51,1.1)),V((-2.61,-2.82,.46)),V((-.93,.64,5.96))]:
   for i in range(5):
    a=i*2.4;shard(base+polar(a,.46),polar(a,u(.2,.66),u(.56,1.67)),u(.14,.33))
 if kind==0:
  for i in range(17):
   a=tau*i/17;v=polar(a,3.71);v.y*=.84;mossy(v+Z*.21,.62)

def export(name,hh):
 O=[];proj=[];a=radians(38);Y=V((0,sin(a),cos(a)));D0=V((0,-cos(a),sin(a)))
 for mat,(pts,faces) in G.items():
  data=bpy.data.meshes.new('twig');data.from_pydata(pts,[],faces);data.materials.append(mat);data.update()
  o=obj(name,data,(0,0,0));O.append(o)
  proj.extend((p[0],Y.dot(V(p))) for p in pts)
 xs,ys=zip(*proj);x0=min(xs);x1=max(xs);y0=min(ys);y1=max(ys)
 x=(x0+x1)/2;y=(y0+y1)/2
 h=hh if S.cycles.samples>=10 else int(hh*.48)
 scale=(y1-y0)*1.038
 w=int(math.ceil(h*(x1-x0)*1.038/scale))
 S.camera.location=V((x,0,0))+Y*y+D0*40
 cam.ortho_scale=scale*max(w/h,1)
 S.render.resolution_x=w;S.render.resolution_y=h;S.render.filepath=D+'/'+name+'.png'
 roots[name]=dict(x=round(.5-x*h/w/scale,6),y=round(.5+y/scale,6),w=w,h=h)
 print('RENDER',name,roots[name],flush=True)
 bpy.ops.render.render(write_still=True)
 for o in O:bpy.data.objects.remove(o,do_unlink=True)
 G.clear();json.dump(roots,open(D+'/roots.json','w'),indent=2)
roots=json.load(open(D+'/roots.json')) if os.path.exists(D+'/roots.json') else {}
for n,gen,h,seed in [('bellOak',lambda:oak(0),690,169),('blackPine',pine,680,227),('ashThorn',lambda:oak(2),617,953),('wineElm',lambda:oak(3),675,405),('cairn',lambda:crags('cairn'),460,417),('slate',lambda:crags('slate'),518,201),('peat',lambda:crags('peat'),476,454),('sunShard',sunshard,579,532),('reliquary',relic,618,843),('crag',lambda:mountain(0),887,1123),('mesa',lambda:mountain(1),879,1213),('scree',lambda:mountain(2),890,1112)]:
 if len(args)>1 and n not in args[1:]:continue
 R.seed(seed);gen();export(n,h, )
