#!/usr/bin/env python3
"""Prepare the user-provided dial recording. Requires numpy, scipy, pyloudnorm and macOS afconvert."""
import argparse,hashlib,json,math,subprocess,tempfile
from pathlib import Path
import numpy as np,pyloudnorm as pyln
from scipy.io import wavfile
from scipy.signal import butter,sosfiltfilt,resample_poly
p=argparse.ArgumentParser();p.add_argument('source',type=Path);p.add_argument('--start',type=float,default=28);p.add_argument('--seconds',type=float,default=2);args=p.parse_args()
source=args.source;before=hashlib.sha256(source.read_bytes()).hexdigest();rate,pcm=wavfile.read(source)
if pcm.dtype!=np.int16:raise ValueError('Expected 16-bit PCM')
x=pcm.astype(np.float64)/32768
if x.ndim==2:x=x.mean(axis=1)
original_seconds=len(x)/rate;original_lufs=float(pyln.Meter(rate).integrated_loudness(x))
# Moderate band limitation keeps the recording soft rather than piercing.
x=sosfiltfilt(butter(2,[160,4500],btype='bandpass',fs=rate,output='sos'),x)
# Selected by 2-second broadband-presence/spectral-variation analysis; skip the quiet intro.
selection_start=args.start;selection_end=selection_start+args.seconds
if selection_start<0 or selection_end>original_seconds:raise ValueError('Selection outside recording')
x=x[int(selection_start*rate):int(selection_end*rate)]
selected_lufs=float(pyln.Meter(rate).integrated_loudness(x))
# Short, click-free seam; retain almost the entire selected radio gesture.
n=int(rate*.02);t=np.linspace(0,np.pi/2,n)
join=x[-n:]*np.cos(t)+x[:n]*np.sin(t)
x=np.concatenate([x[n:-n],join])
peak=lambda a:20*math.log10(max(float(np.max(np.abs(resample_poly(a,4,1)))),1e-12))
meter=pyln.Meter(rate);gain_db=min(-24-float(meter.integrated_loudness(x)),-4-peak(x));x*=10**(gain_db/20)
output=Path('public/audio/tunnel/radio-tuning-28-30.m4a');output.parent.mkdir(parents=True,exist_ok=True)
with tempfile.TemporaryDirectory(prefix='kampus-radio-noise-') as folder:
 normalized=Path(folder)/'radio.wav';decoded=Path(folder)/'decoded.wav'
 wavfile.write(normalized,rate,np.rint(np.clip(x,-1,32767/32768)*32768).astype('<i2'))
 import shutil
 shutil.copyfile(normalized,'/tmp/kampus-radio-connector-preview.wav')
 subprocess.run(['/usr/bin/afconvert','-f','m4af','-d','aac','-b','96000','-q','127',str(normalized),str(output)],check=True)
 subprocess.run(['/usr/bin/afconvert','-f','WAVE','-d','LEI16',str(output),str(decoded)],check=True)
 dr,y=wavfile.read(decoded);y=y.astype(np.float64)/32768
 if y.ndim!=1:raise ValueError('Expected mono output')
 seconds=len(y)/dr;lufs=float(pyln.Meter(dr).integrated_loudness(y));truepeak=peak(y)
 if abs(seconds-len(x)/rate)>.02 or abs(lufs+24)>.4 or truepeak>-3:raise ValueError('Output verification failed')
 if hashlib.sha256(source.read_bytes()).hexdigest()!=before:raise ValueError('Original changed')
 report={'source':source.name,'sourceSha256':before,'sourceBytes':source.stat().st_size,'originalSeconds':original_seconds,'originalMonoLUFS':round(original_lufs,2),'output':str(output),'codec':'AAC-LC mono, 96 kbps, 48 kHz','outputSeconds':round(seconds,3),'outputLUFS':round(lufs,2),'outputTruePeakDb':round(truepeak,2),'outputBytes':output.stat().st_size,'bandpassHz':[160,4500],'selectionStartSeconds':selection_start,'selectionEndSeconds':selection_end,'selectedMonoLUFS':round(selected_lufs,2),'loopOverlapMs':20,'gainDb':round(gain_db,2),'originalPreserved':True}
 Path('docs/audio/tunnel-interference-delivery.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps(report,indent=2))
