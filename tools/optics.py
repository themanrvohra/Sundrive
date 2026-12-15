"""Seat lights and badges directly on the final reduced mesh."""
from coachwork import *
from collections import defaultdict
destination=Path("dist/vehicles")
S=500
class Surface:
    def __init__(self,p,end):
        self.end=end
        v=[];f=[];off=0
        for flag,c,vert,faces,n in p:
            if flag&32768:continue
            v.append(vert);f.append(faces+off);off+=len(vert)
        x,y,z=np.vstack(v).T
        self.d,_=project(np.stack((S*x+650,S*y,z*end),axis=1),np.vstack(f),1300,1200)
        self.d[self.d<.55]=np.nan
    def depth(self,x,y):
        a=np.rint(S*x+650).astype(int);b=np.rint(S*y).astype(int)
        return self.d[b,a]
    def fittings(self,c):
        py=float(c['plate'])/100
        if py:
            p=self.d[round(S*(py-.162)):round(S*py)+1,551:750]
            pz=-np.nanmax(p)-.0025
            recess=np.clip(-pz-np.nanmedian(p)+.014,.035,.123)
            if not np.isfinite(pz) or -pz<1.23:py=pz=recess=0
        else:pz=recess=0
        y=z=w=slope=0
        if c['badge']!='0':
            y,w=[float(q)/100 for q in c['badge'].split(':')]
            dy=np.linspace(-.5,.5,16)[:,None]*w*(.28 if w>.145 else 1)
            dx=np.linspace(-.5,.5,24)[None,:]*w
            d=self.depth(dx,y+dy)
            valid=np.sum(np.isfinite(d))
            slope=np.clip((np.nanmedian(d[0])-np.nanmedian(d[-1]))/np.ptp(dy),-1.,1.)
            z=-np.nanmax(d+dy*slope)-.0025
            if valid<270 or np.nanmedian(-d-dy*slope-z)>.03 or not np.isfinite(z):y=z=w=slope=0
        x,_,r,_,shape=c['front'].split(':')
        beam=(float(x) if shape=='O' else (float(x)+float(r))/2)*.01
        return [round(float(q),4) for q in [y,z,w,slope,py,pz,beam,recess]]
    def mount(self,config):
        groups=defaultdict(list)
        def put(kind,pts,tri):
            width=len(pts)
            x,y=np.asarray(pts).T
            x=x*sign
            d=self.depth(x,y)
            # Snap subpixel gaps to a nearby surface. Clamp the slope across
            # edges where the fascia wraps behind a panel or falls into a vent.
            ok=np.isfinite(d)
            if not ok.any():return
            if not ok.all():
                nd=cKDTree(np.c_[x[ok],y[ok]])
                gap,j=nd.query(np.c_[x[~ok],y[~ok]])
                d[~ok]=np.where(gap<.008,d[ok][j],np.nan)
            lift=.003 if kind in (7,9) else .0065 if kind in (1,5,6) else .009
            v=np.stack((x,y,self.end*(d+lift)),axis=1)
            f=np.array(tri)
            valid=(np.ptp(d[f],axis=1)<.095)&(np.abs(d[f]).min(1)>.7)
            if valid.any():groups[kind].append((v,f[valid]))
        def ribbon(t,points,w):
            verts=[];indices=[]
            for (x,y),(a,b) in zip(points,points[1:]):
                length=math.hypot(a-x,b-y)
                if length<1e-5:continue
                dx=-(b-y)*w*.5/length;dy=(a-x)*w*.5/length
                N=math.ceil(length/.011)
                for j in range(N+1):
                    u=j/N; k=len(verts)
                    for e in [1,-1]:verts.append([x+u*(a-x)+dx*e,y+u*(b-y)+dy*e])
                    if j<N:indices.extend([[k,k+1,k+2],[k+2,k+1,k+3]])
            if indices:put(t,verts,indices)
        def circle(t,x,y,r,width):
            verts=[];indices=[]
            for j in range(24):
                u=math.tau*j/24;k=j*2
                for e in (r,r-width):verts.append([x+e*math.cos(u),y+e*math.sin(u)])
                indices.extend([[k,k+1,(k+2)%48],[(k+2)%48,k+1,(k+3)%48]])
            put(t,verts,indices)
        a,y,b,r,shape=config.split(':')
        a,y,b,r=[float(q)*.01 for q in (a,y,b,r)]
        front=self.end>0
        for sign in [-1,1]:
            if shape in ('O','D'):
                radius=b if shape=='O' else (b-a)*.205
                for x in ([a] if shape=='O' else [a+.25*(b-a),b-.25*(b-a)]):
                    circle(9 if front else 7,x,y,radius,radius*.75)
                    circle(5 if front else 1,x,y,radius*.88,.013)
                    circle(6 if front else 2,x,y,radius*.55,radius*.55)
                left=a-b*.44 if shape=='O' else a+.04
                ribbon(3,[(left,y-radius*1.15),(left+.063,y-radius*1.15)],.015)
                if not front:ribbon(4,[(left,y+radius*.23),(left+.034,y+radius*.23)],.009)
            elif shape=='V':
                h=b*1.26
                ribbon(7,[(a,y-h),(a,y+h)],b*1.15)
                ribbon(1,[(a,y-h),(a,y+h),(a-b*.4,y+h)],.023)
                ribbon(2,[(a-b*.27,y-h),(a-b*.27,y+h*.77)],.014)
                ribbon(4,[(a-.042,y-h*.49),(a+.019,y-h*.49)],.017)
                ribbon(3,[(a-.042,y-h*.77),(a+.019,y-h*.77)],.016)
            else:
                def at(u,k=0):return [a+u*(b-a),y+u*r+k]
                def line(t,start,end,k,w):ribbon(t,[at(start,k),at(end,k)],w)
                if front:
                    line(9,0,1,0,.049 if shape=='B' else .071)
                    if shape=='U':
                        for j in [.05,.51]:
                            ribbon(5,[at(j,.006),at(j+.07,-.028),at(j+.32,-.028),at(j+.41,.016)],.012)
                    elif shape=='Q':
                        for j in range(4):line(5,j*.23+.04,j*.23+.23,-.021,.014)
                    elif shape=='B':line(5,0,1,-.013,.013)
                    else:ribbon(5,[at(.012,-.018),at(.69,-.023),at(.94,-.005),at(.985,.023)],.013)
                    if shape=='B':line(6,.21,.56,.007,.012)
                    else:
                        for j in [.269,.669]:
                            circle(6,*at(j,.003),.022,.022)
                    line(3,.74,.918,.022,.011)
                else:
                    line(7,0,1,0,.041 if shape=='B' else .074)
                    if shape=='T':
                        for j in range(3):
                            ribbon(1,[at(j*.335+.13,-.052),at(j*.335+.18,.052)],.038)
                            ribbon(2,[at(j*.335+.13,-.048),at(j*.335+.18,.048)],.014)
                    else:
                        line(1,0,1,.009 if shape=='B' else .021,.016)
                        line(2,.39,.96,-.006,.013)
                        if shape=='L':ribbon(1,[at(.78,.021),at(.96,.021),at(.99,-.034)],.017)
                    line(3,.77,.966,-.027,.012)
                    line(4,.09,.31,-.01,.013)
        expected={3,5,6} if front else {1,2,3,4}
        assert expected.issubset(groups),expected-groups.keys()
        for k,chunks in groups.items():
            color=[0,0xdf0719,0xfd2732,0x573125,0x74727a,0xe3f5ff,0x818994,0x4e0915,0,0x0f141e][k]
            v=[];f=[];off=0
            for a,b in chunks:
                v.extend(a);f.extend(b+off);off+=len(a)
            yield packed(98304|k,color,np.array(v),np.array(f),None)

def finish(c):
    key=c['id']
    file=work/(key+'.raw')
    p=list(parts(file))
    body=gzip.decompress(file.read_bytes())
    rear=Surface(p,-1)
    mount=rear.fittings(c)
    (work/(key+'.mount')).write_text(json.dumps(mount))
    result=body+b''.join(rear.mount(c['rear']))+b''.join(Surface(p,1).mount(c['front']))
    write(key,result)

def write(key,data):
    file=destination/(key+'.bin')
    file.write_bytes(gzip.compress(data,compresslevel=6,mtime=0))
    found=set();count=0
    for fl,col,v,f,n in parts(file):
        count+=len(f)
        if fl&32768:
            for s in [-1,1]:
                for d in [-1,1]:
                    if np.any((v[:,0]*s>.035)&(v[:,2]*d>0)):found.add((fl&255,d,s))
    missed=[(k,d,s) for k in range(1,7) for s in [-1,1] for d in ([-1,1] if k==3 else [-1 if k<5 else 1]) if (k,d,s) not in found]
    print(key,count,file.stat().st_size,missed,flush=True)
    assert not missed and 6000<count<80000

def refurbish(src,key,preset):
    p=[];data=bytearray()
    for fl,cl,v,f,n in parts(src/(key+'.bin')):
        if fl&32768:f=f[v[f,2].mean(1)<0]
        if len(f):
            p.append((fl,cl,v,f,n));data+=packed(fl,cl,v,f,n)
    data+=b''.join(Surface(p,1).mount(preset))
    write(key,data)

if __name__=='__main__':
    for c in rows():
        if sys.argv[1:] and c['id'] not in sys.argv[1:]:continue
        try:finish(c)
        except Exception as exc:print('ERROR',c['id'],str(exc),flush=True);traceback.print_exc()
    for key,preset in [('m2','53:64:84:3:U'),('sclass','56:67:85:8:L')]:
        refurbish(Path(os.environ.get('ORIGINAL_VEHICLES',destination)),key,preset)

