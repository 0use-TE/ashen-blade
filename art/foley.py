"""Original mono game effects. Procedural strikes, breath and metal resonances."""
import numpy as np
from pathlib import Path
from base64 import b64encode
import wave,json
rng=np.random.default_rng(780)
S=32000
t=np.arange(S*2,dtype='f')/S
def env(a,d,p=1):
    return (1-np.exp(-t/a))*np.exp(-t/d)*p
def norm(a):return a/max(.001,np.max(abs(a)))
def filt(x,f,q):
    Hz=np.fft.rfftfreq(len(x),1/S)
    return norm(np.fft.irfft(np.fft.rfft(x)*np.exp(-.5*((Hz-f)/q)**2)))
def wind(f,q):return filt(rng.normal(size=len(t)),f,q)
def ring(f):
    return np.sin(6.283185*t*f)
def bend(f,end,k):
    return np.sin(6.283185*(end*t+(f-end)*(1-np.exp(-t*k))/k))
def shift(x,d):
    a=np.zeros_like(x);i=int(d*S);a[i:]=x[:-i] if i else x;return a
def air(f,k):
    return sum(wind(f*r,f*r*.51)*np.exp(-((t-k*at)/(.048*k))**2) for r,at in [(.39,.052),(.78,.087),(1.37,.119),(1.94,.144)])
def metal(f,d):
    return sum(ring(f*r)*env(.0005,d/(r**.5))*v for r,v in [(1,.47),(1.426,.36),(2.14,.24),(3.182,.21),(4.336,.165),(5.512,.113),(6.35,.07)])
def shock(k):
    return (bend(260*k,43*k,51)*.77+wind(159*k,108)*1.06)*env(.00041,.074)+wind(700,611)*env(.00023,.033,1.62)
def crack():
    return (wind(4890,3230)+wind(1772,928)*.71)*env(.0001,.019,2.76)
def rasp(f,intense=False):
    # A short glottal pulse with a noisy onset and three shifting resonances.
    p=np.cumsum(6.283185/S*(f*(.4*np.exp(-t*24)+1-.27*t)+rng.normal(0,9,len(t))))
    b=np.maximum(0,np.sin(p))**.22
    b=b*wind(37,31)*.36+b*.57+rng.normal(0,.102,len(t))
    a=sum(filt(b,h,w)*v for h,w,v in [(618 if intense else 445,142,.92),(1100,168,.67),(2570,298,.26),(3750,408,.14)])
    return (a+wind(430,275)*.3)*env(.016,.086 if intense else .057)
sounds={}
def put(name,s,d,loud=.78):
    room=rng.normal(size=len(t))*env(.009,.079)
    reverb=norm(np.fft.irfft(np.fft.rfft(room)*np.fft.rfft(s)))
    a=norm(s)+shift(reverb,.036)*.188+shift(norm(s),.113)*.081
    a=a[:int(S*d)]*np.minimum(1,np.arange(int(S*d))[::-1]/1200)
    a=norm(np.tanh(a*1.32))*loud
    sounds[name]=b64encode((a*32760).astype('<i2').tobytes()).decode()
for j,(f,k) in enumerate([(460,1.19),(1075,.79),(690,.96),(835,.84)]):
    put('swing'+str(j),air(f,k)+metal(f,.073)*.222+wind(144,80)*env(.02,.077)*.6,.41,.6)
    put('strike'+str(j),shock(1+.115*j)+crack()*.6+metal(f*1.231,.144)*.572+air(462,.529)*.49,.557,.89)
    put('hurt'+str(j),rasp([84,133,101,92][j]),.349,.48)
    put('cry'+str(j),rasp([97,160,130,111][j],True),.428,.44)
    put('art'+str(j),air(f*.71,1.76)+metal(f*.62,.35)*.659+shift(shock(.76),.175)+shift(air(f*1.66,.791),.25)+bend(60,119+j*56,5)*env(.059,.266)*.45,.881,.81)
put('pistol',crack()*1.61+shock(1.07)*.93+wind(2000,1150)*env(.00013,.069)+shift(wind(351,314)*env(.006,.199),.042)+shift(metal(1520,.119),.097)*.35,.72,.94)
put('steel',crack()+metal(1133,.379)+metal(1797,.174)*.68+shock(1.43)*.47,.96,.85)
put('deflect',crack()+metal(871,.676)*1.46+shift(metal(1421,.316),.068)*.86+shock(.891),1.436,.9)
put('step',wind(422,226)*env(.00039,.048)+wind(3412,2211)*env(.002,.027)+shift(metal(916,.021),.019)*.36,.253,.29)
put('roll',air(568,1.11)+air(292,1.64)+shift(wind(192,74)*env(.013,.089),.168),.544,.53)
put('finisher',shift(metal(519,.651),.108)+air(788,2.26)+bend(43,172,5)*env(.013,.293)*.69+shift(shock(.62),.241)+shift(crack(),.253)+shift(air(1434,2.9),.39),1.348,.85)
Path('sounds.json').write_text(json.dumps(sounds,separators=(',',':')))

