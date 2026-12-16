import bpy,math,sys,json
from mathutils import Vector
bpy.ops.wm.open_mainfile(filepath='/home/claude/ostinato/blender/ostinato.blend')
S=bpy.context.scene;C=S.collection
def setup(bg=(.78,.045,.015),res=(960,600),spp=40):
    S.render.engine='CYCLES';S.cycles.samples=spp;S.cycles.use_denoising=True;S.cycles.max_bounces=5
    S.render.resolution_x,S.render.resolution_y=res;S.view_settings.view_transform='AgX';S.view_settings.look='AgX - Medium High Contrast'
    w=bpy.data.worlds.new('w');S.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(*bg,1);w.node_tree.nodes['Background'].inputs[1].default_value=.7
    for loc,size,e,col in(((-6,-5,9),5,900,(1,.96,.9)),((8,-3,6),3,500,(1,.9,.8)),((0,7,9),6,600,(1,1,1)),((0,-11,3),6,220,(1,.95,.9))):
        l=bpy.data.lights.new('a','AREA');l.size=size;l.energy=e;l.color=col;o=bpy.data.objects.new('a',l);C.objects.link(o);o.location=loc;o.rotation_euler=(Vector((0,0,1))-Vector(loc)).to_track_quat('-Z','Y').to_euler()
    import bmesh;bm=bmesh.new();bmesh.ops.create_grid(bm,size=60);me=bpy.data.meshes.new('f');bm.to_mesh(me);f=bpy.data.objects.new('f',me);C.objects.link(f);f.location.z=-.35
    m=bpy.data.materials.new('f');m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(*bg,1);b.inputs['Roughness'].default_value=.8;me.materials.append(m)
def pins():
    import bmesh
    t=json.load(open('/home/claude/ostinato/site/tune.json'));cy=bpy.data.objects['Cylinder']
    for st,k in t['pins']:
        a=2*math.pi*st/48
        bpy.ops.mesh.primitive_cylinder_add(radius=.024,depth=.16,vertices=10);o=bpy.context.object;o.data.materials.append(bpy.data.materials['steel']);o.parent=cy
        o.rotation_euler=(a,0,0);o.location=(-1.9+.2*k,-math.sin(a)*1.02,math.cos(a)*1.02)
def cam(p,t,lens,f=None,name='c'):
    c=bpy.data.cameras.new(name);c.lens=lens;o=bpy.data.objects.new(name,c);C.objects.link(o);o.location=p;o.rotation_euler=(Vector(t)-Vector(p)).to_track_quat('-Z','Y').to_euler();S.camera=o
    if f:c.dof.use_dof=True;c.dof.focus_distance=f[0];c.dof.aperture_fstop=f[1]
    return o
def shot(n):S.render.filepath=f'/home/claude/ostinato/refs/{n}.png';bpy.ops.render.render(write_still=True)
if __name__=='__main__':
    setup();pins();bpy.data.objects['Lid'].rotation_euler.x=-math.radians(104)
    cam((-5.5,-16,9.5),(0.2,0.6,1.9),46);shot('p1')
    cam((-3.4,-5.2,4.6),(0.0,-.9,1.2),42);shot('p2')
