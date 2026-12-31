# Builds the town in Blender and bakes its light. See README.md for the one command.
#   python build.py model            model everything, unwrap the lightmap, save the .blend
#   python build.py bake day|night   bake one lightmap (float .npy next to the .blend)
#   python build.py ao               bake ambient occlusion for the moving parts
#   python build.py export           write the raw GLB
import math
import os
import sys
import time

import bpy
import numpy as np
from mathutils import Matrix, Vector

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import lib  # noqa: E402
import town  # noqa: E402

WORK = os.environ.get('TOWN_WORK', '/mnt/project-files/near-future/blender/')
BLEND = os.path.join(WORK, 'town.blend')
LM = int(os.environ.get('TOWN_LM', 2048))
AO = int(os.environ.get('TOWN_AO', 1024))


def v3(x, y, z):
    return Vector((x, -z, y))


def material():
    mat = bpy.data.materials.new('town')
    mat.use_nodes = True
    nt = mat.node_tree
    bs = nt.nodes['Principled BSDF']
    at = nt.nodes.new('ShaderNodeAttribute'); at.attribute_name = 'Col'
    nt.links.new(at.outputs['Color'], bs.inputs['Base Color'])
    bs.inputs['Roughness'].default_value = 1.0
    bs.inputs['Specular IOR Level'].default_value = 0.0
    # windows and lamps glow at night: classes GLASS (6) and LAMP (8)
    def near(v):
        n = nt.nodes.new('ShaderNodeMath'); n.operation = 'COMPARE'; n.inputs[1].default_value = v; n.inputs[2].default_value = 7.9 / 255
        nt.links.new(at.outputs['Alpha'], n.inputs[0]); return n
    add = nt.nodes.new('ShaderNodeMath'); add.operation = 'ADD'
    nt.links.new(near(104 / 255).outputs[0], add.inputs[0]); nt.links.new(near(136 / 255).outputs[0], add.inputs[1])
    mul = nt.nodes.new('ShaderNodeMath'); mul.operation = 'MULTIPLY'; mul.name = 'glow'; mul.inputs[1].default_value = 0.0
    nt.links.new(add.outputs[0], mul.inputs[0])
    nt.links.new(mul.outputs[0], bs.inputs['Emission Strength'])
    bs.inputs['Emission Color'].default_value = (0.95, 0.5, 0.14, 1)
    for nm, size in (('lm', LM), ('ao', AO)):
        tn = nt.nodes.new('ShaderNodeTexImage'); tn.name = nm
        tn.image = bpy.data.images.new(nm, size, size, float_buffer=True, alpha=True)
        tn.image.generated_color = (0, 0, 0, 0)
    return mat


def coll(name):
    c = bpy.data.collections.new(name)
    bpy.context.scene.collection.children.link(c)
    return c


def light(name, c, kind, pos, energy, color, size=1.0, target=None):
    l = bpy.data.lights.new(name, kind)
    l.energy = energy; l.color = color
    if kind == 'AREA':
        l.size = size
    else:
        l.shadow_soft_size = size
    o = bpy.data.objects.new(name, l); c.objects.link(o)
    o.location = v3(*pos)
    if target is not None:
        o.rotation_euler = (v3(*target) - o.location).to_track_quat('-Z', 'Y').to_euler()
    return o


def model():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    t0 = time.time()
    mat = material()
    cs, cf, cd, cc = coll('static'), coll('frames'), coll('dynamic'), coll('casters')
    sp, dp = town.make_static() + town.make_frames(), town.make_dynamic()
    t1 = time.time()
    print('lightmap', LM, 'px:', round(lib.pack(sp, LM), 1), 'texels per unit;', sum(len(p.charts) for p in sp), 'charts;', round(time.time() - t1, 1), 's')
    print('ao map', AO, 'px:', round(lib.pack(dp, AO, 4.0), 1), 'texels per unit')
    total, statics, dyn = 0, [], []
    for P in sp:
        o = P.build(cf if P.name.startswith('frame_') else cs); o.data.materials.append(mat); statics.append(o)
        print(f'  {P.name:14s} {P.tris():7d} tris'); total += P.tris()
    for i, P in enumerate(dp):
        o = P.build(cd); o.data.materials.append(mat); dyn.append(o)
        o.location = v3(60 + (i % 8) * 7, 0, (i // 8) * 7)
        print(f'  {P.name:14s} {P.tris():7d} tris'); total += P.tris()
    print('total tris (unique)', total, 'modelled in', round(time.time() - t0, 1), 's')
    for o in statics + dyn:
        o.data.uv_layers['lm'].active_render = True
    # things that move but stand in one place: they cast baked shadows, as copies
    by = {o.name: o for o in dyn}
    for name, m in town.casters():
        if name in by:
            o = bpy.data.objects.new('cast_' + name, by[name].data); cc.objects.link(o); o.matrix_world = lib.to_blender(m)
    # the author's drawing stands in the plaza and shades it
    art = bpy.data.images.load(os.path.join(HERE, '../../site/workshop/model/yoma.webp'))
    am = bpy.data.materials.new('card'); am.use_nodes = True
    tex = am.node_tree.nodes.new('ShaderNodeTexImage'); tex.image = art
    bs = am.node_tree.nodes['Principled BSDF']
    am.node_tree.links.new(tex.outputs['Alpha'], bs.inputs['Alpha'])
    bs.inputs['Base Color'].default_value = (0.5, 0.42, 0.36, 1)
    h = 6.2 * 1.12; w = 6.2 * art.size[0] / art.size[1]
    me = bpy.data.meshes.new('card')
    me.from_pydata([(-w / 2, 0, 0), (w / 2, 0, 0), (w / 2, 0, h), (-w / 2, 0, h)], [], [(0, 1, 2, 3)])
    me.uv_layers.new(name='uv').data.foreach_set('uv', [0, 0, 1, 0, 1, 1, 0, 1])
    me.materials.append(am)
    card = bpy.data.objects.new('card', me); cc.objects.link(card)
    card.location = v3(town.YOMA[0], 0.26, town.YOMA[1])
    # the desk: cream paper under the model, for bounce light only
    pm = bpy.data.materials.new('paper'); pm.use_nodes = True
    bpy.ops.mesh.primitive_plane_add(size=160, location=(0, 0, town.GROUND - 0.002))
    desk = bpy.context.object; desk.name = 'desk'; desk.data.materials.append(pm)
    for c in list(desk.users_collection):
        c.objects.unlink(desk)
    cc.objects.link(desk)
    sc = bpy.context.scene
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
    # day: a tall window to the upper left of the bench
    cday, cnight = coll('day'), coll('night')
    light('key', cday, 'AREA', (-17, 30, 15), 16000, (1.0, 0.93, 0.82), 16, (0, 0, 0))
    light('fill', cday, 'AREA', (20, 14, 22), 2600, (1.0, 0.95, 0.9), 26, (0, 0, 0))
    # night: the desk lamp, and the town's own lamps
    light('desk', cnight, 'AREA', (-13, 24, 13), 3000, (1.0, 0.62, 0.3), 9, (0, 0, 0))
    for i, (x, y, z, e) in enumerate(town.LAMPS):
        light(f'lamp{i}', cnight, 'POINT', (x, y, z), 9.0 * e, (1.0, 0.62, 0.26), 0.09)
    os.makedirs(WORK, exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=BLEND, compress=True)


def setup_bake(samples):
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = samples
    sc.cycles.use_adaptive_sampling = False
    sc.cycles.use_denoising = True
    sc.cycles.max_bounces = 5; sc.cycles.diffuse_bounces = 4
    sc.cycles.sample_clamp_indirect = 3.0
    sc.cycles.sample_clamp_direct = 12.0
    sc.render.threads_mode = 'FIXED'; sc.render.threads = 4
    sc.render.bake.margin = 1  # more would paint over the charts of the next object; pack.py spreads the edges
    sc.render.bake.margin_type = 'EXTEND'
    sc.render.bake.use_clear = False


def bake(which, samples):
    bpy.ops.wm.open_mainfile(filepath=BLEND)
    sc = bpy.context.scene
    setup_bake(samples)
    night = which == 'night'
    bpy.data.collections['day'].hide_render = night
    bpy.data.collections['night'].hide_render = not night
    bpy.data.collections['dynamic'].hide_render = True
    bg = sc.world.node_tree.nodes['Background']
    bg.inputs[0].default_value = (0.5, 0.36, 0.24, 1) if night else (1.0, 0.95, 0.88, 1)
    bg.inputs[1].default_value = 0.075 if night else 0.42
    mat = bpy.data.materials['town']
    mat.node_tree.nodes['glow'].inputs[1].default_value = 6.0 if night else 0.0
    img = bpy.data.images['lm']
    mat.node_tree.nodes.active = mat.node_tree.nodes['lm']
    obs = list(bpy.data.collections['static'].objects) + list(bpy.data.collections['frames'].objects)
    only = os.environ.get('TOWN_ONLY')
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs:
        if not only or o.name in only.split(','):
            o.select_set(True)
            bpy.context.view_layer.objects.active = o
    t0 = time.time()
    bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, use_clear=False)
    print('baked', which, round(time.time() - t0, 1), 's')
    px = np.zeros(LM * LM * 4, 'f'); img.pixels.foreach_get(px)
    np.save(os.path.join(WORK, f'lm-{which}.npy'), px.reshape(LM, LM, 4).astype(np.float16))


def ao(samples):
    bpy.ops.wm.open_mainfile(filepath=BLEND)
    sc = bpy.context.scene
    setup_bake(samples)
    for c in ('day', 'night', 'static', 'frames', 'casters'):
        bpy.data.collections[c].hide_render = True
    bg = sc.world.node_tree.nodes['Background']
    bg.inputs[0].default_value = (1, 1, 1, 1); bg.inputs[1].default_value = 1.0
    mat = bpy.data.materials['town']
    mat.node_tree.nodes['glow'].inputs[1].default_value = 0.0
    # white clay, so the map holds occlusion only
    bs = mat.node_tree.nodes['Principled BSDF']
    for l in list(bs.inputs['Base Color'].links):
        mat.node_tree.links.remove(l)
    bs.inputs['Base Color'].default_value = (0.75, 0.75, 0.75, 1)
    img = bpy.data.images['ao']
    mat.node_tree.nodes.active = mat.node_tree.nodes['ao']
    bpy.ops.object.select_all(action='DESELECT')
    for o in bpy.data.collections['dynamic'].objects:
        o.select_set(True); bpy.context.view_layer.objects.active = o
    t0 = time.time()
    bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, use_clear=False)
    print('baked ao', round(time.time() - t0, 1), 's')
    px = np.zeros(AO * AO * 4, 'f'); img.pixels.foreach_get(px)
    np.save(os.path.join(WORK, 'ao.npy'), px.reshape(AO, AO, 4)[..., (0, 3)].astype(np.float16))


def export():
    bpy.ops.wm.open_mainfile(filepath=BLEND)
    bpy.ops.object.select_all(action='DESELECT')
    for c in ('static', 'frames', 'dynamic'):
        for o in bpy.data.collections[c].objects:
            o.select_set(True)
    out = os.path.join(WORK, 'town-raw.glb')
    bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', use_selection=True, export_vertex_color='ACTIVE', export_all_vertex_colors=False,
                              export_materials='NONE', export_yup=True, export_apply=False, export_normals=True, export_texcoords=True, export_animations=False)
    print('wrote', out, os.path.getsize(out))


def preview(out, pos, target, night=False, w=1200, h=750, samples=24, fov=32):
    bpy.ops.wm.open_mainfile(filepath=BLEND)
    sc = bpy.context.scene
    setup_bake(samples)
    bpy.data.collections['day'].hide_render = night
    bpy.data.collections['night'].hide_render = not night
    bg = sc.world.node_tree.nodes['Background']
    bg.inputs[0].default_value = (0.5, 0.36, 0.24, 1) if night else (1.0, 0.95, 0.88, 1)
    bg.inputs[1].default_value = 0.075 if night else 0.42
    bpy.data.materials['town'].node_tree.nodes['glow'].inputs[1].default_value = 14.0 if night else 0.0
    cam = bpy.data.cameras.new('cam'); cam.sensor_fit = 'VERTICAL'; cam.angle_y = math.radians(fov)
    co = bpy.data.objects.new('cam', cam); sc.collection.objects.link(co)
    co.location = v3(*pos)
    co.rotation_euler = (v3(*target) - co.location).to_track_quat('-Z', 'Y').to_euler()
    sc.camera = co
    sc.render.resolution_x = w; sc.render.resolution_y = h
    sc.view_settings.view_transform = 'Standard'
    sc.render.filepath = out
    bpy.ops.render.render(write_still=True)


if __name__ == '__main__':
    cmd = sys.argv[1]
    if cmd == 'model':
        model()
    elif cmd == 'bake':
        bake(sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 96)
    elif cmd == 'ao':
        ao(int(sys.argv[2]) if len(sys.argv) > 2 else 64)
    elif cmd == 'preview':
        a = [float(v) for v in sys.argv[3:9]]
        preview(sys.argv[2], a[:3], a[3:6], night=len(sys.argv) > 9 and sys.argv[9] == 'night')
    elif cmd == 'export':
        export()
