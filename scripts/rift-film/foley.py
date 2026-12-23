"""Riftbound • original effects stem.
Generate using Python 3 + NumPy + SciPy. Timeline in film seconds at 48 kHz.
No recorded samples. The granular debris, water, animal roar, metal, impacts and reflections are synthesized.
"""
from functools import lru_cache
from pathlib import Path
import numpy as np
from scipy import signal as sig
from scipy.io import wavfile
import subprocess, re
rng=None
def R(*a):return rng.uniform(*a)
def section(k):
 # Every stretch of the film draws from a generator of its own: a change in one leaves the sound of the others as it is.
 global rng
 rng=np.random.default_rng([83103,k])
S=48000
N=52*S
mix=np.zeros((N,2),'f')
room=np.zeros((N,2),'f')
out=Path(__file__).with_suffix('.wav')
def gain(db): return 10**(db/20)
def clock(d):return np.arange(round(S*d))/S
def unit(x):return x/(np.mean(x*x)**.5+1.e-12)
def drift(t,rate):
 n=int(np.ceil(t[-1]*rate)+1)
 return np.interp(t,np.arange(n)/rate,R(-1.,1.,n))
@lru_cache(None)
def filt(a,b):return sig.butter(2,[a,b],btype='bandpass',output='sos',fs=S)
def noise(t,a,b):
 return unit(sig.sosfilt(filt(a,b),rng.standard_normal(t.size)))
def add(when,x,db,pan=0,wet=.21):
 # Constant-energy stereo, with fractional head delay for moving, close sounds.
 i=round(when*S)
 if i>=N:return
 x=x[:N-i]*gain(db)
 if isinstance(pan,tuple):
  p=np.linspace(*pan,x.size)
  a=np.arange(x.size)
  lr=[np.interp(a-np.maximum(0,q*p*24),a,x) for q in (1,-1)]
 else:
  p=pan
  lr=[np.roll(x,max(0,int(q*p*24))) for q in (1,-1)]
 angle=np.pi*(1+p)*.25
 stereo=np.column_stack((np.cos(angle)*lr[0],np.sin(angle)*lr[1]))
 mix[i:i+x.size]+=stereo
 room[i:i+x.size]+=stereo*wet

def puff(w,d,db,lo,hi,p=0,rise=.18,shape=2,rate=19,wet=.22):
 t=clock(d)
 peak=max(.00075,rise*d)
 a=np.clip(t/peak,0,1);b=np.clip((d-t)/(d-peak),0,1)
 env=np.sin(a*np.pi/2)**1.6*b**shape
 add(w,noise(t,lo,hi)*env*(1+.35*drift(t,rate)),db,p,wet)
def air(w,d,db,lo=60,hi=340,rise=.2,fall=.25):
 t=clock(d)
 e=np.sin(np.minimum(np.minimum(t/d/rise,(d-t)/d/fall),1)*np.pi*.5)**2
 swell=1+.5*drift(t,.9)+.15*drift(t,2.6)
 for p in (-.88,.88):
  l=noise(t,lo,hi)*(1+.42*drift(t,2.5))
  m=noise(t,hi*.74,hi*3.5)*(.25+.14*drift(t,3.5)+.05*drift(t,8))
  add(w,(l+m)*swell*e,db,p,.12)
def ring(w,d,db,f,p=0,wet=.4,bend=0,att=.002,shake=0):
 t=clock(d)
 y=f*(t+bend*(1-np.exp(-t/.058))*.058)
 y+=shake*np.cumsum(drift(t,31))*f/S
 e=np.minimum(1,t/att)*np.exp(-6*t/d)*np.minimum(1,(d-t)/.012)
 add(w,np.sin(np.pi*2*y)*e,db,p,wet)
def tap(w,db,f,p=0,d=.16,wet=.2,hard=1.):
 ring(w,d,db,f,p,wet,.19)
 for r,a in [(1.54,-7),(2.88,-8),(4.39,-12),(6.34,-15)]:
  ring(w,d*R(.3,.85),db+a,f*r,p,wet,.024)
 puff(w,d*.55,db-3,180*hard,2600*hard,p,.024,3,wet=wet)
def grit(w,d,db,n,p=0,lo=1400,hi=7900,wet=.15,tail=1):
 # Aggregating sparse clicks as impulses before filtering avoids thousands of tiny filters.
 t=clock(d)
 x=np.zeros(t.size)
 i=np.minimum((rng.random(n)**tail*len(t)).astype(int),len(t)-1)
 x[i]=rng.normal(0,1,n)*R(.1,1,n)
 x=sig.sosfilt(filt(lo,hi),x)
 x*=np.minimum(1,(d-t)/.009)*np.minimum(1,t/.002)
 x/=np.max(np.abs(x))+1e-9
 add(w,x,db,p,wet)
def swish(w,d,db,p,tone=1,wet=.19):
 puff(w,d,db,80*tone,430*tone,p,.36,1.95,24,wet)
 puff(w+.074*d,d*.76,db-4,380*tone,1410*tone,p,.49,2.1,38,wet)
 puff(w+.18*d,d*.78,db-12,1390*tone,6080*tone,p,.38,2.12,55,wet)
def cloth(w,d,db,p,tone=1):
 puff(w,d,db,180*tone,760*tone,p,.28,1.75,52,.11)
 puff(w+d*.1,d*.85,db-3,780*tone,4100*tone,p,.34,2.45,113,.09)
 grit(w,d,db+1,int(d*900),p,1200,7300,.12)
def wing(w,db,p=0,k=1):
 # Two unequal strokes. The broad downstroke compresses air, the upstroke leaks through the fan.
 swish(w-.127*k,.355*k,db,p,.81/k,.18)
 puff(w-.068*k,.193*k,db-1,64,172,p,.33,2.3,35,.17)
 cloth(w-.056*k,.149*k,db-8,p,1.18)
 for i in range(5):
  puff(w+(.018*i-.036)*k,.057*k,db-R(11,17),720,3270,p,.26,2.45,75,.14)
 swish(w+.133*k,.202*k,db-6,p,1.3/k,.12)
def rumble(w,db,d,p):
 puff(w,d,db,32,95,p,.012,2.1,9,.41)
 puff(w,d*.81,db-4,92,319,p,.021,2.52,15,.5)
 ring(w,d*.67,db,47,p,.33,1.1)
def rocks(w,d,db,n,p):
 for _ in range(n):
  u=R(0,1)**1.52
  f=R(137,730)
  pos=np.clip(p+R(-.62,.62),-.95,.95)
  z=w+d*u
  lv=db-R(0,10)-8*u
  tap(z,lv,f,pos,R(.092,.263),.59,.66)
  if R()<.36:tap(z+R(.044,.14),lv-5,f*1.02,pos,.105,.56,.77)
  grit(z,.138,lv-3,38,pos,700,4300,.29)
def glass(w,db,f,p,d=.91):
 for u,v in [(1,0),(1.0027,-4),(2.68,-12),(4.24,-18)]:
  ring(w,d/u**.25,db+v,u*f,p,.93,.0008,.009,.00023)
def thunder(w,db,p,d=2.2):
 rumble(w,db,d,p)
 for _ in range(5):
  q=np.clip(p+R(-.51,.51),-.83,.83)
  z=w+R(.019,.377)
  puff(z,d*R(.4,.84),db-R(6,10),38,147,q,.09,2,11,.7)
 puff(w,d*.64,db-6,160,660,p,.016,2.1,22,.61)
 puff(w,d*.28,db-9,220,1700,p,.008,3.3,43,.48)
 grit(w,.31,db-2,180,p,700,4200,.46,2.8)

def layer(w,d,db,points,p=0,wet=.19,env=None,wobble=.0,fuzz=.0):
 t=clock(d)
 e=np.sin(np.pi*t/d)**.88 if env is None else np.interp(t/d,*zip(*env))
 f=np.interp(t/d,*zip(*points))*(1+wobble*drift(t,27))
 a=2*np.pi/S*np.cumsum(f)
 add(w,np.sin(a)*e*(1+fuzz*noise(t,40,306)),db,p,wet)
def beads(w,d,db,p,size=1,amount=1):
 # Air entrainment. Bubble radius governs the fleeting upward pitch and damping.
 t=clock(d)
 x=np.zeros_like(t)
 for _ in range(round(amount*d*192)):
  z=rng.random()
  f=856*2**R(-1.48,2.95)/size
  j=int(z*len(t)); k=min(len(t),j+int(S*min(.132,41/f)))
  a=t[j:k]-t[j]
  rise=R(1,6)
  x[j:k]+=np.sin(a*f*np.pi*2*(1+rise*a))*np.exp(-a*(93+.054*f))*R(.12,.77)*np.clip(a*3100,0,1)
 e=np.sin(np.pi*t/d)**1.42
 add(w,(x+noise(t,446,3754)*.18)*e,db,p,.11)
def lap(w,d,db,p):
 beads(w,d,db+1,p)
 puff(w,d,db,128,937,p,.31,2.2,31,.21)
 puff(w+d*.16,d*.79,db-6,531,5830,p,.25,2.27,82,.15)
def bow(w,d,db,low,high,p=0,wet=.5):
 # Stone foundation and distant wind moving over the crack.
 t=clock(d)
 e=np.sin(np.pi*t/d)**1.21
 f=np.linspace(low,high,t.size)*(1+.04*drift(t,6))
 a=2*np.pi*np.cumsum(f)/S
 osc=np.sin(a)+.46*np.cos(2.029*a)+.31*np.sin(3.106*a)
 x=np.tanh(osc*(.69+noise(t,13,61)*.4)+noise(t,62,212)*.25)
 add(w,x*e,db,p,wet)
def flightpass(w,d,db,p,s=1):
 swish(w-.42*d,d,db,(p,-p),s,.43)
 layer(w-.49*d,d,db-4,[(0,183*s),(.38,174*s),(.58,94*s),(1,72*s)],(p,-p),.58,wobble=.05,fuzz=.81)
 grit(w-.084*d,.32*d,db+1,73,-p*.42,430,3101,.34)
def scatter(w,d,n,db):
 for j in range(n):
  p=R(-.9,.9)
  z=w+R(0,d)
  grit(z,R(.071,.24),db+R(-6,1),int(R(20,110)),p,828,5350,.51,1.92)
  if j%2==0:
   tap(z,db-R(1,6),R(208,628),p,R(.08,.18),.32,.81)
def chirr(w,f,p):
 layer(w,.49,-49,[(0,f*.84),(.2,f),(.64,f*.85),(1,f*.67)],p,.82,wobble=.018,fuzz=.37)
 layer(w,.41,-54,[(0,f*1.68),(.24,f*2),(.63,f*1.7),(1,f*1.51)],p,.71,wobble=.008,fuzz=.31)
def leather(w,d,db,p):
 t=clock(d)
 e=np.sin(np.pi*t/d)**1.35
 freq=(79+35*t/d+13*drift(t,33))*(1+.12*drift(t,14))
 a=np.cumsum(freq)*np.pi*2/S
 squeal=(np.sin(a)+.51*np.sin(a*2)+.21*np.sin(a*5))*(.5+.44*drift(t,62))
 add(w,(squeal+noise(t,146,1290)*.45)*e,db,p,.42)
 cloth(w,d,db-6,p,.76)
 for j in range(8):
  tap(w+R(.12,.75)*d,db-R(8,13),R(147,437),p,.058,.26,.64)

section(1)
# 0–5s. Near shore, dark lake. Birds scatter as the water lifts.
air(0,5.61,-41,73,368,.12,.18)
air(.32,5.06,-49,288,888,.34,.33)
for w,d,db,p in [(.05,1.62,-38,-.65),(.59,1.53,-39,.7),(1.5,1.12,-37,-.41),(1.97,1.64,-37,.47),(2.34,1.23,-38,-.76)]:
 lap(w,d,db,p)
for j in range(5):
 wing(.637+j*.449,-40+5*np.sin(j*.87),-.8+j*.414,1.07)
 wing(.945+j*.383,-46+5*np.sin(j*.96),-.6+j*.31,.89)
chirr(.82,986,-.33);chirr(1.34,1122,.69)
bow(.06,5.83,-35,46,61,-.05)
bow(1.92,3.69,-35,78,114,.02)
for p in (-.73,.72):
 beads(2.69,2.15,-34,p,1.22,1.9)
 beads(3.04,1.95,-34,p,.79,1.26)
 puff(2.87,2.17,-34,171,901,p,.68,1.83,31,.46)
 swish(3.59,1.66,-37,(p,0),.77,.52)
layer(2.49,2.7,-36,[(0,118),(.6,169),(1,321)],(-.42,.4),.58,wobble=.018,fuzz=.54)
layer(2.94,2.13,-29,[(0,33),(.59,43),(1,50)],0,.42,[(0,0),(.81,1),(1,0)],.008,.12)
section(2)
# 5–9s. The stone span breaks and the Rift races across the sky.
air(4.52,5.25,-41,55,298,.28,.25)
rumble(5.72,-29,3.12,-.18)
rocks(5.81,1.9,-40,24,-.2)
swish(5.81,.89,-33,(-.94,.86),.56,.53)
thunder(6.4,-26,-.33,2.46)
for j in range(9):
 p=-.8+j*.202
 puff(6.405+j*.062,.48,-33-R(0,6),382,2490,p,.027,3,25,.74)
 grit(6.41+j*.06,.35,-32,120,p,1490,6320,.64,1.8)
 glass(6.435+j*.058,-43,R(494,1100),p,1.46)
rumble(7.1,-24,2.05,.26)
for z,f in [(7.1,138),(7.126,96),(7.196,257),(7.358,141),(7.661,219)]:
 tap(z,-28,f,R(-.38,.53),.382,.58,.61)
 puff(z,.49,-34,151,1270,R(-.58,.53),.009,2.4,34,.57)
rocks(7.14,1.86,-32,64,.06)
swish(8.32,1.39,-28,(.69,-.49),.71,.22)
section(3)
# 9–14s. Rubble shears past us and space folds into a rotating vortex.
air(8.74,5.49,-37,88,561,.12,.12)
rocks(8.87,1.89,-31,27,.04)
for z,d,db,p,s in [(9.31,.71,-29,-.87,1),(9.86,.38,-32,.6,1.69),(10.23,.57,-30,.86,1.13),(10.51,.42,-33,-.61,1.42),(10.94,.78,-28,-.82,.77)]:
 flightpass(z,d,db-(11 if z in (9.86,10.51) else 3),p,s)
for j in range(7):
 u=j/7
 p=.83*(-1)**j
 d=1.12-.66*u
 w=10.52+3.72*u**.83
 swish(w,d,-36-(14 if j in (1,2,4,5) else 0),(p,-p),.87+u,.84)
 layer(w,d,-45,[(0,279+183*u),(.52,221+219*u),(1,103+301*u)],(p,-p),.79,wobble=.04,fuzz=.74)
 grit(w,d,-41,131,p,1891,5190,.91)
bow(10.39,3.78,-29,117,39)
layer(10.87,3.211,-34,[(0,141),(.55,208),(.81,310),(1,358)],(-.7,.76),.98,wobble=.009,fuzz=.44)
layer(11.38,2.69,-36,[(0,306),(.66,462),(1,882)],(.66,-.73),1.1,wobble=.008,fuzz=.38)
swish(13.39,.73,-28,0,.62,.32)
rumble(14.01,-29,1.14,.06)
def beast(w,d,db,p,pitch,soft=False):
 # Inharmonic paired folds, subharmonic rattle, gritty breath, and a changing
 # resonant cavity. Both throat tension and pressure drift during the bellow.
 t=clock(d); u=t/d
 def shape(points):return np.interp(u,*zip(*points))
 e=shape([(0,0),(.04,.21),(.091,.91),(.2,1),(.44,.87),(.487,.65),(.52,.81),(.623,.94),(.71,.78),(.81,.5),(.9,.32),(1,0)])
 f=shape([(0,51),(.061,69),(.12,133),(.24,149),(.39,124),(.5,89),(.57,108),(.69,103),(.81,68),(1,41)])
 if soft:
  f=shape([(0,49),(.28,58),(.41,74),(.69,59),(1,43)])
  e=np.sin(np.pi*u)**1.32
 f*=pitch*(1+.065*drift(t,26)+.047*drift(t,74)+.04*drift(t,142)+.027*np.sin(2*np.pi*(22*t-2*t*t)))
 a=np.pi*2*np.cumsum(f)/S
 b=np.pi*2*np.cumsum(f*(.54+.073*drift(t,34)))/S
 # Fold closure, unequal pulses and saturation produce a non-periodic growl.
 r=np.sin(a+.57*np.sin(b))+.59*np.sin(b)+.43*np.sin(a*1.54-1.1)
 y=np.tanh(3.9*r+noise(t,60,1160)*.54)
 breath=(noise(t,101,2757)+.48*noise(t,1550,4965))*(.69+.42*np.sin(a)+.23*np.sin(b))
 y=y*(1+.27*drift(t,79))+breath*.56
 op=shape([(0,.08),(.12,1),(.42,.91),(.53,.56),(.63,.82),(.8,.41),(1,0)]) if not soft else .16
 def filtered(l,h):
  return unit(sig.sosfilt(filt(l,h),y))
 throat=filtered(67,225)*.75+(filtered(181,372)*.67+filtered(527,681)*.42+filtered(991,1508)*.17)*(1-op)
 rasp=filtered(372,591)*.86+filtered(821,1021)*.43+filtered(1406,1700)*.21+filtered(2014,2808)*.11
 chest=np.sin(b)+.73*np.sin(b*.51)
 src=unit(throat+op*rasp+breath*.22+chest*.5)
 src=np.tanh(src*1.06)*1.39
 add(w,src*e*(1+.21*drift(t,67)),db,p,.59)
def fire(w,d,db,p):
 t=clock(d)
 u=t/d
 env=np.interp(u,[0,.061,.17,.69,.88,1],[0,.84,.9,1,.73,0])
 l=noise(t,52,159)
 mid=noise(t,158,543)
 high=noise(t,571,2817)
 a=np.tanh(.94*l+.71*mid+.25*high+.15*noise(t,1399,5900))*(1+.31*drift(t,11)+.24*drift(t,36))
 add(w,unit(a)*env,db,p,.34)
 for j in range(int(d*16)):
  z=R(.03,.93)
  h=R(.023,.18)
  puff(w+z*d,h,db+R(-13,-7),R(311,717),R(2300,4900),R(-.84,.84),.056,2.8,84,.38)
  grit(w+z*d,h,db+R(-10,-2),int(301*h),R(-.82,.82),930,6600,.37,1.8)
def clang(w,db,p,d,f):
 tap(w,db-2,f,p,.266,.45,1.14)
 for j,q in enumerate([1,1.477,2.371,3.123,4.362,6.28,8.126,9.78,12.82,15.92]):
  h=f*q
  for k in range(2):
   ring(w+R(.001,.006),d*R(.71,1.25),db-6-j*1.38-k*5,h*(1+k*.0074),p+(-1)**j*.193,.66,.017,.001,.001)
 puff(w,.246,db-4,710,5630,p,.012,3,52,.58)
def phantom(w,d,db,p,base):
 # A gliding whistle and its airy, glassy upper partials. As the creature turns
 # its head, a second resonance breaks away and descends out of phase.
 t=clock(d)
 u=t/d
 def path(nodes):return np.interp(u,*zip(*nodes))
 env=path([(0,0),(.18,.63),(.36,1),(.44,.82),(.53,.94),(.74,.64),(.88,.23),(1,0)])
 f=base*path([(0,.74),(.12,.79),(.26,1.1),(.4,1.23),(.58,1.12),(.73,.8),(.79,.84),(1,.39)])
 f*=1+.018*np.sin(2*np.pi*(5*t+t*t))+.013*drift(t,21)
 a=np.cumsum(f)*np.pi*2/S
 b=np.cumsum(f*(1.006+drift(t,13)*.009-.14*np.maximum(0,u-.65)))*np.pi*2/S
 src=(np.sin(a)+np.cos(b)*.56+.36*np.sin(a*2+.24*np.cos(a*.51))+.27*np.sin(b*.505)+.15*np.sin(b*3.038))
 src*=.8+.37*noise(t,24,94)+.12*drift(t,38)
 src+=.33*noise(t,369,1060)+.15*noise(t,1323,3421)
 add(w,src*env,db,p,1.04)
def demon(w,d,db,p,base):
 # Chattering insectile cry. Serrations chatter at an independent rate
 # from the main pitch, producing little changes as each swarm passes.
 t=clock(d); u=t/d
 e=np.sin(np.pi*u)**.79
 f=base*np.interp(u,[0,.19,.29,.34,.42,.5,.67,.83,1],[.72,1.12,1.29,1.11,1.23,1.17,.71,.66,.39])
 f*=1+.052*drift(t,35)+.024*drift(t,105)
 a=np.pi*2*np.cumsum(f)/S
 pulse=np.sin(np.pi*2*(t*(32-16*u)+.14*drift(t,32)))
 gate=.4+.62*np.square((pulse+1)/2)
 y=np.sin(a+.61*np.sin(a*.51))+.44*np.sin(a*.47)+.28*np.sin(a*2.413)
 y+=.5*noise(t,226,2077)+.19*noise(t,1725,3735)
 y=np.tanh(y*1.47)*gate
 y=y+.36*unit(sig.sosfilt(filt(525,1830),y))
 add(w,y*e*(1+.22*drift(t,44)),db,p,.53)
def batten(w,d,db,p):
 # Air forced through the tight membrane of a beating wing.
 puff(w,d,db,81,344,p,.27,2.74,28,.37)
 leather(w+.06*d,d*.64,db-4,p)
 puff(w+.148*d,d*.24,db-2,203,1326,p,.18,2.11,46,.29)
 puff(w+d*.48,d*.64,db-6,325,1718,p,.26,2.36,54,.31)
def bell(w,db,p,f):
 # The tower bell still swinging over the lake. Inharmonic minor-third partials.
 for j,(r,l) in enumerate([(0.504,-4),(1,0),(1.195,-5),(1.489,-8),(2.009,-3),(2.657,-13),(3.012,-10),(4.107,-19)]):
  ring(w+.013,3.941-j*.26,db+l,f*r,p,1.06,.003,.014,.0006)
  ring(w+.054,3.54-j*.21,db+l-5,f*r*1.004,p*.6,1.14,.004,.016,.0009)
 puff(w,.33,db-9,91,912,p,.031,2.86,19,.84)
def falling(w,d,db,p):
 # A falling wall loses its larger blocks first. The dense smaller debris
 # continues to arrive in showers after the heavy impacts have stopped.
 rumble(w,db-2,d,p)
 rocks(w,d*.82,db-7,39,p)
 scatter(w+.16,d*.87,28,db-8)
 for a in [0,.104,.162,.291,.43,.58]:
  pos=np.clip(p+R(-.29,.29),-.81,.81)
  z=w+d*a
  tap(z,db-2-a*9,R(88,199),pos,R(.28,.49),.56,.49)
  puff(z,.58,db-6-a*9,180,924,pos,.015,3.17,48,.58)
  grit(z,.42,db-6,182,pos,842,4344,.74,1.66)
 air(w+.08,d,db-12,196,819,.17,.34)

section(4)
# 14–19.75. The membrane splits. Staggered flocks of chittering demons.
air(13.97,5.94,-42,67,392,.08,.11)
bow(14.04,2.54,-29,42,94,-.08)
scatter(14.07,1.65,21,-40)
for p in (-.91,.91):
 swish(14.079,1.56,-31,(0,p),.47,.66)
 layer(14.176,1.966,-35,[(0,59),(.32,94),(.74,129),(1,78)],(.02*p,p),.81,wobble=.028,fuzz=.52)
 layer(14.368,1.46,-38,[(0,720),(.65,417),(1,216)],(.06*p,p),.75,wobble=.023,fuzz=.51)
 puff(14.92,1.22,-35,423,1910,(.08*p,p),.07,2.38,62,.63)
 for n in range(5):
  grit(14.8+n*.074,.341,-36,91,p*(n+1)/5,1176,4350,.72)
rumble(15.209,-28,1.49,.05)
for j,(z,p) in enumerate([(15.41,-.88),(15.834,.91),(16.562,-.75),(17.079,.79),(17.796,-.87)]):
 for k in range(4):
  w=z+R(0,.288)
  q=p*R(.45,1.06)
  start=R(-.16,.16)
  wing(w+.087,-39-R(0,5),q*.48,R(.61,.97))
  demon(w,R(.49,1.29),-37-R(0,7),(start,q),R(259,602))
  puff(w,.79,-41,117,917,(start,q),.34,1.98,46,.42)
 demon(z+.095,R(.67,.95),-29-R(0,3),(.12*p,p),R(211,478))
 batten(z+.122,.52,-33,p*.61)
 if j%2:flightpass(z+.61,.76,-32,p,1.22)
# One large beast comes close enough to hear its leathery wing joints.
leather(18.433,.491,-32,-.4)
demon(18.513,1.16,-24,(-.51,.77),294)
beast(18.651,.96,-30,(-.37,.68),1.12,True)
flightpass(19.264,.81,-24,-.96,.69)
batten(19.174,.54,-29,.64)
puff(19.469,.446,-32,60,178,.72,.24,3,17,.39)

section(5)
# 19.75–25.75. A moment of open air over the lake. Spectral calls cross the water.
air(19.65,6.87,-42,86,483,.08,.13)
lap(19.753,1.69,-42,-.61)
lap(20.08,1.62,-43,.58)
bell(19.962,-41,.38,238)
phantom(20.218,1.771,-28,(.41,-.16),613)
phantom(20.612,1.39,-36,(.73,-.49),423)
phantom(20.742,1.083,-39,(.32,-.61),942)
flightpass(21.548,.867,-32,.77,.85)
section(6)
# Breath freezes the air into shards, then strikes the rooftops.
for p in (-.8,.8):
 swish(21.698,.939,-31,(p,-.38),1.31,.72)
 layer(21.863,.653,-34,[(0,824),(.38,1132),(.78,531),(1,175)],(p,-.36),.76,wobble=.025,fuzz=.54)
 grit(21.895,.544,-31,129,(p,-.32),1207,5147,.55)
for n in range(25):
 q=R(-.89,.8)
 glass(21.914+R(0,1.04),-40-R(0,6),R(594,2047),q,R(.54,1.42))
thunder(22.36,-24,-.49,1.86)
puff(22.364,.618,-32,1053,4316,-.51,.01,3,65,.68)
scatter(22.381,1.04,22,-32)
fire(22.401,2.76,-34,(-.5,-.3))
fire(22.68,2.94,-39,.71)
rocks(22.423,1.39,-36,19,-.28)
bell(22.754,-40,.36,238)
phantom(22.942,1.57,-34,(.76,-.35),475)
flightpass(23.641,.94,-30,-.81,1.09)
rumble(24.322,-27,1.33,-.58)
puff(24.324,.687,-32,209,1842,-.62,.045,2.97,33,.51)
scatter(24.356,.67,14,-36)
batten(24.86,.78,-32,.69)
demon(24.82,1.07,-36,(.61,-.54),276)

section(7)
# 25.75–32. The red drake. A coarse trumpeting growl, then a jet
# of flame and three distinctly placed explosions among the towers.
air(25.36,6.72,-42,64,337,.067,.154)
flightpass(25.841,.78,-29,.88,.72)
for w,p in [(25.748,-.47),(26.775,.26),(27.981,.44),(29.61,-.48)]:
 batten(w,.92,-32,p)
beast(26.045,1.57,-23,(-.41,.18),1.31)
demon(26.156,1.292,-31,(-.46,.15),209)
layer(26.07,1.45,-32,[(0,156),(.15,267),(.37,333),(.62,219),(1,116)],(-.37,.26),.52,wobble=.076,fuzz=.71)
bow(26.079,1.438,-31,116,58)
puff(27.006,.486,-34,183,1077,-.16,.66,1.52,39,.42)
puff(27.421,.771,-31,250,1770,(-.22,.55),.054,1.65,33,.35)
fire(27.42,3.18,-33,(-.37,.64))
fire(27.45,2.85,-38,.66)
for z,p,db in [(28.0,.52,-25),(29.3,-.38,-26),(30.2,.29,-24)]:
 swish(z-.324,.496,db-5,(-.14,p),.71,.31)
 thunder(z,db,p,1.35)
 scatter(z+.081,.736,17,db-9)
 puff(z+.024,.67,db-6,373,1860,p,.082,3.24,43,.51)
fire(29.654,2.55,-40,-.54)
falling(30.113,1.742,-22.6,.19)
demon(31.328,.633,-39,(-.61,.49),282)

section(8)
# 32–36.5. Black dragon. Heavier wings and more resonant bass than the drake.
air(31.876,4.967,-41,68,331,.11,.23)
for p in (-.84,.84):
 swish(31.936,1.03,-30,(.12*p,p),.42,.47)
 leather(32.016,.482,-32,p)
 puff(32.36,.69,-28,56,162,p,.051,2.46,27,.47)
 tap(32.415,-30,92,p,.382,.46,.47)
 for j in range(5):
  tap(32.43+j*.043,-34-j*1.76,92+R(0,162),p*(.31+.14*j),.222,.39,.46)
rumble(32.4,-27,1.19,.03)
demon(32.07,1.13,-37,(-.75,-.52),278)
phantom(32.161,1.14,-39,(.32,.75),578)
beast(32.88,2.39,-22,.02,1.04)
beast(32.977,2.051,-27,-.31,.58)
beast(33.053,1.869,-32,.43,1.47)
bow(32.963,2.157,-29,84,36)
rumble(33.049,-27,1.83,-.19)
for j in range(4):
 p=(-1)**j*.82
 z=35.167+j*.206
 swish(z,.482,-34,(p,0),1.37,.64)
 layer(z,.521,-36,[(0,154+j*51),(.72,206+j*109),(1,516+j*107)],(p,0),.74,wobble=.023,fuzz=.61)
bow(35.108,1.28,-29,59,134)
layer(35.196,1.043,-32,[(0,139),(.62,221),(1,487)],0,.63,[(0,0),(.84,1),(1,0)],.014,.42)
fire(35.269,1.118,-34,.08)
thunder(36.204,-26,.32,1.271)
fire(36.201,1.777,-28,(.63,-.32))
beast(36.281,1.168,-31,.31,.63,True)
swish(36.846,.896,-30,(.75,-.33),.73,.45)

section(9)
# 36.5–42.125. The shield takes the flame. The sword turns it back.
clang(37.5,-25,-.27,2.22,238)
rumble(37.5,-26,1.471,-.15)
fire(37.51,2.842,-30,(.14,-.08))
for p in [-.81,.83]:
 fire(37.514,2.523,-35,p)
 scatter(37.51,2.39,19,-34)
for j in range(3):
 z=37.929+j*.767
 leather(z,.916,-31,.06-.19*j)
 tap(z+.147,-32,164,-.22,.244,.42,.6)
 layer(z,.88,-37,[(0,416),(.49,489),(.76,435),(1,415)],-.17,.45,wobble=.026,fuzz=.34)
air(39.53,2.41,-41,72,391,.14,.24)
bow(39.71,1.19,-31,61,146)
swish(40.368,.711,-35,(-.63,.38),1.47,.41)
flightpass(40.9,.624,-28,-.88,1.14)
clang(40.917,-30,.16,1.08,393)
layer(40.791,.49,-33,[(0,1863),(.38,1438),(.58,899),(1,692)],(-.91,.85),.74,wobble=.007,fuzz=.34)
for j in range(5):
 glass(40.98+j*.071,-39,982+j*183,R(-.79,.79),1.12)
layer(41.071,.792,-33,[(0,208),(.56,359),(1,877)],(-.36,.67),.52,wobble=.01,fuzz=.35)
swish(41.214,.869,-29,(-.83,.48),.78,.54)
thunder(41.8,-22,.22,2.14)
for p in (-.82,.84):
 puff(41.808,1.68,-33,473,3210,p,.036,3.2,64,.77)
 scatter(41.86,1.009,22,-32)
fire(41.83,1.34,-32,.05)
clang(41.816,-32,.25,1.17,332)
section(10)
# Sympathetic resonance of the shield and the vault of flame.
for p in (-.69,.69):
 layer(35.31,1.33,-34,[(0,386),(.67,474),(.94,815),(1,517)],(p,0),.84,wobble=.017,fuzz=.46)
 layer(36.67,.81,-31,[(0,284),(.56,222),(1,149)],(.49*p,-p),.71,wobble=.027,fuzz=.46)
 layer(37.51,2.54,-36,[(0,461),(.33,473),(.74,427),(1,495)],p,.68,wobble=.006,fuzz=.26)
 layer(37.91,2.37,-39,[(0,679),(.29,642),(.76,648),(1,786)],p,.76,wobble=.003,fuzz=.2)
 for j in range(4):
  glass(37.64+j*.59+R(0,.19),-39,R(823,1721),p,R(.44,1.24))
section(11)
# The city is still burning behind the defenders.
for p in [-.72,.72]:
 fire(31.61,10.417,-45,p)
 rumble(34.6+1.267*p,-39,1.43,p)
 scatter(36.046,5.5,22,-45)
phantom(38.27,1.43,-46,.71,506)
bell(39.704,-46,-.66,239)
section(12)
# 42.125–44. Golden reflections decay across the city and lake.
for j in range(4):
 p=(-1)**j*.79
 w=42.129+j*.284
 rumble(w,-31-j*1.68,1.302,p)
 puff(w,.856,-36-j*2,258,1311,p,.067,2.67,33,.71)
 glass(w,-38-j*1.56,739+R(0,396),p,1.43)
bow(42.256,1.659,-30,86,36)
for p in (-.88,.88):
 swish(42.516,1.121,-34,(.05*p,p),.49,.68)
section(13)
# 44–47. Fires under the last bells. Cold ripples in the foreground.
air(43.384,3.788,-42,96,492,.28,.18)
air(43.74,3.327,-49,361,914,.21,.29)
rumble(43.966,-32,1.383,.45)
fire(43.646,3.129,-38,-.61)
fire(43.961,2.627,-42,.68)
scatter(43.994,1.436,9,-42)
bell(44.213,-34,.34,238)
bell(45.531,-38,-.23,194)
lap(44.327,1.886,-42,.86)
lap(45.417,1.502,-40,-.38)
beads(45.712,1.131,-45,.08,1.17,.78)
section(14)
# The title and a return to the lake.
swish(46.771,1.013,-33,(-.73,.64),.52,.41)
rumble(47.5,-25,2.571,0)
clang(47.511,-27,0,2.69,147)
for f,p in [(73.4,.03),(110.27,.1),(294.14,-.31),(440.69,.31),(588.66,-.44),(877.16,.51)]:
 ring(47.519+R(0,.028),3.41,-32 if f<120 else -39,f,p,.61,.01,.009)
glass(47.61,-38,1175,.18,2.17)
air(48.12,3.86,-48,96,446,.42,.24)
lap(48.42,2.57,-41,.67)
lap(49.292,2.41,-39,-.58)
beads(49.74,2.04,-42,.18,1.24,.76)
section(15)
# Several pieces of close masonry strike the pavement as the tower settles.
for z,f,q in [(30.57,149,.42),(30.741,229,.61),(30.947,187,.08),(31.101,389,-.33),(31.392,417,-.24),(31.66,278,.24)]:
 tap(z,-28,f,q,.147,.51,.69)
 tap(z+.049,-34,f*1.06,q,.103,.39,.78)
 grit(z,.313,-33,116,q,776,4562,.64)
 puff(z,.24,-34,593,2563,q,.033,2.62,70,.54)
section(16)
# A suspended clapper taps the bell as it rocks back out of the smoke.
for w,p,f in [(44.213,.34,238),(45.531,-.23,194)]:
 tap(w,-40,f*1.52,p,.228,.59,.67)
 for r in [2.67,3.92,5.256]:
  ring(w+.007,1.46,-43,r*f,p,.96,.002,.005)
section(17)
# The fissure flares in alternating directions, illuminating each incoming wave.
for j,z in enumerate([14.61,15.13,15.32,16.82,17.65,18.37]):
 p=(-1)**(j+1)*.83
 db=-34 if j in [2,4] else -39
 grit(z,.26,db+3,84,(0,p),1183,5450,.74,1.78)
 puff(z,.265,db,308,2141,(.07*p,p),.04,2.34,38,.66)
 puff(z+.065,.85,db-1,68,233,p,.098,2.61,14,.69)
rumble(15.316,-33,.718,.03)
rumble(18.056,-34,.713,-.2)
for z,p in [(23.47,-.25),(23.94,-.31),(24.50,-.75)]:
 swish(z-.33,.45,-39,(.16,p),1.21,.41)
 puff(z,.364,-35,117,744,p,.013,2.62,17,.5)
fire(23.832,1.532,-39,(.08,-.68))
section(18)
# Small isolated stone impacts pan outwards with the blocks.
for w,p,fr in [(9.62,-.78,308),(9.69,-.61,196),(10.528,.54,156),(11.83,-.31,233),(12.572,.76,218)]:
 tap(w,-31,fr,p,.19,.64,.39)
 grit(w,.23,-36,56,p,1147,5807,.8,1.7)
chirr(.59,1387,-.67)
chirr(1.78,1246,.16)
section(19)
# Damped early reflections and stereo diffuse tail.
for k in range(2):
 t=clock(2.36)
 h=noise(t,81,2480)*np.exp(-3.55*t)*np.clip((t-.042)/.026,0,1)
 h=h/np.linalg.norm(h)*.79
 for m in [.031,.046,.074,.132]:
  h[int(S*(m+R(-.004,.004)))]+=.23
 r=sig.oaconvolve(room[:,k]*.76+room[:,1-k]*.24,h)[:N]
 mix[:,k]+=r
mix=sig.sosfilt(filt(30,12300),mix,axis=0)
mix=np.tanh(mix*2.48)/2.48
mix[-S:]*=np.linspace(1,0,S)[:,None]
def loud(x):
 log=subprocess.run(['ffmpeg','-hide_banner','-f','f32le','-ar','48000','-ac','2','-i','-','-af','ebur128=peak=true','-f','null','-'],input=x.astype('<f').tobytes(),capture_output=True,check=True).stderr.decode().split('Summary:')[-1]
 return log,float(re.search(r'I:\s+(-?[0-9.]+) LUFS',log).group(1))
log,L=loud(mix)
print(log)
mix*=gain(-16.6-L) # as loud as it is heard: the encoders add nothing, so the check below holds for the film
print(loud(mix)[0])
print('Peak per second, dBFS')
print(np.round(20*np.log10(np.max(np.abs(mix).reshape(52,-1),axis=1)+1e-7)).reshape(-1,13))
assert np.max(np.abs(mix))<.99
wavfile.write(out,S,np.rint(mix*32767).astype('<i2'))
