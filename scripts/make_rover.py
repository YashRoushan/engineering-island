"""Rebuild Cape Runner, the original island survey vehicle. Python 3, no dependencies.
Y is up, front is -Z, wheel pivots and dimensions are in metres.
"""
import json
import struct
from collections import defaultdict
from math import cos, sin, pi, sqrt
from pathlib import Path

def minus(a,b): return tuple(x-y for x,y in zip(a,b))
def add(a,b): return tuple(x+y for x,y in zip(a,b))
def scale(a,k): return tuple(x*k for x in a)
def dot(a,b): return sum(x*y for x,y in zip(a,b))
def cross(a,b): return (a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
def unit(v): return scale(v,1/max(1e-10,sqrt(dot(v,v))))
def mid(points): return tuple(sum(c)/len(points) for c in zip(*points))

ORANGE,LIGHT,RUST='e16b35','ec8c56','b35036'
IVORY,CREAM,WHITE='f2d8a6','ffebc1','fff2cb'
NAVY,DARK,RUBBER,TREAD='3c5055','202d32','273236','344349'
STEEL,METAL,GLASS,SKY='678084','a7b2a9','365d68','70969e'
RED,AMBER='ee473b','ffb95b'

def colour(hexcode):
    def channel(h):
        x=int(h,16)/255
        return round(255*(x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4))
    return tuple(channel(hexcode[i:i+2]) for i in (0,2,4))+(255,)

class Mesh:
    def __init__(self): self.verts=[]
    def face(self,p,c,away):
        n=unit(cross(minus(p[1],p[0]),minus(p[2],p[0])))
        if dot(n,away)<0: p=list(reversed(p)); n=scale(n,-1)
        n=tuple(round(v,6) for v in n)
        rgba=colour(c)
        for i in range(1,len(p)-1):
            self.verts.extend((v,n,rgba) for v in (p[0],p[i],p[i+1]))
    def shell(self,rings,c):
        centre=mid([p for ring in rings for p in ring])
        def outer(p): self.face(p,c,minus(mid(p),centre))
        outer(rings[0]);outer(rings[-1])
        for a,b in zip(rings,rings[1:]):
            for i in range(len(a)):
                j=(i+1)%len(a)
                outer([a[i],a[j],b[j],b[i]])
    def hull(self,sections,c,offset=(0,0,0)):
        # Each station specifies height, half-width, nose, tail and corner cut.
        groups=[]
        for y,w,a,b,d in sections:
            corners=[(-w,a),(w,a),(w,b),(-w,b)] if not d else [
                (-w+d,a),(w-d,a),(w,a+d),(w,b-d),(w-d,b),(-w+d,b),(-w,b-d),(-w,a+d)]
            groups.append([add((x,y,z),offset) for x,z in corners])
        self.shell(groups,c)
    def box(self,p,size,c,cut=0):
        w,h,d=(v/2 for v in size)
        k=min(w*.75,d*.75,cut)
        self.hull([(-h,w,-d,d,k),(h,w,-d,d,k)],c,p)
    def tube(self,p,q,r,c,n=8):
        axis=unit(minus(q,p)); u=unit(cross(axis,(0,1,0) if abs(axis[1])<.85 else (1,0,0)));v=cross(axis,u)
        rings=[add(scale(u,r*cos(2*pi*i/n)),scale(v,r*sin(2*pi*i/n))) for i in range(n)]
        self.shell([[add(end,offset) for offset in rings] for end in (p,q)],c)
    def wheel(self,p,s,spare=False):
        def pt(x,a,r):
            base=(r*cos(a),r*sin(a),x*s) if spare else (x*s,r*cos(a),r*sin(a))
            return add(p,base)
        side=(0,0,s) if spare else (s,0,0)
        profile=[(-.16,.01,DARK),(-.16,.36,RUBBER),(-.13,.419,TREAD),(-.085,.453,TREAD),
                 (.085,.453,RUBBER),(.135,.414,TREAD),(.164,.356,RUBBER),(.175,.264,RUBBER),
                 (.184,.246,METAL),(.155,.20,STEEL),(.162,.139,IVORY),(.19,.105,STEEL),
                 (.201,.083,METAL),(.202,.004,NAVY)]
        for i in range(20):
            a,b=pi*i/10,pi*(i+1)/10
            for (x,r,_),(y,t,c) in zip(profile,profile[1:]):
                q=[pt(x,a,r),pt(x,b,r),pt(y,b,t),pt(y,a,t)]
                self.face(q,c,minus(mid(q),p))
            for band in (-1,1):
                d=a+(.1 if band==-1 else 0)
                q=[pt(.014*band,d,.459),pt(.105*band,d+.035,.451),pt(.105*band,d+.13,.451),pt(.014*band,d+.11,.459)]
                self.face(q,TREAD,minus(mid(q),p))
        for i in range(6):
            a=i*pi/3
            self.face([pt(.167,a-.14,.178),pt(.167,a+.14,.178),pt(.167,a+.115,.206),pt(.167,a-.115,.206)],DARK,side)

body,front,tail=Mesh(),Mesh(),Mesh()
body.box((0,.55,0),(1.38,.24,3.53),DARK,.12)
body.hull([(.65,.8,-1.82,1.70,.14),(.90,.94,-1.89,1.79,.13),(1.21,.95,-1.83,1.80,.09)],ORANGE)
body.hull([(1.209,.952,-1.83,1.80,.09),(1.265,.948,-1.819,1.792,.09)],IVORY)
body.hull([(1.26,.945,-1.813,1.783,.085),(1.34,.903,-1.76,1.77,.083)],LIGHT)
body.hull([(1.336,.763,-1.72,-.53,.075),(1.396,.71,-1.63,-.53,.070)],ORANGE)
body.hull([(1.296,.896,-.69,1.73,.072),(1.957,.811,-.295,1.60,.061)],IVORY)
for s in (-1,1):
    body.box((s*.48,1.396,-1.05),(.055,.012,.83),RUST,.012)
    body.face([(s*.035,1.399,-.637),(s*.806,1.399,-.637),(s*.748,1.873,-.355),(s*.035,1.873,-.355)],GLASS,(0,.35,-1))
    body.face([(s*.068,1.80,-.409),(s*.697,1.80,-.409),(s*.721,1.854,-.377),(s*.073,1.854,-.377)],SKY,(0,.35,-1))
    for near,far,top1,top2 in [(-.54,.377,-.252,.376),(.491,1.43,.499,1.379)]:
        body.face([(s*.891,1.40,near),(s*.891,1.40,far),(s*.823,1.868,top2),(s*.823,1.868,top1)],GLASS,(s,.1,0))
        body.face([(s*.833,1.80,top1+.04),(s*.833,1.80,top2-.04),(s*.825,1.86,top2-.05),(s*.825,1.86,top1+.06)],SKY,(s,.1,0))
    pane=[(s*.093,1.417,1.712),(s*.767,1.417,1.712),(s*.713,1.853,1.628),(s*.092,1.853,1.628)]
    body.face(pane,GLASS,(0,.2,1))
    for a,b in zip(pane,pane[1:]+pane[:1]):
        body.tube(a,b,.016,RUBBER,6)
    body.tube((s*.26,1.393,-.659),(s*.45,1.48,-.61),.012,DARK,5)
    body.tube((s*.18,1.451,-.632),(s*.71,1.502,-.602),.014,RUBBER,5)
    body.box((s*.946,1.22,.19),(.035,.048,.201),DARK,.016)
    body.box((s*.972,.62,0),(.142,.086,1.32),STEEL,.026)
    for z in (-.33,-.12):
        body.face([(s*.953,.985,z),(s*.953,.985,z+.10),(s*.953,1.189,z+.247),(s*.953,1.189,z+.141)],CREAM,(s,0,0))
    for h in (-1.17,1.13):
        arch=[(h-.51,.64),(h-.50,.82),(h-.324,1.009),(h+.315,1.009),(h+.51,.81),(h+.513,.64)]
        for (a,y),(b,t) in zip(arch,arch[1:]):
            body.face([(s*.88,y,a),(s*1.066,y,a),(s*1.066,t,b),(s*.88,t,b)],DARK,(0,1,(a+b)/2-h))
            body.face([(s*1.066,y,a),(s*1.066,t,b),(s*1.066,t-.055,b),(s*1.066,y-.055,a)],NAVY,(s,0,0))
        body.box((s*.98,.53,h+.476),(.227,.242,.040),RUBBER)
    body.tube((s*.87,1.49,-.49),(s*1.055,1.54,-.495),.027,NAVY)
    body.box((s*1.086,1.564,-.51),(.143,.13,.135),DARK,.025)
    body.box((s*1.084,1.568,-.44),(.104,.092,.008),SKY)
for x in (-.62,-.44,-.26,-.08,.1,.28,.46,.64): body.box((x,1.064,1.798),(.027,.291,.02),RUST)
# Split tailgate, rear wiper, centre stop lamp and hinged spare carrier.
body.box((-.49,1.145,1.817),(.252,.088,.044),DARK,.02)
body.box((-.49,1.165,1.851),(.213,.036,.06),METAL,.01)
for y,z in ((.993,1.822),(1.294,1.797)):
    body.box((.63,y,z),(.12,.043,.046),STEEL)
    body.tube((.63,y-.037,z+.024),(.63,y+.037,z+.024),.023,METAL,6)
body.tube((-.261,1.384,1.715),(-.261,1.384,1.77),.037,NAVY)
wiper=Mesh()
wiper.tube((0,0,.016),(-.247,.09,.015),.017,DARK,6)
wiper.tube((-.417,.107,0),(-.067,.067,0),.018,RUBBER,6)
body.box((0,1.903,1.639),(.422,.07,.074),DARK,.02)
tail.box((0,1.903,1.68),(.341,.041,.022),RED)
body.wheel((.30,1.14,1.905),1,True)
body.hull([(1.929,.843,-.377,1.678,.096),(1.992,.877,-.421,1.704,.098),(2.047,.811,-.378,1.66,.103)],CREAM)
for s in (-1,1):
    for z in (.13,1.39): body.box((s*.68,2.073,z),(.09,.084,.105),STEEL)
    body.tube((s*.684,2.12,-.066),(s*.684,2.12,1.53),.032,NAVY)
for z in (-.05,.42,.87,1.47): body.tube((-.681,2.131,z),(.681,2.131,z),.027,NAVY)
body.box((-.235,2.207,.938),(.704,.143,.76),NAVY,.06)
body.box((-.235,2.284,.938),(.729,.037,.78),STEEL,.06)
for z in (.705,1.153): body.box((-.235,2.307,z),(.687,.018,.047),LIGHT)
for x in (.23,.36,.49): body.tube((x,2.203,.47),(x,2.203,1.327),.08,RUST)
for z in (.63,1.13): body.box((.36,2.28,z),(.425,.035,.055),IVORY,.015)
body.box((0,.995,-1.873),(1.69,.38,.101),NAVY,.07)
body.box((0,1.022,-1.932),(.693,.213,.025),DARK)
for j in range(4): body.box((0,.955+j*.047,-1.951),(.587,.014,.019),STEEL)
body.box((0,.723,-1.955),(1.92,.178,.227),NAVY,.08)
body.box((0,.63,-1.965),(.722,.126,.159),METAL,.04)
for s in (-1,1):
    body.box((s*.602,1.03,-1.925),(.419,.208,.052),STEEL,.032)
    for x in (.499,.602,.705): front.box((s*x,1.04,-1.958),(.078,.127,.014),WHITE)
    body.box((s*.817,1.16,-1.852),(.115,.103,.07),AMBER,.012)
    body.tube((s*.584,.844,-2.028),(s*.584,1.067,-2.028),.029,DARK)
    body.box((s*.689,.686,-2.07),(.112,.083,.055),ORANGE,.018)
    body.box((s*.779,1.088,1.798),(.190,.295,.074),NAVY)
    body.box((s*.779,1.153,1.846),(.148,.065,.024),AMBER)
    tail.box((s*.779,1.073,1.848),(.157,.081,.03),RED)
    body.box((s*.788,.738,1.944),(.186,.040,.018),RED)
    body.box((s*.547,.703,1.942),(.107,.096,.084),STEEL,.02)
    body.tube((s*.547,.702,1.977),(s*.547,.629,2.017),.028,METAL,6)
    body.box((s*.779,.991,1.846),(.148,.049,.026),WHITE)
    body.box((s*.538,2.066,-.289),(.216,.113,.106),DARK,.022)
    front.box((s*.538,2.067,-.348),(.173,.06,.018),WHITE)
body.tube((-.59,.987,-2.03),(.59,.987,-2.03),.027,DARK)
body.box((0,.731,1.838),(1.924,.184,.208),NAVY,.082)
body.tube((-.63,1.92,1.53),(-.632,2.46,1.585),.011,NAVY,5)
body.box((-.47,.90,1.815),(.405,.143,.036),CREAM,.02)
# EI 08 survey fleet plate. Flat inlaid glyphs keep the existing enamel draw call.
digits=['111100111100111','111010010010111','111101101101111','111101111101111']
for x,glyph in zip((-.618,-.552,-.432,-.366),digits):
    for index,bit in enumerate(glyph):
        if bit=='0': continue
        xx=x+.016*(index%3)
        yy=.938-.018*(index//3)
        body.face([(xx,yy,1.837),(xx+.016,yy,1.837),(xx+.016,yy-.018,1.837),(xx,yy-.018,1.837)],NAVY,(0,0,1))

blob,views,accessors,meshes,nodes=bytearray(),[],[],[],[]
def accessor(vals,kind,component,fmt,target,normalized=False,bounds=False):
    blob.extend(bytes(-len(blob)%4)); start=len(blob)
    for v in vals: blob.extend(struct.pack('<'+fmt,*v))
    views.append(dict(buffer=0,byteOffset=start,byteLength=len(blob)-start,target=target))
    entry=dict(bufferView=len(views)-1,componentType=component,count=len(vals),type=kind)
    if normalized: entry['normalized']=True
    if bounds: entry.update(min=[min(v) for v in zip(*vals)],max=[max(v) for v in zip(*vals)])
    accessors.append(entry);return len(accessors)-1
def pack(name,mesh,material=0):
    values=[];lookup={};indices=[]
    for vert in mesh.verts:
        if vert not in lookup: lookup[vert]=len(values);values.append(vert)
        indices.append((lookup[vert],))
    p,n,c=zip(*values)
    attrs={'POSITION':accessor(p,'VEC3',5126,'3f',34962,bounds=True),'NORMAL':accessor(n,'VEC3',5126,'3f',34962),
           'COLOR_0':accessor(c,'VEC4',5121,'4B',34962,normalized=True)}
    meshes.append(dict(name=name,primitives=[dict(attributes=attrs,indices=accessor(indices,'SCALAR',5123,'H',34963),material=material)]))
    return len(meshes)-1
def node(name,**props):
    nodes.append(dict(name=name,**props));return len(nodes)-1
chassis=node('Chassis',mesh=pack('Cape Runner bodywork',body))
nodes[chassis]['children']=[node('Headlamps',mesh=pack('Front lenses',front,1)),node('BrakeLamps',mesh=pack('Tail lenses',tail,2))]
nodes[chassis]['children'].append(node('RearWiper',mesh=pack('Wiper arm and blade',wiper),translation=[-.261,1.384,1.745]))
wheels=[]
for s,k in ((-1,'L'),(1,'R')):
    w=Mesh();w.wheel((0,0,0),s); idx=pack('Stamped wheel '+k,w)
    for z,l in ((-1.17,'F'),(1.13,'R')): wheels.append(node('Wheel'+l+k,mesh=idx,translation=[s*.985,.458,z]))
top=node('CapeRunner',children=[chassis]+wheels)
materials=[dict(name='Marine enamel',pbrMetallicRoughness=dict(metallicFactor=.065,roughnessFactor=.82)),
           dict(name='HeadlampLens',emissiveFactor=[.29,.21,.11],pbrMetallicRoughness=dict(metallicFactor=0,roughnessFactor=.53)),
           dict(name='BrakeLens',emissiveFactor=[.18,.012,.004],pbrMetallicRoughness=dict(metallicFactor=0,roughnessFactor=.63))]
gltf=dict(asset=dict(version='2.0',generator='Cape Runner original mesh generator'),scene=0,scenes=[dict(nodes=[top])],nodes=nodes,
          meshes=meshes,materials=materials,accessors=accessors,bufferViews=views,buffers=[dict(byteLength=len(blob))])
j=json.dumps(gltf,separators=(',',':')).encode()
j+=b' '*(-len(j)%4);blob.extend(bytes(-len(blob)%4))
total=28+len(j)+len(blob)
p=Path(__file__).resolve().parents[1]/'public'/'models'/'rover.glb'
p.parent.mkdir(parents=True,exist_ok=True)
p.write_bytes(struct.pack('<4sII',b'glTF',2,total)+struct.pack('<I4s',len(j),b'JSON')+j+struct.pack('<I4s',len(blob),b'BIN\0')+blob)
print(f'{p.name}: {total:,} bytes, {len(meshes)} indexed meshes, {len(nodes)} named transforms')
