# Builds a soundtrack for a film from the sound cues it exported: python3 sound.py kind out.wav
import json,sys,wave,numpy as np
k,out=sys.argv[1:3];J=json.load(open(f'out/{k}.json'));SR=44100;T=J['T'];N=int((T+.05)*SR);rg=np.random.default_rng(7)
mus=np.zeros((N,2));fx=np.zeros((N,2))
def tt(d):return np.arange(int(d*SR))/SR
def put(b,t,x,g=1,pan=0):
    i=int(t*SR)
    if i<0 or i>=N:return
    x=x[:N-i]*g;b[i:i+len(x),0]+=x*np.sqrt((1-pan)/2);b[i:i+len(x),1]+=x*np.sqrt((1+pan)/2)
def band(x,lo,hi):
    F=np.fft.rfft(x);f=np.fft.rfftfreq(len(x),1/SR);g=1/(1+(f/hi)**6)
    if lo:g=g*(1-1/(1+(f/lo)**4))
    return np.fft.irfft(F*g,len(x))
def noise(d,lo,hi):x=band(rg.standard_normal(int(d*SR)),lo,hi);return x/(np.abs(x).max()+1e-9)
def env(t,a,dk):return np.minimum(1,t/a)*np.exp(-t/dk)
def fade(x,a=.01,r=.05):n=len(x);t=np.arange(n)/SR;return x*np.minimum(1,t/a)*np.minimum(1,(n/SR-t)/r)
def sweep(f,ph=0):return np.sin(2*np.pi*np.cumsum(f)/SR+ph)
hz=lambda m:440*2**((m-69)/12)
def bell(m,d=1.2):t=tt(d);f=hz(m);return (np.sin(6.283*f*t)+.5*np.sin(6.283*f*2.01*t)*np.exp(-t*4)+.25*np.sin(6.283*f*3.98*t)*np.exp(-t*9))*env(t,.002,d/4)
def pluck(m,d=.6):t=tt(d);f=hz(m);return sum(np.sin(6.283*f*n*t)/n*np.exp(-t*(4+n*3)) for n in range(1,7))*np.minimum(1,t/.004)
def brass(m,d,br=1):
    t=tt(d);f=hz(m)*(1+.004*np.sin(6.283*5*t)*np.minimum(1,t*2));p=np.cumsum(f)/SR;a=np.minimum(1,t/.07)
    return fade(sum(np.sin(6.283*p*n)/n**1.15*a**(n*.5)*np.exp(-n*.13/br) for n in range(1,12)),.03,.15)
def pad(m,d):
    t=tt(d);x=0
    for c in(-.07,.0,.08):f=hz(m+c);x=x+sum(np.sin(6.283*f*n*t+c*40*n)/n**1.7 for n in range(1,6))
    return fade(x,.25,.5)
def drum(f=62,d=.9,s=1):t=tt(d);return sweep(f*(1+1.6*np.exp(-t*28)))*env(t,.002,d/4)+.35*s*noise(d,80,900)*np.exp(-t*30)
# ---- music: tempo picked so a whole number of bars fits the film
mode={'gorge':[(45,'m'),(41,'M'),(48,'M'),(43,'M')],'goblin':[(38,'m'),(46-12,'M'),(41,'M'),(45-12,'M')],'tree':[(43,'M'),(40,'m'),(36,'M'),(38,'M')]}[k]
bars=round((T-1.5-1.6)/(4*60/{'gorge':126,'goblin':134,'tree':112}[k]));bar=(T-1.5-1.6)/bars;b=bar/4;t0=1.5
tri=lambda r,q:[r,r+(3 if q=='m' else 4),r+7]
r0,q0=mode[0];
for m in tri(r0+12,q0)+[r0]:put(mus,0,pad(m,2.1),.05)
for i in range(6):put(mus,t0-.75+i*.125,drum(70),.1+.05*i)
scale=[0,2,3,5,7,8,10] if q0=='m' else [0,2,4,5,7,9,11]
def deg(n):return r0+24+12*(n//7)+scale[n%7]
tune=[[0,2,4,7],[5,4,2,4],[4,7,9,8],[6,4,3,1]];tune2=[[7,9,11,9],[9,7,5,7],[8,9,11,14],[13,11,10,8]]
for n in range(bars):
    r,q=mode[n%4];t=t0+n*bar;I=min(1,.45+n/bars*.75);ch=tri(r+12,q)
    for m in ch+[r+24]:put(mus,t,pad(m,bar+.3),.04+.012*I,(m%3-1)*.4)
    for j in range(8):
        put(mus,t+j*b/2,pluck(r-(0 if r>36 else 0)+(12 if j%4==3 else 0),.35),.13*I)
        put(mus,t+j*b/2,pluck((ch+[r+24])[[0,1,2,3,2,1,2,3][j]]+12,.5),.055,.5 if j%2 else -.5)
    put(mus,t,drum(),.42*I);put(mus,t+2*b,drum(75),.26*I);put(mus,t+3.5*b,drum(85),.2*I)
    if I>.7:
        put(mus,t+1*b,noise(.16,900,7000)*np.exp(-tt(.16)*28),.13*I);put(mus,t+3*b,noise(.16,900,7000)*np.exp(-tt(.16)*28),.15*I)
        for j in range(8):put(mus,t+j*b/2,noise(.05,5000,14000)*np.exp(-tt(.05)*90),.05,.3)
    mel=(tune2 if n>=bars/2 else tune)[n%4]
    if n>=2 or bars<8:
        for j,(m,s,d) in enumerate(zip(mel,[0,1,2,3.0],[1,1,1,1])):put(mus,t+s*b,brass(deg(m),d*b*.95,.6+I*.5),.055+.04*I,.15);put(mus,t+s*b,brass(deg(m)-12,d*b*.95,.7),.035*I,-.2)
    if n%4==3:
        for j in range(4):put(mus,t+(3+j/4)*b,drum(90+j*8),.16*I)
e=t0+bars*bar
for m in tri(r0+12,'M')+[r0,r0+24,r0+36]:put(mus,e,brass(m,1.3),.075,(m%5-2)*.2)
put(mus,e,drum(55,1.4),.6)
# ---- effects
def roar(d,f0,v):t=tt(d);f=f0*(1+.5*np.sin(np.pi*np.minimum(1,t/d))+.03*np.sin(6.283*23*t));x=np.tanh(3*sum(sweep(f*n,n)/n for n in(1,2,3,5)))*.6+noise(d,120,1800)*.6;x=x*(.75+.25*np.sin(6.283*27*t));return fade(band(x,60,2600),.09,d*.45)*v
def boom(v):return (drum(46,1.3)*1.1+noise(1.3,40,700)*np.exp(-tt(1.3)*5)*.6)*v
def crash(v):
    x=noise(1.9,60,2600)*np.exp(-tt(1.9)*2.6)*.75
    for i in range(14):s=int(rg.uniform(.05,1.2)*SR);c=noise(.09,300,4500)*np.exp(-tt(.09)*45)*rg.uniform(.2,.6);x[s:s+len(c)]+=c
    x[:int(1.3*SR)]+=drum(42,1.3);return x*v
def splash(v):t=tt(1.2);return (noise(1.2,500,7500)*np.exp(-t*3.6)*np.minimum(1,t/.03)+noise(1.2,80,500)*np.exp(-t*7)*.7)*v
def windy(d,lo=250,hi=1500):t=tt(d);return fade(noise(d,lo,hi)*(.6+.4*np.sin(6.283*.7*t)),.3,.6)
pent=[0,2,4,7,9,12,14,16,19,21,24,26]
for t,n,v in J['ev']:
    p=float(rg.uniform(-.35,.35))
    if n=='coin':
        m=76+pent[min(int(v),11)]-2
        put(fx,t,bell(m,1.1),.2);put(fx,t+.07,bell(m+7,1.3),.17)
        for i in range(8):put(fx,t+.62+i*.045,bell(88+i%3*2+pent[min(int(v),11)]//4,.3),.05,-.5)
    elif n=='whoosh':
        d=min(max(v,.35),1.4);x=noise(d,300,3200)*np.sin(np.pi*tt(d)/d)**2;put(fx,t,x,.2,p)
    elif n=='thud':put(fx,t,drum(85,.4)+noise(.4,150,1600)*np.exp(-tt(.4)*30)*.5,.3*v)
    elif n=='horn':put(fx,t-1.3,brass(r0+12,.35),.12);put(fx,t-.95,brass(r0+19,.9),.14)
    elif n=='splash':put(fx,t,splash(v),.34,p)
    elif n=='roar':put(fx,t,roar(1.2+.3*v,95,v),.27,p)
    elif n=='giant':put(fx,t,roar(1.5,48,v),.36,p)
    elif n=='boom':put(fx,t,boom(v),.4)
    elif n=='crash':put(fx,t,crash(v),.34)
    elif n=='rumble':t2=tt(v);put(fx,t,fade(noise(v,28,140)*(.8+.2*np.sin(6.283*9*t2)),.2,.5),.42)
    elif n=='chime':[put(fx,t+i*.05,bell(72+pent[i],1.6),.12,i/6-.7) for i in range(9)]
    elif n=='zip':d=v;q=tt(d);put(fx,t,fade(sweep(300+260*q/d)*.25+noise(d,1600,5200)*.6,.05,.2),.13)
    elif n=='gallop':[put(fx,t+i*.14+(i%3)*.02,drum(70,.3),.24,p) for i in range(int(v/.14))]
    elif n=='fire':d=max(v,.5);put(fx,t,fade(noise(d,120,2200)*(.8+.2*rg.random()),.04,d*.5),.26,p)
    elif n=='boing':q=tt(.5);put(fx,t,sweep((210+70*v)*(1+.9*np.exp(-q*5)*np.sin(6.283*9*q)*.35+q*1.3))*np.exp(-q*6),.24)
    elif n=='tiptoe':[put(fx,t+i*v/8,pluck(r0+36+[0,3,2,5][i%4],.2),.15,.3*(-1)**i) for i in range(8)]
    elif n=='flap':q=tt(.42);put(fx,t,noise(.42,60,900)*np.sin(np.pi*q/.42)**2,.36,p)
    elif n=='wind':put(fx,t,windy(v),.12)
    elif n=='win':[put(fx,t+i*.07,bell(72+pent[i],1.5),.13,i/8-.5) for i in range(8)]
    elif n=='explode':
        d=1.2+.9*min(v,1.6);q=tt(d);x=noise(d,30,900)*np.exp(-q*3.2)+.5*noise(d,600,6000)*np.exp(-q*11);x[:int(1.3*SR)][:len(x)]+=(drum(38,1.3)*1.2)[:len(x)]
        for i in range(9):s=int(rg.uniform(.15,.7*d)*SR);c=noise(.07,500,5000)*np.exp(-tt(.07)*50)*rg.uniform(.1,.35);x[s:s+len(c)]+=c[:max(0,len(x)-s)]
        put(fx,t,fade(np.tanh(x*1.6),.002,.3),.42*v**.8,p*.6)
    elif n=='braam':
        d=2.1;q=tt(d);x=sum(brass(r0-12+m,d,2.2)*g for m,g in((0,1),(.12,.7),(7,.6),(12,.6)));x=np.tanh(x*1.3)*np.exp(-q*.9);put(fx,t,x,.34);put(fx,t,drum(40,1.4),.6)
    elif n=='thunder':
        d=2.4;q=tt(d);x=noise(d,30,420)*np.exp(-q*1.7)*(.7+.3*np.sin(6.283*5.3*q+np.sin(q*9)));c=noise(.35,900,9000)*np.exp(-tt(.35)*16);x[:len(c)]+=c*.9;put(fx,t,fade(x,.002,.6),.38*v,p)
    elif n=='slash':
        q=tt(.5);x=noise(.5,1800,9000)*np.sin(np.pi*np.minimum(1,q/.24))**2;put(fx,t-.08,x,.26*v);put(fx,t+.06,sum(np.sin(6.283*f*tt(1.4)) for f in(2093,3322,4710))*np.exp(-tt(1.4)*5)/3,.13*v)
    elif n=='arrows':
        for i in range(int(v*17)):
            s=t+rg.uniform(0,v);d=.34;q=tt(d);put(fx,s,sweep(2600-3600*q)*.12*np.sin(np.pi*q/d)+noise(d,1500,6000)*np.sin(np.pi*q/d)**2*.6,.09,float(rg.uniform(-.8,.8)));put(fx,s+d,noise(.08,300,2500)*np.exp(-tt(.08)*50),.13,float(rg.uniform(-.7,.7)))
    elif n=='beam':
        q=tt(v);x=(np.tanh(2.5*np.sin(6.283*110*q+2*np.sin(6.283*31*q)))*.4+.3*sweep(880+220*q/v+30*np.sin(6.283*13*q))+noise(v,900,7000)*.35)*(.8+.2*np.sin(6.283*19*q));put(fx,t,fade(x,.05,.15),.2)
    elif n=='charge':
        q=tt(v);put(fx,t,fade((sweep(180+1500*(q/v)**2.2)*.5+noise(v,800,8000)*.5)*(q/v)**1.6,.05,.03),.3)
    elif n=='shatter':
        for i in range(34):put(fx,t+rg.exponential(.35),bell(float(rg.uniform(84,108)),.6),.045*v,float(rg.uniform(-.8,.8)))
        put(fx,t,noise(.8,2500,12000)*np.exp(-tt(.8)*7),.2*v)
    elif n=='gulp':
        for i in range(3):q=tt(.22);put(fx,t+i*.17,sweep(210*np.exp(-q*7)+50)*np.sin(np.pi*q/.22),.5*v)
        put(fx,t,drum(40,1),.4)
    elif n=='squish':
        q=tt(v);put(fx,t,fade(noise(v,60,420)*(.55+.45*np.sin(6.283*3.1*q)),.1,.2),.3)
        for i in range(int(v*5)):q=tt(.13);f=float(rg.uniform(180,420));put(fx,t+i/5+rg.uniform(0,.1),sweep(f*(1+q*5))*np.sin(np.pi*q/.13),.13,float(rg.uniform(-.6,.6)))
    elif n=='clear':
        for i,m in enumerate((0,4,7)):put(fx,t+.25+i*.16,bell(r0+36+m+(12 if r0<42 else 0),1.4),.2,i*.3-.3)
        [put(fx,t+.75+i*.05,bell(84+pent[i%12],1.2),.08,i/6-.7) for i in range(10)]
# the music drops out for a breath before the biggest hit, and drums get heavier after a boss appears
q=np.arange(N)/SR
for t,n,v in J['ev']:
    if n in('explode','thunder') and v>=1.4:mus*=(1-.93*np.clip((q-t+.75)/.15,0,1)*(q<t))[:,None]
    if n=='braam':
        i=0
        while t+i*b/2<e-.2:put(mus,t+i*b/2,drum(52 if i%4 else 44,.7),.15 if i%4 else .32,.3*(-1)**i);i+=1
# duck music under effects, simple echo for space, then normalise
h=int(.02*SR);lv=np.abs(fx).max(1);lv=np.array([lv[i:i+h].max() for i in range(0,N,h)]);lv=np.convolve(lv,np.ones(9)/9,'same');duck=1/(1+1.6*np.interp(np.arange(N),np.arange(len(lv))*h,lv))
x=mus*.95*duck[:,None]+fx
for d,g in((.043,.13),(.081,.1),(.137,.08),(.211,.055),(.307,.035)):n=int(d*SR);x[n:]+=x[:-n,::-1]*g
x=np.tanh(x*1.15);x*=.89/np.abs(x).max();fo=int(.35*SR);x[-fo:]*=np.linspace(1,0,fo)[:,None]
w=wave.open(out,'wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((x*32767).astype('<i2').tobytes());w.close()
L=[20*np.log10(np.sqrt((x[i:i+SR]**2).mean())+1e-9) for i in range(0,N-SR,SR)];print(k,'%.1fs bpm %.0f'%(T,240/bar),'peak %.2f'%np.abs(x).max(),'rms/s dB min %.0f max %.0f'%(min(L),max(L)))
