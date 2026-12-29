import sys,json,wave,re,subprocess,base64,urllib.request,difflib,time,os
import numpy as np
from concurrent.futures import ThreadPoolExecutor

SR=24000
def rd(p): w=wave.open(p); return np.frombuffer(w.readframes(w.getnframes()),np.int16).astype(np.float32)
def wr(p,x):
    w=wave.open(p,'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(np.clip(x,-32768,32767).astype(np.int16).tobytes()); w.close()
def sil(x,th=.012,mn=.1):
    h=120; n=len(x)//h; e=np.sqrt((x[:n*h].reshape(n,h)**2).mean(1))/32768; e=np.convolve(e,np.ones(5)/5,'same'); q=e<th; o=[];i=0
    while i<n:
        if q[i]:
            j=i
            while j<n and q[j]: j+=1
            if (j-i)*h/SR>=mn: o.append((i*h/SR,j*h/SR))
            i=j
        else: i+=1
    return o
