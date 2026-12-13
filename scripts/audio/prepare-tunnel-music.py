#!/usr/bin/env python3
"""WAV -> measured, level-matched AAC delivery. Originals are never modified.
Requires numpy, scipy, pyloudnorm; Apple afconvert encodes and verifies AAC.
"""
import argparse, hashlib, json, math, subprocess, tempfile, wave
from pathlib import Path
import numpy as np
import pyloudnorm as pyln
from scipy.signal import resample_poly
from scipy.io import wavfile

SOURCES = [
 ('cruiser-50','50a-Jukebox_Saturday_2026-12-13T130301.wav'),
 ('orbit-60','60a-Lunar_Lounge_2026-12-13T130526.wav'),
 ('groove-70','70a-Midnight_Tailored_2026-12-13T130616.wav'),
 ('volt-80','80a-Arcade_Tailored_2026-12-13T130805.wav'),
 ('rebel-90','90a-Courtside_Attitude_2026-12-13T130825.wav'),
 ('cyber-00','00a-Silver_Motion_2026-12-13T131712.wav'),
]
def read(path):
 rate,pcm=wavfile.read(str(path))
 if pcm.dtype!=np.int16 or pcm.ndim!=2 or pcm.shape[1]!=2: raise ValueError('Expected 16-bit stereo WAV')
 return rate,pcm.astype(np.float64)/32768

def peak(x):return 20*math.log10(max(float(np.max(np.abs(resample_poly(x,4,1,axis=0)))),1e-12))
def write(path,rate,x):
 with wave.open(str(path),'wb') as w:
  w.setnchannels(2);w.setsampwidth(2);w.setframerate(rate);w.writeframes(np.rint(np.clip(x,-1,32767/32768)*32768).astype('<i2').tobytes())

def main():
 parser=argparse.ArgumentParser();parser.add_argument('--source-dir',type=Path,required=True);parser.add_argument('--output-dir',type=Path,default=Path('public/audio/tunnel'));parser.add_argument('--report',type=Path,default=Path('docs/audio/tunnel-music-delivery.json'));args=parser.parse_args()
 args.output_dir.mkdir(parents=True,exist_ok=True);rows=[]
 with tempfile.TemporaryDirectory(prefix='kampus-tunnel-audio-') as work:
  for model,filename in SOURCES:
   source=args.source_dir/filename;before_hash=hashlib.sha256(source.read_bytes()).hexdigest();rate,x=read(source);original_frames=len(x);meter=pyln.Meter(rate);input_lufs=float(meter.integrated_loudness(x));input_peak=peak(x)
   # Remove only sustained near-silence at the tail, in 10 ms windows. Keep 20 ms of tail.
   step=rate//100;last=original_frames
   while last>=step and float(np.sqrt(np.mean(x[last-step:last]**2)))<10**(-55/20):last-=step
   trim=max(0,original_frames-min(original_frames,last+2*step))
   if trim:x=x[:-trim]
   # Tiny zero-ended ramps prevent sample discontinuities without editing the arrangement.
   ramp=min(int(rate*.006),len(x)//2);fade=np.sin(np.linspace(0,np.pi/2,ramp))**2
   x[:ramp]*=fade[:,None];x[-ramp:]*=fade[::-1,None]
   gain_db=min(-18-float(meter.integrated_loudness(x)),-2-peak(x));x*=10**(gain_db/20)
   normalized=Path(work)/(model+'.wav');decoded=Path(work)/(model+'-decoded.wav');write(normalized,rate,x)
   destination=args.output_dir/(model+'.m4a')
   subprocess.run(['/usr/bin/afconvert','-f','m4af','-d','aac','-b','160000','-q','127',str(normalized),str(destination)],check=True)
   subprocess.run(['/usr/bin/afconvert','-f','WAVE','-d','LEI16',str(destination),str(decoded)],check=True)
   decoded_rate,y=read(decoded);output_lufs=float(pyln.Meter(decoded_rate).integrated_loudness(y));output_peak=peak(y)
   if abs(len(y)/decoded_rate-len(x)/rate)>.02:raise ValueError('AAC duration/priming mismatch')
   if output_peak>-.8:raise ValueError('Unexpected AAC true peak overshoot')
   if abs(output_lufs+18)>.35:raise ValueError('Unexpected output loudness')
   if hashlib.sha256(source.read_bytes()).hexdigest()!=before_hash:raise ValueError('Original modified')
   row={'model':model,'source':filename,'sourceSha256':before_hash,'sourceBytes':source.stat().st_size,'inputSeconds':original_frames/rate,'inputLUFS':round(input_lufs,2),'inputTruePeakDb':round(input_peak,2),'tailSilenceTrimmedMs':round(trim/rate*1000),'edgeFadeMs':6,'gainDb':round(gain_db,2),'output':str(destination),'outputSeconds':round(len(y)/decoded_rate,3),'outputLUFS':round(output_lufs,2),'outputTruePeakDb':round(output_peak,2),'outputBytes':destination.stat().st_size,'codec':'AAC-LC stereo, 160 kbps, 48 kHz'}
   rows.append(row);print(f"{model}: {row['outputSeconds']} s, {output_lufs:.2f} LUFS, {destination.stat().st_size/1024:.0f} KiB",flush=True)
 args.report.parent.mkdir(parents=True,exist_ok=True);args.report.write_text(json.dumps({'version':1,'processing':'Level match and technical de-click only. Musical loop structure still requires listening approval.','tracks':rows,'totalSourceBytes':sum(r['sourceBytes'] for r in rows),'totalOutputBytes':sum(r['outputBytes'] for r in rows)},indent=2)+'\n')
if __name__=='__main__':main()
