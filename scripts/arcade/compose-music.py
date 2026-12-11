"""Original deterministic retro game loops. No samples, commercial songs or borrowed melodies.
Python stdlib only; renders 64 quarter-note beats (16 bars) for each game at 22,050 Hz mono.
"""
import math,random,wave,array,pathlib,sys
root=pathlib.Path(sys.argv[1] if len(sys.argv)>1 else 'artwork/arcade-audio-v1');root.mkdir(parents=True,exist_ok=True);rate=22050
settings=[('cruiser',144,48,[0,4,7,9],0),('orbit',108,48,[0,4,7,11],1),('groove',112,45,[0,3,7,10],2),('volt',124,45,[0,3,7,10],3),('rebel',90,43,[0,3,7,10],4),('cyber',132,48,[0,3,7,10],5)]
for name,bpm,base,chord,era in settings:
 path=root/(name+'.wav')
 if path.exists():raise RuntimeError('Refusing overwrite: '+str(path))
 beat=60/bpm;duration=beat*64;samples=array.array('f',[0])*math.ceil(duration*rate);rng=random.Random(260+era)
 def tone(start,length,note,volume,kind='tri'):
  freq=440*2**((note-69)/12);offset=int(start*rate);count=min(int(length*rate),len(samples)-offset)
  for j in range(count):
   t=j/rate;p=(t*freq)%1;env=min(1,t/.008)*max(0,1-t/length)**1.5
   value=math.sin(2*math.pi*p) if kind=='sin' else (1 if p<.5 else -1) if kind=='square' else 1-4*abs(p-.5)
   samples[offset+j]+=value*volume*env
 def drum(start,kind):
  length=.16 if kind=='kick' else .12 if kind=='snare' else .045;offset=int(start*rate)
  for j in range(min(int(length*rate),len(samples)-offset)):
   t=j/rate;env=math.exp(-t*(28 if kind=='kick' else 35 if kind=='snare' else 90));v=math.sin(2*math.pi*(55*t+8*(1-math.exp(-t*35))))*.22 if kind=='kick' else (rng.random()*2-1)*(.09 if kind=='snare' else .027)
   samples[offset+j]+=v*env
 progression=[0,0,5,7];melody=[0,7,9,7,4,2,4,7,9,12,7,4,2,4,7,2]
 for b in range(64):
  shift=progression[(b//4)%4];start=b*beat
  if b%4 in ([0,2] if era!=2 else [0,1,2,3]):drum(start,'kick')
  if b%4 in [1,3]:drum(start,'snare')
  for sub in [0,.5]:drum(start+sub*beat,'hat')
  bass=base-12+shift+([0,7,9,7][b%4] if era==0 else [0,0,7,10][b%4]);tone(start,beat*.75,bass,.105,'tri' if era<3 else 'sin')
  if b%2==0 or era==2:
   for n in chord:tone(start+beat*(.5 if era in [0,2] else 0),beat*.38,base+shift+n,.022,'tri')
  if b%2==0 or era in [0,3,5]:tone(start+beat*.05,beat*.5,base+24+melody[b%16],.025,'sin' if era in [1,4] else 'tri')
  if era==5 and b%4==3:tone(start+beat*.5,beat*.2,base+31,.035,'square')
 out=array.array('h',(int(max(-.96,min(.96,v))*32767) for v in samples))
 with wave.open(str(path),'wb')as f:f.setnchannels(1);f.setsampwidth(2);f.setframerate(rate);f.writeframes(out.tobytes())
 print(name,round(duration,3),'seconds',path.stat().st_size,'bytes')
