import bpy,bmesh,math,json,sys
from mathutils import Vector,Matrix
bpy.ops.wm.read_factory_settings(use_empty=True)
S=bpy.context.scene; C=S.collection
M={}
def mat(n,c,m,r,coat=0):
    x=bpy.data.materials.new(n);x.use_nodes=True;b=x.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value=(*c,1);b.inputs['Metallic'].default_value=m;b.inputs['Roughness'].default_value=r
    b.inputs['Coat Weight'].default_value=coat;b.inputs['Coat Roughness'].default_value=.05;M[n]=x
mat('brass',(.89,.60,.22),1,.2);mat('satin',(.80,.55,.24),1,.42);mat('steel',(.78,.79,.80),1,.24)
mat('blued',(.06,.12,.36),1,.22);mat('lacquer',(.72,.035,.012),0,.25,1);mat('felt',(.86,.50,.42),0,.95);mat('etch',(.10,.055,.02),.4,.6);mat('ivory',(.93,.86,.74),0,.35,.6);mat('lead',(.25,.26,.28),1,.5)
def ob(n,bm,m,bev=0,seg=2,loc=(0,0,0),ang=35):
    me=bpy.data.meshes.new(n);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(me);bm.free()
    o=bpy.data.objects.new(n,me);C.objects.link(o);o.location=loc;me.materials.append(M[m])
    for p in me.polygons:p.use_smooth=True
    if bev:
        b=o.modifiers.new('b','BEVEL');b.width=bev;b.segments=seg;b.limit_method='ANGLE';b.angle_limit=math.radians(ang);b.harden_normals=True;b.use_clamp_overlap=True
    else:
        me.set_sharp_from_angle(angle=math.radians(ang))
    return o
def prism(pts,axis,a,b):
    """extrude 2D polygon. axis x: pts=(y,z); z: pts=(x,y)"""
    bm=bmesh.new();f=lambda p,h:(h,p[0],p[1]) if axis=='x' else (p[0],p[1],h)
    v0=[bm.verts.new(f(p,a)) for p in pts];v1=[bm.verts.new(f(p,b)) for p in pts];n=len(pts)
    bm.faces.new(v0[::-1]);bm.faces.new(v1)
    for i in range(n):bm.faces.new((v0[i],v0[(i+1)%n],v1[(i+1)%n],v1[i]))
    return bm
def lathe(prof,n=64,cap=True):
    """profile of (x,r) revolved round X"""
    bm=bmesh.new();R=[]
    for x,r in prof:
        R.append([bm.verts.new((x,0,0))] if r<1e-6 else [bm.verts.new((x,r*math.cos(2*math.pi*k/n),r*math.sin(2*math.pi*k/n))) for k in range(n)])
    for A,B in zip(R,R[1:]):
        for k in range(n):
            j=(k+1)%n
            if len(A)==1 and len(B)==1:continue
            if len(A)==1:bm.faces.new((A[0],B[k],B[j]))
            elif len(B)==1:bm.faces.new((A[k],B[0],A[j]))
            else:bm.faces.new((A[k],B[k],B[j],A[j]))
    return bm
def rrect(w,d,r,n=8,cx=0,cy=0):
    P=[]
    for sx,sy,a0 in((1,1,0),(-1,1,90),(-1,-1,180),(1,-1,270)):
        for i in range(n+1):
            a=math.radians(a0+90*i/n);P.append((cx+sx*(w/2-r)+r*math.cos(a),cy+sy*(d/2-r)+r*math.sin(a)))
    return P
def gear(n,rp,w,hub,spokes=0,bore=.1):
    m=2*rp/n;ro=rp+m*.95;ri=rp-m*1.15;P=[]
    for k in range(n):
        t=2*math.pi*k/n;p=2*math.pi/n
        for f,r in((-.36,ri),(-.25,rp),(-.10,ro),(.10,ro),(.25,rp),(.36,ri)):
            P.append((r*math.cos(t+f*p),r*math.sin(t+f*p)))
    if not spokes:return prism(P,'x',-w/2,w/2)
    bm=bmesh.new();N=len(P);rin=ri*.82
    def ring(x,r=None):return [bm.verts.new((x,p[0],p[1])) if r is None else bm.verts.new((x,r*math.cos(math.atan2(p[1],p[0])),r*math.sin(math.atan2(p[1],p[0])))) for p in P]
    a,b,c,d=ring(-w/2),ring(w/2),ring(w/2,rin),ring(-w/2,rin)
    for A,B in((a,b),(b,c),(c,d),(d,a)):
        for i in range(N):j=(i+1)%N;bm.faces.new((A[i],A[j],B[j],B[i]))
    for s in range(spokes):
        t=2*math.pi*s/spokes;u=Vector((0,math.cos(t),math.sin(t)));v=Vector((0,-math.sin(t),math.cos(t)))
        # curved spoke
        K=10;L=[];
        for q in range(K+1):
            r=hub*.8+(rin*1.02-hub*.8)*q/K;bend=.22*math.sin(math.pi*q/K)*rp;h=.085*rp*(1.25-.5*math.sin(math.pi*q/K))
            L.append([bm.verts.new(u*r+v*(bend+sg*h)+Vector((x,0,0))) for sg,x in((-1,-w*.36),(1,-w*.36),(1,w*.36),(-1,w*.36))])
        for A,B in zip(L,L[1:]):
            for i in range(4):bm.faces.new((A[i],A[(i+1)%4],B[(i+1)%4],B[i]))
    h=lathe([(-w*.8,0),(-w*.8,hub*.9),(-w*.7,hub),(w*.7,hub),(w*.8,hub*.9),(w*.8,0)],40);me=bpy.data.meshes.new('t');h.to_mesh(me);h.free();bm.from_mesh(me);return bm
def empty(n,loc,par=None):
    e=bpy.data.objects.new(n,None);C.objects.link(e);e.location=loc;
    if par:e.parent=par
    return e
def par(o,p):
    o.parent=p;o.matrix_parent_inverse=Matrix.Translation(-Vector(p.location));return o
def screw(n,loc,r=.16,h=.1,m='blued',axis='z'):
    bm=lathe([(0,0),(0,r),(h*.55,r),(h*.85,r*.86),(h,r*.6),(h,0)],40);
    o=ob(n,bm,m);
    cut=prism([(-r*1.2,h*.5),(r*1.2,h*.5),(r*1.2,h*1.5),(-r*1.2,h*1.5)],'z',-.1,.1);cut.free()
    # slot: real boolean
    b=bmesh.new();bmesh.ops.create_cube(b,size=1,matrix=Matrix.Translation((h*.95,0,0))@Matrix.Diagonal((h*.9,r*2.6,r*.24,1)));me=bpy.data.meshes.new('c');b.to_mesh(me);b.free();co=bpy.data.objects.new('c',me);C.objects.link(co)
    md=o.modifiers.new('bo','BOOLEAN');md.object=co;md.operation='DIFFERENCE';md.solver='EXACT'
    bpy.context.view_layer.objects.active=o;bpy.context.view_layer.update();dg=bpy.context.evaluated_depsgraph_get();nm=bpy.data.meshes.new_from_object(o.evaluated_get(dg));o.modifiers.clear();o.data=nm;bpy.data.objects.remove(co)
    nm.set_sharp_from_angle(angle=math.radians(30))
    if axis=='z':o.rotation_euler=(hash_(loc),-math.pi/2,0)
    o.location=loc;
    if axis=='z':
        o.matrix_world=Matrix.Translation(loc)@Matrix.Rotation(hash_(loc),4,'Z')@Matrix.Rotation(-math.pi/2,4,'Y')
    return o
def hash_(l):return (l[0]*12.9+l[1]*7.1)%3.1
AX=1.35;TEETH=20;SP=.2;X0=-1.9
G={n:empty(n,l) for n,l in dict(Box=(0,0,0),Bed=(0,0,0),Cylinder=(0,0,AX),CombBase=(0,0,0),Crank=(2.55,-1.342,AX)).items()}
# ---- cylinder
cy=ob('cyl',lathe([(-2.2,0),(-2.2,.30),(-2.16,.34),(-2.16,.84),(-2.2,.88),(-2.2,.97),(-2.17,1),(2.17,1),(2.2,.97),(2.2,.88),(2.16,.84),(2.16,.34),(2.2,.30),(2.2,0)],128),'brass',loc=(0,0,AX));par(cy,G['Cylinder'])
par(ob('shaft',lathe([(-3.0,0),(-3.0,.10),(-2.97,.13),(2.82,.13),(2.85,.10),(2.85,0)],32),'steel',loc=(0,0,AX)),G['Cylinder'])
for x in(-2.02,2.02):par(ob('ring',lathe([(x-.03,1.0),(x-.02,1.012),(x+.02,1.012),(x+.03,1.0)],128),'satin',loc=(0,0,AX)),G['Cylinder'])
w=ob('wheel',gear(72,1.15,.16,.3,6),'brass',loc=(2.55,0,AX),ang=25);par(w,G['Cylinder'])
par(screw('wcap',(0,0,0),.17,.1,axis='x'),G['Cylinder']);bpy.data.objects['wcap'].location=(2.84,0,0);bpy.data.objects['wcap'].matrix_parent_inverse.identity()
# ---- crank
CR=G['Crank'];cl=CR.location
p=ob('pinion',gear(12,1.15/6,.3,.1),'steel',loc=cl,ang=25);p.rotation_euler=(math.pi/12,0,0);par(p,CR)
par(ob('cshaft',lathe([(-.62,0),(-.62,.07),(-.6,.09),(1.75,.09),(1.77,.07),(1.77,0)],32),'steel',loc=cl),CR)
par(ob('collar',lathe([(1.22,0),(1.22,.2),(1.25,.23),(1.36,.23),(1.39,.2),(1.39,0)],48),'brass',loc=cl),CR)
# arm: S-curved flat bar in YZ at x=1.6
arm=[];K=24;LEN=1.25
def armc(t):return Vector((LEN*t,.16*math.sin(t*math.pi*2)))
L=[];R=[]
for i in range(K+1):
    t=i/K;c=armc(t);d=(armc(min(1,t+.01))-armc(max(0,t-.01))).normalized();nrm=Vector((-d.y,d.x));h=.15-.07*math.sin(math.pi*t)
    L.append(c+nrm*h);R.append(c-nrm*h)
def capar(c,a0,r,n=10):return [c+Vector((r*math.cos(a0+math.pi*i/n),r*math.sin(a0+math.pi*i/n))) for i in range(1,n)]
d1=math.atan2(*(armc(1)-armc(.99)).yx);d0=math.atan2(*(armc(.01)-armc(0)).yx)
poly=R+capar(armc(1),d1-math.pi/2,.15)+L[::-1]+capar(armc(0),d0+math.pi/2,.15)
par(ob('arm',prism([tuple(q) for q in poly],'x',1.5,1.64),'brass',.025,3,loc=cl),CR)
kx=ob('knob',lathe([(1.64,0),(1.64,.07),(1.72,.07),(1.72,.15),(1.76,.19),(1.95,.15),(2.2,.19),(2.42,.27),(2.6,.28),(2.72,.22),(2.78,.1),(2.79,0)],48),'ivory',loc=(cl[0],cl[1]+LEN,cl[2]));par(kx,CR)
s=screw('cscrew',(0,0,0),.12,.08,axis='x');s.parent=CR;s.location=(1.76,0,0)
# ---- bed
BZ=.30
par(ob('plate',prism(rrect(6.3,5.0,.35,10,0,-.35),'z',BZ-.16,BZ),'satin',.035,3),G['Bed'])
def bracket(x):
    P=[(-.75,BZ),(-.62,BZ+.12),(-.30,AX-.15)]+[(.32*math.cos(a),AX+.32*math.sin(a)) for a in [math.pi-math.pi*i/14 for i in range(15)]]+[(.30,AX-.15),(.62,BZ+.12),(.75,BZ)]
    par(ob('brk',prism(P,'x',x-.07,x+.07),'steel',.02,2),G['Bed'])
    foot=prism([(x-.07,-.75),(x+.07,-.75),(x+.07,.75),(x-.07,.75)],'z',BZ,BZ+.1);par(ob('foot',foot,'steel',.02),G['Bed'])
    s=1 if x<0 else -1
    par(ob('bush',lathe([(x-.1,0),(x-.1,.2),(x-.085,.22),(x+.085,.22),(x+.1,.2),(x+.1,0)],40),'brass',loc=(0,0,AX)),G['Bed'])
bracket(-2.36);bracket(2.36)
for x,y in((-2.85,1.85),(2.85,1.85),(-2.85,-2.55),(2.85,-2.55)):par(screw('bs',(x,y,BZ),.17,.09),G['Bed'])
# ---- comb
CB=G['CombBase'];TH=.085
def tl(i):return 1.34-.56*i/19
tipy=-1.045
edge=[(X0-.3,tipy-tl(-1.2)),(X0+19*SP+.3,tipy-tl(20.2))]
back=-2.66
base=[(X0-.3,back+.15),(X0-.15,back),(X0+19*SP+.15,back),(X0+19*SP+.3,back+.15),edge[1],edge[0]]
par(ob('cbase',prism(base,'z',AX-TH*1.9,AX+TH*.9),'steel',.02,2),CB)
rb=[(X0-.2,back+.08),(X0+19*SP+.2,back+.08),(X0+19*SP+.2,tipy-tl(20)-.22),(X0-.2,tipy-tl(-1)-.12)]
par(ob('riser',prism(rb,'z',BZ,AX-TH*1.9),'satin',.04,3),CB)
for x in(-1.15,.0,1.15):par(screw('cs',(x,back+.30+.12*(x+1.15)/2.3,AX+TH*.9),.19,.12),CB)
for i in range(TEETH):
    L_=tl(i);x=X0+i*SP;e=empty(f'T{i:02d}',(x,tipy-L_,AX));bm=bmesh.new()
    K=10;V=[]
    for q in range(K+1):
        t=q/K;hw=.082-.026*t;up=TH*.5*(1-.35*math.sin(math.pi*t*.8)) if t<1 else TH*.33;up=TH*.9-(TH*.55)*min(1,t*2.2);lo=-TH*.6+(TH*.35)*t
        V.append([bm.verts.new(c) for c in((-hw,t*L_,lo),(hw,t*L_,lo),(hw,t*L_,up),(-hw,t*L_,up))])
    for A,B in zip(V,V[1:]):
        for k in range(4):bm.faces.new((A[k],A[(k+1)%4],B[(k+1)%4],B[k]))
    bm.faces.new(V[0]);bm.faces.new(V[-1][::-1])
    o=ob(f'tm{i}',bm,'steel',.007,1);o.parent=e
    if i<8:
        wl=.4-.035*i;wb=prism([(-.06,L_-wl-.12),(.06,L_-wl-.12),(.05,L_-.12),(-.05,L_-.12)],'z',-.34+.025*i,-.03);o=ob(f'wt{i}',wb,'lead',.015,1);o.parent=e
# ---- etched text
def text(s,size,x,y,z,n,par_,m='etch',al='CENTER',sp=1):
    cu=bpy.data.curves.new(n,'FONT');cu.body=s;cu.font=bpy.data.fonts.load('//any.ttf') if False else bpy.data.fonts.load('/home/claude/ostinato/blender/any.ttf',check_existing=True);cu.size=size;cu.align_x=al;cu.space_character=sp;cu.resolution_u=4
    o=bpy.data.objects.new(n,cu);C.objects.link(o);bpy.context.view_layer.update();me=bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()));bpy.data.objects.remove(o)
    o=bpy.data.objects.new(n,me);C.objects.link(o);me.materials.clear();me.materials.append(M[m]);o.location=(x,y,z);par(o,par_);return o
text('OSTINATO',.27,0,1.75,BZ+.003,'etch1',G['Bed'],sp=1.15)
# ---- box
BX=G['Box'];W,D,H=7.5,6.3,1.85
def shell(w,d,h0,h1,t,r,fl,flip=False):
    bm=bmesh.new();o=rrect(w,d,r,10);i=rrect(w-2*t,d-2*t,max(.05,r-t),10);n=len(o)
    z0,z1,zf=h0,h1,fl
    A=[bm.verts.new((*p,z0)) for p in o];B=[bm.verts.new((*p,z1)) for p in o];c=[bm.verts.new((*p,z1)) for p in i];d_=[bm.verts.new((*p,zf)) for p in i]
    bm.faces.new(A[::-1]);bm.faces.new(d_)
    for X,Y in((A,B),(B,c),(c,d_)):
        for k in range(n):bm.faces.new((X[k],X[(k+1)%n],Y[(k+1)%n],Y[k]))
    return bm
par(ob('boxo',shell(W,D,-.12,H,.26,.55,.12),'lacquer',.05,4,ang=40),BX)
# felt lining
par(ob('liner',shell(W-.53,D-.53,.121,H-.42,.05,.28,.139),'felt',.02,2,ang=40),BX)
# crank escutcheon
par(ob('esc',lathe([(0,0),(0,.36),(.03,.38),(.07,.34),(.07,.14),(.07,0)],48),'brass',loc=(W/2,cl[1],AX)),BX)
for sx in(-1,1):
    for sy in(-1,1):par(ob('ft',lathe([(0,0),(0,.3),(.1,.36),(.2,.33),(.24,.2),(.24,0)],40),'brass'),BX);o=bpy.context.scene.objects[-1]
for o in [o for o in C.objects if o.name.startswith('ft')]:pass
fts=[o for o in C.objects if o.name.startswith('ft')]
for o,(sx,sy) in zip(fts,((1,1),(1,-1),(-1,1),(-1,-1))):
    o.matrix_world=Matrix.Translation((sx*3.1,sy*2.5,-.34))@Matrix.Rotation(-math.pi/2,4,'Y')
# lid, pivot at back hinge
LID=empty('Lid',(0,D/2,H+.02),None);LID.parent=BX
bm=shell(W,D,0,.95,.26,.55,.2);
for v in bm.verts:v.co=Vector((v.co.x,v.co.y-D/2,.95-v.co.z))  # open side down
lo=ob('lido',bm,'lacquer',.05,4,ang=40);lo.parent=LID
bm=bmesh.new();vs=[bm.verts.new((p[0],p[1]-D/2,.735)) for p in rrect(W-.54,D-.54,.27,10)];bm.faces.new(vs[::-1]);o=ob('lidin',bm,'felt');o.parent=LID
# radial score inlaid in the lid lining
tune=json.load(open('/home/claude/ostinato/site/tune.json'));bm=bmesh.new()
def disc(cx,cy,r,z,n=20):bm.faces.new([bm.verts.new((cx+r*math.cos(-2*math.pi*k/n),cy+r*math.sin(-2*math.pi*k/n),z)) for k in range(n)])
def annulus(r0,r1,z,n=120):
    a=[bm.verts.new((r0*math.cos(2*math.pi*k/n),-D/2+r0*math.sin(2*math.pi*k/n),z)) for k in range(n)];b=[bm.verts.new((r1*math.cos(2*math.pi*k/n),-D/2+r1*math.sin(2*math.pi*k/n),z)) for k in range(n)]
    for k in range(n):j=(k+1)%n;bm.faces.new((a[k],a[j],b[j],b[k]))
z=.722
for st,t in tune['pins']:
    a=math.pi/2-2*math.pi*st/48;r=.75+1.65*t/19;disc(r*math.cos(a),-D/2+r*math.sin(a),.052+.012*(t/19),z)
annulus(2.56,2.585,z);annulus(.5,.525,z);disc(0,-D/2,.12,z,40)
for k in range(48):
    a=2*math.pi*k/48;r=2.68;disc(r*math.cos(a),-D/2+r*math.sin(a),.03 if k%3 else .06,z,12)
for f in bm.faces:f.normal_update()
o=ob('score',bm,'brass');o.parent=LID
me=o.data
# ensure faces look down (-z)
import itertools
bm=bmesh.new();bm.from_mesh(me)
for f in bm.faces:
    f.normal_update()
    if f.normal.z>0:f.normal_flip()
bm.to_mesh(me);bm.free()
bm=bmesh.new();bm.from_mesh(bpy.data.objects['lidin'].data)
for f in bm.faces:
    f.normal_update()
    if f.normal.z>0:f.normal_flip()
bm.to_mesh(bpy.data.objects['lidin'].data);bm.free()
# hinges
for x in(-2.3,2.3):
    par(ob('hinge',lathe([(x-.4,0),(x-.4,.06),(x-.38,.08),(x+.38,.08),(x+.4,.06),(x+.4,0)],24),'brass',loc=(0,D/2+.02,H+.02)),BX)
bpy.context.view_layer.update()
bpy.ops.wm.save_as_mainfile(filepath='/home/claude/ostinato/blender/ostinato.blend')
dg=bpy.context.evaluated_depsgraph_get();n=0
for o in C.objects:
    if o.type=='MESH':
        m=o.evaluated_get(dg).to_mesh();m.calc_loop_triangles();n+=len(m.loop_triangles)
print('TRIS',n,'OBJ',len(C.objects))
