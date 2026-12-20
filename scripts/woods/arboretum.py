"""Generate game art in Blender. Run blender -b -t 4 -P scripts/woods/arboretum.py -- 14"""
import bpy,os,json,sys,math,random
from mathutils import Vector as V
from collections import defaultdict
from math import sin,cos,pi,tau,radians
D=os.environ.get('WOODS_TMP','/tmp/silva'); os.makedirs(D,exist_ok=True)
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

def job(name,h,g,seed):
 if len(args)>1 and name not in args[1:]:return
 R.seed(seed);g();export(name,h)
# Richer diffuse material in the uplands. Sky occlusion drives the value of the inner canopy.
sun.energy=3.82
sun.color=(1,.856,.674)
bg.inputs[0].default_value=(.306,.461,.582,1)
bg.inputs[1].default_value=1.25
def foliage(n,c,warm):
 return [material(n,[v*k+b*max(0,(k-.51)*.5) for v,b in zip(c,warm)],0,.91) for k in [.48,.69,.94,1.19,1.53,2.06]]
leaves=foliage('Hornbeam',(.103,.243,.036),(.24,.12,.005))
spring=foliage('Hazel',(.068,.23,.077),(.106,.148,.005))
fall=foliage('Golden beech',(.369,.203,.019),(.228,.12,.017))
mangrove=foliage('Grove',(.029,.15,.077),(.186,.17,.014))
coral=foliage('Coral',(.409,.095,.023),(.414,.212,.043))
birch=mats('Birch',(.52,.454,.387),[.56,.8,.99,1.3],5)
lagoon=foliage('Willow',(.051,.179,.144),(.11,.15,.055))
purple=foliage('Amaranth',(.169,.048,.248),(.176,.094,.187))
cherry=foliage('Wild pear',(.551,.229,.221),(.217,.33,.28))
def leaf(x,r,a,z,mm):
 y=polar(a,1);v=polar(a+1.571,r*u(.184,.37));end=x+y*r+Z*r*z
 c=x.lerp(end,u(.33,.64))+Z*r*.172
 m=pick(mm);face([x,c-v,end,c+v],m)
def bundle(p,r,mm,depth=1,flat=1,willow=False):
 # Every spray has a denser interior. Grow leaflets outward from the branches,
 # then taper the silhouettes with thin pendant leaves.
 for j in range(49):
  a=j*2.399;f=u(.084,1.1);s=r*u(.42,.84);d=polar(a,f*r*.65)
  d.y*=depth;d.z=r*flat*u(-.35,.63)*(1-.33*f)
  v=polar(a+1.571,s*u(.33,.61));x=p+d;t=x+polar(a,s,s*u(-.63,.21));b=x.lerp(t,.47)+Z*.27*s
  face([x,b+v,t,b-v],pick(mm[:3] if d.z<0 else mm[1:5]))
  for i in range(6):
   q=b+v*u(-1.15,1.15)+Z*u(-.1,.26)*s
   leaf(q,s*u(.31,.75),a+u(-1.16,1.16),u(-.76,.48),mm[:4] if d.z<0 else mm[1:])
 if willow:
  for j in range(11):
   a=2.399*j;q=p+polar(a,r*u(.43,1.14),-.13*r);e=q+Z*(-r*u(1.1,2.9))+polar(a+1.3,.114)
   if e.z<.6:e.z=u(.38,.98)
   twig(q,e,.019,.009,mm[1])
   for i in range(14):leaf(q.lerp(e,i/14),u(.111,.217),a+i*2.13,u(-1.71,-.45),mm[1:5])
def crown(mm=leaves,bark=wood,style=0,tall=1):
 bend=u(-.68,.68)
 lean=u(-.75,.75)
 line=[V((0,0,.01))]+[V((bend*sin(j*1.33)*.46+j*lean*.15,sin(j*.955)*.29,.725*j*tall)) for j in range(1,10)]
 radii=[.593,.496,.423,.379,.315,.257,.191,.152,.11,.043]
 trunk(0,bark,line,radii)
 for j in range(13):
  k=3+int(j*.5);n=j/12
  a=j*2.399+u(-.2,.2);p=line[k];w=(2.42-.84*n)*u(.78,1.1)
  if style==1:w*=.69
  if style==2:w*=1.23
  v=polar(a,w,(.47+n*.54)*w);v.y*=.84
  q=p.lerp(p+v,.34)+polar(a+.81,.08,-.22)
  r=p.lerp(p+v,.71)+Z*u(-.13,.23)
  t=p+v
  limb([p,q,r,t],[.183-.09*n,.136-.07*n,.093-.053*n,.028],bark)
  for i in range(4):
   x0=r if i>1 else q
   b=a+[-.97,1.26,-.68,.41][i]
   x1=x0+polar(b,w*u(.21,.61),u(.43,1.05))
   v1=(x0+x1)*.5-Z*.116
   limb([x0,v1,x1],[.064,.041,.014],bark)
   size=u(.51,.911)
   if n>.84:size*=1.16
   if style==1:size*=.81
   bundle(x1,size,mm,.84,.62 if style==2 else 1,style==3 and i in (2,3))
   if j in (2,7,10):twig(x0,v1-polar(b+.56,.58,.116),.039,.014,bark[0])
 for j in range(3):bundle(line[-1]+polar(j*2.399,.36,u(.65,1.28)),.78,mm)
 if style==1:
  for j in range(20):
   z=u(.716,3.61);i=int(z/(.725*tall));p=line[i].lerp(line[i+1],z/(.725*tall)-i)
   a=u(3.53,5.79);d=polar(a,radii[i]*.967)
   v=polar(a+pi/2,u(.082,.18));face([p+d-v,p+d+Z*.082,p+d+v,p+d-Z*.06],wood[0])
job('oak',510,lambda:crown(leaves),9113)
job('hornbeam',521,lambda:crown(spring,wood,0,1.09),7115)
job('beech',512,lambda:crown(fall,bone,2,.91),516)
job('linden',521,lambda:crown(mangrove,wood,2,1),1553)
job('willow',520,lambda:crown(lagoon,wood,3,1.06),389)
job('aspen',519,lambda:crown(spring,birch,1,1.29),2271)
job('redgum',498,lambda:crown(coral,bone,1,1.2),628)
job('pear',519,lambda:crown(cherry,wood,0,.89),891)
job('mourner',524,lambda:crown(purple,wood,3,1.29),2009)

def glowstone(n,c,power):
 m=material(n,c,0,.45)
 s=m.node_tree.nodes['Principled BSDF']
 s.inputs['Emission Color'].default_value=(*c,1)
 s.inputs['Emission Strength'].default_value=power
 return m
frost=mats('Fir Snow',(.629,.719,.791),[.73,.9,1,1.2],4)
spruce=foliage('Spruce',(.048,.128,.105),(.076,.121,.072))
yew=foliage('Yew',(.043,.104,.114),(.021,.116,.142))
bluePine=foliage('Glacial',(.086,.171,.223),(.135,.243,.298))
redPine=foliage('Winter',(.263,.063,.085),(.196,.046,.076))
def fir(mm=spruce,snow=0,height=1,wide=1):
 bend=u(-.46,.43)
 p=[V((.049*sin(i+.23)+bend*i*i/121,.12*sin(.63*i),height*.815*i)) for i in range(12)]
 trunk(1,wood,p,[.449,.346,.291,.242,.221,.192,.145,.118,.093,.066,.04,.015])
 for i in range(61):
  s=i/61;z=1.5+9.39*s;k=int(z);x=p[k].lerp(p[k+1],z-k)
  a=i*2.399+u(-.1,.1)
  length=wide*(2.71-2.26*s)*u(.72,1.18)
  v=polar(a,length);d=polar(a+1.571,1)
  root=x+v*.41-Z*.215*length
  tip=x+v-Z*length*u(.034,.27)
  limb([x,root,tip],[.052*length,.033*length,.01],wood,.08)
  if i<5:continue
  cover=snow and u(0,1)<snow
  for j in range(13):
   n=j/13;start=x.lerp(root,n/.41) if n<=.41 else root.lerp(tip,(n-.41)/.59)
   L=length*(1-.67*n)
   end=start+v*.19+d*(L*.256*(-1)**j)-Z*L*u(.111,.35)
   for b in range(12):
    pos=start.lerp(end,u(.06,1))+d*u(-.041,.041)
    r=(.264+.16*L)*u(.44,1.1)
    leaf(pos,r,a+(-1)**j*u(.1,1.56),u(-1.16,-.12),mm)
   if cover:
    end=end+Z*.035
    q=start.lerp(end,.52)+Z*u(.072,.148)
    D=polar(a+1.06*(-1)**j,max(.11,.171*length))
    face([start+Z*.024,q+D,end-Z*.036,q-D],pick(frost))
    for v1 in (q-D,end):
     if u(0,1)<.3:
      face([v1-D*.153,v1+Z*.081,v1-Z*u(.096,.289)],frost[1])
 for j in range(5):
  q=p[-1].lerp(p[-2],.18*j)
  for i in range(29):leaf(q,u(.26,.37),i*2.399,u(-.52,.91),frost if snow and j%2==0 else mm)
 for i in range(64):leaf(p[-1],u(.125,.28),i*2.399,u(.47,2.13),frost if snow else mm)
 if snow:
  for i in range(16):
   pos=polar(i*2.4,u(.36,1.24));r=u(.26,.44)
   rock(pos,r,r*.81,r*.58,pick(frost))
job('fir',540,lambda:fir(),4625)
job('yew',510,lambda:fir(yew,0,1.24,.89),291)
job('spruce',510,lambda:fir(spruce,0,.91,1.19),317)
job('rime',535,lambda:fir(bluePine,.82,.99,1.04),9290)
job('cedar',535,lambda:fir(yew,.42,1.17,.84),817)
job('bloodFir',535,lambda:fir(redPine,.36,.91,.93),838)

char=mats('Pitch',(.041,.023,.026),[.53,.84,1.09,2.5],4.5)
haze=mats('Midnight',(.052,.041,.102),[.69,.93,1.29,2],4)
garnet=glowstone('Scorch',(.95,.112,.009),1.41)
blush=glowstone('Blush',(.8,.039,.143),1.16)
soul=glowstone('Soul',(.345,.091,.962),.81)
foam=glowstone('Sea',(.049,.932,.541),.86)
def twisted(bark,spark,leafy=None):
 # Lightning strikes hollow out the crown and reveal a sliver of hot wood down the heart side.
 points=[(0,0,.01),(.26,0,.8),(.04,.24,1.61),(.34,-.06,2.49),(.79,.13,3.28),(.93,.14,4),(.59,.1,4.91),(.76,.07,5.72),(1.23,.16,6.71)]
 radii=[.712,.652,.539,.497,.424,.32,.293,.184,.08]
 trunk(2,bark,points,radii)
 for j in range(7):
  p=V(points[j])-V((0,radii[j]*.97,0));q=V(points[j+1])-V((0,radii[j+1]*.98,0))
  limb([p,p.lerp(q,.47)+V((u(-.1,.1),-.042,.034)),q],[.037,.05,.017],[spark,spark])
 for i in range(9):
  j=2+int(i*.71);a=i*2.399+1.14
  start=V(points[j]);length=(2.71-.16*(j-2))*u(.83,1.13)
  points0=fork(start,a,length,u(.17,1.21),min(radii[j]*.68,.24),2,bark,1)
  for j in range(5):
   p=pick(points0[2:]);clump(p,u(.071,.124),[spark],5)
  if leafy and i%4!=1:bundle(points0[-1],u(.36,.86),leafy)
 for i in range(13):
  p=polar(i*1.567,u(.44,1.37),u(.02,.27));clump(p,u(.057,.094),[spark],5)
job('blight',514,lambda:twisted(char,garnet),376)
job('smoulder',518,lambda:twisted(char,garnet,coral),779)
job('phantom',523,lambda:twisted(haze,soul,purple),8174)
job('wraith',502,lambda:twisted(haze,soul),9973)
job('scarlet',518,lambda:twisted(bone,blush,wine),582)
job('lich',524,lambda:twisted(birch,foam,lagoon),6143)

def palm(mm,bend,n):
 foot(1.08,sand)
 for k in range(n):
  a=0 if not k else pi*.86
  s=1 if not k else .742
  p=polar(a,.06+.27*k)
  for i in range(24):
   t=i/23;b=polar(a,bend*(t*t*1.6-t*.46)*s,6.25*t*s)
   x0=p+b; x1=x0+polar(a,bend*(3.2*t-.46)*s*.044,.32*s)
   r=(.315-.143*t)*s
   limb([x0,x1],[r*.87,r],bone,.082)
   if i%3==0:limb([x1-Z*.064,x1],[r*1.14,r*.98],wood,.062)
  for i in range(23):
   a=i*2.399;length=s*(3.6-i*.081);droop=(2.55-i*.192)*s
   curve=[x1+polar(a,length*j/16,((1-j/16)*j/16*4.15*s+1.41*j/16)-droop*j/16-.64*j/16) for j in range(17)]
   side=polar(a+1.57)
   for j in range(16):
    p,q=curve[j:j+2]
    twig(p,q,.038*s,.027*s,mm[1],4)
    for f in (-1,1):
     width=(sin((j+.74)*pi/17)**.6)*u(.441,.754)*s
     d=side*width*f+polar(a,.31*s,-width*u(.71,1.3))
     face([p,q,q+d,p+d*.86],pick(mm[1:]))
  for i in range(7):
   q=x1+polar(i*2.399,.27,-.27);lathe(q,[(-.14,.052),(-.09,.111),(.046,.162),(.21,.084)],pick(coral[:3]),6)
job('coast',500,lambda:palm(leaves,1.26,1),3994)
job('coconut',518,lambda:palm(mangrove,2.04,2),1515)
job('fan',508,lambda:palm(coral,.59,1),3917)

def cap(pos,size,top,emit,style):
 # Soft convex silhouette over hollow fluted gills.
 N=48
 profile=[(.06,.29),(.21,.26),(.73,.09),(.984,-.03),(.999,.09),(.85,.39),(.64,.62),(.26,.867),(.07,.899)]
 if style==1:profile=[(.06,.21),(.53,.13),(.67,.06),(.84,.07),(1,.23),(.86,.35),(.63,.46),(.39,.5),(.06,.62)]
 if style==2:profile=[(.06,.35),(.43,.26),(.57,.14),(.87,.07),(.94,.12),(.95,.32),(.68,1.05),(.514,1.36),(.08,1.49)]
 phases=[u(0,6) for _ in range(3)]
 def pt(v,j):
  a=j*tau/N;r,h=profile[v]
  delta=(sin(3*a+phases[0])+.41*cos(7*a+phases[1])+.19*sin(14*a+phases[2]))*r
  a+=v*.028
  return pos+polar(a,size*(r+delta*.055),size*(h+.089*delta+.131*sin(a)*r))
 for v in range(8):
  for j in range(N):
   o=pt(v,j);q=pt(v+1,j);b=pt(v+1,j+1);c=pt(v,j+1)
   m=(emit if j%4==1 else bone[j%3]) if v<3 else emit if v==3 else top[min(4,max(0,v-4+R.choice([-1,0,0,0,1])))]
   face([o,c,b,q],m)
   if j%3==0 and v>=5 and u(0,1)<.51:
    radius=size*u(.027,.076)
    c0=(o+q+b+c)*.25
    s=(o-q).normalized()*radius;t=(c-o).normalized()*radius
    normal=(c-o).cross(q-o).normalized()
    c0+=normal*.029
    face([c0+s,c0+t,c0-s,c0-t],pick([bone[3],emit]))
 face([pt(8,j) for j in range(N)],top[4])
def toadstool(p,h,w,a,tilt,col,lum,style):
 points=[p+polar(a,tilt*(t*t+.162*sin(6.284*t)),h*t) for t in [0,.14,.41,.69,.9,1]]
 limb(points,[w*.28,w*.23,w*.127,w*.13,w*.16,w*.19],lichen,.073)
 cap(points[-1],w,col,lum,style)
 for i in range(7):
  ang=i*2.399
  p=points[4]+polar(ang,w*.55,w*.1);twig(points[4],p,w*.026,w*.016,bone[2])
  q=p-Z*w*u(.14,.81)
  twig(p,q,.018,.01,bone[1]);lathe(q,[(-.091,.016),(-.03,.063),(.071,.045)],lum,6)
def grove(style):
 foot(1.6)
 col,lum=[(purple,foam),(lagoon,foam),(redPine,soul)][style]
 toadstool(V((-.34,.2,0)),5.2,2.5,pi,.39,col,lum,style)
 for i in range(5):
  a=i*2.399;h=u(1.01,3.543);w=u(.7,1.71)
  toadstool(polar(a,1.13),h,w,a,.86,col,lum,i%3)
 for i in range(13):
  p=polar(i*2.399,u(1.2,2.08));s=u(.166,.362)
  lathe(p,[(0,s*.29),(s*1.8,s*.24)],bone[1],6)
  lathe(p+Z*s*1.73,[(0,s),(s*.48,s*.915),(s*.82,s*.11)],lum,9)
job('violet',515,lambda:grove(0),556)
job('kelp',515,lambda:grove(1),735)
job('inkcap',523,lambda:grove(2),1087)

# Exposed bedding planes. One mineral palette per region, with shared rocks scattered on trails.
def cliffs(n,c):
 return mats(n,c,[.42,.65,.81,1,1.23,1.63],1.32)
shapes=[
 cliffs('Granodiorite',(.186,.186,.174)),
 cliffs('Blue schist',(.152,.211,.301)),
 cliffs('Obsidian',(.116,.071,.083)),
 cliffs('Fluorite',(.126,.094,.191)),
 cliffs('Malachite',(.082,.151,.143)),
 cliffs('Jasper',(.38,.193,.113))
]
jewels=[moss,ice,[garnet]+gem[:2],[soul]+purple[1:4],[foam]+lagoon[2:4],gem]
def mineral(p,h,tilt,kind):
 a=u(0,tau);d=polar(a,tilt*h,h)
 v,w=orient(d);n=6;s=h*u(.09,.26);f=u(.67,.88)
 strips([[p+t*d+(v*cos(j*tau/n)+w*sin(j*tau/n))*s*r for j in range(n)] for t,r in [(0,.79),(.22,1),(f,.81),(1,.027)]],[pick(jewels[kind]) for j in range(n)])
def sprig(p,s,kind):
 if kind in (0,4):
  lathe(p,[(0,.11*s),(s,.024*s)],wood[0],5)
  for j in range(5):
   t=j*.147
   lathe(p,[(s*(.23+t),s*(.31-t*.33)),(s*(.62+t),.02*s)],pick(spruce[1:5] if kind==0 else lagoon[:5]),7)
 elif kind==1:
  rock(p,s*.674,s*.43,s*.32,pick(frost))
 else:
  for i in range(5):mineral(p+polar(i*2.4,.183*s),s*u(.41,.99),u(.0,.59),kind)
def rubble(k,n):
 mm=shapes[k];foot(1.54,mm)
 for i in range(3+n):
  p=polar(2.4*i,.267*i);p.y*=.74
  r=u(.64,1.36);h=r*u(.67,1.45)
  rock(p,r,r*.87,h,pick(mm[2:]),7,h*.243)
  if k==1:rock(p+V((h*.239,0,h*.93)),r*.91,r*.68,r*.21,pick(frost))
  elif k==0 or k==4:mossy(p+V((h*.239,0,h*.96)),r*.54,7)
  else: sprig(p+V((h*.239,0,h*.86)),r*.74,k)
 for i in range(9):
  p=polar(i*2.399,1.27)
  if n==0 or i%2:rock(p,.533,.44,u(.166,.71),pick(mm[1:]))
  elif k in (0,4):grass(p,u(.41,1.23),leaves if k==0 else lagoon,19)
  else:sprig(p,u(.59,1.4),k)
def ridge(k,style):
 global rhyolite,calcite,granite
 mm=shapes[k]
 rhyolite=calcite=granite=mm
 # Scree inclines and spires, not a scaled variation of a single peak.
 if style==0:
  rises=[(-1.6,.64,2.64,9.91,1.04),(1.34,.59,2.11,6.64,.94),(-2.36,-.69,1.84,5.01,1.02),(.38,-.82,1.97,4.12,.35)]
 elif style==1:
  rises=[(0,.42,3.74,7.01,-.36),(1.89,-.72,1.88,4.47,.49),(-2.23,-.48,1.57,4.16,-.51)]
 else:
  rises=[(1,.51,2.44,10.98,-1.43),(-1.79,.66,2.11,8.23,-.81),(2.81,1.17,1.42,6.13,-1.09),(.27,-.74,2.22,7.25,-1.13),(-2.64,-.66,1.37,4.61,-.44)]
 for i,(x,y,d,h,lean) in enumerate(rises):
  if k==3:h*=1.19
  if k==1:h*=1.06
  q=V((x,y,0))
  massif(q,d,d*.9,h,lean,style,k==1)
  if k>1:
   for j in range(5):
    p=q+polar(j*2.399,d*.34,h*.79)+V((lean,.12*h,0));mineral(p,u(1.14,2.73),u(.0,.41),k)
 for i in range(20):
  a=i*tau/20;p=polar(a,u(2.16,3.47));p.y*=.73
  h=u(1.9,4.42)
  d=u(.95,1.57)
  lean=(.85 if style==0 else .12 if style==1 else -.68)*u(.7,1.7)
  massif(p,d,d*.9,h,lean,style,k==1)
  if i%2 and k!=1:
   for j in range(3):sprig(p+polar(j*2.399,.36,h*.88)+V((lean,.139*h,0)),u(.57,1.51),k)
 for i in range(101):
  a=tau*i/101;p=polar(a,u(3.11,4.87));p.y*=.79
  s=u(.23,.72);h=s*u(.68,1.53);rock(p,s,s*.81,h,pick(mm),stretch=.17)
  if k==1:rock(p+V((.13,0,h*.87)),s*.89,s*.66,h*.23,pick(frost))
  if k in (0,4) and i%4==0:mossy(p+Z*h*.86,.45,7)
  if i%4==1 or (k in (0,4) and i%2==1):sprig(p+Z*.23,u(.45,1.36),k)
  if k==4 and i%11==0:toadstool(p,u(.6,1.86),u(.33,.72),a,.15,purple,foam,i%3)
for k in range(6):
 for style in range(2):
  job('cobble%d%d'%(k,style),183,lambda:rubble(k,style),1128+k*51+style)
for k in range(6):
 for style in range(3):
  job('fell%d%d'%(k,style),631,lambda:ridge(k,style),3869+k*238+style*198)

# Hoarfrost's triangular silhouette follows the collision steps in world/map.js.
def hoarfrost():
 global granite,ice
 granite=cliffs('Old shield',(.167,.219,.261))
 ice=frost
 for i in range(-4,5):
  h=15-abs(i)*2.43
  massif(V((1.82*i,.31,0)),3.56,2.71,h,-.16*i,2,True)
  for k in (0,1):
   x=1.82*i+u(-.63,.63)
   massif(V((x,-.86-k,0)),u(1.3,2.19),1.74,(h+1)*u(.53,.86)*(1-.25*k),u(-1.24,.41),2,True)
 for i in range(40):
  x=u(-9.1,9.1)
  massif(V((x,u(-2.63,-2.21),0)),u(.73,1.17),u(.86,1.21),u(1.7,3.33),u(-.64,.26),2,True)
 for i in range(200):
  x=u(-9.52,9.52)
  y=u(-3.94,-2.56)
  s=u(.15,.62)
  rock(V((x,y,0)),s,s*.68,s*.73,pick(frost))
  if i%2:
   p=V((x,y-.14,.1));h=u(.63,1.74);lathe(p,[(0,.08*h),(h,.01*h)],wood[0],5)
   for j in range(5):
    k=.081+j*.172;r=.26-.031*j
    lathe(p,[(k*h,r*h),((k+.33)*h,.012*h)],pick(yew[1:4]),8)
    lathe(p,[((k+.06)*h,r*h*.89),((k+.36)*h,.017*h)],frost[3],8)
job('hoarfrost',1252,hoarfrost,7131)
# Understory props, smaller than a player.
def bramble(k):
 pal=[leaves,mangrove,purple,lagoon,coral,wine,redPine,bluePine][k]
 flowers=[cherry[4],spring[4],purple[5],foam,coral[4],wine[3],blush,frost[3]][k]
 foot(1.59)
 for i in range(14):
  a=i*2.399;p=polar(a,u(.22,1.53))
  h=u(.52,1.42);tip=p+polar(a,u(.11,.39),h)
  twig(p,tip,.072,.029,wood[2])
  bundle(tip,u(.48,.76),pal,.94,.76)
  if k==7:clump(tip+Z*.21,.38,frost,28)
  else:
   for j in range(4):
    q=tip+polar(j*2.399,u(.21,.56),u(.04,.4));clump(q,.145,[flowers],7)
def marsh(straw):
 foot(1.13)
 for j in range(21):
  x=u(-1.65,1.65);p=V((x,u(-.48,.63),0));h=u(.53,1.34)
  mm=reeds if straw else lichen
  grass(p,h,mm,18)
  q=p+V((.117,0,h*1.51))
  twig(p,q,.023,.012,mm[2]);lathe(q,[(-.21,.048),(.084,.061),(.26,.04)],pick(fall if straw else wood),6)
  if straw:clump(q,.13,fall[2:5],16)
def crystal(k):
 foot(1.26)
 for i in range(16):
  a=i*2.399;h=(3.7-i*.183)*u(.72,1.19)
  p=polar(a,i*.092);mineral(p,h,.07+i*.048,k)
for k in range(8):job('briar%d'%k,268,lambda:bramble(k),735+k*69)
for k in range(2):job('marsh%d'%k,256,lambda:marsh(k),718+k*51)
for k in range(1,6):job('gem%d'%k,322,lambda:crystal(k),743+k*37)

# Trail signs. Geometry is shared with the ridge kit, including old bronze and cut stone.
def fallen(snowy=False):
 foot(1.61)
 p=V((-1.96,.51,.46));q=V((2.06,-.64,.52))
 limb([p,p.lerp(q,.31),p.lerp(q,.57),q],[.47,.58,.62,.69],wood,.14,True)
 d=(q-p).normalized()
 for v in [q,p]:
  for j,r in enumerate([.546,.456,.393,.324,.277,.128,.062]):
   limb([v+d*(j*.009),v+d*(j+1)*.009],[r,r],[bone[j%2+1],bone[j%2+1]],.04)
 for j in range(10):
  pos=p.lerp(q,u(.1,.94))+Z*.534
  if snowy:rock(pos,.47,.42,.174,frost[2])
  else:mossy(pos,.316,7)
 for j in range(3):
  pos=p.lerp(q,u(.1,.82));end=pos+polar(j*2.399,.51,u(.71,1.27))
  limb([pos,end],[.223,.071],wood,.17,True)
 for j in range(12):
  pos=V((u(-1.61,.41),u(-1.1,-.49),.166))
  lathe(pos,[(0,.059),(.33,.028)],bone[1],7)
  lathe(pos,[(.32,.136),(.394,.151),(.47,.06)],pick(frost if snowy else coral[1:5]),7)
job('log',291,lambda:fallen(),427)
job('snowlog',291,lambda:fallen(True),685)
def skull(snowy):
 foot(1.6)
 mm=bone
 base=V((0,-.49,.391))
 for i,r in enumerate([.63,.577,.529,.491,.416,.289]):
  pp=base+V((0,.137*i,.21*i))
  rock(pp,r,r*.72,.48,pick(mm[1:]))
 for side in (-1,1):
  p=base+V((side*.441,-.37,.62))
  rock(p,.136,.11,.234,char[1],6)
  p+=V((0,.56,.48))
  line=[p]
  for i in range(6):
   q=line[-1]+V((side*(.37-.041*i),.13+u(-.15,.15),.14+i*.067))
   if i>0:
    r=q+V((-side*(.26-.032*i),.09,u(.52,.83)))
    limb([q,q.lerp(r,.5)+V((side*.041,0,0)),r],[.109,.069,.011],mm)
   line.append(q)
  limb(line,[.194,.168,.141,.132,.118,.087,.012],mm)
  if snowy:rock(V((side*.826,0,0)),.78,.36,.23,pick(frost))
job('stag',329,lambda:skull(True),6353)
job('bones',328,lambda:skull(False),5674)
def ringwheel():
 foot(1.49)
 for j in range(6):
  p=polar(j*2.399,1.31);grass(p,.61,leaves,23)
 def at(a,r,z=0):
  return V((r*cos(a),(.47*r*sin(a))+z,1.01+r*.87*sin(a)))
 for i in range(12):
  a=tau*i/12
  twig(at(0,0),at(a,1.26),.069,.061,wood[2],7)
  twig(at(a,1.29),at(a+tau/12,1.29),.127,.127,wood[3],7)
  twig(at(a,1.39),at(a+tau/12,1.39),.084,.084,steel,7)
 limb([at(0,0,.23),at(0,0,-.32)],[.218,.21],wood,0)
 limb([at(0,0,-.23),at(0,0,-.28)],[.226,.223],gold,0)
job('wheel',321,ringwheel,2471)
def watchpost(spark):
 foot(1.41)
 p=V((-.66,.08,0));top=p+V((.06,.071,3.87))
 limb([p,top],[.209,.133],wood)
 pp=top-Z*.4;end=pp+V((2.36,.068,.2))
 limb([pp-V((.58,.0,0)),end],[.142,.094],wood)
 limb([pp-Z*1.31,pp+V((1.33,0,.081))],[.116,.091],wood)
 for z in range(5):lathe(pp,[(z*.086-.25,.264),(z*.086-.214,.261)],gold[0],8)
 p=end-V((.41,0,1.18))
 twig(p,p+Z*1.16,.021,.025,steel)
 lathe(p,[(-.46,.27),(-.13,.33),(.25,.24)],spark,6)
 lathe(p,[(.19,.42),(.31,.47),(.647,.082)],steel,6)
 lathe(p,[(-.72,.081),(-.417,.446),(-.386,.393)],gold[1],6)
 for i in range(6):
  q=p+polar(i*tau/6,.347);twig(q-Z*.43,q+Z*.21,.044,.044,steel)
job('watch',328,lambda:watchpost(soul),5746)
job('gibbet',328,lambda:watchpost(garnet),3548)
def menhir(k):
 foot(1.56)
 m=shapes[k]
 rock(V((-.16,0,0)),1.08,.74,3.81,m[2],8,.298)
 for j in range(3):rock(V((.41-j*.38,-.48,0)),.441,.411,u(.43,1.06),pick(m))
 for i in range(5):
  p=polar(i*1.85,1.02)
  if k in (0,1):sprig(p,.72,k)
  else:mineral(p,u(.88,1.39),.47,k)
 q=V((.04,-.73,2))
 mm=[gold[1],foam,garnet,soul][k]
 for i in range(8):
  a=tau*i/8;v=tau*(i+1)/8
  twig(q+V((cos(a)*.383,0,.68*sin(a))),q+V((cos(v)*.383,0,.68*sin(v))),.046,.046,mm)
 twig(q-Z*.98,q+Z*.94,.041,.041,mm)
job('marker',342,lambda:menhir(0),1122)
job('icepost',342,lambda:menhir(1),1751)
job('vigil',342,lambda:menhir(3),5123)
def hearth():
 foot(1.67);p=V((0,0,0))
 for i in range(8):
  r=1.41-i*.11;z=i*.38
  lathe(p,[(z,r),(z+.051,r+.021),(z+.34,r-.031),(z+.39,r-.134)],pick(shapes[2][2:]),15)
 for z,r in [(0,1.41),(.414,1.31),(2.32,.828),(2.97,.737)]:lathe(p,[(z,r+.061),(z+.12,r+.072)],gold[0],16)
 lathe(p,[(3.086,.68),(3.14,.641)],garnet)
 for j in range(5):
  q=V(((j-2)*.27,-1.23,.517));h=1.21-.236*abs(j-2)
  twig(q,q+Z*h+V((0,.199,0)),.113,.077,garnet,7)
job('kiln',347,hearth,3221)
