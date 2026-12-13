"""Construtor paramétrico de Rig Esquelético + Malha Anatômica Estilizada + Kit Modular em Blender 4.2."""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Any


@dataclass(frozen=True)
class BodyProfile:
    """Parâmetros anatômicos reutilizáveis por raça/arquétipo (escala para novas raças e classes)."""

    name: str
    standing_height_m: float = 1.92
    heads_proportion: float = 5.2
    shoulder_half_width: float = 0.36
    chest_half_width: float = 0.27
    chest_depth: float = 0.21
    waist_half_width: float = 0.215
    hip_half_width: float = 0.205
    arm_muscle_scale: float = 1.12
    leg_muscle_scale: float = 1.10
    head_scale: float = 1.02
    forward_hunch_y: float = -0.045
    upper_arm_drop: float = 0.29
    forearm_drop: float = 0.29
    articulated_arms: bool = False


@dataclass(frozen=True)
class CharacterSpec:
    character_id: str
    display_name: str
    body_profile: BodyProfile
    kit_preset: str = "orc_brawler"
    dominant_hand: str = "R"


ROBUST_ORC_PROFILE = BodyProfile(
    name="robust_orc",
    standing_height_m=1.92,
    heads_proportion=5.2,
    shoulder_half_width=0.36,
    chest_half_width=0.275,
    chest_depth=0.215,
    waist_half_width=0.215,
    hip_half_width=0.205,
    arm_muscle_scale=1.12,
    leg_muscle_scale=1.10,
    head_scale=1.02,
    forward_hunch_y=-0.045,
)

ORC_BRAWLER_SPEC = CharacterSpec(
    character_id="OrcBrawler",
    display_name="Orc Brawler",
    body_profile=ROBUST_ORC_PROFILE,
    kit_preset="orc_brawler",
    dominant_hand="R",
)


def _clear_scene_bpy() -> None:
    import bpy  # type: ignore[import-not-found]

    bpy.ops.wm.read_factory_settings(use_empty=True)


def _add_ellipsoid_part(
    bm: Any,
    center: tuple[float, float, float],
    radii: tuple[float, float, float],
    *,
    rot_deg: tuple[float, float, float] = (0.0, 0.0, 0.0),
    u_segs: int = 16,
    v_segs: int = 12,
    taper_z: float = 0.0,
) -> None:
    """Adiciona uma massa muscular orgânica (esferoide afinado) ao bmesh."""
    import bmesh  # type: ignore[import-not-found]
    from mathutils import Euler, Matrix, Vector  # type: ignore[import-not-found]

    ret = bmesh.ops.create_uvsphere(bm, u_segments=u_segs, v_segments=v_segs, radius=1.0)
    verts = ret["verts"]
    rx, ry, rz = radii
    rot_m = Euler(
        (math.radians(rot_deg[0]), math.radians(rot_deg[1]), math.radians(rot_deg[2])),
        "XYZ",
    ).to_matrix().to_4x4()
    trans_m = Matrix.Translation(Vector(center))
    for v in verts:
        x, y, z = v.co.x, v.co.y, v.co.z
        if taper_z != 0.0:
            s = max(0.35, 1.0 + taper_z * z)
            x *= s
            y *= s
        p = Vector((x * rx, y * ry, z * rz))
        v.co = (trans_m @ rot_m) @ p


def _add_box_panel(
    bm: Any,
    center: tuple[float, float, float],
    half_extents: tuple[float, float, float],
    *,
    rot_deg: tuple[float, float, float] = (0.0, 0.0, 0.0),
    taper_bottom_x: float = 1.0,
) -> None:
    """Adiciona um painel/placa estilizado (tabardo, fivela, placa de punho) com chanfro suave."""
    import bmesh  # type: ignore[import-not-found]
    from mathutils import Euler, Matrix, Vector  # type: ignore[import-not-found]

    ret = bmesh.ops.create_cube(bm, size=2.0)
    verts = ret["verts"]
    hx, hy, hz = half_extents
    rot_m = Euler(
        (math.radians(rot_deg[0]), math.radians(rot_deg[1]), math.radians(rot_deg[2])),
        "XYZ",
    ).to_matrix().to_4x4()
    trans_m = Matrix.Translation(Vector(center))
    for v in verts:
        x, y, z = v.co.x, v.co.y, v.co.z
        sx = taper_bottom_x if z < 0 else 1.0
        p = Vector((x * hx * sx, y * hy, z * hz))
        v.co = (trans_m @ rot_m) @ p


def _add_tapered_limb_part(
    bm: Any,
    p0: tuple[float, float, float],
    p1: tuple[float, float, float],
    r0: tuple[float, float],
    r1: tuple[float, float],
    *,
    segs: int = 16,
    rings: int = 6,
    bulge: float = 0.14,
) -> None:
    """Adiciona um segmento anatômico orgânico com ventre muscular (bulge) e tampas arredondadas."""
    from mathutils import Vector  # type: ignore[import-not-found]

    v0 = Vector(p0)
    v1 = Vector(p1)
    axis = v1 - v0
    length = axis.length
    if length < 1e-5:
        return
    z_dir = axis.normalized()
    ref = Vector((0.0, 1.0, 0.0)) if abs(z_dir.y) < 0.9 else Vector((1.0, 0.0, 0.0))
    x_dir = ref.cross(z_dir).normalized()
    y_dir = z_dir.cross(x_dir).normalized()

    ring_verts: list[list[Any]] = []
    ts = [-0.04] + [i / float(rings) for i in range(rings + 1)] + [1.04]
    for idx, t in enumerate(ts):
        tc = max(0.0, min(1.0, t))
        if idx == 0 or idx == len(ts) - 1:
            cap_scale = 0.60
        else:
            cap_scale = 1.0 + bulge * math.sin(math.pi * tc)
        rx = ((1.0 - tc) * r0[0] + tc * r1[0]) * cap_scale
        ry = ((1.0 - tc) * r0[1] + tc * r1[1]) * cap_scale
        base_pt = v0 + axis * t
        ring = []
        for s in range(segs):
            ang = 2.0 * math.pi * s / float(segs)
            pt = base_pt + x_dir * (math.cos(ang) * rx) + y_dir * (math.sin(ang) * ry)
            ring.append(bm.verts.new(pt))
        ring_verts.append(ring)

    for r in range(len(ring_verts) - 1):
        r_a = ring_verts[r]
        r_b = ring_verts[r + 1]
        for s in range(segs):
            sn = (s + 1) % segs
            bm.faces.new((r_a[s], r_a[sn], r_b[sn], r_b[s]))

    bm.faces.new(list(reversed(ring_verts[0])))
    bm.faces.new(ring_verts[-1])


def _add_strap_band(
    bm: Any,
    points: list[tuple[float, float, float]],
    *,
    width: float,
    thickness: float,
    closed: bool = False,
) -> None:
    """Constrói uma tira/faixa 3D grossa (correia, faixa de cabeça, cinto) acompanhando uma curva 3D."""
    from mathutils import Vector  # type: ignore[import-not-found]

    pts = [Vector(p) for p in points]
    n = len(pts)
    if n < 2:
        return

    center_avg = sum(pts, Vector((0.0, 0.0, 0.0))) / float(n)
    rings: list[list[Any]] = []
    for i in range(n):
        p = pts[i]
        if closed:
            p_prev = pts[(i - 1) % n]
            p_next = pts[(i + 1) % n]
            tangent = (p_next - p_prev).normalized()
        elif i == 0:
            tangent = (pts[1] - pts[0]).normalized()
        elif i == n - 1:
            tangent = (pts[-1] - pts[-2]).normalized()
        else:
            tangent = (pts[i + 1] - pts[i - 1]).normalized()

        outward = Vector((p.x - center_avg.x, p.y - center_avg.y, 0.0))
        if outward.length < 1e-4:
            outward = Vector((0.0, -1.0, 0.0))
        outward.normalize()
        binorm = tangent.cross(outward)
        if binorm.length < 1e-4:
            binorm = Vector((0.0, 0.0, 1.0))
        else:
            binorm.normalize()
        outward = binorm.cross(tangent).normalized()

        hw = width * 0.5
        ht = thickness * 0.5
        corners = [
            p + outward * ht + binorm * hw,
            p + outward * ht - binorm * hw,
            p - outward * ht - binorm * hw,
            p - outward * ht + binorm * hw,
        ]
        rings.append([bm.verts.new(c) for c in corners])

    seg_count = n if closed else (n - 1)
    for i in range(seg_count):
        ra = rings[i]
        rb = rings[(i + 1) % n]
        for k in range(4):
            kn = (k + 1) % 4
            bm.faces.new((ra[k], ra[kn], rb[kn], rb[k]))

    if not closed:
        bm.faces.new(list(reversed(rings[0])))
        bm.faces.new(rings[-1])


def _mesh_from_bmesh_bpy(
    name: str,
    bm: Any,
    material: Any,
    *,
    smooth: bool = True,
    subsurf_levels: int = 0,
    voxel_remesh_size: float | None = None,
    smooth_iterations: int = 0,
) -> Any:
    import bmesh  # type: ignore[import-not-found]
    import bpy  # type: ignore[import-not-found]

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()

    obj = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(obj)
    obj.data.materials.append(material)

    if voxel_remesh_size is not None:
        mod = obj.modifiers.new("VoxelRemesh", "REMESH")
        mod.mode = "VOXEL"
        mod.voxel_size = float(voxel_remesh_size)
        mod.use_smooth_shade = smooth
        bpy.context.view_layer.objects.active = obj
        bpy.ops.object.modifier_apply(modifier=mod.name)

    if subsurf_levels > 0:
        mod = obj.modifiers.new("Subsurf", "SUBSURF")
        mod.levels = subsurf_levels
        mod.render_levels = subsurf_levels
        bpy.context.view_layer.objects.active = obj
        bpy.ops.object.modifier_apply(modifier=mod.name)

    if smooth_iterations > 0:
        mod = obj.modifiers.new("Smooth", "SMOOTH")
        mod.factor = 0.5
        mod.iterations = smooth_iterations
        bpy.context.view_layer.objects.active = obj
        bpy.ops.object.modifier_apply(modifier=mod.name)

    if smooth:
        for poly in obj.data.polygons:
            poly.use_smooth = True

    return obj


def _build_armature_bpy(
    profile: BodyProfile,
) -> tuple[Any, dict[str, tuple[tuple[float, float, float], tuple[float, float, float], str | None]]]:
    """Cria a Armature humanoide em A-pose limpa (braços afastados do tronco -> zero vazamento de peso!)."""
    import bpy  # type: ignore[import-not-found]
    from mathutils import Vector  # type: ignore[import-not-found]

    s = profile.standing_height_m / 1.92
    sh_x = profile.shoulder_half_width
    hp_x = profile.hip_half_width
    hy = profile.forward_hunch_y

    elbow_z = (1.47 - profile.upper_arm_drop) * s
    wrist_z = elbow_z - profile.forearm_drop * s

    # A-pose aberta nos braços (ângulo natural ~30° para fora) garante separação total de pesos braço vs tronco/quadril!
    bone_defs: dict[str, tuple[tuple[float, float, float], tuple[float, float, float], str | None]] = {
        "root": ((0.0, 0.0, 0.0), (0.0, 0.0, 0.25 * s), None),
        "pelvis": ((0.0, 0.0, 0.92 * s), (0.0, 0.0, 1.07 * s), "root"),
        "spine": ((0.0, 0.0, 1.07 * s), (0.0, hy * 0.35, 1.28 * s), "pelvis"),
        "chest": ((0.0, hy * 0.35, 1.28 * s), (0.0, hy * 0.75, 1.54 * s), "spine"),
        "neck": ((0.0, hy * 0.75, 1.54 * s), (0.0, hy * 1.10, 1.65 * s), "chest"),
        "head": ((0.0, hy * 1.10, 1.65 * s), (0.0, hy * 1.18, 1.93 * s), "neck"),
        # Braço Esquerdo (+X) em A-pose clara
        "shoulder.L": ((0.14 * s, hy * 0.50, 1.48 * s), (sh_x, hy * 0.40, 1.47 * s), "chest"),
        "upper_arm.L": ((sh_x, hy * 0.40, 1.47 * s), (sh_x + 0.16 * s, 0.01 * s, elbow_z), "shoulder.L"),
        "forearm.L": ((sh_x + 0.16 * s, 0.01 * s, elbow_z), (sh_x + 0.24 * s, -0.02 * s, wrist_z), "upper_arm.L"),
        "hand.L": ((sh_x + 0.24 * s, -0.02 * s, wrist_z), (sh_x + 0.27 * s, -0.03 * s, wrist_z - 0.15 * s), "forearm.L"),
        # Braço Direito (-X, dominante) em A-pose clara
        "shoulder.R": ((-0.14 * s, hy * 0.50, 1.48 * s), (-sh_x, hy * 0.40, 1.47 * s), "chest"),
        "upper_arm.R": ((-sh_x, hy * 0.40, 1.47 * s), (-(sh_x + 0.16 * s), 0.01 * s, elbow_z), "shoulder.R"),
        "forearm.R": ((-(sh_x + 0.16 * s), 0.01 * s, elbow_z), (-(sh_x + 0.24 * s), -0.02 * s, wrist_z), "upper_arm.R"),
        "hand.R": ((-(sh_x + 0.24 * s), -0.02 * s, wrist_z), (-(sh_x + 0.27 * s), -0.03 * s, wrist_z - 0.15 * s), "forearm.R"),
        # Perna Esquerda (+X)
        "thigh.L": ((hp_x, 0.0, 0.94 * s), (hp_x + 0.04 * s, -0.02 * s, 0.54 * s), "pelvis"),
        "shin.L": ((hp_x + 0.04 * s, -0.02 * s, 0.54 * s), (hp_x + 0.05 * s, 0.02 * s, 0.14 * s), "thigh.L"),
        "foot.L": ((hp_x + 0.05 * s, 0.02 * s, 0.14 * s), (hp_x + 0.06 * s, -0.18 * s, 0.04 * s), "shin.L"),
        # Perna Direita (-X)
        "thigh.R": ((-hp_x, 0.0, 0.94 * s), (-(hp_x + 0.04 * s), -0.02 * s, 0.54 * s), "pelvis"),
        "shin.R": ((-(hp_x + 0.04 * s), -0.02 * s, 0.54 * s), (-(hp_x + 0.05 * s), 0.02 * s, 0.14 * s), "thigh.R"),
        "foot.R": ((-(hp_x + 0.05 * s), 0.02 * s, 0.14 * s), (-(hp_x + 0.06 * s), -0.18 * s, 0.04 * s), "shin.R"),
    }

    arm_data = bpy.data.armatures.new("ChassisArmature")
    arm_obj = bpy.data.objects.new("ChassisArmature", arm_data)
    bpy.context.scene.collection.objects.link(arm_obj)
    bpy.context.view_layer.objects.active = arm_obj
    bpy.ops.object.mode_set(mode="EDIT")

    ebones: dict[str, Any] = {}
    for bname, (head, tail, _parent) in bone_defs.items():
        eb = arm_data.edit_bones.new(bname)
        eb.head = Vector(head)
        eb.tail = Vector(tail)
        ebones[bname] = eb

    for bname, (_head, _tail, parent_name) in bone_defs.items():
        if parent_name is not None:
            ebones[bname].parent = ebones[parent_name]
            ebones[bname].use_connect = False

    bpy.ops.object.mode_set(mode="OBJECT")
    return arm_obj, bone_defs


def _point_segment_distance(p: Any, a: Any, b: Any) -> float:
    ab = b - a
    denom = ab.dot(ab)
    if denom < 1e-10:
        return (p - a).length
    t = max(0.0, min(1.0, (p - a).dot(ab) / denom))
    proj = a + ab * t
    return (p - proj).length


def _bind_mesh_to_armature_bpy(
    mesh_obj: Any,
    arm_obj: Any,
    bone_defs: dict[str, tuple[tuple[float, float, float], tuple[float, float, float], str | None]],
    *,
    allowed_bones: list[str] | None = None,
    rigid_bone: str | None = None,
    falloff: float = 0.075,
) -> None:
    """Vincula a malha à Armature com pesos analíticos isolados por região (zero vazamento entre tronco e membros)."""
    from mathutils import Vector  # type: ignore[import-not-found]

    mod = mesh_obj.modifiers.new("Armature", "ARMATURE")
    mod.object = arm_obj
    mesh_obj.parent = arm_obj

    if rigid_bone is not None:
        vg = mesh_obj.vertex_groups.new(name=rigid_bone)
        all_idx = [v.index for v in mesh_obj.data.vertices]
        if all_idx:
            vg.add(all_idx, 1.0, "REPLACE")
        return

    active_names = allowed_bones or [b for b in bone_defs.keys() if b != "root"]
    segs = {
        b: (Vector(bone_defs[b][0]), Vector(bone_defs[b][1]))
        for b in active_names
        if b in bone_defs
    }
    vgroups = {b: mesh_obj.vertex_groups.new(name=b) for b in segs.keys()}

    arm_bones = {"upper_arm.L", "forearm.L", "hand.L", "upper_arm.R", "forearm.R", "hand.R"}
    leg_bones = {"thigh.L", "shin.L", "foot.L", "thigh.R", "shin.R", "foot.R"}
    torso_bones = {"pelvis", "spine", "chest"}

    arm_floor = min(bone_defs[f"hand.{side}"][1][2] for side in ("L", "R")) - 0.09
    for v in mesh_obj.data.vertices:
        co = v.co
        dists: list[tuple[str, float]] = []
        is_arm_region = abs(co.x) > 0.34 and co.z > arm_floor
        for bname, (a, b) in segs.items():
            penalty = 0.0
            if bname.endswith(".L") and co.x < -0.01:
                penalty += 2.0
            elif bname.endswith(".R") and co.x > 0.01:
                penalty += 2.0
            if bname in arm_bones and not is_arm_region and not allowed_bones:
                penalty += 1.5
            if bname in leg_bones and (co.z > 1.02 or is_arm_region):
                penalty += 1.5
            if bname in torso_bones and abs(co.x) > 0.42:
                penalty += 1.5
            if bname == "head" and co.z < 1.56:
                penalty += 1.5
            d = _point_segment_distance(co, a, b) + penalty
            dists.append((bname, d))

        dists.sort(key=lambda item: item[1])
        top = dists[:3]
        d_min = top[0][1]
        weights = [(bn, math.exp(-((d - d_min) / falloff) ** 2)) for bn, d in top]
        total = sum(w for _, w in weights) or 1.0
        for bn, w in weights:
            wn = w / total
            if wn >= 0.02:
                vgroups[bn].add([v.index], wn, "REPLACE")


def _build_orc_skin_body_bpy(
    profile: BodyProfile,
    bone_defs: dict[str, tuple[tuple[float, float, float], tuple[float, float, float], str | None]],
    materials: dict[int, Any],
) -> tuple[Any, list[tuple[str, Any]]]:
    """Esculpe a pele e, para o rig articulado, os volumes independentes dos braços."""
    import bmesh  # type: ignore[import-not-found]

    s = profile.standing_height_m / 1.92
    hy = profile.forward_hunch_y
    am = profile.arm_muscle_scale
    sh_x = profile.shoulder_half_width

    bm = bmesh.new()

    # ---- Cabeça Orc (proporção 5.2 cabeças, mandíbula forte, arcada marcada, nariz orc) ----
    hs = profile.head_scale * s
    hc = (0.0, hy * 1.15, 1.77 * s)
    # Crânio principal
    _add_ellipsoid_part(bm, (0.0, hc[1] + 0.01 * s, hc[2] + 0.025 * s), (0.128 * hs, 0.145 * hs, 0.148 * hs))
    # Arcada supraorbital forte (com recuo central para os olhos aparecerem bem!)
    for sign in (-1.0, 1.0):
        _add_ellipsoid_part(
            bm,
            (sign * 0.056 * hs, hc[1] - 0.118 * hs, hc[2] + 0.048 * hs),
            (0.062 * hs, 0.042 * hs, 0.032 * hs),
            rot_deg=(0.0, -sign * 14.0, sign * 12.0),
        )
    # Maçãs do rosto largas e angulosas
    for sign in (-1.0, 1.0):
        _add_ellipsoid_part(bm, (sign * 0.088 * hs, hc[1] - 0.072 * hs, hc[2] - 0.018 * hs), (0.055 * hs, 0.064 * hs, 0.048 * hs))
    # Mandíbula pesada orc + queixo forte
    _add_ellipsoid_part(bm, (0.0, hc[1] - 0.082 * hs, hc[2] - 0.078 * hs), (0.112 * hs, 0.095 * hs, 0.058 * hs), taper_z=-0.10)
    # Nariz orc largo e curto
    _add_ellipsoid_part(bm, (0.0, hc[1] - 0.136 * hs, hc[2] - 0.008 * hs), (0.035 * hs, 0.044 * hs, 0.028 * hs))

    # ---- Pescoço grosso & Trapézio ----
    _add_tapered_limb_part(
        bm,
        (0.0, hy * 0.68, 1.49 * s),
        (0.0, hy * 1.10, 1.67 * s),
        (0.125 * s, 0.118 * s),
        (0.098 * s, 0.098 * s),
        bulge=0.06,
    )
    for sign in (-1.0, 1.0):
        _add_ellipsoid_part(
            bm,
            (sign * 0.165 * s, hy * 0.35 + 0.025 * s, 1.54 * s),
            (0.150 * s, 0.118 * s, 0.098 * s),
            rot_deg=(0.0, sign * 24.0, 0.0),
        )

    # ---- Torso largo (peitoral, costelas, dorsais/lats, abdômen; para limpo na cintura acima das calças) ----
    _add_ellipsoid_part(bm, (0.0, hy * 0.42, 1.38 * s), (profile.chest_half_width, profile.chest_depth, 0.205 * s), taper_z=0.16)
    for sign in (-1.0, 1.0):
        _add_ellipsoid_part(
            bm,
            (sign * 0.128 * s, hy * 0.56 - 0.122 * s, 1.39 * s),
            (0.138 * s, 0.098 * s, 0.098 * s),
            rot_deg=(6.0, 0.0, -sign * 14.0),
        )
        _add_ellipsoid_part(
            bm,
            (sign * 0.148 * s, hy * 0.28 + 0.115 * s, 1.38 * s),
            (0.138 * s, 0.088 * s, 0.148 * s),
            rot_deg=(-6.0, sign * 12.0, sign * 12.0),
        )
    # Abdômen & oblíquos
    _add_ellipsoid_part(bm, (0.0, hy * 0.22, 1.16 * s), (profile.waist_half_width * 1.04, 0.168 * s, 0.155 * s))
    for sign in (-1.0, 1.0):
        _add_ellipsoid_part(bm, (sign * 0.068 * s, hy * 0.22 - 0.108 * s, 1.18 * s), (0.068 * s, 0.052 * s, 0.092 * s))
    # Núcleo interno da cintura (coberto pelo cinto/calça — sem pernas verdes abaixo do quadril para zero vazamento!)
    _add_ellipsoid_part(bm, (0.0, 0.0, 1.01 * s), (profile.hip_half_width * 0.96, 0.145 * s, 0.10 * s))

    # Em rotações amplas, soldar a axila ao tórax no remesh puxa a pele do
    # bíceps para dentro do peito. Mantenha os volumes sobrepostos na junta.
    torso = bm
    arms = []
    # ---- Braços musculosos em A-pose ----
    for side, sign in (("L", 1.0), ("R", -1.0)):
        if profile.articulated_arms:
            bm = bmesh.new()
        ua_h, ua_t, _ = bone_defs[f"upper_arm.{side}"]
        fa_h, fa_t, _ = bone_defs[f"forearm.{side}"]
        ha_h, ha_t, _ = bone_defs[f"hand.{side}"]

        _add_ellipsoid_part(
            bm,
            (sign * (sh_x - 0.01 * s), hy * 0.38, 1.46 * s),
            (0.128 * s * am, 0.124 * s * am, 0.134 * s * am),
            rot_deg=(0.0, -sign * 22.0, 0.0),
        )
        _add_tapered_limb_part(bm, ua_h, ua_t, (0.102 * s * am, 0.102 * s * am), (0.084 * s * am, 0.084 * s * am), bulge=0.16)
        if profile.articulated_arms:
            center = tuple(0.46 * a + 0.54 * b for a, b in zip(ua_h, ua_t))
            _add_ellipsoid_part(
                bm, (center[0], center[1] - 0.045 * s, center[2]),
                (0.095 * s * am, 0.089 * s * am, 0.154 * s * am), rot_deg=(0, -sign * 24, 0),
            )
            _add_ellipsoid_part(bm, ua_t, (0.095 * s * am,) * 3)
        _add_tapered_limb_part(bm, fa_h, fa_t, (0.090 * s * am, 0.090 * s * am), (0.068 * s * am, 0.066 * s * am), bulge=0.14)
        fist_c = (
            0.48 * ha_h[0] + 0.52 * ha_t[0],
            0.48 * ha_h[1] + 0.52 * ha_t[1],
            0.48 * ha_h[2] + 0.52 * ha_t[2],
        )
        _add_ellipsoid_part(bm, fist_c, (0.076 * s * am, 0.084 * s * am, 0.088 * s * am))
        # Polegar fechado na frente do punho
        _add_ellipsoid_part(
            bm,
            (fist_c[0] - sign * 0.048 * s, fist_c[1] - 0.048 * s, fist_c[2] + 0.015 * s),
            (0.032 * s * am, 0.038 * s * am, 0.042 * s * am),
        )

        if profile.articulated_arms:
            arm = _mesh_from_bmesh_bpy(
                f"OrcArm_{side}", bm, materials[1], smooth=True, voxel_remesh_size=0.012, smooth_iterations=3,
            )
            arms.append((side, arm))

    skin_obj = _mesh_from_bmesh_bpy(
        "OrcSkinBody",
        torso,
        materials[1],  # skin_body
        smooth=True,
        voxel_remesh_size=0.016,
        smooth_iterations=3,
    )

    # Slot `hand_front_skin` (id=13) nos polígonos do punho/mão direita dominante
    front_skin = dict(arms).get("R", skin_obj)
    front_skin.data.materials.append(materials[13])
    ha_r_h, _, _ = bone_defs["hand.R"]
    for poly in front_skin.data.polygons:
        c = poly.center
        if c.x < -(sh_x + 0.18 * s) and c.z < ha_r_h[2] + 0.04 * s:
            poly.material_index = 1

    return skin_obj, arms


def _build_orc_brawler_kit_bpy(
    profile: BodyProfile,
    bone_defs: dict[str, tuple[tuple[float, float, float], tuple[float, float, float], str | None]],
    materials: dict[int, Any],
    arm_obj: Any,
) -> list[Any]:
    """Constrói peças modulares esculpidas do `Orc Brawler` (sem anéis soltos, rosto legível, assimetria real)."""
    import bmesh  # type: ignore[import-not-found]

    s = profile.standing_height_m / 1.92
    hy = profile.forward_hunch_y
    hs = profile.head_scale * s
    hc = (0.0, hy * 1.15, 1.77 * s)
    am = profile.arm_muscle_scale
    lm = profile.leg_muscle_scale

    kit_objs: list[Any] = []

    # 1. Orelhas pontudas Orc
    bm_ears = bmesh.new()
    for sign in (-1.0, 1.0):
        _add_tapered_limb_part(
            bm_ears,
            (sign * 0.115 * hs, hc[1] + 0.012 * hs, hc[2] + 0.010 * hs),
            (sign * 0.205 * hs, hc[1] + 0.062 * hs, hc[2] + 0.052 * hs),
            (0.022 * hs, 0.032 * hs),
            (0.006 * hs, 0.008 * hs),
            segs=10,
            rings=3,
            bulge=0.05,
        )
    ears_obj = _mesh_from_bmesh_bpy("OrcEars", bm_ears, materials[1], subsurf_levels=1)
    _bind_mesh_to_armature_bpy(ears_obj, arm_obj, bone_defs, rigid_bone="head")
    kit_objs.append(ears_obj)

    # 2. Olhos ferozes sob a arcada + sulco da boca/snarl + presas marfim proeminentes
    bm_eyes_tusks = bmesh.new()
    for sign in (-1.0, 1.0):
        # Olho estreito e feroz (sem aspecto cartunesco!)
        _add_ellipsoid_part(
            bm_eyes_tusks,
            (sign * 0.052 * hs, hc[1] - 0.144 * hs, hc[2] + 0.012 * hs),
            (0.023 * hs, 0.018 * hs, 0.012 * hs),
            rot_deg=(0.0, sign * 10.0, 0.0),
            u_segs=10,
            v_segs=8,
        )
        # Presas inferiores fortes e nítidas
        _add_tapered_limb_part(
            bm_eyes_tusks,
            (sign * 0.054 * hs, hc[1] - 0.155 * hs, hc[2] - 0.092 * hs),
            (sign * 0.066 * hs, hc[1] - 0.184 * hs, hc[2] - 0.024 * hs),
            (0.019 * hs, 0.020 * hs),
            (0.006 * hs, 0.006 * hs),
            segs=10,
            rings=3,
            bulge=0.06,
        )
    eyes_tusks_obj = _mesh_from_bmesh_bpy("OrcTusksAndEyes", bm_eyes_tusks, materials[10])
    _bind_mesh_to_armature_bpy(eyes_tusks_obj, arm_obj, bone_defs, rigid_bone="head")
    kit_objs.append(eyes_tusks_obj)

    bm_pupils = bmesh.new()
    for sign in (-1.0, 1.0):
        # Pupila focada
        _add_ellipsoid_part(
            bm_pupils,
            (sign * 0.052 * hs, hc[1] - 0.158 * hs, hc[2] + 0.012 * hs),
            (0.010 * hs, 0.010 * hs, 0.010 * hs),
            u_segs=8,
            v_segs=6,
        )
    # Linha da boca/snarl escura entre as presas (garante leitura facial orc a 1x!)
    _add_ellipsoid_part(
        bm_pupils,
        (0.0, hc[1] - 0.158 * hs, hc[2] - 0.062 * hs),
        (0.064 * hs, 0.020 * hs, 0.015 * hs),
        u_segs=10,
        v_segs=6,
    )
    pupils_obj = _mesh_from_bmesh_bpy("OrcFaceDetails", bm_pupils, materials[14])
    _bind_mesh_to_armature_bpy(pupils_obj, arm_obj, bone_defs, rigid_bone="head")
    kit_objs.append(pupils_obj)

    # 2b. Cicatriz assimétrica APENAS sobre o olho DIREITO (-X) (prova de zero flipX!)
    bm_scar = bmesh.new()
    _add_strap_band(
        bm_scar,
        [
            (-0.042 * hs, hc[1] - 0.146 * hs, hc[2] + 0.056 * hs),
            (-0.058 * hs, hc[1] - 0.156 * hs, hc[2] + 0.008 * hs),
            (-0.072 * hs, hc[1] - 0.146 * hs, hc[2] - 0.044 * hs),
        ],
        width=0.016 * hs,
        thickness=0.010 * hs,
    )
    scar_obj = _mesh_from_bmesh_bpy("OrcEyeScarRight", bm_scar, materials[2])
    _bind_mesh_to_armature_bpy(scar_obj, arm_obj, bone_defs, rigid_bone="head")
    kit_objs.append(scar_obj)

    # 3. Faixa marcial carmesim justa na testa (zero folga!) + caudas assimétricas à ESQUERDA (+X)
    bm_hb = bmesh.new()
    hb_ring: list[tuple[float, float, float]] = []
    for i in range(24):
        ang = 2.0 * math.pi * i / 24.0
        px = math.cos(ang) * 0.122 * hs
        py = hc[1] + 0.008 * hs + math.sin(ang) * 0.140 * hs
        pz = hc[2] + 0.075 * hs - 0.010 * hs * math.sin(ang)
        hb_ring.append((px, py, pz))
    _add_strap_band(bm_hb, hb_ring, width=0.048 * hs, thickness=0.022 * hs, closed=True)
    # Nó atrás-esquerda + duas fitas assimétricas esvoaçantes
    _add_ellipsoid_part(bm_hb, (0.090 * hs, hc[1] + 0.135 * hs, hc[2] + 0.062 * hs), (0.032 * hs, 0.032 * hs, 0.032 * hs))
    _add_strap_band(
        bm_hb,
        [
            (0.092 * hs, hc[1] + 0.135 * hs, hc[2] + 0.058 * hs),
            (0.155 * hs, hc[1] + 0.178 * hs, hc[2] - 0.012 * hs),
            (0.205 * hs, hc[1] + 0.200 * hs, hc[2] - 0.095 * hs),
            (0.232 * hs, hc[1] + 0.192 * hs, hc[2] - 0.172 * hs),
        ],
        width=0.040 * hs,
        thickness=0.015 * hs,
    )
    _add_strap_band(
        bm_hb,
        [
            (0.084 * hs, hc[1] + 0.138 * hs, hc[2] + 0.048 * hs),
            (0.128 * hs, hc[1] + 0.198 * hs, hc[2] - 0.040 * hs),
            (0.156 * hs, hc[1] + 0.230 * hs, hc[2] - 0.130 * hs),
        ],
        width=0.032 * hs,
        thickness=0.013 * hs,
    )
    hb_obj = _mesh_from_bmesh_bpy("OrcHeadband", bm_hb, materials[2], subsurf_levels=1)
    _bind_mesh_to_armature_bpy(hb_obj, arm_obj, bone_defs, rigid_bone="head")
    kit_objs.append(hb_obj)

    # 4. Topete / rabo-de-cavalo tribal escuro compacto (não estoura altura 5.2 cabeças!)
    bm_hair = bmesh.new()
    _add_ellipsoid_part(bm_hair, (0.0, hc[1] + 0.035 * hs, hc[2] + 0.148 * hs), (0.062 * hs, 0.068 * hs, 0.038 * hs))
    _add_tapered_limb_part(
        bm_hair,
        (0.0, hc[1] + 0.045 * hs, hc[2] + 0.158 * hs),
        (0.0, hc[1] + 0.150 * hs, hc[2] + 0.205 * hs),
        (0.044 * hs, 0.044 * hs),
        (0.052 * hs, 0.048 * hs),
        bulge=0.18,
    )
    _add_tapered_limb_part(
        bm_hair,
        (0.0, hc[1] + 0.150 * hs, hc[2] + 0.205 * hs),
        (0.015 * hs, hc[1] + 0.235 * hs, hc[2] + 0.080 * hs),
        (0.050 * hs, 0.046 * hs),
        (0.016 * hs, 0.020 * hs),
        bulge=0.16,
    )
    hair_obj = _mesh_from_bmesh_bpy("OrcTopknot", bm_hair, materials[11], subsurf_levels=1)
    _bind_mesh_to_armature_bpy(hair_obj, arm_obj, bone_defs, rigid_bone="head")
    kit_objs.append(hair_obj)

    # 5. Arnês assimétrico de couro escuro (folga limpa sobre o peitoral/costas; ombro direito nu!)
    bm_harness = bmesh.new()
    _add_strap_band(
        bm_harness,
        [
            (0.24 * s, hy * 0.42 - 0.135 * s, 1.54 * s),
            (0.14 * s, hy * 0.54 - 0.248 * s, 1.43 * s),
            (0.01 * s, hy * 0.48 - 0.258 * s, 1.31 * s),
            (-0.12 * s, hy * 0.34 - 0.230 * s, 1.18 * s),
            (-0.22 * s, hy * 0.15 - 0.178 * s, 1.06 * s),
        ],
        width=0.098 * s,
        thickness=0.036 * s,
    )
    _add_strap_band(
        bm_harness,
        [
            (0.24 * s, hy * 0.42 + 0.135 * s, 1.54 * s),
            (0.13 * s, hy * 0.30 + 0.230 * s, 1.42 * s),
            (0.01 * s, hy * 0.25 + 0.235 * s, 1.30 * s),
            (-0.12 * s, hy * 0.18 + 0.208 * s, 1.17 * s),
            (-0.22 * s, hy * 0.08 + 0.172 * s, 1.06 * s),
        ],
        width=0.098 * s,
        thickness=0.036 * s,
    )
    # Pequena proteção de couro leve APENAS no ombro esquerdo (+X)
    _add_ellipsoid_part(
        bm_harness,
        (0.275 * s, hy * 0.40, 1.54 * s),
        (0.132 * s, 0.152 * s, 0.064 * s),
        rot_deg=(0.0, 26.0, 0.0),
    )
    harness_obj = _mesh_from_bmesh_bpy("OrcLeatherHarness", bm_harness, materials[3], subsurf_levels=1)
    _bind_mesh_to_armature_bpy(harness_obj, arm_obj, bone_defs, allowed_bones=["chest", "spine", "pelvis", "shoulder.L"])
    kit_objs.append(harness_obj)

    bm_hbuckle = bmesh.new()
    _add_box_panel(bm_hbuckle, (0.03 * s, hy * 0.48 - 0.270 * s, 1.33 * s), (0.056 * s, 0.022 * s, 0.062 * s), rot_deg=(0.0, 0.0, -4.0))
    _add_ellipsoid_part(bm_hbuckle, (0.30 * s, hy * 0.40 - 0.03 * s, 1.58 * s), (0.030 * s, 0.030 * s, 0.020 * s))
    hbuckle_obj = _mesh_from_bmesh_bpy("OrcHarnessIron", bm_hbuckle, materials[5], subsurf_levels=1)
    _bind_mesh_to_armature_bpy(hbuckle_obj, arm_obj, bone_defs, allowed_bones=["chest", "shoulder.L"])
    kit_objs.append(hbuckle_obj)

    bm_chest_strap = bmesh.new()
    cs_pts = [
        (math.cos(2 * math.pi * i / 22) * 0.255 * s, hy * 0.28 + math.sin(2 * math.pi * i / 22) * 0.205 * s, 1.21 * s)
        for i in range(22)
    ]
    _add_strap_band(bm_chest_strap, cs_pts, width=0.050 * s, thickness=0.028 * s, closed=True)
    chest_strap_obj = _mesh_from_bmesh_bpy("OrcWarmChestStrap", bm_chest_strap, materials[4], subsurf_levels=1)
    _bind_mesh_to_armature_bpy(chest_strap_obj, arm_obj, bone_defs, allowed_bones=["spine", "chest"])
    kit_objs.append(chest_strap_obj)

    # 6. Cinturão de lutador + ponta do cinto pendendo APENAS do lado direito (-X) + fivela forjada + tabardo carmesim
    bm_belt = bmesh.new()
    belt_pts = [
        (math.cos(2 * math.pi * i / 24) * 0.260 * s, math.sin(2 * math.pi * i / 24) * 0.204 * s, 1.02 * s)
        for i in range(24)
    ]
    _add_strap_band(bm_belt, belt_pts, width=0.145 * s, thickness=0.044 * s, closed=True)
    # Ponta assimétrica do cinto pendendo apenas no lado direito (-X) da frente!
    _add_box_panel(
        bm_belt,
        (-0.145 * s, -0.215 * s, 0.85 * s),
        (0.036 * s, 0.020 * s, 0.125 * s),
        rot_deg=(6.0, 6.0, 0.0),
        taper_bottom_x=0.72,
    )
    for sign in (-1.0, 1.0):
        _add_box_panel(bm_belt, (sign * 0.275 * s, 0.01 * s, 0.94 * s), (0.042 * s, 0.098 * s, 0.095 * s))
    belt_obj = _mesh_from_bmesh_bpy("OrcWarBelt", bm_belt, materials[3], subsurf_levels=1)
    _bind_mesh_to_armature_bpy(belt_obj, arm_obj, bone_defs, allowed_bones=["pelvis", "spine"])
    kit_objs.append(belt_obj)

    bm_buckle = bmesh.new()
    _add_box_panel(bm_buckle, (0.0, -0.222 * s, 1.02 * s), (0.092 * s, 0.032 * s, 0.082 * s))
    buckle_obj = _mesh_from_bmesh_bpy("OrcBeltBuckle", bm_buckle, materials[5], subsurf_levels=1)
    _bind_mesh_to_armature_bpy(buckle_obj, arm_obj, bone_defs, rigid_bone="pelvis")
    kit_objs.append(buckle_obj)

    bm_steel_trim = bmesh.new()
    _add_box_panel(bm_steel_trim, (0.0, -0.244 * s, 1.02 * s), (0.048 * s, 0.018 * s, 0.044 * s))
    steel_trim_obj = _mesh_from_bmesh_bpy("OrcBeltStud", bm_steel_trim, materials[6], subsurf_levels=1)
    _bind_mesh_to_armature_bpy(steel_trim_obj, arm_obj, bone_defs, rigid_bone="pelvis")
    kit_objs.append(steel_trim_obj)

    # Painéis planos de tabardo carmesim (frente e costas, zero aspecto "ovo"!)
    bm_sash = bmesh.new()
    _add_box_panel(bm_sash, (0.0, -0.195 * s, 0.80 * s), (0.115 * s, 0.024 * s, 0.165 * s), rot_deg=(6.0, 0.0, 0.0), taper_bottom_x=0.84)
    _add_box_panel(bm_sash, (0.0, 0.192 * s, 0.81 * s), (0.130 * s, 0.024 * s, 0.150 * s), rot_deg=(-6.0, 0.0, 0.0), taper_bottom_x=0.88)
    sash_ring = [
        (math.cos(2 * math.pi * i / 22) * 0.255 * s, math.sin(2 * math.pi * i / 22) * 0.200 * s, 1.095 * s)
        for i in range(22)
    ]
    _add_strap_band(bm_sash, sash_ring, width=0.048 * s, thickness=0.030 * s, closed=True)
    sash_obj = _mesh_from_bmesh_bpy("OrcCrimsonSash", bm_sash, materials[2], subsurf_levels=1)
    _bind_mesh_to_armature_bpy(sash_obj, arm_obj, bone_defs, allowed_bones=["pelvis", "spine"])
    kit_objs.append(sash_obj)

    # 7. Ataduras/faixas justas de combate no antebraço e punho (manga contínua + nervuras sutis, SEM anéis soltos!)
    for side, sign, wrap_mid, iron_mid in (("L", 1.0, 8, 5), ("R", -1.0, 9, 12)):
        fa_h, fa_t, _ = bone_defs[f"forearm.{side}"]
        ha_h, ha_t, _ = bone_defs[f"hand.{side}"]
        bm_wrap = bmesh.new()
        # Manga contínua justa do meio do antebraço até o punho
        p_start = tuple(fa_h[j] * 0.72 + fa_t[j] * 0.28 for j in range(3))
        p_end = tuple(fa_t[j] * 0.80 + ha_t[j] * 0.20 for j in range(3))
        _add_tapered_limb_part(
            bm_wrap,
            p_start,
            p_end,
            (0.094 * s * am, 0.094 * s * am),
            (0.078 * s * am, 0.076 * s * am),
            segs=16,
            rings=8,
            bulge=0.08,
        )
        # 3 dobras sutis de faixa (baixo relevo +0.007m, integradas à manga!)
        for k in range(3):
            t0 = 0.34 + k * 0.20
            t1 = t0 + 0.11
            q0 = tuple(fa_h[j] * (1.0 - t0) + fa_t[j] * t0 for j in range(3))
            q1 = tuple(fa_h[j] * (1.0 - t1) + fa_t[j] * t1 for j in range(3))
            r_b = (0.098 - k * 0.004) * s * am
            _add_tapered_limb_part(bm_wrap, q0, q1, (r_b, r_b), (r_b * 0.97, r_b * 0.97), segs=16, rings=2, bulge=0.04)
        # Faixa cruzando o dorso/palma da mão
        hand_mid = tuple(0.55 * ha_h[j] + 0.45 * ha_t[j] for j in range(3))
        _add_ellipsoid_part(bm_wrap, hand_mid, (0.082 * s * am, 0.088 * s * am, 0.068 * s * am))
        wrap_obj = _mesh_from_bmesh_bpy(
            f"OrcHandwrap_{side}",
            bm_wrap,
            materials[wrap_mid],
            voxel_remesh_size=0.012,
            smooth_iterations=2,
        )
        _bind_mesh_to_armature_bpy(wrap_obj, arm_obj, bone_defs, allowed_bones=[f"forearm.{side}", f"hand.{side}"])
        kit_objs.append(wrap_obj)

        # Placa de punho (`cestus`) encaixada nos nós dos dedos + guarda de antebraço
        bm_cestus = bmesh.new()
        knuckle_c = (
            hand_mid[0] + sign * 0.036 * s * am,
            hand_mid[1] - 0.040 * s * am,
            hand_mid[2] - 0.020 * s * am,
        )
        _add_box_panel(bm_cestus, knuckle_c, (0.042 * s * am, 0.058 * s * am, 0.056 * s * am), rot_deg=(0.0, 0.0, sign * 20.0))
        guard_scale = 1.18 if side == "R" else 0.92
        fa_mid = tuple(0.45 * fa_h[j] + 0.55 * fa_t[j] for j in range(3))
        _add_box_panel(
            bm_cestus,
            (fa_mid[0] + sign * 0.066 * s * am, fa_mid[1] + 0.010 * s, fa_mid[2]),
            (0.034 * s * guard_scale, 0.064 * s * guard_scale, 0.105 * s * guard_scale),
            rot_deg=(0.0, -sign * 14.0, 0.0),
        )
        cestus_obj = _mesh_from_bmesh_bpy(f"OrcCestusIron_{side}", bm_cestus, materials[iron_mid], subsurf_levels=1)
        _bind_mesh_to_armature_bpy(cestus_obj, arm_obj, bone_defs, allowed_bones=[f"forearm.{side}", f"hand.{side}"])
        kit_objs.append(cestus_obj)

        # Pinos de aço curtos nos nós dos dedos
        bm_studs = bmesh.new()
        for dz in (-0.028, 0.0, 0.028):
            _add_ellipsoid_part(
                bm_studs,
                (knuckle_c[0] + sign * 0.030 * s, knuckle_c[1] - 0.032 * s, knuckle_c[2] + dz * s),
                (0.016 * s, 0.016 * s, 0.015 * s),
                u_segs=8,
                v_segs=6,
            )
        studs_obj = _mesh_from_bmesh_bpy(f"OrcKnuckleStuds_{side}", bm_studs, materials[6])
        _bind_mesh_to_armature_bpy(studs_obj, arm_obj, bone_defs, rigid_bone=f"hand.{side}")
        kit_objs.append(studs_obj)

    # 8. Calça rústica de combate contínua (voxel remesh limpo, sem pele vazando!)
    bm_pants = bmesh.new()
    _add_ellipsoid_part(bm_pants, (0.0, 0.0, 0.93 * s), (profile.hip_half_width * 1.24, 0.190 * s, 0.155 * s))
    for side in ("L", "R"):
        th_h, th_t, _ = bone_defs[f"thigh.{side}"]
        sh_h, sh_t, _ = bone_defs[f"shin.{side}"]
        _add_tapered_limb_part(bm_pants, th_h, th_t, (0.150 * s * lm, 0.150 * s * lm), (0.122 * s * lm, 0.122 * s * lm), bulge=0.16)
        sh_mid = tuple(0.45 * sh_h[j] + 0.55 * sh_t[j] for j in range(3))
        _add_tapered_limb_part(bm_pants, sh_h, sh_mid, (0.115 * s * lm, 0.115 * s * lm), (0.095 * s * lm, 0.095 * s * lm), bulge=0.05)
    pants_obj = _mesh_from_bmesh_bpy(
        "OrcFighterPants",
        bm_pants,
        materials[7],
        voxel_remesh_size=0.016,
        smooth_iterations=2,
    )
    _bind_mesh_to_armature_bpy(pants_obj, arm_obj, bone_defs, allowed_bones=["pelvis", "thigh.L", "thigh.R", "shin.L", "shin.R"])
    kit_objs.append(pants_obj)

    # Joelheiras de couro quente
    bm_knees = bmesh.new()
    for side in ("L", "R"):
        th_t = bone_defs[f"thigh.{side}"][1]
        _add_ellipsoid_part(bm_knees, (th_t[0], th_t[1] - 0.052 * s, th_t[2]), (0.094 * s * lm, 0.088 * s * lm, 0.072 * s * lm))
    knees_obj = _mesh_from_bmesh_bpy("OrcKneeGuards", bm_knees, materials[4], subsurf_levels=1)
    _bind_mesh_to_armature_bpy(knees_obj, arm_obj, bone_defs, allowed_bones=["thigh.L", "thigh.R", "shin.L", "shin.R"])
    kit_objs.append(knees_obj)

    # 9. Botas pesadas com cano dobrado e biqueira de ferro
    bm_boots = bmesh.new()
    bm_cuffs = bmesh.new()
    bm_toes = bmesh.new()
    for side in ("L", "R"):
        sh_h, sh_t, _ = bone_defs[f"shin.{side}"]
        ft_h, ft_t, _ = bone_defs[f"foot.{side}"]
        cuff_top = tuple(0.62 * sh_h[j] + 0.38 * sh_t[j] for j in range(3))
        cuff_bot = tuple(0.45 * sh_h[j] + 0.55 * sh_t[j] for j in range(3))
        _add_tapered_limb_part(bm_boots, cuff_bot, sh_t, (0.112 * s * lm, 0.115 * s * lm), (0.096 * s * lm, 0.102 * s * lm), bulge=0.10)
        _add_tapered_limb_part(bm_cuffs, cuff_top, cuff_bot, (0.125 * s * lm, 0.128 * s * lm), (0.120 * s * lm, 0.122 * s * lm), bulge=0.12)
        sole_c = (
            0.45 * ft_h[0] + 0.55 * ft_t[0],
            0.45 * ft_h[1] + 0.55 * ft_t[1],
            0.068 * s,
        )
        _add_ellipsoid_part(bm_boots, sole_c, (0.100 * s * lm, 0.165 * s * lm, 0.070 * s * lm))
        _add_ellipsoid_part(
            bm_toes,
            (ft_t[0], ft_t[1] - 0.042 * s, 0.062 * s),
            (0.086 * s * lm, 0.080 * s * lm, 0.056 * s * lm),
        )

    boots_obj = _mesh_from_bmesh_bpy("OrcHeavyBoots", bm_boots, materials[3], subsurf_levels=1)
    _bind_mesh_to_armature_bpy(boots_obj, arm_obj, bone_defs, allowed_bones=["shin.L", "shin.R", "foot.L", "foot.R"])
    kit_objs.append(boots_obj)

    cuffs_obj = _mesh_from_bmesh_bpy("OrcBootCuffs", bm_cuffs, materials[4], subsurf_levels=1)
    _bind_mesh_to_armature_bpy(cuffs_obj, arm_obj, bone_defs, allowed_bones=["shin.L", "shin.R"])
    kit_objs.append(cuffs_obj)

    toes_obj = _mesh_from_bmesh_bpy("OrcBootToecaps", bm_toes, materials[5])
    _bind_mesh_to_armature_bpy(toes_obj, arm_obj, bone_defs, rigid_bone=None, allowed_bones=["foot.L", "foot.R"])
    kit_objs.append(toes_obj)

    return kit_objs


def build_character_scene_bpy(
    spec: CharacterSpec,
    *,
    materials: dict[int, Any],
) -> tuple[Any, list[Any]]:
    """Monta a Armature completa + corpo esculpido + kit modular do personagem dentro do Blender."""
    arm_obj, bone_defs = _build_armature_bpy(spec.body_profile)
    skin_obj, arms = _build_orc_skin_body_bpy(spec.body_profile, bone_defs, materials)
    _bind_mesh_to_armature_bpy(skin_obj, arm_obj, bone_defs)
    # Dual quaternion evita a perda de volume na dobra do cotovelo e na rotação do ombro.
    for side, arm in arms:
        _bind_mesh_to_armature_bpy(
            arm, arm_obj, bone_defs,
            allowed_bones=[f"upper_arm.{side}", f"forearm.{side}", f"hand.{side}"],
        )
        arm.modifiers["Armature"].use_deform_preserve_volume = True

    kit_objs = _build_orc_brawler_kit_bpy(spec.body_profile, bone_defs, materials, arm_obj)
    all_meshes = [skin_obj, *(arm for _, arm in arms), *kit_objs]
    return arm_obj, all_meshes
