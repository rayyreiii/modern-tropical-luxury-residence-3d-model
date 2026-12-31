"""Bakes day and night irradiance: one lightmap atlas for flat faces, one value per corner for everything else.
Usage: bake.py <export dir> <out dir> <day|night> <lm|vert> [samples]"""
import bpy, sys, os, numpy as np, time
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from render import load, lights, world, ground
src,out,mode,what=sys.argv[1:5]; spp=int(sys.argv[5]) if len(sys.argv)>5 else 64
S,objs,mats=load(src); C=lights(S); ground(mats); world(mode); sc=bpy.context.scene; sc.render.engine='CYCLES'; cy=sc.cycles; cy.samples=spp; cy.use_adaptive_sampling=False; cy.max_bounces=7; cy.diffuse_bounces=5; cy.transparent_max_bounces=16; cy.caustics_reflective=False; cy.caustics_refractive=False; cy.sample_clamp_indirect=4
N=4096; parts={p['name']:p for p in S['parts']}
for n,o in objs.items(): o.hide_render=o['layer'] in('ctx-houses','ctx-rear')
for l in C: k=1 if mode=='night' else (.4 if l['tag']=='in' else 0); l.data.energy=l['w']*k; l.hide_render=k==0
for n,m in mats.items():
    if 'glow' in m.node_tree.nodes: m.node_tree.nodes['glow'].inputs[1].default_value=S['mats'][n]['e']*.5
sel=[objs[p['name']] for p in S['parts'] if (p['uv1'] if what=='lm' else p['vlit'])]
b=sc.render.bake; b.use_pass_direct=True; b.use_pass_indirect=True; b.use_pass_color=False; b.margin=2; b.use_clear=True; t=time.time()
for o in sel: o.select_set(True)
bpy.context.view_layer.objects.active=sel[0]
if what=='lm':
    for o in sel: o.data.uv_layers.active=o.data.uv_layers['LM']
    # one joined mesh, so the margin pass over the atlas runs once
    for o in sel: o.data.materials[0].cycles.emission_sampling='NONE'
    names=[o.data.materials[0] for o in sel]; bpy.ops.object.join(); J=bpy.context.view_layer.objects.active; J.data.uv_layers.active=J.data.uv_layers['LM']; J.data.uv_layers['UVMap'].active_render=True
    img=bpy.data.images.new('lm',N,N,float_buffer=True,alpha=False); img.colorspace_settings.name='Non-Color'
    for m in set(names): i=m.node_tree.nodes.new('ShaderNodeTexImage'); i.image=img; m.node_tree.nodes.active=i; i.select=True
    bpy.ops.object.bake(type='DIFFUSE',margin=2); a=np.empty(N*N*4,dtype=np.float32); img.pixels.foreach_get(a); np.save(f'{out}/lm-{mode}.npy',a.reshape(N,N,4)[...,:3].astype(np.float16))
else:
    b.target='VERTEX_COLORS'
    for o in sel: c=o.data.color_attributes.new('irr','FLOAT_COLOR','CORNER'); o.data.color_attributes.active_color=c
    bpy.ops.object.bake(type='DIFFUSE',target='VERTEX_COLORS'); r=[]
    for o in sel: a=np.empty(len(o.data.loops)*4,dtype=np.float32); o.data.color_attributes['irr'].data.foreach_get('color',a); r.append(a.reshape(-1,4)[:,:3])
    np.save(f'{out}/v-{mode}.npy',np.concatenate(r).astype(np.float16))
print('BAKED',mode,what,round(time.time()-t),flush=True)
