"""Exporte les modèles du jeu (FBX) en GLB légers pour la visionneuse, avec leur animation d'attente, et une image de remplacement.

blender -b --factory-startup --python scripts/blender_export_models.py -- <config.json> <dossier_sortie> [id ...]
Lecture seule côté jeu. Compresser ensuite : npm run models:optimize
"""
import bpy, json, math, os, re, sys
from mathutils import Matrix, Vector

args = sys.argv[sys.argv.index('--') + 1:]
cfg = json.load(open(args[0], encoding='utf-8'))
out, only = args[1], set(args[2:])
ROOTS = cfg['roots']

def path(p):
    key, rest = p.split(':', 1)
    return os.path.join(ROOTS[key], rest)

def fbx(p):
    before = set(bpy.data.objects); acts = set(bpy.data.actions)
    bpy.ops.import_scene.fbx(filepath=path(p))
    return [o for o in bpy.data.objects if o not in before], [a for a in bpy.data.actions if a not in acts]

def real(f):
    """Vrai fichier image, pas un pointeur Git LFS."""
    if not os.path.isfile(f): return False
    with open(f, 'rb') as h: return not h.read(12).startswith(b'version http')

def usable(img):
    if img is None: return False
    if img.packed_file: return True
    return real(bpy.path.abspath(img.filepath))

def find_tex(dirs, stems, kind):
    alias = {'base': ['BaseColor', 'D', 'baseColor'], 'normal': ['Normal', 'N'], 'rough': ['Roughness'], 'metal': ['Metallic']}[kind]
    for d in dirs:
        for s in stems:
            for a in alias:
                for e in ('png', 'jpg'):
                    f = os.path.join(d, f'{s}_{a}.{e}')
                    if real(f): return f

def principled(mat):
    mat.use_nodes = True
    return next((n for n in mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)

def fix_materials(m, meshes):
    dirs = [path(d) for d in m.get('textures', [])]
    for mat in {s.material for o in meshes for s in o.material_slots if s.material}:
        bare = re.sub(r'\.\d+$', '', mat.name)
        over = m.get('materials', {}).get(bare)
        stems = [over] if isinstance(over, str) else []
        core = re.sub(r'^M_', '', bare)
        stems += ['T_' + core, core, 'T_' + re.sub(r'_(Body|Lianas)$', '', core)]
        files = {k: find_tex(dirs, stems, k) for k in ('base', 'normal', 'rough', 'metal')}
        if isinstance(over, dict): files.update({k: path(v) for k, v in over.items() if k in files})
        nt = mat.node_tree if mat.use_nodes else None
        bsdf = principled(mat) if nt else None
        have = bsdf and bsdf.inputs['Base Color'].is_linked and any(n.type == 'TEX_IMAGE' and usable(n.image) for n in nt.nodes)
        if files['base'] or not have:
            col = tuple(bsdf.inputs['Base Color'].default_value) if bsdf else (.4, .4, .4, 1)
            if isinstance(over, dict) and 'color' in over: col = tuple(over['color'])
            mat.use_nodes = True; nt = mat.node_tree; nt.nodes.clear()
            o = nt.nodes.new('ShaderNodeOutputMaterial'); bsdf = nt.nodes.new('ShaderNodeBsdfPrincipled'); nt.links.new(bsdf.outputs[0], o.inputs[0])
            bsdf.inputs['Base Color'].default_value = col; bsdf.inputs['Roughness'].default_value = .75; bsdf.inputs['Metallic'].default_value = 0
            for k, sock in (('base', 'Base Color'), ('rough', 'Roughness'), ('metal', 'Metallic'), ('normal', 'Normal')):
                if not files[k]: continue
                t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(files[k], check_existing=True)
                if k != 'base': t.image.colorspace_settings.name = 'Non-Color'
                if k == 'normal':
                    nm = nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(t.outputs[0], nm.inputs['Color']); nt.links.new(nm.outputs[0], bsdf.inputs['Normal'])
                else: nt.links.new(t.outputs[0], bsdf.inputs[sock])
        else:
            for n in list(nt.nodes):
                if n.type == 'TEX_IMAGE' and not usable(n.image): nt.nodes.remove(n)
            if not bsdf.inputs['Roughness'].is_linked: bsdf.inputs['Roughness'].default_value = max(.6, bsdf.inputs['Roughness'].default_value)
            if not bsdf.inputs['Metallic'].is_linked: bsdf.inputs['Metallic'].default_value = 0
        if m.get('vertexColors') and bsdf:  # teinte peinte sur le maillage, sans texture
            vc = mat.node_tree.nodes.new('ShaderNodeVertexColor'); vc.layer_name = meshes[0].data.color_attributes[0].name
            mat.node_tree.links.new(vc.outputs['Color'], bsdf.inputs['Base Color'])
        if m.get('emissive') is False and bsdf:
            for l in list(bsdf.inputs['Emission Color'].links): nt.links.remove(l)
            bsdf.inputs['Emission Strength'].default_value = 0
        if m.get('opaque', True) and bsdf:
            for l in list(bsdf.inputs['Alpha'].links): nt.links.remove(l)
            bsdf.inputs['Alpha'].default_value = 1

def bounds(meshes, frames):
    lo, hi = Vector([1e9] * 3), Vector([-1e9] * 3)
    for f in frames:
        bpy.context.scene.frame_set(f); dg = bpy.context.evaluated_depsgraph_get()
        for o in meshes:
            e = o.evaluated_get(dg); me = e.to_mesh()
            for v in list(me.vertices)[::7]:
                w = e.matrix_world @ v.co
                for i in range(3): lo[i] = min(lo[i], w[i]); hi[i] = max(hi[i], w[i])
            e.to_mesh_clear()
    return lo, hi

def poster(m, meshes, frame):
    sc = bpy.context.scene
    lo, hi = bounds(meshes, [frame]); c = (lo + hi) / 2; size = hi - lo
    sc.render.engine = 'BLENDER_EEVEE_NEXT'; sc.render.resolution_x, sc.render.resolution_y = 640, 800
    sc.render.film_transparent = True; sc.render.image_settings.file_format = 'WEBP'; sc.render.image_settings.color_mode = 'RGBA'; sc.render.image_settings.quality = 82
    sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'
    sc.world = bpy.data.worlds.new('w'); sc.world.use_nodes = True
    sc.world.node_tree.nodes['Background'].inputs[0].default_value = (.32, .34, .4, 1); sc.world.node_tree.nodes['Background'].inputs[1].default_value = .7
    yaw = math.radians(m.get('yaw', 0) + 28)
    d = Vector((math.sin(yaw), -math.cos(yaw), .22)).normalized()
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); cam.data.lens = 70
    right = Vector((0, 0, 1)).cross(d).normalized(); up = d.cross(right)
    pts = []; dg = bpy.context.evaluated_depsgraph_get()
    for o in meshes:
        e = o.evaluated_get(dg); me = e.to_mesh(); pts += [e.matrix_world @ v.co for v in list(me.vertices)[::5]]; e.to_mesh_clear()
    rx = [p.dot(right) for p in pts]; uy = [p.dot(up) for p in pts]; dz = [p.dot(d) for p in pts]
    c = right * (min(rx) + max(rx)) / 2 + up * (min(uy) + max(uy)) / 2 + d * (min(dz) + max(dz)) / 2
    span = max(max(uy) - min(uy), (max(rx) - min(rx)) * 800 / 640)
    dist = span * 1.1 / 2 / math.tan(cam.data.angle / 2) + (max(dz) - min(dz)) / 2
    cam.location = c + d * dist; cam.rotation_euler = (c - cam.location).to_track_quat('-Z', 'Y').to_euler(); cam.data.clip_end = 500; sc.camera = cam
    def light(ang, h, e, col, r):
        a = yaw + math.radians(ang); l = bpy.data.objects.new('l', bpy.data.lights.new('l', 'AREA')); sc.collection.objects.link(l)
        l.data.energy = e * span * span; l.data.color = col; l.data.size = r * span
        l.location = c + Vector((math.sin(a), -math.cos(a), h)) * span * 1.6; l.rotation_euler = (c - l.location).to_track_quat('-Z', 'Y').to_euler()
    light(-40, .9, 130, (1, .93, .84), .9); light(150, .8, 210, (.75, .85, 1), .5); light(215, .3, 120, (1, .35, .25), .5)
    sc.render.filepath = os.path.join(out, m['id'] + '.webp'); bpy.ops.render.render(write_still=True)
    for o in [o for o in sc.objects if o.type in ('CAMERA', 'LIGHT')]: bpy.data.objects.remove(o)

def retarget(arm, file, step):
    """La pose de repos des FBX d'animation n'est pas celle du modèle : on recopie la pose monde, os par os, puis on la cuit."""
    extra, _ = fbx(file)
    src = next(o for o in extra if o.type == 'ARMATURE')
    first, last = (int(x) for x in src.animation_data.action.frame_range)
    for pb in arm.pose.bones:
        if pb.name in src.pose.bones:
            c = pb.constraints.new('COPY_TRANSFORMS'); c.target = src; c.subtarget = pb.name
    bpy.ops.object.select_all(action='DESELECT'); arm.select_set(True); bpy.context.view_layer.objects.active = arm
    arm.animation_data_clear()
    bpy.ops.object.mode_set(mode='POSE'); bpy.ops.pose.select_all(action='SELECT')
    bpy.ops.nla.bake(frame_start=first, frame_end=last, step=step, only_selected=False, visual_keying=True, clear_constraints=True, bake_types={'POSE'})
    bpy.ops.object.mode_set(mode='OBJECT')
    for o in extra: bpy.data.objects.remove(o)
    return arm.animation_data.action

def run(m):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    if m['base'].endswith('.glb'): bpy.ops.import_scene.gltf(filepath=path(m['base'])); objs = list(bpy.data.objects)
    else: objs, _ = fbx(m['base'])
    base_actions = list(bpy.data.actions)
    drop = re.compile(m.get('drop', 'Proxy|SOCKET_|Icosphere'))
    for o in list(objs):
        if drop.search(o.name): objs.remove(o); bpy.data.objects.remove(o)
    arm = next((o for o in objs if o.type == 'ARMATURE'), None)
    action = None
    if m.get('anim') == 'self': action = base_actions[0] if base_actions else None
    elif m.get('anim') and arm: action = retarget(arm, m['anim'], m.get('step', 4))
    if arm and not action: arm.animation_data_clear()
    for a in list(bpy.data.actions):
        if a is not action: bpy.data.actions.remove(a)
    for a in m.get('attach', []):
        extra, _ = fbx(a['fbx'])
        for w in [o for o in extra if o.type == 'MESH']:
            pb = arm.pose.bones[a['bone']]
            w.parent = arm; w.parent_type = 'BONE'; w.parent_bone = a['bone']
            r = [math.radians(x) for x in a.get('rot', (0, 0, 0))]
            s = a.get('scale', 1)
            # l'enfant d'un os part de la pointe de l'os : on revient à sa tête
            w.matrix_parent_inverse = Matrix.Translation((0, -pb.bone.length, 0))
            w.matrix_basis = Matrix.Translation(a.get('loc', (0, 0, 0))) @ Matrix.Rotation(r[2], 4, 'Z') @ Matrix.Rotation(r[1], 4, 'Y') @ Matrix.Rotation(r[0], 4, 'X') @ Matrix.Scale(s / arm.matrix_world.to_scale()[0], 4)
            objs.append(w)
    meshes = [o for o in objs if o.type == 'MESH']
    if m.get('hideMaterial'):  # partie cachée en jeu (le squelette sous la peau)
        import bmesh
        for o in meshes:
            ids = {i for i, sl in enumerate(o.material_slots) if sl.material and re.search(m['hideMaterial'], sl.material.name)}
            bm = bmesh.new(); bm.from_mesh(o.data)
            bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.material_index in ids], context='FACES'); bm.to_mesh(o.data); bm.free()
    fix_materials(m, meshes)
    sc = bpy.context.scene; sc.render.fps = m.get('fps', 60)
    first, last = (int(action.frame_range[0]), int(action.frame_range[1])) if action else (0, 0)
    sc.frame_start, sc.frame_end = first, last
    if arm and not action and m.get('pose'):
        for b, r in m['pose'].items():
            pb = arm.pose.bones[b]; pb.rotation_mode = 'XYZ'; pb.rotation_euler = [math.radians(x) for x in r]
    mid = m.get('posterFrame', first); sc.frame_set(mid); bpy.context.view_layer.update()
    lo, hi = bounds(meshes, [mid])
    if '--nopost' not in sys.argv: poster(m, meshes, mid)
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=os.path.join(out, m['id'] + '.glb'), export_format='GLB', use_selection=True, export_animations=bool(action),
        export_animation_mode='ACTIVE_ACTIONS', export_frame_step=m.get('step', 4), export_force_sampling=True, export_optimize_animation_size=True,
        export_image_format='AUTO', export_tangents=False, export_morph=False, export_def_bones=False)
    print('@@ OK', m['id'], 'taille', [round(x, 2) for x in hi - lo], 'images', last - first)

for m in cfg['models']:
    if only and m['id'] not in only: continue
    try: run(m)
    except Exception as e:
        import traceback; traceback.print_exc(); print('@@ ERREUR', m['id'], e)
