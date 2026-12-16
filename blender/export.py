import bpy,math,bmesh,numpy as np
bpy.ops.wm.open_mainfile(filepath='/home/claude/ostinato/blender/ostinato.blend')
S=bpy.context.scene;C=S.collection
# apply modifiers
bpy.context.view_layer.update();dg=bpy.context.evaluated_depsgraph_get()
ms=[o for o in C.objects if o.type=='MESH'];new={}
for o in ms:
    if o.modifiers:new[o.name]=bpy.data.meshes.new_from_object(o.evaluated_get(dg),preserve_all_data_layers=True,depsgraph=dg)
for o in ms:
    if o.name in new:
        o.modifiers.clear();o.data=new[o.name]
# join per (parent, material)
grp={}
for o in ms:
    grp.setdefault((o.parent.name if o.parent else '', o.data.materials[0].name),[]).append(o)
out=[]
for (p,m),os_ in grp.items():
    bpy.ops.object.select_all(action='DESELECT')
    for o in os_:
        if o.data.users>1:o.data=o.data.copy()
        o.select_set(True)
    bpy.context.view_layer.objects.active=os_[0]
    if len(os_)>1:bpy.ops.object.join()
    o=bpy.context.view_layer.objects.active;o.name=f'{p}_{m}';o.data.name=o.name
    out.append(o)
# AO: statics in Box / Bed / CombBase
st=[o for o in out if o.parent and o.parent.name in('Box','Bed','CombBase')]
bpy.ops.object.select_all(action='DESELECT')
for o in st:
    while o.data.uv_layers:o.data.uv_layers.remove(o.data.uv_layers[0])
    o.data.uv_layers.new(name='AO');o.select_set(True)
bpy.context.view_layer.objects.active=st[0]
bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.smart_project(angle_limit=math.radians(60),island_margin=.004);bpy.ops.uv.select_all(action='SELECT')
bpy.ops.uv.average_islands_scale();bpy.ops.uv.pack_islands(margin=.004,rotate=True)
bpy.ops.object.mode_set(mode='OBJECT')
img=bpy.data.images.new('ao',1024,1024,float_buffer=False);img.colorspace_settings.name='Non-Color'
for m in {o.data.materials[0] for o in st}:
    n=m.node_tree.nodes.new('ShaderNodeTexImage');n.image=img;m.node_tree.nodes.active=n;n.select=True
S.render.engine='CYCLES';S.cycles.samples=220;S.render.bake.margin=6
w=bpy.data.worlds.new('w');S.world=w;w.light_settings.distance=4
L=bpy.data.objects['Lid'];L.rotation_euler.x=-math.radians(104)
# teeth weights cast too much; keep. bake each in turn
for i,o in enumerate(st):
    bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o
    bpy.ops.object.bake(type='AO',use_clear=(i==0))
img.filepath_raw='/home/claude/ostinato/refs/ao.png';img.file_format='PNG';img.save()
for m in bpy.data.materials:
    for n in [n for n in m.node_tree.nodes if n.type=='TEX_IMAGE']:m.node_tree.nodes.remove(n)
L.rotation_euler.x=0
bpy.ops.export_scene.gltf(filepath='/home/claude/ostinato/refs/box.glb',export_format='GLB',export_apply=False,export_yup=True,export_cameras=False,export_lights=False,export_tangents=False)
print('MESHES',len(out),[o.name for o in out if not o.name.startswith('T')])
