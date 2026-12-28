"""Blender 4.3, run from repository root. Proportions after Cousens, pl. LI.
The figures and foliage are interpretive reliefs. Units are metres.
"""
import bpy, bmesh
from math import sin,cos,pi
from mathutils import Vector, Matrix
from pathlib import Path
bpy.ops.wm.read_factory_settings(use_empty=True)
target=Path.cwd()/'tour'
V=[]; F=[]
# A stepped square with setbacks at each corner, as in the base plan.
def course(z,h,b,t=None):
    t=b if t is None else t
    xy=[]
    for i in range(4):
        a=i*pi/2
        for x,y in [(-.54,-1),(.54,-1),(.54,-.85),(.77,-.85),(.77,-.77),(.85,-.77),(.85,-.54),(1,-.54)]:
            xy.append((cos(a)*x-sin(a)*y,sin(a)*x+cos(a)*y))
    # remove duplicate corner vertices
    xy=[p for i,p in enumerate(xy) if i%8!=7]
    n=len(xy); k=len(V)
    for r,l in [(b,z),(t,z+h)]: V.extend((x*r,y*r,l) for x,y in xy)
    for j in range(n):
        a=k+j;c=k+(j+1)%n
        F.append((a,c,c+n,a+n))
    F.extend([tuple(reversed(range(k,k+n))),tuple(range(k+n,k+2*n))])
def save(name,bevel=0):
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(V,[],F);mesh.update()
    bm=bmesh.new();bm.from_mesh(mesh)
    if bevel:
        bmesh.ops.bevel(bm,geom=list(bm.edges),offset=bevel,segments=2,affect='EDGES',clamp_overlap=True)
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    bm.to_mesh(mesh);bm.free()
    obj=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(obj)
    V.clear();F.clear()
    return obj
# Scaled from the baseline and cap of the dimensioned elevation.
profile=[(0,.365),(.048,.365),(.058,.34),(.093,.347),(.135,.316),(.165,.327),(.243,.289),(.26,.292),(.287,.334),(.311,.329),(.329,.267),(.37,.27),(.396,.28),(.414,.236),(.91,.236),(.94,.265),(.962,.252),(.986,.274),(1.03,.253),(1.066,.253),(1.082,.227),(1.098,.247),(1.122,.247),(1.157,.211),(1.296,.211),(1.314,.25),(1.338,.243),(1.365,.217),(1.45,.217),(1.47,.244),(1.49,.218),(1.53,.218),(1.545,.237),(1.725,.237),(1.745,.249),(1.766,.21),(1.89,.21),(1.92,.19),(1.96,.165),(1.995,.196),(2.018,.207),(2.033,.19),(2.068,.271),(2.095,.273),(2.11,.214),(2.145,.184),(2.184,.245),(2.209,.256),(2.239,.231),(2.257,.25),(2.323,.292),(2.355,.299),(2.383,.275),(2.401,.327),(2.453,.327),(2.47,.272),(2.76,.272),(2.78,.485),(2.846,.485),(2.857,.49),(2.896,.49)]
for (a,b),(c,d) in zip(profile,profile[1:]):course(a,c-a,b,d)
save('Shaft',.0022)
# A single carved face is instanced around each shaft. Local -Y faces the viewer.
def oval(x,y,z,w,d,h,a=0,n=10,m=6):
    start=len(V)
    for j in range(m+1):
        lat=pi*(j/m-.5)
        for i in range(n):
            t=i*2*pi/n
            u=w*cos(lat)*cos(t);v=h*sin(lat)
            V.append((x+u*cos(a)-v*sin(a),-y-d*cos(lat)*sin(t),z+u*sin(a)+v*cos(a)))
    for j in range(m):
        for i in range(n):
            k=start+j*n+i;l=start+j*n+(i+1)%n
            F.append((k,l,l+n,k+n))
def vine(points,r,depth):
    for (x,z),(u,v) in zip(points,points[1:]):
        from math import atan2,hypot
        oval((x+u)/2,depth,(z+v)/2,r,r*1.1,hypot(x-u,z-v)*.58,atan2(x-u,v-z))
def rosette(x,y,z,r,n):
    oval(x,y,z,r*.36,.017,r*.36)
    for i in range(n):
        t=i*pi*2/n
        oval(x+r*.64*cos(t),y-.007,z+r*.64*sin(t),r*.37,.018,r*.17,t,8,4)
for z,d,r,n in [(.081,.346,.041,5),(.349,.278,.023,7),(1.02,.249,.037,4),(1.407,.221,.041,3),(1.628,.237,.068,2),(2.81,.484,.04,7)]:
    for i in range(n):rosette((i-(n-1)/2)*r*2,d,z,r,8)
for k in (-1,1):
    for x in [.11,.157]:
        oval(k*x,.223,.654,.026,.029,.248)
        for z in (.451,.488,.63,.67,.815,.868,.894):oval(k*x,.224,z,.043,.041,.016)
    vine([(k*.21,2.49),(k*.365,2.55),(k*.44,2.72),(k*.42,2.75)],.046,.14)
    for j in range(6):oval(k*(.2+j*.04),.158,2.57+j*.032,.031,.041,.104,-k*.41)
    rosette(k*.32,.19,2.633,.072,9)
    for i in range(4):
        a=pi*i/4
        oval(.09*k*cos(a),.222,1.23+.052*sin(a),.025,.024,.05,-a)
rosette(0,.30,.236,.102,12)
rosette(0,.21,1.835,.068,10)
rosette(0,.28,2.646,.112,11)
save('Foliage')
# Three variations in weight shift and gesture on the lower panels.
for q in range(3):
    offset=(q-1)*.018
    oval(0,.257,.437,.104,.055,.021)
    for k in [-1,1]:
        ankle=k*.046+offset
        knee=k*.035-offset*1.35
        vine([(ankle,.452),(knee,.545),(k*.029+offset,.644)],.021,.259)
        oval(ankle-.009,.271,.458,.028,.018,.011)
        oval(ankle,.27,.482,.021,.019,.009)
        oval(k*.029+offset,.266,.60,.027,.027,.071,k*.16)
        wrist=.83 if (q==2 or k==1) else .658
        vine([(k*.052,.758),(k*.094,.712),(k*.078,wrist)],.014,.264)
        oval(k*.076,.276,wrist,.016,.019,.019)
        oval(k*.042,.283,.809,.011,.013,.02)
    oval(offset,.258,.647,.067,.043,.053)
    oval(0,.256,.717,.048,.045,.079,-offset*9)
    oval(0,.259,.756,.067,.037,.035)
    oval(0,.268,.793,.022,.023,.026)
    oval(0,.276,.827,.039,.039,.044,0,16,10)
    oval(0,.308,.821,.007,.013,.012)
    for k in [-1,1]:oval(k*.016,.309,.833,.013,.006,.004,k*.13)
    for i in range(4):oval(0,.269,.86+i*.012,.046-.006*i,.047-.006*i,.015)
    for i in range(10):
        a=pi*i/9
        oval(.052*cos(a),.287+.02*sin(a),.765-.048*sin(a),.008,.009,.009)
        oval(offset+.06*cos(a),.28+.03*sin(a),.66-.019*sin(a),.009,.008,.008)
    obj=save('Figure'+str(q))
for obj in bpy.context.scene.objects:
    if obj.name=='Shaft':continue
    bm=bmesh.new();bm.from_mesh(obj.data)
    bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=.00001)
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    for f in bm.faces:f.smooth=True
    bm.to_mesh(obj.data);bm.free()
bpy.ops.export_scene.gltf(filepath=str(target/'pillar.glb'),export_format='GLB',export_yup=True,export_materials='NONE')
