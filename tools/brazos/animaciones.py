# Coreografía de primera persona de STRYX hecha en Blender (curvas Bézier) y exportada a GLB:
#   /opt/bvenv/bin/python tools/brazos/animaciones.py  ->  /home/claude/assets/out/anim_fp.glb
# Cada clip es un tramo de la línea de tiempo (ver CLIPS) con llaves sobre empties que hacen de canales numéricos:
#   arma_pos (x, y, z) y arma_rot (rx, ry, rz): desplazamiento del arma respecto a su pose de cadera (espacio de la cámara)
#   mano_pos (x, y, z) + mano_peso (x): mano izquierda (desplazamiento y peso sobre el agarre del arma)
#   nucleo_pos / nucleo_rot: el núcleo al plantar y desactivar
# Para retocar una animación: abre el .glb en Blender, mueve las llaves de esos empties y vuelve a exportar.
import bpy, json

OUT = '/home/claude/assets/out/anim_fp.glb'
FPS = 30
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene; sc.render.fps = FPS

def empty(n):
    o = bpy.data.objects.new(n, None); sc.collection.objects.link(o); return o

CH = {n: empty(n) for n in ('arma_pos', 'arma_rot', 'mano_pos', 'mano_peso', 'nucleo_pos', 'nucleo_rot', 'kn_pos', 'kn_hoja', 'kn_dorso', 'kn_izq')}
EASE = {}  # (canal, fotograma) -> curva del tramo que sale de esa llave

def key(n, t, v, ease=None):
    """Llave en el segundo t; v en coordenadas del juego (x derecha, y arriba, z hacia atrás). Blender es Z arriba y el
    exportador convierte (x, y, z)_blender -> (x, z, -y)_gltf, así que se guarda (x, -z, y)."""
    o = CH[n]; x, y, z = (list(v) + [0, 0, 0])[:3]; fr = t * FPS + 1; o.location = (x, -z, y); o.keyframe_insert('location', frame=fr)
    if ease: EASE[(n, round(fr, 2))] = ease

# clips: nombre -> (inicio, duración) en segundos
CLIPS = {}
def clip(name, start, dur, keys):
    """keys: lista de (u, {canal: valor}) con u de 0 a 1 dentro del clip"""
    CLIPS[name] = [start, dur]
    for u, chans in keys:
        for n, v in chans.items(): key(n, start + u * dur, v)

Z3 = (0, 0, 0)
# --- recarga con cargador (fusiles, subfusiles, ametralladoras, francotiradores con cargador) ---
# el arma gira hacia la derecha y se inclina para enseñar el brocal; sale el cargador (la mano tira hacia abajo),
# entra el nuevo con un golpe seco, se tira de la palanca y el arma vuelve con un pequeño rebote
clip('recarga', 0.0, 2.0, [
    (0.00, {'arma_pos': Z3, 'arma_rot': Z3}),
    (0.10, {'arma_pos': (-0.01, -0.012, 0.012), 'arma_rot': (0.08, 0.05, -0.32)}),
    (0.24, {'arma_pos': (-0.015, -0.022, 0.016), 'arma_rot': (0.12, 0.07, -0.42)}),
    (0.30, {'arma_pos': (-0.014, -0.012, 0.016), 'arma_rot': (0.09, 0.07, -0.4)}),   # tirón: sale el cargador
    (0.50, {'arma_pos': (-0.016, -0.02, 0.018), 'arma_rot': (0.11, 0.08, -0.44)}),
    (0.60, {'arma_pos': (-0.016, -0.016, 0.018), 'arma_rot': (0.1, 0.08, -0.43)}),
    (0.64, {'arma_pos': (-0.014, -0.03, 0.016), 'arma_rot': (0.16, 0.07, -0.4)}),    # golpe: entra el nuevo
    (0.70, {'arma_pos': (-0.014, -0.02, 0.016), 'arma_rot': (0.11, 0.07, -0.38)}),
    (0.80, {'arma_pos': (0.004, -0.012, 0.024), 'arma_rot': (0.05, -0.06, -0.12)}),   # palanca
    (0.86, {'arma_pos': (0.006, -0.016, 0.03), 'arma_rot': (0.1, -0.08, -0.06)}),
    (0.94, {'arma_pos': (0.0, 0.004, -0.004), 'arma_rot': (-0.03, 0.0, 0.03)}),
    (1.00, {'arma_pos': Z3, 'arma_rot': Z3}),
])
# --- recarga de pistola: inclinación corta, cargador fuera, otro dentro con la palma y suelta la corredera ---
clip('recarga_pistola', 2.5, 1.6, [
    (0.00, {'arma_pos': Z3, 'arma_rot': Z3}),
    (0.12, {'arma_pos': (-0.02, 0.012, 0.02), 'arma_rot': (0.2, 0.18, -0.38)}),
    (0.28, {'arma_pos': (-0.024, 0.016, 0.022), 'arma_rot': (0.26, 0.2, -0.44)}),
    (0.55, {'arma_pos': (-0.024, 0.014, 0.022), 'arma_rot': (0.24, 0.2, -0.42)}),
    (0.62, {'arma_pos': (-0.022, 0.0, 0.02), 'arma_rot': (0.32, 0.18, -0.38)}),       # palmada
    (0.70, {'arma_pos': (-0.02, 0.01, 0.02), 'arma_rot': (0.24, 0.16, -0.36)}),
    (0.84, {'arma_pos': (0.0, 0.006, 0.012), 'arma_rot': (0.12, 0.04, -0.06)}),       # suelta la corredera
    (0.92, {'arma_pos': (0.0, -0.004, 0.0), 'arma_rot': (-0.04, 0.0, 0.03)}),
    (1.00, {'arma_pos': Z3, 'arma_rot': Z3}),
])
# --- recarga de escopeta (tubo): el arma gira a la izquierda y enseña la ventana de carga; se meten cartuchos uno a uno ---
ks = [(0.00, {'arma_pos': Z3, 'arma_rot': Z3}), (0.12, {'arma_pos': (-0.02, -0.035, 0.02), 'arma_rot': (0.14, -0.1, 0.42)})]
for i in range(5):
    u = 0.18 + i * 0.13
    ks += [(u, {'arma_pos': (-0.02, -0.035, 0.02), 'arma_rot': (0.14, -0.1, 0.42)}), (u + 0.05, {'arma_pos': (-0.018, -0.028, 0.012), 'arma_rot': (0.17, -0.1, 0.45)})]
ks += [(0.86, {'arma_pos': (0.0, -0.02, 0.02), 'arma_rot': (0.1, 0.0, 0.1)}), (0.93, {'arma_pos': (0.0, 0.004, -0.004), 'arma_rot': (-0.03, 0.0, -0.02)}), (1.0, {'arma_pos': Z3, 'arma_rot': Z3})]
clip('recarga_escopeta', 4.5, 2.4, ks)
# --- sacar el arma: entra desde abajo a la derecha girando, se pasa un poco y se asienta ---
clip('sacar', 7.5, 0.5, [
    (0.00, {'arma_pos': (0.06, -0.26, 0.06), 'arma_rot': (-0.75, 0.25, -0.55)}),
    (0.45, {'arma_pos': (0.012, -0.03, 0.01), 'arma_rot': (-0.12, 0.06, -0.12)}),
    (0.72, {'arma_pos': (-0.004, 0.008, -0.004), 'arma_rot': (0.05, -0.02, 0.04)}),
    (1.00, {'arma_pos': Z3, 'arma_rot': Z3}),
])
# --- inspeccionar: enseña el lado izquierdo, gira para enseñar el derecho y vuelve ---
clip('inspeccion', 8.5, 2.6, [
    (0.00, {'arma_pos': Z3, 'arma_rot': Z3, 'mano_peso': (1, 0, 0)}),
    (0.16, {'arma_pos': (-0.07, 0.04, 0.07), 'arma_rot': (0.12, 0.95, 0.35), 'mano_peso': (1, 0, 0)}),
    (0.40, {'arma_pos': (-0.075, 0.045, 0.075), 'arma_rot': (0.16, 1.05, 0.42), 'mano_peso': (1, 0, 0)}),
    (0.52, {'arma_pos': (-0.03, 0.02, 0.05), 'arma_rot': (0.2, 0.2, -0.3), 'mano_peso': (0.4, 0, 0)}),
    (0.66, {'arma_pos': (-0.02, 0.03, 0.06), 'arma_rot': (0.1, -0.45, -0.75), 'mano_peso': (0.2, 0, 0)}),
    (0.84, {'arma_pos': (-0.02, 0.025, 0.055), 'arma_rot': (0.08, -0.5, -0.8), 'mano_peso': (0.3, 0, 0)}),
    (0.94, {'arma_pos': (0.004, -0.006, 0.004), 'arma_rot': (-0.04, 0.03, 0.04), 'mano_peso': (1, 0, 0)}),
    (1.00, {'arma_pos': Z3, 'arma_rot': Z3, 'mano_peso': (1, 0, 0)}),
])
# --- plantar el núcleo: lo baja al suelo, lo encaja girándolo y teclea el código ---
ks = [(0.00, {'nucleo_pos': Z3, 'nucleo_rot': Z3}), (0.18, {'nucleo_pos': (0.0, -0.035, -0.05), 'nucleo_rot': (0.3, 0.0, 0.0)}), (0.3, {'nucleo_pos': (0.0, -0.05, -0.07), 'nucleo_rot': (0.42, 0.25, 0.0)})]
for i in range(5):
    u = 0.36 + i * 0.11
    ks += [(u, {'nucleo_pos': (0.0, -0.05, -0.07), 'nucleo_rot': (0.42, 0.25, 0.0)}), (u + 0.04, {'nucleo_pos': (0.0, -0.058, -0.07), 'nucleo_rot': (0.45, 0.25, 0.0)})]
ks += [(1.0, {'nucleo_pos': (0.0, -0.058, -0.07), 'nucleo_rot': (0.44, 0.25, 0.0)})]
clip('plantar', 11.5, 3.0, ks)
# --- desactivar: las manos bajan al núcleo del suelo y trabajan con pequeños tirones ---
ks = [(0.0, {'nucleo_pos': (0.0, -0.12, 0.0), 'nucleo_rot': (0.2, 0.0, 0.0)}), (0.12, {'nucleo_pos': (0.0, -0.03, -0.06), 'nucleo_rot': (0.5, 0.0, 0.0)})]
for i in range(8):
    u = 0.16 + i * 0.1
    ks += [(u, {'nucleo_pos': (0.0, -0.03, -0.06), 'nucleo_rot': (0.5, 0.0, 0.0)}), (u + 0.05, {'nucleo_pos': (0.006 * (1 if i % 2 else -1), -0.036, -0.06), 'nucleo_rot': (0.53, 0.05 * (1 if i % 2 else -1), 0.0)})]
ks += [(1.0, {'nucleo_pos': (0.0, -0.03, -0.06), 'nucleo_rot': (0.5, 0.0, 0.0)})]
clip('desactivar', 15.0, 7.0, ks)

# --- correr (bucle de dos pasos): el arma baja, se cruza hacia la izquierda y se balancea con cada zancada ---
base_p, base_r = (-0.05, -0.06, 0.01), (-0.16, 0.58, -0.12)
def run(u, dy, dx, drz):
    return {'arma_pos': (base_p[0] + dx, base_p[1] + dy, base_p[2]), 'arma_rot': (base_r[0] + dy * 1.5, base_r[1], base_r[2] + drz)}
clip('correr', 23.0, 1.0, [(0.0, run(0, 0.0, 0.0, 0.0)), (0.25, run(0.25, -0.014, 0.01, 0.06)), (0.5, run(0.5, 0.0, 0.0, 0.0)), (0.75, run(0.75, -0.014, -0.01, -0.06)), (1.0, run(1, 0.0, 0.0, 0.0))])
# --- cuchillo: las claves de tajos, estocada y sacar (mano derecha, dirección de la hoja, dorso de la mano y mano izquierda),
# cada tramo con su curva: io = entrada y salida suaves, in = acelera, out = frena
import os
KC = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'cuchillo_claves.json')))
t0 = 25.0
for kid in ('a', 'b', 'c', 'stab', 'draw'):
    m = KC[kid]; dur = m['dur'] * 4; CLIPS['cuchillo_' + kid] = [t0, dur]; ks = m['keys']  # a cámara lenta (x4) para muestrear con precisión
    for i, k in enumerate(ks):
        u, pos, T, B, L = k[0], k[1], k[2], k[3], k[4]; e = ks[i + 1][5] if i + 1 < len(ks) else 'io'
        for n, v in (('kn_pos', pos), ('kn_hoja', T), ('kn_dorso', B), ('kn_izq', L)): key(n, t0 + u * dur, v, e)
    t0 += dur + 0.5

# llaves suaves (Bézier con asas automáticas sin pasarse)
for o in CH.values():
    if o.animation_data and o.animation_data.action:
        act = o.animation_data.action
        fcs = list(getattr(act, 'fcurves', []) or [])
        for ly in getattr(act, 'layers', []):  # Blender 4.4+: las curvas viven en capas > tiras > channelbags
            for st in ly.strips:
                for cb in getattr(st, 'channelbags', []): fcs += list(cb.fcurves)
        for fc in fcs:
            for k in fc.keyframe_points:
                e = EASE.get((o.name, round(k.co[0], 2)))
                if e == 'in': k.interpolation = 'CUBIC'; k.easing = 'EASE_IN'
                elif e == 'out': k.interpolation = 'CUBIC'; k.easing = 'EASE_OUT'
                elif e == 'io': k.interpolation = 'CUBIC'; k.easing = 'EASE_IN_OUT'
                else: k.interpolation = 'BEZIER'; k.handle_left_type = k.handle_right_type = 'AUTO_CLAMPED'
sc.frame_start = 1; sc.frame_end = round((t0 + 0.5) * FPS) + 1
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_animations=True, export_force_sampling=True, export_frame_step=1,
                          export_animation_mode='SCENE', export_yup=True)
with open('/home/claude/game/tools/brazos/clips.json', 'w') as f: json.dump(CLIPS, f)
print('curvas con tramo propio:', len(EASE))
import os; print('OK', OUT, os.path.getsize(OUT), CLIPS)
