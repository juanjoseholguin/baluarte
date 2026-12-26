# Música original del tráiler: 96 ppm, compás de 2,5 s. Tambores, guacharaca, bajo, gaita, metales.
import numpy as np, sys, wave
R=48000; BPM=96; B=60/BPM; BAR=4*B; T=1230/24+1.2; N=int(T*R); rng=np.random.default_rng(4)
L=np.zeros((N,2)); W=np.zeros((N,2))
def put(x,t,g=1,p=0,w=0):
    i=int(t*R)
    if i<0: x=x[-i:]; i=0
    n=min(len(x),N-i)
    if n<=0: return
    s=np.stack([x[:n]*np.cos((p+1)*np.pi/4),x[:n]*np.sin((p+1)*np.pi/4)],1)*g; L[i:i+n]+=s; W[i:i+n]+=s*w
tt=lambda d:np.arange(int(d*R))/R
hz=lambda m:440*2**((m-69)/12)
def lp(x,f):
    X=np.fft.rfft(x); q=np.fft.rfftfreq(len(x),1/R); return np.fft.irfft(X/(1+(q/f)**4)**.5,len(x))
def hp(x,f):
    X=np.fft.rfft(x); q=np.fft.rfftfreq(len(x),1/R); return np.fft.irfft(X*(q/f)**2/(1+(q/f)**4)**.5,len(x))
def drum(f0,f1,d,n=.15,k=30):
    t=tt(d); ph=2*np.pi*np.cumsum(f1+(f0-f1)*np.exp(-t*k))/R; return np.sin(ph)*np.exp(-t*5/d)+n*hp(rng.normal(size=len(t)),900)*np.exp(-t*90)
KICK=drum(150,48,.42,.2); LOW=drum(125,78,.5,.1); MID=drum(235,170,.26,.3); HI=drum(420,330,.13,.5,60); SLAP=hp(rng.normal(size=int(.12*R)),1400)*np.exp(-tt(.12)*45)*.6+drum(520,400,.12,.1)
def guach(d): 
    t=tt(d); return hp(rng.normal(size=len(t)),3800)*(.35+.65*(np.sin(2*np.pi*62*t)>0))*np.minimum(1,t*60)*np.exp(-t*3.2/d)
MAR=hp(rng.normal(size=int(.06*R)),5500)*np.exp(-tt(.06)*60)
CLAP=sum(np.roll(np.pad(hp(rng.normal(size=int(.16*R)),1100)*np.exp(-tt(.16)*30),(0,1500)),o) for o in (0,430,900))*.5
def bass(m,d):
    t=tt(d); f=hz(m); x=np.sin(2*np.pi*f*t)+.45*np.sin(4*np.pi*f*t)*np.exp(-t*6)+.2*np.sin(6*np.pi*f*t)*np.exp(-t*12); return np.tanh(x*1.3)*np.minimum(1,t*200)*np.minimum(1,(d-t)*40)*np.exp(-t*1.4)
def gaita(m,d,br=.05):
    t=tt(d); f=hz(m)*(1+.006*np.sin(2*np.pi*5.4*t)*np.minimum(1,t*3))*(1-.03*np.exp(-t*38)); ph=2*np.pi*np.cumsum(f)/R; x=np.sin(ph)+.42*np.sin(2*ph)+.33*np.sin(3*ph)+.12*np.sin(4*ph)+.07*np.sin(5*ph); n=hp(lp(rng.normal(size=len(t)),6000),1500)*br*2.2; e=np.minimum(1,t*28)*np.minimum(1,(d-t)*22); return (x*.5+n)*e*(.86+.14*np.sin(2*np.pi*5.4*t))
def brass(ms,d):
    t=tt(d); o=np.zeros(len(t))
    for m in ms:
        for de in (-.07,.06):
            f=hz(m+de); 
            for h in range(1,11): o+=np.sin(2*np.pi*f*h*t+h)/h*np.exp(-h*.09)*(1-np.exp(-t*60/h))
    return np.tanh(o*.22)*np.minimum(1,(d-t)*30)*np.exp(-t*2.2)
def pluck(m,d=.7):
    t=tt(d); f=hz(m); return (np.sin(2*np.pi*f*t)+.5*np.sin(2*np.pi*f*3.93*t)*np.exp(-t*24)+.2*np.sin(2*np.pi*f*2*t)*np.exp(-t*9))*np.exp(-t*6.5)*np.minimum(1,t*600)
def pad(ms,d):
    t=tt(d); o=np.zeros(len(t))
    for m in ms:
        for de in (-.08,.05,.11): 
            f=hz(m+de)
            for h in (1,2,3,4,5): o+=np.sin(2*np.pi*f*h*t+m*h)/h**1.6
    return o/len(ms)/5*np.minimum(1,t/1.1)*np.minimum(1,(d-t)/.9)
CH={'Am':(45,[57,60,64,69]),'F':(41,[57,60,65,69]),'C':(48,[55,60,64,67]),'G':(43,[55,59,62,67]),'Dm':(50,[57,62,65,69]),'E':(40,[56,59,64,68])}
b=lambda k:k*BAR
def perc(k,lv,full):
    t0=b(k); s=B/4
    for i in range(4):
        put(guach(B*.42),t0+i*B,.10*lv,.35,.1); put(guach(B*.2),t0+i*B+B*.5,.085*lv,.35,.1); put(guach(B*.2),t0+i*B+B*.75,.1*lv,.35,.1)
    for i in range(16): put(MAR,t0+i*s+(.008 if i%2 else 0),(.12 if i%4==2 else .06)*lv,-.45,.05)
    for i,(d,g) in {0:(LOW,.9),3:(MID,.55),6:(HI,.6),7:(HI,.35),8:(MID,.6),10:(HI,.6),11:(MID,.5),12:(LOW,.8),14:(HI,.65),15:(SLAP,.6)}.items(): put(d,t0+i*s,g*.42*lv,-.2 if i%2 else .15,.12)
    if full:
        for i in range(4): put(KICK,t0+i*B,.8,0,.02)
        for i in (1,3): put(CLAP,t0+i*B,.3,.05,.22)
def fill(k):
    for i in range(8): put((MID if i%2 else HI),b(k)+3*B+i*B/8,.25+.05*i,-.5+i*.14,.2)
def tumbao(k,c):
    r=CH[c][0]; r=r if r<47 else r-12
    for o,m,d in ((0,r,.9),(1.5,r+7,.45),(2,r+12 if r<44 else r,.9),(3,r+7,.45),(3.5,r+7,.4)): put(bass(m,d*B),b(k)+o*B,.5,0,.02)
def comp(k,c,g=.13):
    for o in (.5,1.5,2.5,3.5):
        for m in CH[c][1]: put(pluck(m+12,.35),b(k)+o*B,g,-.35,.2)
def mel(k,ns,ins=gaita,g=.23,p=.12,tr=0,w=.32):
    for o,m,d in ns: put(ins(m+tr,d*B*.96),b(k)+o*B,g,p,w)
# mar
t=tt(17.5); sea=lp(rng.normal(size=len(t)),900)*(.45+.55*np.sin(2*np.pi*t/5.1-1)**2)*np.minimum(1,t/1.2)*np.where(t<6,1,np.maximum(.0,1-(t-6)/2.5)); put(sea,0,.32,0,.2)
put(pad([57,64,69,72],5.6),0,.30,0,.6); put(pad([53,60,65,72],2.8),b(2),.2,0,.5); put(pad([55,62,67,71],2.8),b(3),.2,0,.5); put(pad([57,64,69,72],3),b(4),.2,0,.5)
A1=[(.5,76,.5),(1,74,.5),(1.5,72,.5),(2,69,1.9)]; mel(0,A1,g=.2,w=.6); mel(1,[(.5,72,.5),(1,74,.5),(1.5,76,.5),(2,79,.75),(2.75,76,1.2)],g=.2,w=.6)
for k in (2,3,4): perc(k,.7+.12*(k-2),0)
R1=[(0,69,.5),(.5,72,.5),(1,76,.75),(1.75,74,.25),(2,72,.5),(2.5,74,.5),(3,72,.5),(3.5,69,.5)]; R2=[(0,72,.5),(.5,74,.5),(1,76,.75),(1.75,79,.25),(2,76,.5),(2.5,74,.5),(3,72,.5),(3.5,74,.5)]
R3=[(0,79,.75),(.75,76,.25),(1,79,.5),(1.5,81,1),(2.5,79,.5),(3,76,.5),(3.5,74,.5)]; R4=[(0,71,.5),(.5,74,.5),(1,79,.75),(1.75,78,.25),(2,79,.5),(2.5,74,.5),(3,71,.5),(3.5,74,.5)]
mel(2,R1,g=.17); mel(3,R4,g=.17); mel(4,R1[:5],g=.18); tumbao(3,'G'); tumbao(4,'Am'); comp(3,'G',.08); comp(4,'Am',.09)
# apagon (cuadro 300 = 12.5 s, se va la luz a 13.55)
p=12.5+1.05; t=tt(1.5); f=220*np.exp(-t*2.2)+28; x=np.sin(2*np.pi*np.cumsum(f)/R)*np.exp(-t*1.7); put(np.tanh(x*3)*.7,p,.42,0,.5); put(KICK,p,1.0,0,.6); put(SLAP,p,.5,0,.8); put(SLAP,p+.13,.25,.3,.8)
t=tt(4.1); put(np.tanh(np.sin(2*np.pi*55*t)*1.5+.6*np.sin(2*np.pi*58.3*t))*np.minimum(1,t/2)*np.minimum(1,(4.1-t)*9),13.4,.17,0,.4)
for i,q in enumerate((14.4,15.65,16.27,16.6,16.9,17.06,17.21,17.34)): put(LOW,q,.35+.06*i,0,.4)
t=tt(1.2); put(hp(rng.normal(size=len(t)),1200)*(t/1.2)**3,16.3,.2,0,.4)
# golpe y ritmo completo: compases 7 a 15
pr=['Am','F','C','G','Am','F','Dm','E','Am']; ML=[R1,R2,R3,R4,R1,R2,R3,None,R1]
for i,c in enumerate(pr):
    k=7+i; perc(k,1,1); tumbao(k,c); comp(k,c)
    if ML[i]: mel(k,ML[i],g=.21); 
    if i>=4 and ML[i]: mel(k,ML[i],g=.09,tr=-12,p=-.4)
    for o in ((0,2.5) if i%2==0 else (0,1.5,3)): put(brass(CH[c][1],.34 if o else .5),b(k)+o*B,.34,-.1,.25)
    if i%4==3: fill(k)
mel(14,[(0,76,.5),(.5,77,.5),(1,76,.5),(1.5,74,.5),(2,72,.5),(2.5,71,.5),(3,68,1)],g=.22)
put(brass([45,57,64,69,72],1.6),b(7),.45,0,.4)
# golpes de la pelea (compases 13 y 14)
for q in (32.5+.7,32.5+1.25+.42): put(drum(190,45,.35,1.4),q,.9,0,.35); put(SLAP,q,.7,0,.4)
# choque de carros (compas 15)
q=b(15)+1.42; t=tt(.5); put(hp(rng.normal(size=len(t)),500)*np.exp(-t*11),q,.5,.2,.4)
# final tranquilo y titulo
put(pad([57,64,69,72],3),b(16),.3,0,.6); put(pad([53,60,65,69],3),b(17),.3,0,.6); mel(16,[(0,76,1),(1,74,.5),(1.5,72,.5),(2,69,1.9)],g=.2,w=.6); mel(17,[(0,72,.5),(.5,74,.5),(1,76,1),(2,79,.75),(2.75,78,.3),(3.05,79,.9)],g=.2,w=.6)
t=tt(5.6); put(lp(rng.normal(size=len(t)),900)*(.5+.5*np.sin(2*np.pi*t/4.7)**2)*np.minimum(1,t)*np.minimum(1,(5.6-t)),b(16),.26,0,.2); fill(17)
for k,c in ((18,'Am'),(19,'F')): perc(k,.95,1); tumbao(k,c); comp(k,c)
put(brass([45,57,64,69,72],1.4),b(18),.5,0,.4); mel(18,R1,g=.2); mel(19,R2[:6]+[(3,76,.5),(3.5,79,.5)],g=.2)
for c in [45,57,60,64,69,76]: put(brass([c],1.3) if c<65 else gaita(c,1.6),b(20),.2,0,.5)
put(KICK,b(20),.9,0,.4); put(LOW,b(20),.6,0,.4)
# motor de moto y agua
def moto(t0,d,f0,f1,p0,p1,g):
    t=tt(d); f=f0+(f1-f0)*t/d+3*np.sin(t*19); ph=np.cumsum(f)/R; x=lp(((ph%1)-.5)+.6*((ph*.5)%1-.5)+.2*rng.normal(size=len(t)),1500)*np.minimum(1,t*9)*np.minimum(1,(d-t)*9); i=int(t0*R); q=p0+(p1-p0)*t/d; s=np.stack([x*np.cos((q+1)*np.pi/4),x*np.sin((q+1)*np.pi/4)],1)*g; L[i:i+len(s)]+=s; W[i:i+len(s)]+=s*.1
moto(b(7),2.5,95,150,-.1,.1,.17); moto(b(8),2.5,120,90,-.8,.8,.17); moto(b(9),1.25,150,175,.1,.0,.17); moto(b(9)+1.25,1.25,165,185,0,.1,.17); moto(b(15),2.5,80,120,.2,-.2,.12); moto(b(11),2.5,60,80,-.2,.2,.13)
t=tt(2.5); put(lp(hp(rng.normal(size=len(t)),500),4500)*np.minimum(1,t*9)*np.minimum(1,(2.5-t)*9)*(.6+.4*np.sin(t*27)**2),b(11),.12,0,.1)
t=tt(1.1); put(hp(rng.normal(size=len(t)),1800)*(np.sin(2*np.pi*13*t)>.2)*np.exp(-t*2.4),b(8)+.65,.12,.2,.2) # alas
# reverberacion
n=int(2.0*R); ir=rng.normal(size=(n,2))*np.exp(-np.arange(n)/R*3.6)[:,None]; m=1<<int(np.ceil(np.log2(N+n)))
for c in (0,1): ir[:,c]=lp(ir[:,c],5200); L[:,c]+=np.fft.irfft(np.fft.rfft(W[:,c],m)*np.fft.rfft(ir[:,c],m),m)[:N]*.045
L[:int(.05*R)]*=np.linspace(0,1,int(.05*R))[:,None]; L[-int(.5*R):]*=np.linspace(1,0,int(.5*R))[:,None]
L/=np.percentile(np.abs(L),99.7); L=np.tanh(L*.95)*.89
w=wave.open(sys.argv[1],'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(R); w.writeframes((L*32767).astype('<i2').tobytes()); w.close(); 
e=np.sqrt((L**2).mean(1)); print(round(T,2),[round(float(e[int(k*BAR*R):int((k+1)*BAR*R)].mean()),2) for k in range(20)])
