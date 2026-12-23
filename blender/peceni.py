# Vypečení modelu z dílny: UV, textury z jemné sítě, binární soubor pro hru, náhled.
"""Vypečení modelu z dílny: UV, textury z jemné sítě, binární soubor pro hru, náhled.

Výstup do assets/mod: <id>.bin (hlavička JSON + vrcholy + indexy), <id>_a.webp (barva), <id>_d.webp (mozaika šedých vrstev).
"""
import bpy, bmesh, json, math, os, struct, sys, time
import numpy as np, cv2, xatlas
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from dilna import *
import dilna

VYST = os.environ.get('VYSTUP', KOREN + '/assets/mod')


def spoj(obs, name):
    a = obs[0]
    with bpy.context.temp_override(active_object=a, object=a, selected_objects=obs, selected_editable_objects=obs): bpy.ops.object.join()
    a.name = name; return a


def smery(n, y0=.06, y1=1.):
    """Rovnoměrné směry pohledu (y nahoru, souřadnice hry)."""
    out = []
    for i in range(n): y = y0 + (y1 - y0) * (i + .5) / n; r = math.sqrt(max(0, 1 - y * y)); a = i * 2.399963; out.append(Vector((math.cos(a) * r, y, math.sin(a) * r)))
    return out


def mrizka(f, h=.07):
    """Husté body plochy: velký trojúhelník může mít střed i rohy zakryté, a přesto být z kusu vidět."""
    a, b, c = (v.co for v in f.verts); n = min(16, max(2, int(max((a - b).length, (b - c).length, (c - a).length) / h) + 1))
    return [a * ((n - i - j - 2 / 3) / n) + b * ((i + 1 / 3) / n) + c * ((j + 1 / 3) / n) for i in range(n) for j in range(n - i)]


def ocisti(o, m):
    """Triangulace, vyhození ploch, které kamera nikdy neuvidí, a viditelnost pro hustotu textury."""
    me = o.data; b = bmesh.new(); b.from_mesh(me); vis = b.faces.layers.float.new('vid'); bmesh.ops.triangulate(b, faces=b.faces[:]); bmesh.ops.dissolve_degenerate(b, dist=1e-5, edges=b.edges[:]); bmesh.ops.triangulate(b, faces=[f for f in b.faces if len(f.verts) > 3]); b.faces.ensure_lookup_table(); b.verts.ensure_lookup_table(); b.normal_update()
    lb = b.verts.layers.int.get('bon'); vs = [v.co.copy() for v in b.verts]; grp = {}; D = [C.to_3x3() @ d for d in smery(26)]
    for f in b.faces: grp.setdefault(f.verts[0][lb], []).append(f)
    trees = {k: BVHTree.FromPolygons(vs, [[v.index for v in f.verts] for f in fs]) for k, fs in grp.items()}; allt = BVHTree.FromPolygons(vs, [[v.index for v in f.verts] for f in b.faces]); kill = []
    for k, fs in grp.items():
        t = trees[k]
        for f in fs:
            n = f.normal; c = f.calc_center_median(); zem = m.zem and max(v.co.z for v in f.verts) < .012; Dn = [d for d in D if d.dot(n) > .02]
            for pts in ([c] + [c.lerp(v.co, .8) for v in f.verts], mrizka(f)):
                own = al = 0
                for p in pts:
                    q = p + n * .002
                    for d in Dn:
                        if t.ray_cast(q, d)[0] is None: own += 1; al += allt.ray_cast(q, d)[0] is None
                if own or zem or not Dn: break
            if own == 0 or zem: kill.append(f)
            f[vis] = al / (len(pts) * len(D))
    n0 = len(b.faces); bmesh.ops.delete(b, geom=kill, context='FACES'); n1 = len(b.faces); b.to_mesh(me); b.free(); return n0, n1


def rozvin(o, res, pad=3):
    """UV: xatlas, tvrdé hrany = švy, ostrovy podle viditelnosti, zabalení na jeden list."""
    me = o.data; nt = len(me.polygons); L = np.zeros(nt * 3, np.int32); me.loops.foreach_get('vertex_index', L); V = np.zeros(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', V); V = V.reshape(-1, 3); N = np.zeros(nt * 9, np.float32); me.corner_normals.foreach_get('vector', N); N = N.reshape(-1, 3)
    key = np.concatenate([L[:, None], np.round(N * 50).astype(np.int32)], 1); u, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); inv = inv.reshape(-1); P, Q, F = V[L[first]], N[first], inv.reshape(-1, 3).astype(np.uint32)
    at = xatlas.Atlas(); at.add_mesh(P, F, Q); co = xatlas.ChartOptions(); co.normal_seam_weight = 1001.; co.max_cost = 3.; co.max_iterations = 2; po = xatlas.PackOptions(); po.padding = 1; po.create_image = False; at.generate(co, po); vm, idx, uv = at[0]
    A = np.linalg.norm(np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]), axis=1) / 2; vid = np.zeros(nt, np.float32); me.attributes['vid'].data.foreach_get('value', vid); du = np.zeros(len(me.vertices), np.float32); me.attributes['duv'].data.foreach_get('value', du); dk = du[L.reshape(-1, 3)[:, 0]]
    # ostrovy = souvislé skupiny podle indexů po rozřezání
    par = np.arange(len(uv))
    def find(x):
        while par[x] != x: par[x] = par[par[x]]; x = par[x]
        return x
    for t in idx:
        a = find(t[0])
        for q in t[1:]:
            r = find(q)
            if r != a: par[r] = a
    root = np.array([find(i) for i in range(len(uv))]); uv = uv * [at.width, at.height]; out = uv.astype(np.float64).copy(); fr = root[idx[:, 0]]
    for r in np.unique(root):
        fs = fr == r; vs = root == r; q = idx[fs]; e1, e2 = uv[q[:, 1]] - uv[q[:, 0]], uv[q[:, 2]] - uv[q[:, 0]]; au = np.abs(e1[:, 0] * e2[:, 1] - e1[:, 1] * e2[:, 0]).sum() / 2; a3 = A[fs].sum(); w = float((vid[fs] * A[fs]).sum() / max(a3, 1e-9)); k = math.sqrt(a3 / max(au, 1e-9)) * (.42 + .72 * math.sqrt(min(1., w * 2.2))) * float(dk[fs][0]); out[vs] = (uv[vs] - uv[vs].min(0)) * k
    # každý ostrov na vlastní místo: xatlas spojuje plochy se stejnou hranou v UV, takže stejně velké desky u počátku slepil přes sebe
    pitch = float(out.max()) * 1.01; roots = np.unique(root); side = math.ceil(math.sqrt(len(roots)))
    for i, r in enumerate(roots): out[root == r] += [(i % side) * pitch, (i // side) * pitch]
    lo, hi, best = 8., 4000., None
    for _ in range(13):
        s = math.sqrt(lo * hi); a2 = xatlas.Atlas(); a2.add_uv_mesh((out * s).astype(np.float32), idx.astype(np.uint32)); p2 = xatlas.PackOptions(); p2.padding = pad; p2.resolution = res; p2.texels_per_unit = 1.; p2.bilinear = True; p2.rotate_charts = True; p2.create_image = False; a2.generate(xatlas.ChartOptions(), p2)
        if a2.atlas_count == 1 and a2.width <= res and a2.height <= res: best = (s, a2[0], a2.width, a2.height, a2.utilization if not hasattr(a2, 'get_utilization') else a2.get_utilization(0)); lo = s
        else: hi = s
        if hi / lo < 1.012: break
    s, (vm2, id2, uv2), W, H, ut = best; uvc = uv2[id2.reshape(-1)] * [W / res, H / res]; lay = me.uv_layers.new(name='UVMap') if not me.uv_layers else me.uv_layers[0]; lay.data.foreach_set('uv', uvc.astype(np.float32).reshape(-1)); return s, float(ut if np.isscalar(ut) else np.ravel(ut)[0]), len(np.unique(root))


def _mats(o): return [s.material for s in o.material_slots if s.material]


def prepni(mats, co):
    """Přepojí materiály na vyzařování zvolené vrstvy; None = zpět na Principled."""
    for m in {m.name: m for m in mats}.values():
        t = m.node_tree; p = next(n for n in t.nodes if n.type == 'BSDF_PRINCIPLED'); out = next(n for n in t.nodes if n.type == 'OUTPUT_MATERIAL'); inf = dilna.INFO.get(m.name, dict(team=0., emis=0.))
        if co is None: t.links.new(p.outputs[0], out.inputs[0]); continue
        e = t.nodes.get('EM') or t.nodes.new('ShaderNodeEmission'); e.name = 'EM'; e.inputs['Strength'].default_value = 1.
        for l in list(e.inputs[0].links): t.links.remove(l)
        def sock(v, dst):
            if hasattr(v, 'is_linked') and v.is_output: t.links.new(v, dst)
            elif hasattr(v, 'is_linked'):
                if v.is_linked: t.links.new(v.links[0].from_socket, dst)
                else: d = v.default_value; dst.default_value = d if isinstance(d, float) == isinstance(dst.default_value, float) else (d, d, d, 1)
            else: dst.default_value = v if isinstance(dst.default_value, float) else (v, v, v, 1)
        if co == 'col': sock(p.inputs['Base Color'], e.inputs[0])
        elif co == 'rmt':
            c = t.nodes.get('CX') or t.nodes.new('ShaderNodeCombineColor'); c.name = 'CX'; [t.links.remove(l) for i in c.inputs for l in list(i.links)]; sock(p.inputs['Roughness'], c.inputs[0]); sock(p.inputs['Metallic'], c.inputs[1]); sock(inf['team'], c.inputs[2]); t.links.new(c.outputs[0], e.inputs[0])
        elif co == 'emi': sock(inf['emis'], e.inputs[0])
        t.links.new(e.outputs[0], out.inputs[0])


def upec(hi, lo, res, ss=2, spp=4, ext=.05, dist=None, aod=.7, zem=True):
    s = bpy.context.scene; R0 = res * ss; mb = bpy.data.materials.new('BAKE'); mb.use_nodes = True; lo.data.materials.clear(); lo.data.materials.append(mb); lo.data.polygons.foreach_set('material_index', np.zeros(len(lo.data.polygons), np.int32)); node = mb.node_tree.nodes.new('ShaderNodeTexImage'); mb.node_tree.nodes.active = node
    for k in ('visible_diffuse', 'visible_glossy', 'visible_shadow', 'visible_transmission', 'visible_volume_scatter'): setattr(lo, k, False)
    s.render.bake.use_selected_to_active = True; s.render.bake.cage_extrusion = ext; s.render.bake.max_ray_distance = dist or ext * 2.6; s.render.bake.margin = 0; s.render.bake.use_clear = True; s.render.bake.normal_space = 'TANGENT'; s.world.light_settings.distance = aod; mats = _mats(hi); out = {}; g = None
    bpy.ops.object.select_all(action='DESELECT'); hi.select_set(True); lo.select_set(True); bpy.context.view_layer.objects.active = lo; tt = {}
    for co, typ, n in (('col', 'EMIT', spp), ('rmt', 'EMIT', spp), ('emi', 'EMIT', 1), ('nor', 'NORMAL', spp), ('ao', 'AO', spp * 3)):
        if co == 'emi' and not any(not isinstance(dilna.INFO.get(m.name, {}).get('emis', 0.), float) or dilna.INFO.get(m.name, {}).get('emis', 0.) for m in mats): out[co] = np.zeros((R0, R0, 4), np.float32); continue
        t0 = time.time(); im = bpy.data.images.new('B' + co, R0, R0, alpha=True, float_buffer=True); im.colorspace_settings.name = 'Non-Color'; im.generated_color = (0, 0, 0, 0); node.image = im; prepni(mats, co if typ == 'EMIT' else None); s.cycles.samples = n
        if co == 'ao': pl = bpy.data.materials.new('PL'); pl.use_nodes = True; old = [sl.material for sl in hi.material_slots]; [setattr(sl, 'material', pl) for sl in hi.material_slots]
        if co == 'ao' and zem: bpy.ops.mesh.primitive_plane_add(size=60, location=(0, 0, 0)); g = bpy.context.object; g.select_set(False); hi.select_set(True); lo.select_set(True); bpy.context.view_layer.objects.active = lo
        bpy.ops.object.bake(type=typ); a = np.empty(R0 * R0 * 4, np.float32); im.pixels.foreach_get(a); out[co] = a.reshape(R0, R0, 4)[::-1]; bpy.data.images.remove(im); tt[co] = round(time.time() - t0, 1)
    if g: bpy.data.objects.remove(g)
    for sl, q in zip(hi.material_slots, old): sl.material = q
    prepni(mats, None); return out, tt


def dopln(a, w, n=10):
    """Rozlije barvy za okraj ostrovů UV (bez toho by se na švech ukázalo pozadí)."""
    a = a.copy(); w = w.copy()
    for k in range(n):
        b = cv2.blur(a * w[..., None], (3, 3)); c = cv2.blur(w, (3, 3)); f = (w <= 0) & (c > 1e-6); a[f] = b[f] / c[f][:, None]; w[f] = 1
    if (w <= 0).any(): a[w <= 0] = a[w > 0].mean(0)
    return a


def slozit(o, res, ss):
    """Nadvzorkované vrstvy → výsledné desetikanálové pole."""
    w = (o['col'][..., 3] > .5).astype(np.float32); al = np.clip(o['col'][..., :3], 0, 1); rm = np.clip(o['rmt'][..., :3], 0, 1); em = np.clip(o['emi'][..., :1], 0, 1); no = o['nor'][..., :3] * 2 - 1; ao = np.clip(o['ao'][..., :1], 0, 1); A = np.concatenate([al, rm, em, no, ao], 2)
    def zm(x): return cv2.resize(x, (res, res), interpolation=cv2.INTER_AREA) if ss > 1 else x
    W = zm(w); B = np.dstack([zm(A[..., i] * w) for i in range(A.shape[2])]); B = np.where(W[..., None] > 0, B / np.maximum(W, 1e-6)[..., None], 0); B = dopln(B.astype(np.float32), (W > 0).astype(np.float32), 12); n = B[..., 7:10]; B[..., 7:10] = n / np.maximum(np.linalg.norm(n, axis=2, keepdims=True), 1e-5); return B, (W > 0)


def srgb(x): return np.where(x <= .0031308, x * 12.92, 1.055 * np.power(np.maximum(x, 1e-6), 1 / 2.4) - .055)


def uloz_tex(B, ident, qa=86, qd=84):
    """a = barva (sRGB); d = mozaika 2×3 šedých polí: nx, ny / drsnost, AO / kov, (svit | tým v půlce rozlišení)."""
    r = B.shape[0]; u8 = lambda x: np.clip(np.round(x * 255), 0, 255).astype(np.uint8); a = u8(srgb(B[..., :3])); M = np.zeros((r * 3, r * 2), np.uint8); M[:r, :r] = u8(B[..., 7] * .5 + .5); M[:r, r:] = u8(B[..., 8] * .5 + .5); M[r:2 * r, :r] = u8(B[..., 3]); M[r:2 * r, r:] = u8(np.sqrt(B[..., 10])); M[2 * r:, :r] = u8(B[..., 4])
    h = r // 2; hf = lambda x: cv2.resize(x, (h, h), interpolation=cv2.INTER_AREA); M[2 * r:2 * r + h, r:r + h] = u8(hf(B[..., 6])); M[2 * r:2 * r + h, r + h:] = u8(hf(B[..., 5])); os.makedirs(VYST, exist_ok=True)
    cv2.imwrite(f'{VYST}/{ident}_a.webp', a[..., ::-1], [cv2.IMWRITE_WEBP_QUALITY, qa]); cv2.imwrite(f'{VYST}/{ident}_d.webp', cv2.cvtColor(M, cv2.COLOR_GRAY2BGR), [cv2.IMWRITE_WEBP_QUALITY, qd]); return os.path.getsize(f'{VYST}/{ident}_a.webp') + os.path.getsize(f'{VYST}/{ident}_d.webp')


def uloz_sit(o, m, extra=None):
    """Vrcholy 24 B: i16×4 poloha + třepotání, i8×4 normála + znaménko, i8×4 tečna, u16×2 UV, u8×4 kosti a váha."""
    me = o.data; me.calc_tangents(uvmap=me.uv_layers[0].name); nl = len(me.loops); g = lambda q, n, k, t=np.float32: (lambda a: (q.foreach_get(n, a), a)[1].reshape(-1, k) if k > 1 else (q.foreach_get(n, a), a)[1])(np.zeros(nl * k, t)); L = g(me.loops, 'vertex_index', 1, np.int32); N = g(me.loops, 'normal', 3); TT = g(me.loops, 'tangent', 3); BS = g(me.loops, 'bitangent_sign', 1); UV = np.zeros(nl * 2, np.float32); me.uv_layers[0].data.foreach_get('uv', UV); UV = UV.reshape(-1, 2)
    nv = len(me.vertices); va = lambda n, t=np.float32: (lambda a: (me.attributes[n].data.foreach_get('value', a), a)[1])(np.zeros(nv, t)); V = np.zeros(nv * 3, np.float32); me.vertices.foreach_get('co', V); V = V.reshape(-1, 3); toG = lambda a: np.stack([a[:, 0], a[:, 2], -a[:, 1]], 1); P = toG(V)[L]; N = toG(N); TT = toG(TT); b0, b1, w = va('bon', np.int32)[L], va('bo2', np.int32)[L], va('vah')[L]; wv = va('vln')[L]
    idx = np.arange(nl).reshape(-1, 3); parts = [(P, N, TT, BS, UV, b0, b1, w, wv, idx)]
    for src, dst, mir in m.rep:
        f = b0[idx[:, 0]] == src; q = idx[f].reshape(-1); d = np.array(m.bones[dst]['a']) ; a = np.array(m.bones[src]['a']); k = np.array(mir if isinstance(mir, tuple) else [-1 if mir else 1, 1, 1]); mir = k.prod() < 0; pp = (P[q] - a) * k + d; ii = np.arange(len(q)).reshape(-1, 3); ii = ii[:, ::-1] if mir else ii; parts.append((pp, N[q] * k, TT[q] * k, BS[q] * (-1 if mir else 1), UV[q], np.full(len(q), dst), np.full(len(q), dst), w[q], wv[q], ii))
    for src, dst, an in getattr(m, 'toc', []):
        src, dst = m.bi[src], m.bi[dst]; f = b0[idx[:, 0]] == src; q = idx[f].reshape(-1); c, s_ = math.cos(an), math.sin(an); Ry = np.array([[c, 0, s_], [0, 1, 0], [-s_, 0, c]]); a = np.array(m.bones[src]['a']); d = np.array(m.bones[dst]['a']); parts.append(((P[q] - a) @ Ry.T + d, N[q] @ Ry.T, TT[q] @ Ry.T, BS[q], UV[q], np.full(len(q), dst), np.full(len(q), dst), w[q], wv[q], np.arange(len(q)).reshape(-1, 3)))
    off = 0; I = []
    for p in parts: I.append(p[9] + off); off += len(p[0])
    P, N, TT, BS, UV, b0, b1, w, wv = (np.concatenate([p[i] for p in parts]) for i in range(9)); I = np.concatenate(I); sc = float(np.abs(P).max()) * 1.0001; A = np.zeros(len(P), np.dtype([('p', '<i2', 4), ('n', 'i1', 4), ('t', 'i1', 4), ('u', '<u2', 2), ('b', 'u1', 4)])); A['p'][:, :3] = np.round(P / sc * 32767); A['p'][:, 3] = np.round(np.clip(wv, 0, 1) * 32767); A['n'][:, :3] = np.round(N * 127); A['n'][:, 3] = np.where(BS < 0, -127, 127); A['t'][:, :3] = np.round(TT * 127); A['u'] = np.round(np.clip(UV * [1, 1], 0, 1) * 65535); A['u'][:, 1] = 65535 - A['u'][:, 1]; A['b'][:, 0] = b0; A['b'][:, 1] = b1; A['b'][:, 2] = np.round(w * 255)
    raw = A.view(np.uint8).reshape(len(A), -1); u, first, inv = np.unique(raw, axis=0, return_index=True, return_inverse=True); I = inv.reshape(-1)[I]; I = I[(I[:, 0] != I[:, 1]) & (I[:, 1] != I[:, 2]) & (I[:, 0] != I[:, 2])]; A = A[first]
    # pořadí vrcholů podle prvního použití (lepší mezipaměť i komprese)
    fl = I.reshape(-1); _, fi = np.unique(fl, return_index=True); order = fl[np.sort(fi)]; rm = np.empty(len(A), np.int64); rm[order] = np.arange(len(order)); A = A[order]; I = rm[I].astype('<u2' if len(order) < 65536 else '<u4')
    head = dict(id=m.id, v=len(A), i=int(I.size), sc=sc, R=round(float(np.hypot(P[:, 0], P[:, 2]).max()), 3), H=round(float(P[:, 1].max()), 3), skin=bool(m.skin), bones=[dict(n=b['n'], p=b['p'], o=b['o'], a=[round(x, 5) for x in b['a']]) for b in m.bones], **(extra or {}))
    h = json.dumps(head, separators=(',', ':')).encode(); h += b' ' * (-(len(h) + 4) % 4); d = struct.pack('<I', len(h)) + h + b''.join(A[n].tobytes() for n in ('p', 'n', 't', 'u', 'b')) + I.tobytes(); os.makedirs(VYST, exist_ok=True); open(f'{VYST}/{m.id}.bin', 'wb').write(d); return len(A), I.size // 3, len(d)


def silueta(hi, lo, N=260):
    """Kolik obrysu jemné podoby hrubá nezakryje (0–1, nejhorší ze čtyř pohledů shora). Odhalí díl, který v hrubé síti chybí."""
    def body(o):
        me = o.data; me.calc_loop_triangles(); V = np.zeros(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', V); T_ = np.zeros(len(me.loop_triangles) * 3, np.int32); me.loop_triangles.foreach_get('vertices', T_); return V.reshape(-1, 3), T_.reshape(-1, 3)
    H, L = body(hi), body(lo); nej = 0.
    for az, el in ((35, 45), (125, 45), (215, 45), (305, 45)):
        a, e = math.radians(az), math.radians(el); d = np.array((math.cos(e) * math.cos(a), math.cos(e) * math.sin(a), math.sin(e))); r = np.array((-math.sin(a), math.cos(a), 0)); u = np.cross(d, r); P = [np.stack([V @ r, V @ u], 1) for V, _ in (H, L)]; o = P[0].min(0); s = (N - 8) / (P[0].max(0) - o).max(); M = []
        for q, (_, T_) in zip(P, (H, L)): im = np.zeros((N, N), np.uint8); X = np.round(((q - o) * s + 4) * 16).astype(np.int32); [cv2.fillConvexPoly(im, X[t], 255, cv2.LINE_8, 4) for t in T_]; M.append(im > 0)
        nej = max(nej, (M[0] & ~cv2.dilate(M[1].astype(np.uint8), np.ones((5, 5), np.uint8)).astype(bool)).sum() / max(1, M[0].sum()))
    return nej


def hotovo(m, ss=2, spp=4, ext=.05, aod=.7, qa=86, qd=84, extra=None, view=None):
    """Celý řetězec pro jeden model."""
    t0 = time.time(); hi = spoj(m.hi, 'HI'); lo = spoj(m.lo, 'LO'); hi.data.calc_loop_triangles(); n0, n1 = ocisti(lo, m); sil = silueta(hi, lo); s, ut, nc = rozvin(lo, m.tex); t1 = time.time(); o, tt = upec(hi, lo, m.tex, ss, spp, ext, None, aod, m.zem); B, W = slozit(o, m.tex, ss); kb = uloz_tex(B, m.id, qa, qd); nv, nt, nb = uloz_sit(lo, m, dict(tex=m.tex, emi=bool(o['emi'][..., 0].max() > .02), team=bool(o['rmt'][..., 2].max() > .05), **(extra or {})))
    print(f'{m.id}: jemná {len(hi.data.loop_triangles)} △, hrubá {n0}→{n1}, ven {nt} △ {nv} vrcholů, {len(m.bones)} kostí, UV {nc} ostrovů využití {ut:.2f} hustota {s:.0f} px/pole, textury {kb // 1024} kB, síť {nb // 1024} kB, čas {t1 - t0:.0f}+{sum(tt.values()):.0f} s {tt}, obrysu chybí {sil * 100:.1f} %{" POZOR: díl chybí v hrubé síti" if sil > .05 else ""}', flush=True); return hi, lo, B


def opakuj(m):
    """Pro náhled: doplní jemné díly, které hra teprve zkopíruje z jiné kosti (repeat)."""
    for src, dst, mir in m.rep:
        k = mir if isinstance(mir, tuple) else (-1 if mir else 1, 1, 1); a, d = Vector(m.bones[src]['a']), Vector(m.bones[dst]['a']); Q = C @ T(d) @ S(*k) @ T(-a) @ C.inverted()
        for o in [o for o in m.hi if o['kost'] == src]: q = o.copy(); q.data = o.data.copy(); q.data.transform(Q); [q.data.flip_normals() if Q.determinant() < 0 else None]; bpy.context.collection.objects.link(q); q['kost'] = dst; m.hi.append(q)


def nahled(path, objs, size=(720, 540), az=35, el=38, dist=None, at=None, spp=24, hdr='industrial_sunset_02_puresky', k=.8, fov=28, leti=False):
    """Rychlý náhled v Cycles (jen pro kontrolu tvaru)."""
    s = bpy.context.scene; import mathutils; co = np.concatenate([np.array([v.co for v in o.data.vertices]) for o in objs]); a, z = co.min(0), co.max(0); c = Vector((a + z) / 2) if at is None else C @ Vector(at); L = float(np.linalg.norm(z - a)); cam = bpy.data.cameras.new('c'); cam.angle = rad(fov); ob = bpy.data.objects.new('c', cam); bpy.context.collection.objects.link(ob); d = dist or L / 2 / math.tan(rad(fov) / 2) * 1.02; v = C.to_3x3() @ Vector((math.sin(rad(az)) * math.cos(rad(el)), math.sin(rad(el)), math.cos(rad(az)) * math.cos(rad(el)))); ob.location = c + v * d; ob.rotation_euler = (-v).to_track_quat('-Z', 'Y').to_euler(); s.camera = ob
    w = s.world; w.use_nodes = True; t = w.node_tree; t.nodes.clear(); e = t.nodes.new('ShaderNodeTexEnvironment'); e.image = bpy.data.images.load(f'{ZD}/hdr/{hdr}.hdr', check_existing=True); b = t.nodes.new('ShaderNodeBackground'); b.inputs[1].default_value = k; o = t.nodes.new('ShaderNodeOutputWorld'); t.links.new(e.outputs[0], b.inputs[0]); t.links.new(b.outputs[0], o.inputs[0]); li = bpy.data.lights.new('l', 'SUN'); li.energy = 3.2; li.angle = .02; li.color = (1, .86, .7); l = bpy.data.objects.new('l', li); l.rotation_euler = (rad(48), 0, rad(50)); bpy.context.collection.objects.link(l)
    g = bpy.data.meshes.new('g'); g.from_pydata([(-40, -40, 0), (40, -40, 0), (40, 40, 0), (-40, 40, 0)], [], [(0, 1, 2, 3)]); go = bpy.data.objects.new('g', g); go.location.z = float(a[2]) - .7 if leti else 0.; bpy.context.collection.objects.link(go); g.materials.append(sken('ground_grey', .25, (.7, .66, .62), .7)); s.render.resolution_x, s.render.resolution_y = size; s.cycles.samples = spp; s.cycles.use_denoising = True; s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'; s.render.image_settings.file_format = 'JPEG'; s.render.image_settings.quality = 90; s.render.filepath = path
    for q in bpy.context.scene.objects: q.hide_render = q.type == 'MESH' and q not in objs and q is not go
    bpy.ops.render.render(write_still=True); s.cycles.use_denoising = False; s.view_settings.view_transform = 'Standard'; s.view_settings.look = 'None'
    for q in (ob, l, go): bpy.data.objects.remove(q)
    for q in bpy.context.scene.objects: q.hide_render = False
