import sys;sys.path.insert(0,'.')
from prev import *
S=bpy.context.scene;C=S.collection
def lights():
    S.render.engine='CYCLES';S.cycles.samples=70;S.cycles.use_denoising=True;S.cycles.max_bounces=5;S.render.resolution_x,S.render.resolution_y=1280,720;S.view_settings.view_transform='AgX';S.view_settings.look='AgX - High Contrast'
    w=bpy.data.worlds.new('w');S.world=w;w.use_nodes=True;n=w.node_tree.nodes['Background'];n.inputs[0].default_value=(.012,.022,.11,1);n.inputs[1].default_value=1
    for loc,size,e,col,t in(((-5,-3,6),2.5,420,(1,.74,.42),(0,0,1.5)),((5,3,5),3,260,(.35,.5,1),(0,0,1.5)),((0,-6,1.9),4,30,(.5,.65,1),(0,0,1.4)),((0,2.5,5),3,160,(1,.8,.5),(0,0,1.5))):
        l=bpy.data.lights.new('a','AREA');l.size=size;l.energy=e;l.color=col;o=bpy.data.objects.new('a',l);C.objects.link(o);o.location=loc;o.rotation_euler=(Vector(t)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
lights();pins()
for o in list(bpy.data.objects):
    r=o
    while r.parent:r=r.parent
    if r.name=='Box' or o.name.startswith(('brk','foot','cs.','cs')) and r.name!='Crank':o.hide_render=True
bpy.data.objects['Cylinder'].rotation_euler.x=.35
cam((-.28,-2.75,1.83),(.12,0,1.72),17,(1.5,2.2));shot('key')
