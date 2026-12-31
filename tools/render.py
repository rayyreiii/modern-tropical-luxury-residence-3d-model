"""Path-traced stills of the house with Blender Cycles (bpy). Usage: render.py <export dir> <out dir> [--views a,b] [--scale 1] [--samples 128]"""
import bpy, json, sys, os, math, time, argparse, numpy as np
from mathutils import Vector
ap=argparse.ArgumentParser(); ap.add_argument('src'); ap.add_argument('out'); ap.add_argument('--views',default=''); ap.add_argument('--scale',type=float,default=1); ap.add_argument('--samples',type=int,default=128)
TEX=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../public/textures/')
def lin(h): return tuple(((c/12.92) if c<=.04045 else ((c+.055)/1.055)**2.4) for c in (int(h[i:i+2],16)/255 for i in (1,3,5)))+(1,)
def load(src):
    bpy.ops.wm.read_factory_settings(use_empty=True); S=json.load(open(src+'/scene.json')); raw=np.fromfile(src+'/geo.bin',dtype=np.float32); objs={}; mats={}
    for n,m in S['mats'].items(): mats[n]=material(n,m,S['normals'].get(n))
    for p in S['parts']:
        n=p['n']; o=p['off']//4; P=raw[o:o+3*n]; N=raw[o+3*n:o+6*n].reshape(-1,3); U=raw[o+6*n:o+8*n]; me=bpy.data.meshes.new(p['name']); me.vertices.add(n); me.vertices.foreach_set('co',P); me.loops.add(n); me.loops.foreach_set('vertex_index',np.arange(n,dtype=np.int32)); me.polygons.add(n//3); me.polygons.foreach_set('loop_start',np.arange(0,n,3,dtype=np.int32))
        me.uv_layers.new(name='UVMap').data.foreach_set('uv',U)
        if p.get('uv1'): me.uv_layers.new(name='LM').data.foreach_set('uv',raw[o+8*n:o+10*n])
        me.uv_layers['UVMap'].active_render=True; me.update(); me.validate()
        if p['kind']=='v': me.polygons.foreach_set('use_smooth',np.ones(n//3,dtype=bool)); me.normals_split_custom_set([tuple(v) for v in N.tolist()])
        me.materials.append(mats[p['mat']]); ob=bpy.data.objects.new(p['name'],me); ob['layer']=p['layer']; bpy.context.scene.collection.objects.link(ob); objs[p['name']]=ob
    return S,objs,mats
def material(name,m,nm):
    M=bpy.data.materials.new(name); M.use_nodes=True; t=M.node_tree; N=t.nodes; L=t.links; N.clear(); out=N.new('ShaderNodeOutputMaterial'); kind=m.get('kind'); c=lin(m.get('c','#ffffff'))
    def normal(strength):
        i=N.new('ShaderNodeTexImage'); i.image=bpy.data.images.load(TEX+nm+'.jpg',check_existing=True); i.image.colorspace_settings.name='Non-Color'; k=N.new('ShaderNodeNormalMap'); k.inputs['Strength'].default_value=strength; L.new(i.outputs[0],k.inputs['Color']); return k.outputs[0]
    if kind=='glass':
        mix=N.new('ShaderNodeMixShader'); f=N.new('ShaderNodeFresnel'); f.inputs[0].default_value=1.45; tr=N.new('ShaderNodeBsdfTransparent'); tr.inputs[0].default_value=(.94,.97,.955,1) if name=='glass' else (.8,.84,.83,1); g=N.new('ShaderNodeBsdfGlossy'); g.inputs['Roughness'].default_value=m['r'] if name!='glass' else 0
        ge=N.new('ShaderNodeNewGeometry'); mu=N.new('ShaderNodeMath'); mu.operation='MULTIPLY'; sb=N.new('ShaderNodeMath'); sb.operation='SUBTRACT'; sb.inputs[0].default_value=1; L.new(ge.outputs['Backfacing'],sb.inputs[1]); L.new(f.outputs[0],mu.inputs[0]); L.new(sb.outputs[0],mu.inputs[1]); L.new(mu.outputs[0],mix.inputs[0]); L.new(tr.outputs[0],mix.inputs[1]); L.new(g.outputs[0],mix.inputs[2]); L.new(mix.outputs[0],out.inputs[0]); return M
    if kind=='sheer':
        mix=N.new('ShaderNodeMixShader'); mix.inputs[0].default_value=.62; tr=N.new('ShaderNodeBsdfTransparent'); d=N.new('ShaderNodeBsdfTranslucent'); d.inputs[0].default_value=(.9,.87,.8,1); L.new(tr.outputs[0],mix.inputs[1]); L.new(d.outputs[0],mix.inputs[2]); L.new(mix.outputs[0],out.inputs[0]); return M
    if kind=='glow':
        e=N.new('ShaderNodeEmission'); e.inputs[0].default_value=c; e.inputs[1].default_value=m['e']; e.name='glow'; L.new(e.outputs[0],out.inputs[0]); M.cycles.emission_sampling='NONE'; return M
    b=N.new('ShaderNodeBsdfPrincipled'); b.inputs['Base Color'].default_value=c; b.inputs['Roughness'].default_value=m['r']; b.inputs['Metallic'].default_value=m.get('m',0)
    if m.get('tex'):
        i=N.new('ShaderNodeTexImage'); i.image=bpy.data.images.load(TEX+m['tex']+'.jpg',check_existing=True)
        if 'c' in m: x=N.new('ShaderNodeMix'); x.data_type='RGBA'; x.blend_type='MULTIPLY'; x.inputs[0].default_value=1; L.new(i.outputs[0],x.inputs[6]); x.inputs[7].default_value=c; L.new(x.outputs[2],b.inputs['Base Color'])
        else: L.new(i.outputs[0],b.inputs['Base Color'])
    if nm: L.new(normal(m.get('n',.5)),b.inputs['Normal'])
    if kind=='water': b.inputs['Roughness'].default_value=.02; b.inputs['Base Color'].default_value=(.01,.03,.03,1); b.inputs['Specular IOR Level'].default_value=.8
    if kind=='leaf':
        mix=N.new('ShaderNodeMixShader'); mix.inputs[0].default_value=.35; tl=N.new('ShaderNodeBsdfTranslucent'); tl.inputs[0].default_value=tuple(min(1,v*2.2) for v in c[:3])+(1,); L.new(b.outputs[0],mix.inputs[1]); L.new(tl.outputs[0],mix.inputs[2]); L.new(mix.outputs[0],out.inputs[0]); return M
    L.new(b.outputs[0],out.inputs[0]); return M

WARM=(1,.76,.52); 
def lights(S):
    """Artificial lighting in watts, matching the fittings in the model."""
    C=[]
    def add(kind,name,loc,w,rot=(0,0,0),size=(.1,.1),col=WARM,**k):
        d=bpy.data.lights.new(name,kind); d.energy=w; d.color=col
        if kind=='AREA': d.shape='RECTANGLE'; d.size,d.size_y=size
        if kind=='SPOT': d.spot_size=math.radians(k.get('a',95)); d.spot_blend=.7; d.shadow_soft_size=.04
        if kind=='POINT': d.shadow_soft_size=k.get('r',.06)
        o=bpy.data.objects.new(name,d); o.location=loc; o.rotation_euler=rot; o.visible_camera=False; o['w']=w; o['tag']=k.get('tag','in'); bpy.context.scene.collection.objects.link(o); C.append(o)
    LV=S['LV']; up=math.pi
    for x,y in S['downG']: add('SPOT','dg',(x,y,LV['ceilG']-.01),26)
    for x,y in S['downU']: add('SPOT','du',(x,y,LV['ceilU']-.01),26)
    add('AREA','cove-void',(7.72,5,5.9),55,(0,math.radians(-15),0),(.1,5)); add('POINT','chandelier',(5.45,4.55,4.75),75,r=.25)
    add('AREA','island',(5.7,10.3,1.7),14,(0,0,0),(.2,1)); add('AREA','dining',(5.7,11.85,1.8),16,(0,0,0),(.06,1.1)); add('AREA','counter',(7.55,11.5,1.47),12,(0,0,0),(.05,2.3)); add('AREA','media',(7.55,4.75,.14),5,(0,math.radians(25),0),(.05,2.4)); add('AREA','tv',(7.8,4.75,1.3),0.01,(0,math.radians(90),0),(.8,1.6))
    for x,y,z in [(.38,3.05,.72),(.38,5.52,.72)]: add('POINT','bed',(x,y,LV['U']+z),7,r=.08)
    add('AREA','headboard',(.2,4.32,LV['U']+1.44),9,(math.pi,0,0),(.04,3)); 
    for x,y,z in [(1.8,10.75,LV['U']+.72),(6.2,10.75,LV['U']+.72),(.35,12.6,.72)]: add('POINT','night',(x,y,z),5,r=.08)
    for x,y,z,sx,sy in [(1.95,8.2,LV['U']+1.5,1.3,.02),(4.55,11.78,LV['U']+1.5,.02,.8),(2.37,9.2,1.5,1,.02)]: add('AREA','mirror',(x,y,z),10,(math.pi/2 if sx>.1 else 0,0 if sx>.1 else math.pi/2,0) if sx<.1 else (-math.pi/2,0,0),(max(sx,sy),.9))
    add('AREA','stair',(6.2,6.7,.9),6,(0,0,0),(1.6,.5)); add('AREA','stair2',(5.1,7.6,.35),4,(0,0,0),(.6,1.2)); add('AREA','lift',(6.25,7.86,2.08),12,(0,0,0),(.7,.7)); add('AREA','foyer-ring',(.2,5.15,1.55),9,(0,math.radians(-90),0),(.9,.9))
    add('AREA','lounge',(1.5,8.6,LV['U']+2.6),16,(0,0,0),(2.4,.1))
    # outside
    X=dict(tag='out')
    for x in (.6,1.35,2.6,3.6): add('SPOT','porch',(x,2.0,2.82),30,a=100,**X)
    for x in (.9,2.0,3.2): add('SPOT','balc',(x,1.9,5.9),24,a=100,**X)
    add('AREA','pylon',(7.7,2.7,5.95),30,(math.radians(-8),0,0),(.5,.05),**X); add('AREA','pylon-up',(7.7,2.65,0),28,(math.radians(188),0,0),(.5,.05),**X)
    add('AREA','stonewash',(.55,2.75,2.7),10,(math.radians(-10),0,0),(.6,.05),**X); add('AREA','fence',(5.2,-.06,.37),10,(math.radians(-20),0,0),(5.2,.03),**X)
    for x,y,w in [(3.3,.75,40),(7.45,.6,60),(7.62,14.4,40),(.6,14.4,40)]: add('SPOT','up',(x,y,-.08),w,(math.pi,0,0),a=80,**X)
    for x,y in [(.5,.35),(.5,1.2),(2.3,.65)]: add('POINT','boll',(x,y,.26),4,r=.04,**X)
    add('AREA','pool',(5.95,2.7,-.2),6,(math.radians(60),0,0),(2.6,.05),col=(1,.85,.65),**X)
    add('AREA','rearwall',(4,14.75,2.36),40,(math.radians(8),0,0),(7,.05),**X); 
    for x in (1,3.2,5.4,7): add('SPOT','deck',(x,13.4,2.72),24,a=100,**X)
    return C
def world(mode,sun=212):
    w=bpy.data.worlds.new('w'); bpy.context.scene.world=w; w.use_nodes=True; t=w.node_tree; bg=t.nodes['Background']; 
    if mode=='night':
        tc=t.nodes.new('ShaderNodeTexCoord'); sx=t.nodes.new('ShaderNodeSeparateXYZ'); r=t.nodes.new('ShaderNodeValToRGB'); t.links.new(tc.outputs['Generated'],sx.inputs[0]); t.links.new(sx.outputs[2],r.inputs[0]); e=r.color_ramp.elements; e[0].position=0; e[0].color=(.32,.2,.17,1); e[1].position=.7; e[1].color=(.018,.04,.11,1); q=e.new(.16); q.color=(.13,.14,.24,1); t.links.new(r.outputs[0],bg.inputs[0]); bg.inputs[1].default_value=.55; return
    s=t.nodes.new('ShaderNodeTexSky'); s.sun_elevation=math.radians(41); s.sun_rotation=math.radians(sun); s.sun_disc=True; s.sun_size=math.radians(1.2); s.sun_intensity=.55
    t.links.new(s.outputs[0],bg.inputs[0]); bg.inputs[1].default_value=.16
UPPER=('u-','roof','lift-door-u','core-guard')
ALLIN=[]
# name: (mode, position, target, lens mm, (w,h), exposure, options)
V={
 'facade-day':('day',(0.6,-8.7,1.6),(3.7,3,1.6),28,(1600,1000),.15,{'sy':.14}),
 'facade-night':('night',(6.7,-8.6,1.5),(4.3,3,1.5),28,(1600,1000),1.2,{'sy':.14}),
 'rear':('day',(4.0,22.6,3.1),(4.0,13,3.1),29,(1600,1000),.15,{'hide':('ctx-rear',),'clip':7.86,'sun':35}),
 'rear-garden':('night',(6.7,14.05,1.45),(2.2,13.35,1.45),14,(1600,1000),1.3,{'sy':.03}),
 'front-garden':('day',(8.7,-1.5,1.5),(3.2,3.0,1.5),21,(1600,1000),.5,{}),
 'balcony':('night',(6.6,-3.2,4.5),(2.2,2.4,4.5),30,(1600,1000),1.2,{}),
 'living':('day',(2.35,6.2,1.4),(6.9,3.9,1.4),16,(1600,1000),1.9,{'sy':.1}),
 'double-height':('day',(4.4,3.3,1.35),(6.5,7.4,1.35),13,(1100,1400),1.8,{'sy':.3}),
 'stair':('night',(5.0,3.35,1.5),(6.1,7.4,1.5),17,(1100,1400),1.1,{'sy':.2}),
 'lift':('night',(4.0,11.0,1.5),(5.9,8.5,1.5),22,(1100,1400),1.1,{'sy':.02}),
 'kitchen':('day',(3.3,8.9,1.45),(6.6,12.0,1.45),16,(1600,1000),2.4,{'sy':-.05,'lamps':.45}),
 'master':('day',(3.8,6.1,4.55),(1.1,3.5,4.55),16,(1600,1000),1.5,{'sy':-.05}),
 'master-bath':('night',(2.55,6.5,4.65),(0.9,8.2,4.65),14,(1600,1000),1.1,{'sy':-.08}),
 'bedroom-2':('day',(2.25,13.5,4.55),(1.1,10.9,4.55),15,(1600,1000),2.4,{'sy':-.05,'lamps':.5}),
 'bedroom-3':('day',(5.62,10.75,4.55),(7.0,13.6,4.55),14,(1600,1000),2.4,{'sy':-.06,'lamps':.5}),
 'guest':('day',(2.82,10.2,1.45),(0.9,12.4,1.45),14,(1600,1000),2.7,{'sy':-.05,'lamps':.5}),
 'lounge':('night',(4.1,10.2,4.65),(1.2,9.3,4.65),17,(1600,1000),1.5,{'sy':-.05}),
 'plan-ground':('day',(4,7.5,40),None,0,(1000,1800),.6,{'ortho':16.4,'hide':UPPER+('ctx-houses','ctx-rear')}),
 'plan-upper':('day',(4,7.5,40),None,0,(1000,1800),.6,{'ortho':16.4,'hide':('roof','ctx-houses','ctx-rear')}),
 'section':('day',(-20,7.5,3.1),'x+',0,(1800,900),1.6,{'ortho':17,'cut':5.5,'hide':('ctx-houses','ctx-rear'),'poche':1,'lamps':.5}),
}
def main():
    a=ap.parse_args(sys.argv[1:]); S,objs,mats=load(a.src); C=lights(S); sc=bpy.context.scene; sc.render.engine='CYCLES'; cy=sc.cycles; cy.samples=a.samples; cy.use_adaptive_sampling=True; cy.adaptive_threshold=.02; cy.use_denoising=True; cy.max_bounces=9; cy.diffuse_bounces=5; cy.transparent_max_bounces=24; cy.glossy_bounces=4; cy.sample_clamp_indirect=6; cy.caustics_reflective=False; cy.caustics_refractive=False; cy.blur_glossy=1
    sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Medium High Contrast'; sc.render.image_settings.file_format='JPEG'; sc.render.image_settings.quality=92
    ground(mats); cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); sc.collection.objects.link(co); sc.camera=co; cam.sensor_width=36
    for v in (a.views.split(',') if a.views else V):
        mode,pos,tgt,lens,(w,h),ex,o=V[v]; t0=time.time(); world(mode,o.get('sun',212)); co.location=pos; cam.clip_start=o.get('clip',.02); cam.clip_end=200; cam.shift_x=0; cam.shift_y=o.get('sy',0); cam.sensor_fit='AUTO' 
        for n,ob in objs.items(): ob.hide_render=any(ob['layer'].startswith(q) for q in o.get('hide',()))
        for l in C: k=1 if mode=='night' else (o.get('lamps',.16) if l['tag']=='in' else 0); l.data.energy=l['w']*k; l.hide_render=k==0 or (v.startswith('plan-ground') and l.location.z>3)
        for n,m in mats.items():
            if 'glow' in m.node_tree.nodes: m.node_tree.nodes['glow'].inputs[1].default_value=S['mats'][n]['e']*(.55 if mode=='night' else .5)
        if 'ortho' in o:
            cam.type='ORTHO'; cam.ortho_scale=o['ortho']; co.rotation_euler=(0,0,0) if tgt is None else (math.pi/2,0,-math.pi/2)
            if 'cut' in o: cam.clip_start=o['cut']-pos[0]
        else: cam.type='PERSP'; cam.lens=lens; co.rotation_euler=(Vector(tgt)-Vector(pos)).to_track_quat('-Z','Y').to_euler()
        if o.get('poche'): poche(mats)
        sc.view_settings.use_white_balance=True; sc.view_settings.white_balance_temperature=o.get('wb',6500 if v in ('facade-day','rear','front-garden') or v.startswith('plan') else 5200 if mode=='night' else 5900)
        sc.view_settings.exposure=ex; sc.render.resolution_x=int(w*a.scale); sc.render.resolution_y=int(h*a.scale); sc.render.filepath=f'{a.out}/{v}.jpg'; bpy.ops.render.render(write_still=True); print('VIEW',v,round(time.time()-t0),'s',flush=True)
def ground(mats):
    me=bpy.data.meshes.new('far'); me.from_pydata([(-300,-300,-.6),(300,-300,-.6),(300,300,-.6),(-300,300,-.6)],[],[(0,1,2,3)]); m=bpy.data.materials.new('far'); m.use_nodes=True; m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.16,.18,.13,1); me.materials.append(m); bpy.context.scene.collection.objects.link(bpy.data.objects.new('far',me))
def poche(mats):
    for n,m in mats.items():
        if n in ('glass','glassFrost','sheer','led','lamp','water') or n.startswith(('leaf','blade','flower')): continue
        t=m.node_tree; out=[x for x in t.nodes if x.type=='OUTPUT_MATERIAL'][0]; s=out.inputs[0].links[0].from_socket; g=t.nodes.new('ShaderNodeNewGeometry'); lp=t.nodes.new('ShaderNodeLightPath'); mu=t.nodes.new('ShaderNodeMath'); mu.operation='MULTIPLY'; e=t.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value=(.035,.032,.03,1); mx=t.nodes.new('ShaderNodeMixShader'); t.links.new(g.outputs['Backfacing'],mu.inputs[0]); t.links.new(lp.outputs['Is Camera Ray'],mu.inputs[1]); t.links.new(mu.outputs[0],mx.inputs[0]); t.links.new(s,mx.inputs[1]); t.links.new(e.outputs[0],mx.inputs[2]); t.links.new(mx.outputs[0],out.inputs[0])
if __name__=='__main__': main()
