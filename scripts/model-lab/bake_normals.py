"""Blender 4.5+ offline selected-to-active normal bake; all inputs remain unchanged.
blender -b -t 4 --python bake_normals.py -- <master.glb> <variant.glb> <size> <output-prefix>
"""
import bpy,sys,os,time,json
args=sys.argv[sys.argv.index('--')+1:];master,variant,size,prefix=args;size=int(size)
if os.path.exists(prefix+'.glb') or os.path.exists(prefix+'-normal.png'): raise RuntimeError('Output exists: choose a new version name')
started=time.time();bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.scene.render.engine='CYCLES';bpy.context.scene.cycles.device='CPU';bpy.context.scene.cycles.samples=1
bpy.context.scene.render.threads_mode='FIXED';bpy.context.scene.render.threads=4
bpy.ops.import_scene.gltf(filepath=os.path.abspath(master));high=[o for o in bpy.context.scene.objects if o.type=='MESH'];print('HIGH_IMPORTED',flush=True)
for o in high:o.name='HIGH_SOURCE_'+o.name
before=set(bpy.context.scene.objects);bpy.ops.import_scene.gltf(filepath=os.path.abspath(variant));low=[o for o in bpy.context.scene.objects if o not in before and o.type=='MESH'];assert len(low)==1
obj=low[0];material=obj.data.materials[0];material=material.copy();obj.data.materials[0]=material
image=bpy.data.images.new('KAMPUS_baked_surface_normals',width=size,height=size,alpha=False);image.colorspace_settings.name='Non-Color';image.generated_color=(.5,.5,1,1)
node=material.node_tree.nodes.new('ShaderNodeTexImage');node.image=image;node.label='Selected-to-active source geometry + source normal map'
for n in material.node_tree.nodes:n.select=False
node.select=True;material.node_tree.nodes.active=node
bpy.ops.object.select_all(action='DESELECT')
for o in high:o.select_set(True)
obj.select_set(True);bpy.context.view_layer.objects.active=obj
bake=bpy.context.scene.render.bake;bake.use_selected_to_active=True;bake.use_clear=True;bake.margin=12;bake.cage_extrusion=.006;bake.max_ray_distance=.02;bake.normal_space='TANGENT'
print('BAKE_START',size,flush=True);bpy.ops.object.bake(type='NORMAL');print('BAKE_DONE',flush=True)
image.filepath_raw=os.path.abspath(prefix+'-normal.png');image.file_format='PNG';image.save()
# Preserve color, roughness, metallicity and all other PBR settings; replace only normal input.
principled=next(n for n in material.node_tree.nodes if n.type=='BSDF_PRINCIPLED');normal=material.node_tree.nodes.new('ShaderNodeNormalMap');normal.space='TANGENT';material.node_tree.links.new(node.outputs['Color'],normal.inputs['Color']);material.node_tree.links.new(normal.outputs['Normal'],principled.inputs['Normal'])
bpy.ops.object.select_all(action='DESELECT');obj.select_set(True)
bpy.ops.export_scene.gltf(filepath=os.path.abspath(prefix+'.glb'),export_format='GLB',use_selection=True,export_normals=True,export_tangents=True,export_materials='EXPORT',export_image_format='AUTO',export_yup=True)
with open(prefix+'-bake.json','w')as f:json.dump({'resolution':size,'seconds':time.time()-started,'cageExtrusion':.006,'maxRayDistance':.02,'source':master,'low':variant,'note':'New surface normal bake; existing high-poly normal shader input included by Cycles. Original color and metallic/roughness retained.'},f,indent=2)
print('FINISHED',time.time()-started,flush=True)
