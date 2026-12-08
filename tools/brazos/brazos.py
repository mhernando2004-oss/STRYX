# Brazos de primera persona de STRYX (Blender 5.3, sin interfaz):
#   /opt/bvenv/bin/python tools/brazos/brazos.py  ->  /home/claude/assets/out/brazos.glb
# Dos armaduras (BrazoR y BrazoL), cada una con su malla: manga, puño, brazalete con luz, guante con dedos articulados.
# Huesos: upperarm -> forearm -> forearm2 (giro del antebrazo) -> wrist, y las articulaciones de la mano con los mismos
# nombres que el modelo de mano WebXR que ya usa el juego (index-finger-metacarpal ... thumb-tip), todas hijas de wrist,
# para que las poses de agarre del juego (Hands.pose) sirvan tal cual.
# Zonas de color en el canal R del color de vértice: 0 manga, 1 puño y brazalete, 2 guante, 3 acentos del guante, 4 luz.
import bpy, bmesh, math
from mathutils import Vector, Matrix

OUT = '/home/claude/assets/out/brazos.glb'
bpy.ops.wm.read_factory_settings(use_empty=True)

def nrm(v):
    v = Vector(v); return v.normalized()

FINGERS = ['index', 'middle', 'ring', 'pinky']

def skeleton(sx):
    """Articulaciones del brazo derecho (sx=1) o izquierdo (sx=-1). Brazo hacia +X (espejo en X), dorso de la mano +Z,
    pulgar hacia +Y, codo algo doblado (el antebrazo se dobla hacia +Y)."""
    S = Vector((0, 0, 0)); E = Vector((0.30, -0.02, 0))
    f = nrm((math.cos(math.radians(18)), math.sin(math.radians(18)), 0))
    W = E + f * 0.27
    M = (E + W) / 2
    up = Vector((0, 0, 1)); v = up.cross(f).normalized()  # lateral, hacia el pulgar (+Y aprox.)
    J = {'S': S, 'E': E, 'M': M, 'W': W}
    # metacarpianos: base cerca de la muñeca, cabeza en el nudillo
    lat = {'index': 0.029, 'middle': 0.009, 'ring': -0.011, 'pinky': -0.029}
    back = {'index': 0.097, 'middle': 0.101, 'ring': 0.097, 'pinky': 0.087}
    segs = {'index': (0.045, 0.028, 0.023), 'middle': (0.049, 0.031, 0.024), 'ring': (0.046, 0.029, 0.023), 'pinky': (0.036, 0.023, 0.021)}
    for fn in FINGERS:
        base = W + f * 0.022 + v * (lat[fn] * 0.45) + up * 0.004
        knuck = W + f * back[fn] + v * lat[fn] + up * 0.006
        # los dedos se abren un poco (abanico) y caen apenas hacia la palma
        d = (f + v * (lat[fn] * 0.9)).normalized()
        d = (d - up * 0.06).normalized()
        a, b, c = segs[fn]
        p1 = knuck + d * a; p2 = p1 + d * b; tip = p2 + d * c
        J[fn + '-finger-metacarpal'] = base; J[fn + '-finger-phalanx-proximal'] = knuck
        J[fn + '-finger-phalanx-intermediate'] = p1; J[fn + '-finger-phalanx-distal'] = p2; J[fn + '-finger-tip'] = tip
    # pulgar: sale de la base de la palma en diagonal hacia delante, fuera y algo hacia la palma
    tb = W + f * 0.024 + v * 0.022 - up * 0.008
    td = (f * 0.62 + v * 0.72 - up * 0.32).normalized()
    t1 = tb + td * 0.046
    td2 = (f * 0.85 + v * 0.42 - up * 0.3).normalized()
    t2 = t1 + td2 * 0.034; t3 = t2 + td2 * 0.029
    J['thumb-metacarpal'] = tb; J['thumb-phalanx-proximal'] = t1; J['thumb-phalanx-distal'] = t2; J['thumb-tip'] = t3
    J['_f'] = f; J['_v'] = v; J['_up'] = up
    # espejo para el izquierdo
    if sx < 0:
        mir = lambda p: Vector((-p.x, p.y, p.z))
        J = {k: mir(p) for k, p in J.items()}
    return J

BONES = [('upperarm', 'S', 'E', None), ('forearm', 'E', 'M', 'upperarm'), ('forearm2', 'M', 'W', 'forearm')]

def bone_list(J):
    L = list(BONES)
    L.append(('wrist', 'W', None, 'forearm2'))
    for fn in FINGERS:
        ch = [fn + '-finger-' + x for x in ('metacarpal', 'phalanx-proximal', 'phalanx-intermediate', 'phalanx-distal', 'tip')]
        for i, n in enumerate(ch):
            L.append((n, n, ch[i + 1] if i < 4 else None, 'wrist'))
    tc = ['thumb-metacarpal', 'thumb-phalanx-proximal', 'thumb-phalanx-distal', 'thumb-tip']
    for i, n in enumerate(tc):
        L.append((n, n, tc[i + 1] if i < 3 else None, 'wrist'))
    return L

def seg_dist(p, a, b):
    ab = b - a; t = max(0.0, min(1.0, (p - a).dot(ab) / max(1e-9, ab.dot(ab)))); return (p - (a + ab * t)).length

# ---------- piezas ----------
def skin_piece(name, pts, radii, edges, lv=1):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(p) for p in pts], edges, [])
    ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob)
    sk = ob.modifiers.new('skin', 'SKIN'); sk.use_smooth_shade = True
    for i, r in enumerate(radii):
        sv = me.skin_vertices[0].data[i]; sv.radius = (r, r) if not isinstance(r, tuple) else r
    me.skin_vertices[0].data[0].use_root = True
    sd = ob.modifiers.new('sub', 'SUBSURF'); sd.levels = lv; sd.render_levels = lv
    return bake(ob)

def box_piece(name, center, axes, size, bevel=0.35, segs=2):
    """Caja redondeada: axes = (eje1, eje2, eje3) unitarios, size = medidas a lo largo de cada eje."""
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.bevel(bm, geom=list(bm.edges) + list(bm.verts) if False else list(bm.edges), offset=bevel * 0.5, segments=segs, affect='EDGES', profile=0.5)
    M = Matrix((tuple(axes[0] * size[0]), tuple(axes[1] * size[1]), tuple(axes[2] * size[2]))).transposed()
    for vt in bm.verts: vt.co = M @ vt.co + center
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = True
    ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob)
    sd = ob.modifiers.new('sub', 'SUBSURF'); sd.levels = 1
    return bake(ob)

def ring_piece(name, a, b, r, thick=0.006, n=20):
    """Anillo (tubo corto con grosor) entre a y b."""
    ax = (b - a).normalized(); t1 = ax.orthogonal().normalized(); t2 = ax.cross(t1)
    bm = bmesh.new(); rows = []
    for (c, rr) in ((a, r), (b, r), (b, r - thick), (a, r - thick)):
        row = [bm.verts.new(c + (t1 * math.cos(2 * math.pi * k / n) + t2 * math.sin(2 * math.pi * k / n)) * rr) for k in range(n)]; rows.append(row)
    for i in range(4):
        A, B = rows[i], rows[(i + 1) % 4]
        for k in range(n): bm.faces.new((A[k], A[(k + 1) % n], B[(k + 1) % n], B[k]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = True
    ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob)
    return ob

def bake(ob):
    dg = bpy.context.evaluated_depsgraph_get(); ev = ob.evaluated_get(dg); me = bpy.data.meshes.new_from_object(ev)
    old = ob.data; ob.modifiers.clear(); ob.data = me; bpy.data.meshes.remove(old); return ob

def tag(ob, zone, bones, J, rigid=None):
    """Zona de color y pesos de piel: cada vértice reparte su peso entre los huesos permitidos más cercanos."""
    me = ob.data
    ca = me.color_attributes.get('Col') or me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    for i in range(len(me.vertices)): ca.data[i].color = (zone / 4.0 if not callable(zone) else zone(me.vertices[i].co) / 4.0, 0, 0, 1)
    segs = {}
    for (n, h, t, par) in BL:
        if n in bones:
            hp = J[h]; tp = J[t] if t else hp + (hp - J[par if par in J else 'W']).normalized() * 0.01 if False else (J[t] if t else hp)
            segs[n] = (hp, tp)
    groups = {n: ob.vertex_groups.new(name=n) for n in bones}
    for vt in me.vertices:
        if rigid: groups[rigid].add([vt.index], 1.0, 'REPLACE'); continue
        ds = sorted(((seg_dist(vt.co, *segs[n]), n) for n in bones))[:3]
        ws = [(1.0 / (d + 0.004) ** 4, n) for d, n in ds]; s = sum(w for w, _ in ws)
        for w, n in ws:
            if w / s > 0.02: groups[n].add([vt.index], w / s, 'REPLACE')

def build(side):
    sx = 1 if side == 'R' else -1
    global BL
    J = skeleton(sx); BL = bone_list(J)
    f, v, up = J['_f'], J['_v'], J['_up']
    W, E, S, M = J['W'], J['E'], J['S'], J['M']
    parts = []
    # manga (del hombro hasta poco antes de la muñeca); su último tramo es el puño (zona 1)
    se = W - f * 0.034
    sl = skin_piece('manga' + side, [S - (E - S).normalized() * 0.02, S + (E - S) * 0.5, E, E + (se - E) * 0.55, se - f * 0.03, se], [0.06, 0.058, 0.054, 0.049, 0.045, 0.0435], [(0, 1), (1, 2), (2, 3), (3, 4), (4, 5)], 2)
    zs = (lambda co, a=se, d=f: 1 if (co - a).dot(d) > -0.036 else 0)
    tag(sl, zs, ['upperarm', 'forearm', 'forearm2'], J); parts.append(sl)
    # banda fina de color sobre el puño
    bd = ring_piece('banda' + side, W - f * 0.064, W - f * 0.056, 0.0462, 0.004); tag(bd, 3, ['forearm2'], J, rigid='forearm2'); parts.append(bd)
    # brazalete táctico sobre el antebrazo con tira de luz
    bc = W - f * 0.105 + up * 0.046
    br = box_piece('brazal' + side, bc, (f, v, up), (0.07, 0.05, 0.016), 0.4); tag(br, 1, ['forearm2'], J, rigid='forearm2'); parts.append(br)
    lt = box_piece('luz' + side, bc + up * 0.009, (f, v, up), (0.05, 0.009, 0.006), 0.5, 1); tag(lt, 4, ['forearm2'], J, rigid='forearm2'); parts.append(lt)
    # muñeca del guante (entra en el puño)
    gw = skin_piece('munyeca' + side, [W - f * 0.05, W - f * 0.012, W + f * 0.025], [0.035, 0.034, 0.036], [(0, 1), (1, 2)])
    tag(gw, 2, ['forearm2', 'wrist'], J); parts.append(gw)
    # palma (caja redondeada) y almohadilla de nudillos
    pc = W + f * 0.052 + up * 0.0
    vv = (v - f * f.dot(v)).normalized()
    pa = box_piece('palma' + side, pc, (f, vv, up), (0.096, 0.082, 0.031), 0.55)
    mets = [fn + '-finger-metacarpal' for fn in FINGERS]
    tag(pa, 2, ['wrist'] + mets + [fn + '-finger-phalanx-proximal' for fn in FINGERS], J); parts.append(pa)
    kn = box_piece('nudillos' + side, W + f * 0.09 + up * 0.019, (f, vv, up), (0.028, 0.072, 0.012), 0.6)
    tag(kn, 3, ['wrist'] + mets, J); parts.append(kn)
    # dedos
    for fn in FINGERS:
        ch = [fn + '-finger-' + x for x in ('phalanx-proximal', 'phalanx-intermediate', 'phalanx-distal', 'tip')]
        pts = [J[ch[0]] - (J[ch[1]] - J[ch[0]]).normalized() * 0.01] + [J[c] for c in ch]
        r0 = {'index': 0.0099, 'middle': 0.0103, 'ring': 0.0097, 'pinky': 0.0088}[fn]
        fg = skin_piece('dedo_' + fn + side, pts, [r0 * 1.05, r0, r0 * 0.94, r0 * 0.88, r0 * 0.8], [(0, 1), (1, 2), (2, 3), (3, 4)])
        dist0 = J[ch[2]]
        zone = (lambda co, a=J[ch[2]], b=J[ch[3]], d=(J[ch[3]] - J[ch[2]]): 3 if (co - a).dot(d) / d.dot(d) > 0.15 else 2)
        tag(fg, zone, [fn + '-finger-metacarpal'] + ch[:-1] + [ch[-1]], J); parts.append(fg)
    tc = ['thumb-metacarpal', 'thumb-phalanx-proximal', 'thumb-phalanx-distal', 'thumb-tip']
    th = skin_piece('pulgar' + side, [J['W'] + f * 0.02, J[tc[0]], J[tc[1]], J[tc[2]], J[tc[3]]], [0.0175, 0.0158, 0.0118, 0.0108, 0.0094], [(0, 1), (1, 2), (2, 3), (3, 4)])
    zt = (lambda co, a=J[tc[2]], d=(J[tc[3]] - J[tc[2]]): 3 if (co - a).dot(d) / d.dot(d) > 0.15 else 2)
    tag(th, zt, ['wrist'] + tc, J); parts.append(th)
    # unir en una malla
    for o in parts: o.select_set(False)
    ob = parts[0]
    with bpy.context.temp_override(active_object=ob, selected_editable_objects=parts, object=ob):
        bpy.ops.object.join()
    ob.name = 'Brazo' + side + '_malla'; ob.data.name = ob.name
    # armadura
    ad = bpy.data.armatures.new('Brazo' + side); ar = bpy.data.objects.new('Brazo' + side, ad); bpy.context.scene.collection.objects.link(ar)
    bpy.context.view_layer.objects.active = ar
    with bpy.context.temp_override(active_object=ar, object=ar, selected_editable_objects=[ar]):
        bpy.ops.object.mode_set(mode='EDIT')
        eb = {}
        for (n, h, t, par) in BL:
            b = ad.edit_bones.new(n); hp = J[h]
            if t: tp = J[t]
            elif n == 'wrist': tp = hp + (J['middle-finger-phalanx-proximal'] - hp) * 0.5
            else:  # punta: hueso cortito en la dirección del anterior
                prev = [x for x in BL if x[2] == h]; d = (hp - J[prev[0][1]]).normalized() if prev else f; tp = hp + d * 0.012
            b.head = hp; b.tail = tp
            # roll: el eje Z del hueso apunta al dorso de la mano (arriba), para que todos compartan referencia
            b.align_roll(up)
            eb[n] = b
        for (n, h, t, par) in BL:
            if par: eb[n].parent = eb[par]; eb[n].use_connect = n in ('forearm', 'forearm2')
        bpy.ops.object.mode_set(mode='OBJECT')
    ob.parent = ar; md = ob.modifiers.new('arm', 'ARMATURE'); md.object = ar
    mat = bpy.data.materials.get('brazo') or bpy.data.materials.new('brazo'); ob.data.materials.append(mat)
    return ar, ob

for s in ('R', 'L'): build(s)
# separa los dos brazos en X para que no se solapen en el archivo (el juego los coloca por huesos)
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_skins=True, export_animations=False, export_yup=True,
                          export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_active_vertex_color_when_no_material=True,
                          export_materials='EXPORT', export_normals=True, export_texcoords=False, export_tangents=False)
import os
print('OK', OUT, os.path.getsize(OUT), 'bytes')
for o in bpy.data.objects:
    if o.type == 'MESH': print(o.name, len(o.data.vertices), 'vértices', len(o.data.polygons), 'caras', len(o.vertex_groups), 'grupos')
