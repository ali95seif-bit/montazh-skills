#!/usr/bin/env python3
"""Режет озвучку по сценам и пишет поле voice в story.json.
python3 voice.py story.json voice.mp3 0 2.56 4.92 ...   (начало первого слова каждой сцены, секунды)"""
import sys,json,subprocess
import numpy as np
st,vf=sys.argv[1:3];b=[float(x) for x in sys.argv[3:]];s=json.load(open(st))
if len(b)!=len(s['scenes']) or b!=sorted(b): sys.exit('нужно по одному времени на сцену, по возрастанию')
r=subprocess.run(['ffmpeg','-v','error','-i',vf,'-ac','1','-ar','16000','-f','f32le','-'],capture_output=True,check=True).stdout
a=np.frombuffer(r,np.float32);h=160;n=len(a)//h;e=np.sqrt((a[:n*h].reshape(n,h)**2).mean(1));e=np.convolve(e,np.ones(5)/5,'same')
cut=[0]
for x in b[1:]:
    lo=max(cut[-1]+30,int((x-.35)*100));hi=min(n-1,int((x+.15)*100))
    if hi<=lo: sys.exit(f'не нашёл границу около {x}')
    cut.append(lo+int(e[lo:hi].argmin()))
cut.append(n);th=e.max()*.025;P=[]
for p,q in zip(cut,cut[1:]):
    k=np.where(e[p:q]>th)[0]
    if not len(k): sys.exit('в одной из сцен тишина')
    P.append([round(max(p,p+k[0]-5)/100,2),round(min(q,p+k[-1]+9)/100,2)])
s['voice']={'file':vf,'parts':P};json.dump(s,open(st,'w'),ensure_ascii=False,indent=1)
print(P,'речь',round(sum(y-x for x,y in P),1),'с')
