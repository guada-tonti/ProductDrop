"""Original short reward chime. Never overwrites a delivery file."""
import pathlib,sys,wave,array,math
path=pathlib.Path(sys.argv[1] if len(sys.argv)>1 else 'public/games/kampus-arcade-v1/shared/reward.wav')
if path.exists():raise RuntimeError('Choose another output path: file exists')
path.parent.mkdir(parents=True,exist_ok=True);rate=22050;out=array.array('h')
for j in range(int(rate*.85)):
 t=j/rate;v=0
 for k,freq in enumerate([523.25,659.25,783.99,1046.5]):
  q=t-k*.1
  if q>=0:v+=math.sin(q*2*math.pi*freq)*.1*math.exp(-q*6)*min(1,q/.006)
 out.append(int(max(-.9,min(.9,v))*32767))
with wave.open(str(path),'wb')as w:w.setparams((1,2,rate,len(out),'NONE','not compressed'));w.writeframes(out.tobytes())
