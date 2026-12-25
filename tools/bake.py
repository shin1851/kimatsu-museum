# 光を計算して museum/r<番号>.webp と museum/light.json を作る。 使い方： python3 tools/bake.py [本数] 部屋番号…（serve.py と、書き出し export.html のあとで）
import subprocess,sys,json,os
from PIL import Image
D=os.path.dirname(os.path.abspath(__file__));B=D+'/bake';M=os.path.dirname(D)+'/museum'
spp=sys.argv[1]
if not os.path.exists(B+'/bake') or os.path.getmtime(B+'/bake')<os.path.getmtime(D+'/bake.swift'):subprocess.run(['swiftc','-O',D+'/bake.swift','-o',B+'/bake'],check=True)
L=json.load(open(M+'/light.json')) if os.path.exists(M+'/light.json') else {}
r=lambda x:float('%.4g'%x)
for n in sys.argv[2:]:
    print(subprocess.run([B+'/bake',B,n,spp],capture_output=True,text=True,check=True).stdout.strip())
    o=json.load(open(f'{B}/r{n}.out.json'));W,H=o['W'],o['H'];im=Image.frombytes('RGB',(W,2*H+(H+1)//2),open(f'{B}/r{n}.raw','rb').read())
    im.save(f'{M}/r{n}.webp',quality=90,method=6);print(' ',im.size,os.path.getsize(f'{M}/r{n}.webp')//1024,'KB')
    L[n]={'W':W,'H':H,**{k:r(o[k]) for k in('sd','sn','md','mn')},'p':{k:[r(x) for x in v] for k,v in sorted(o['p'].items())}}
json.dump(L,open(M+'/light.json','w'),separators=(',',':'),ensure_ascii=False)
