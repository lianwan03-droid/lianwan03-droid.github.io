"""实测短片拟音。仅闹钟及操作声，不含音乐、采样和语音。"""
from pathlib import Path
import numpy as np
import math, wave, os, subprocess as sp
B=Path(__file__).resolve().parent
os.chdir(B)
R=48000
rng=np.random.default_rng(5944)
D=22.
N=round(D*R)
out=np.zeros((N,2),float)
def put(at,y,pan=0):
    i=round(at*R);l=max(0,-i);n=max(0,min(len(y)-l,N-max(i,0)))
    if not n:return
    out[i+l:i+l+n]+=y[l:l+n,None]*np.sqrt([[.5-pan*.5,.5+pan*.5]])
def tt(d):return np.arange(round(R*d))/R
def n(t,w):
    y=rng.standard_normal(len(t))
    if w<=1:return y
    a=np.cumsum(y);return (a-np.roll(a,w))/np.sqrt(w)
def high(t,w):
    y=rng.standard_normal(len(t));a=np.cumsum(y)
    return y-(a-np.roll(a,w))/w
def tone(t,f):return np.sin(2*np.pi*f*t)
def hit(at,v=.6,pan=0,hi=1):
    t=tt(.25)
    y=.7*np.sin(2*np.pi*(108*t+2.9*(1-np.exp(-42*t))))*np.exp(-19*t)
    y+=n(t,11)*np.exp(-96*t)*.3
    y+=.16*n(t,2)*np.exp(-233*t)*hi
    put(at,v*y*(1-np.exp(-3200*t)),pan)
def tick(at,v=.25,pan=-.18,h=1):
    t=tt(.12)
    y=.57*tone(t,1111*h)*np.exp(-185*t)+.23*tone(t,3173*h)*np.exp(-403*t)
    y+=.31*high(t,15)*np.exp(-179*t)+.44*n(t,10)*np.exp(-267*t)
    y+=.23*tone(t,315*h)*np.exp(-83*t)
    put(at,y*v,pan)
    put(at+.009,.28*y*v,pan)
def ring(at,v,h=1,pan=-.21):
    # 铃壳振型。短促撞击后各自衰减。
    t=tt(.53);y=0
    for f,strength,k in ((1478,.72,15),(1489,.4,12),(2412,.22,16),(3571,.38,19),(4730,.16,27),(7652,.07,57)):
        y+=strength*tone(t,f*h)*np.exp(-k*t)
    y+=.13*n(t,5)*np.exp(-55*t)
    y+=.27*high(t,8)*np.exp(-110*t)
    put(at,y*v,pan);tick(at+.024,v*.69,pan,h)
def swoosh(at,d=.32,v=.22,pan=0):
    t=tt(d)
    y=(n(t,26)*.63+n(t,64)*.33+.09*n(t,4))*np.sin(np.pi*t/d)**3
    put(at-d*.62,v*y,pan)
def scrape(at,d,v=.12,pan=.14):
    t=tt(d);u=t/d;env=np.sin(np.pi*u)**.65
    y=(n(t,3)*.51+high(t,12)*.15+n(t,21)*.45)*env
    y*=.7+.23*np.sin(u*22)+.04*np.sin(u*51)+.08*np.cos(u*30)
    put(at,y*v,pan)
def snap(at,v=.24,pan=0):
    hit(at,v*1.1,pan)
    t=tt(.066)
    for j,k in ((0,1),(.052,.66)):
        y=(.48*high(t,13)+.47*n(t,4)+.5*n(t,21))*np.exp(-57*t)
        put(at+j,y*v*k,pan);tick(at+j+.014,v*.8,pan,1.19)
def slide(at,d=.60,v=.14):
    t=tt(d)
    y=(.65*n(t,65)+.19*n(t,5))*np.sin(np.pi*t/d)**1.5
    put(at,v*y)
def fx():
    for j in range(7):
        ring(.012+j*.059,.238 if j<6 else .17,1+.126*(j%2)+rng.normal(0,.003),-.22+.1*(j%2))
    scrape(.124,.475,.145,.31)
    hit(.376,.49,.12)
    tick(.62,.38,.23)
    scrape(.60,.321,.11,.22)
    swoosh(1.14,.24,.121);hit(1.14,.66,.09)
    scrape(1.24,.39,.15,.15)
    for j in np.arange(1.28,D,.944):
        tick(j,.155,-.1,h=(.86 if int(j)%2 else 1.05))
    for at in (2.45,3.87,10.5,19.85):
        swoosh(at,.32,.168);snap(at,.3)
    scrape(4.26,.41,.147,.22)
    slide(5.3,.62,.14);hit(5.44,.43)
    tick(6.11,.47,.06)
    for k in [6.06,13.98]:
        for j in range(3):scrape(k+j*.41,.48,.101,.18 if j%2 else -.08)
        tick(k+1.28,.41,-.09,.89)
    scrape(7.35,.395,.177,.23)
    tick(7.79,.29,.1)
    slide(8.58,.62,.17);hit(9.19,.59,.06)
    scrape(9.32,.37,.175,.11)
    tick(11.33,.28,-.1);tick(11.59,.28,.18,1.16)
    slide(13.36,.62,.151)
    tick(13.98,.38,.11)
    slide(16.19,.68,.16);snap(16.87,.31)
    swoosh(17.96,.29,.145);snap(17.962,.29)
    for j in range(2):tick(18.37+.66*j,.38,-.09,j*.21+.72)
    slide(20.03,.61,.142);snap(20.65,.23)
    hit(20.71,.45);scrape(20.96,.33,.172,-.1)
    ring(21.33,.141,1.12)
    ring(21.394,.191,.99)
fx()
# 少量室内早期反射和木面共鸣。
dry=out.copy()
for dt,gain in [(.021,.10),(.037,.06),(.051,.05),(.073,.032),(.092,.023),(.117,.017)]:
    d=int(R*dt);out[d:]+=gain*dry[:-d,::-1]
out=np.tanh(out*2.45)*.91
out[-int(.2*R):]*=np.linspace(1,0,int(.2*R))[:,None]
with wave.open('fx.wav','wb') as f:
    f.setparams((2,2,R,0,'NONE','NONE'));f.writeframes(np.int16(out*32767).tobytes())
print('fx.wav',len(out)/R,'sec',float(20*np.log10(np.max(np.abs(out)))),'peak',float(10*np.log10(np.mean(np.square(out)))),'rms')
