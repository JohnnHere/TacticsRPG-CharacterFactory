"""Câmera 2.5D tática (37.5 deg), luz topo-esquerda travada na tela e render multi-passe (Cycles CPU)."""

from __future__ import annotations

import math
from dataclasses import dataclass
from pathlib import Path
from typing import Any

from pixel_here.chassis3d.materials import MATERIAL_SPECS, MaterialSpec

# Convenção TacticsRPG (`UnitView.DirectionNames`):
# Personagem modelado olhando para -Y, câmera fixa em -Y olhando para +Y:
# - front_r (SE): +40 deg (vira frente para baixo-direita da tela)
# - front_l (SW): -40 deg (vira frente para baixo-esquerda da tela)
# - back_r  (NE): +140 deg (mostra costas virado para cima-direita da tela)
# - back_l  (NW): -140 deg (mostra costas virado para cima-esquerda da tela)
VIEW_YAWS_DEG: dict[str, float] = {
    "front_r": 28.0,
    "front_l": -28.0,
    "back_r": 152.0,
    "back_l": -152.0,
}


@dataclass(frozen=True)
class CameraRigSpec:
    pitch_deg: float = 37.5
    lens_mm: float = 78.0
    sensor_width_mm: float = 36.0
    render_size: int = 512
    target_standing_height_px: float = 474.0  # ~118.5 px em 128x128 (faixa Robusto 116-122 px)
    target_ground_y_px: float = 504.0  # groundY = 126 * 4 em 512x512
    cel_samples: int = 16
    ao_distance: float = 0.24
    # Direção de luz fixa em ESPAÇO DE CÂMERA: topo-esquerda ~45° (X<0 = esquerda, Y>0 = cima, Z>0 = frente da câmera)
    screen_light_dir: tuple[float, float, float] = (-0.64, 0.62, 0.45)


def srgb_channel_to_linear(c: float) -> float:
    if c <= 0.04045:
        return c / 12.92
    return ((c + 0.055) / 1.055) ** 2.4


def srgb_rgb_to_linear_rgba(rgb: tuple[int, int, int]) -> tuple[float, float, float, float]:
    return (
        srgb_channel_to_linear(rgb[0] / 255.0),
        srgb_channel_to_linear(rgb[1] / 255.0),
        srgb_channel_to_linear(rgb[2] / 255.0),
        1.0,
    )


def setup_render_engine_bpy(spec: CameraRigSpec) -> None:
    """Configura Cycles CPU determinístico com zero bounces, zero color grading e transparência limpa."""
    import bpy  # type: ignore[import-not-found]

    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.use_denoising = False
    scene.cycles.use_adaptive_sampling = False
    scene.cycles.max_bounces = 0
    scene.cycles.diffuse_bounces = 0
    scene.cycles.glossy_bounces = 0
    scene.cycles.transmission_bounces = 0
    scene.cycles.transparent_max_bounces = 2
    scene.cycles.samples = spec.cel_samples
    scene.cycles.pixel_filter_type = "BOX"
    scene.cycles.filter_width = 0.75

    scene.render.resolution_x = spec.render_size
    scene.render.resolution_y = spec.render_size
    scene.render.resolution_percentage = 100
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.image_settings.color_depth = "8"
    scene.render.image_settings.compression = 15

    # Standard sRGB fiel sem Filmic/AgX distorcendo a paleta do TacticsRPG!
    scene.view_settings.view_transform = "Standard"
    scene.view_settings.look = "None"
    scene.view_settings.exposure = 0.0
    scene.view_settings.gamma = 1.0
    scene.sequencer_colorspace_settings.name = "sRGB"


def setup_camera_and_light_bpy(
    standing_height_world: float,
    spec: CameraRigSpec,
) -> tuple[Any, dict[str, float]]:
    """Cria câmera 2.5D calibrada em `pitch=37.5°` para cravar altura útil e `groundY=504` em `512×512`."""
    import bpy  # type: ignore[import-not-found]
    from mathutils import Vector  # type: ignore[import-not-found]

    scene = bpy.context.scene
    pitch = math.radians(spec.pitch_deg)
    half_fov = math.atan((spec.sensor_width_mm * 0.5) / spec.lens_mm)
    tan_half = math.tan(half_fov)

    # Em perspectiva com pitch `p`, a projeção vertical aparente de um eixo vertical `H` é ~ `H * cos(p)`.
    # Escolhemos o alvo Z_target e distância D de modo que:
    # - Z = 0 projete em target_ground_y_px (504 / 512)
    # - Z = standing_height_world projete em target_ground_y_px - target_standing_height_px (~30 / 512)
    H = max(standing_height_world, 0.5)
    cos_p = math.cos(pitch)
    sin_p = math.sin(pitch)

    # Coordenada vertical normalizada na imagem: ndc_y in [-1, +1] (+1 = topo, -1 = base)
    ndc_ground = 1.0 - 2.0 * (spec.target_ground_y_px / float(spec.render_size))
    ndc_top = 1.0 - 2.0 * ((spec.target_ground_y_px - spec.target_standing_height_px) / float(spec.render_size))

    # Aproximação exata para câmera olhando do eixo -Y em (0, -D*cos_p, Z_t + D*sin_p) para (0, 0, Z_t):
    # Um ponto (0, 0, z) tem deslocamento vertical na câmera dy_cam = (z - Z_t)*cos_p
    # e profundidade depth_cam = D + (z - Z_t)*sin_p.
    # Queremos: dy_cam / (depth_cam * tan_half) = ndc(z) para z=0 e z=H.
    # Sistema linear 2x2 em (D, Z_t):
    # z=0:  -Z_t*cos_p = ndc_g * tan_half * (D - Z_t*sin_p)
    # z=H:  (H - Z_t)*cos_p = ndc_t * tan_half * (D + (H - Z_t)*sin_p)
    kg = ndc_ground * tan_half
    kt = ndc_top * tan_half
    # Da eq 1: Z_t * (kg*sin_p - cos_p) = kg * D  => Z_t = alpha * D
    denom1 = kg * sin_p - cos_p
    alpha = kg / denom1
    # Substituindo na eq 2:
    # H*(cos_p - kt*sin_p) = D * (kt + alpha*(cos_p - kt*sin_p))
    coeff_h = cos_p - kt * sin_p
    D = (H * coeff_h) / (kt + alpha * coeff_h)
    Z_t = alpha * D

    cam_data = bpy.data.cameras.new("TacticsCam25D")
    cam_data.type = "PERSP"
    cam_data.lens = spec.lens_mm
    cam_data.sensor_width = spec.sensor_width_mm
    cam_data.clip_start = 0.1
    cam_data.clip_end = 100.0

    cam_obj = bpy.data.objects.new("TacticsCam25D", cam_data)
    scene.collection.objects.link(cam_obj)
    cam_pos = Vector((0.0, -D * cos_p, Z_t + D * sin_p))
    target_pos = Vector((0.0, 0.0, Z_t))
    cam_obj.location = cam_pos
    direction = target_pos - cam_pos
    cam_obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    scene.camera = cam_obj

    # Luz direcional auxiliar parentada à câmera (topo-esquerda 45° no espaço da câmera)
    light_data = bpy.data.lights.new("ScreenTopLeftSun", type="SUN")
    light_data.energy = 3.0
    light_obj = bpy.data.objects.new("ScreenTopLeftSun", light_data)
    scene.collection.objects.link(light_obj)
    light_obj.parent = cam_obj
    lx, ly, lz = spec.screen_light_dir
    light_dir = Vector((-lx, -ly, -lz)).normalized()
    light_obj.rotation_euler = light_dir.to_track_quat("-Z", "Y").to_euler()

    depth_min = max(0.5, D - H * 1.15)
    depth_max = D + H * 1.15
    cam_meta = {
        "distance": round(D, 4),
        "target_z": round(Z_t, 4),
        "depth_min": round(depth_min, 4),
        "depth_max": round(depth_max, 4),
        "pitch_deg": spec.pitch_deg,
        "lens_mm": spec.lens_mm,
    }
    return cam_obj, cam_meta


def refine_camera_framing_on_meshes_bpy(
    cam_obj: Any,
    mesh_objects: list[Any],
    spec: CameraRigSpec,
    *,
    iterations: int = 5,
) -> dict[str, float]:
    """Ajusta distância D e alvo Z pela projeção 2D REAL de todos os vértices (zero corte de topo/pés!)."""
    import bpy  # type: ignore[import-not-found]
    from bpy_extras.object_utils import world_to_camera_view  # type: ignore[import-not-found]
    from mathutils import Vector  # type: ignore[import-not-found]

    scene = bpy.context.scene
    pitch = math.radians(spec.pitch_deg)
    cos_p = math.cos(pitch)
    sin_p = math.sin(pitch)

    # Extrai D e target_z atuais da posição da câmera
    # cam_pos = (0, -D*cos_p, Z_t + D*sin_p)
    D = abs(cam_obj.location.y) / max(cos_p, 1e-4)
    Z_t = cam_obj.location.z - D * sin_p

    # Alvos em coordenadas world_to_camera_view (u in [0..1] esq->dir, v in [0..1] baixo->cima)
    # Em 512px: groundY=504 => v_min = (512 - 504)/512 = 8/512 = 0.015625
    # Altura desejada = target_standing_height_px (~468px => ~117px sem outline, +2px outline = ~119px!)
    target_v_min = (spec.render_size - spec.target_ground_y_px) / float(spec.render_size)
    target_span_v = spec.target_standing_height_px / float(spec.render_size)

    depsgraph = bpy.context.evaluated_depsgraph_get()
    world_pts: list[Any] = []
    for obj in mesh_objects:
        eval_obj = obj.evaluated_get(depsgraph)
        me = eval_obj.to_mesh()
        try:
            mat = eval_obj.matrix_world
            # Amostra todos os vértices (ou a cada 2 se malha muito densa) para máxima precisão
            step = 1 if len(me.vertices) < 12000 else 2
            for idx in range(0, len(me.vertices), step):
                world_pts.append(mat @ me.vertices[idx].co)
        finally:
            eval_obj.to_mesh_clear()

    if not world_pts:
        return {"distance": D, "target_z": Z_t, "depth_min": max(0.5, D - 2.0), "depth_max": D + 2.0}

    for _ in range(iterations):
        cam_pos = Vector((0.0, -D * cos_p, Z_t + D * sin_p))
        target_pos = Vector((0.0, 0.0, Z_t))
        cam_obj.location = cam_pos
        cam_obj.rotation_euler = (target_pos - cam_pos).to_track_quat("-Z", "Y").to_euler()
        bpy.context.view_layer.update()

        vs = [world_to_camera_view(scene, cam_obj, p).y for p in world_pts]
        v_min = min(vs)
        v_max = max(vs)
        span_v = max(v_max - v_min, 1e-4)

        # Escala D proporcional à razão de altura projetada
        D *= span_v / target_span_v
        # Re-projeta com novo D e desloca Z_t para cravar v_min em target_v_min
        cam_pos = Vector((0.0, -D * cos_p, Z_t + D * sin_p))
        cam_obj.location = cam_pos
        cam_obj.rotation_euler = (Vector((0.0, 0.0, Z_t)) - cam_pos).to_track_quat("-Z", "Y").to_euler()
        bpy.context.view_layer.update()

        vs = [world_to_camera_view(scene, cam_obj, p).y for p in world_pts]
        v_min = min(vs)
        v_max = max(vs)
        # Se v_min < target_v_min (pés muito baixos), abaixamos Z_t para subir a figura na tela
        err_v = target_v_min - v_min
        half_fov = math.atan((spec.sensor_width_mm * 0.5) / spec.lens_mm)
        world_height_at_D = 2.0 * D * math.tan(half_fov)
        Z_t -= (err_v * world_height_at_D) / max(cos_p, 0.2)

    # Aplica ajuste final
    cam_pos = Vector((0.0, -D * cos_p, Z_t + D * sin_p))
    cam_obj.location = cam_pos
    cam_obj.rotation_euler = (Vector((0.0, 0.0, Z_t)) - cam_pos).to_track_quat("-Z", "Y").to_euler()
    bpy.context.view_layer.update()

    depth_min = max(0.5, D - 2.2)
    depth_max = D + 2.2
    return {
        "distance": round(D, 4),
        "target_z": round(Z_t, 4),
        "depth_min": round(depth_min, 4),
        "depth_max": round(depth_max, 4),
        "pitch_deg": spec.pitch_deg,
        "lens_mm": spec.lens_mm,
    }


def build_multimode_materials_bpy(
    material_specs: dict[int, MaterialSpec] | None = None,
    *,
    cam_meta: dict[str, float],
    spec: CameraRigSpec,
) -> dict[int, Any]:
    """Cria materiais Blender com 3 saídas chaveáveis instantaneamente: Cel Stepped, Mat-ID e Depth+Normal."""
    import bpy  # type: ignore[import-not-found]

    specs = material_specs or MATERIAL_SPECS
    lx, ly, lz = spec.screen_light_dir
    norm_l = math.sqrt(lx * lx + ly * ly + lz * lz) or 1.0
    lvec = (lx / norm_l, ly / norm_l, lz / norm_l)

    depth_min = float(cam_meta["depth_min"])
    depth_span = max(0.1, float(cam_meta["depth_max"]) - depth_min)

    materials: dict[int, Any] = {}
    for mid, mspec in specs.items():
        mat = bpy.data.materials.new(name=f"PHMat_{mid:02d}_{mspec.name}")
        mat.use_nodes = True
        nt = mat.node_tree
        nt.nodes.clear()

        out_node = nt.nodes.new("ShaderNodeOutputMaterial")
        out_node.name = "PH_Output"
        out_node.location = (900, 0)

        # ---- 1. Ramo CEL STEPPED (luz fixa topo-esquerda na câmera + AO de fenda + ColorRamp CONSTANT) ----
        geom = nt.nodes.new("ShaderNodeNewGeometry")
        geom.location = (-600, 220)

        vtrans = nt.nodes.new("ShaderNodeVectorTransform")
        vtrans.vector_type = "NORMAL"
        vtrans.convert_from = "WORLD"
        vtrans.convert_to = "CAMERA"
        vtrans.location = (-380, 260)
        nt.links.new(geom.outputs["Normal"], vtrans.inputs["Vector"])

        dot_node = nt.nodes.new("ShaderNodeVectorMath")
        dot_node.operation = "DOT_PRODUCT"
        dot_node.inputs[1].default_value = lvec
        dot_node.location = (-160, 260)
        nt.links.new(vtrans.outputs["Vector"], dot_node.inputs[0])

        # Mapeia NdotL [-0.36..+0.72] -> [0..1] para alto contraste interno (p10 baixo, highlights nítidos no topo-esquerda!)
        map_light = nt.nodes.new("ShaderNodeMapRange")
        map_light.clamp = True
        map_light.inputs["From Min"].default_value = -0.36
        map_light.inputs["From Max"].default_value = 0.72
        map_light.inputs["To Min"].default_value = 0.0
        map_light.inputs["To Max"].default_value = 1.0
        map_light.location = (40, 280)
        nt.links.new(dot_node.outputs["Value"], map_light.inputs["Value"])

        # Ambient Occlusion de fenda curta (cria sombras reais sob queixo, peitoral, correias e faixas sem escurecer o corpo inteiro)
        ao_node = nt.nodes.new("ShaderNodeAmbientOcclusion")
        ao_node.samples = 8
        ao_node.only_local = False
        ao_node.inputs["Distance"].default_value = spec.ao_distance
        ao_node.location = (-160, 60)

        ao_map = nt.nodes.new("ShaderNodeMapRange")
        ao_map.clamp = True
        ao_map.inputs["From Min"].default_value = 0.12
        ao_map.inputs["From Max"].default_value = 1.0
        ao_map.inputs["To Min"].default_value = 0.56
        ao_map.inputs["To Max"].default_value = 1.0
        ao_map.location = (40, 60)
        nt.links.new(ao_node.outputs["AO"], ao_map.inputs["Value"])

        mul_shade = nt.nodes.new("ShaderNodeMath")
        mul_shade.operation = "MULTIPLY"
        mul_shade.use_clamp = True
        mul_shade.location = (220, 220)
        nt.links.new(map_light.outputs["Result"], mul_shade.inputs[0])
        nt.links.new(ao_map.outputs["Result"], mul_shade.inputs[1])

        # Micro-textura orgânica de desgaste/cluster antes do ColorRamp CONSTANT
        # (quebra bandas geométricas lisas de 3D em clusters orgânicos tipo pixel art pintado!)
        tex_coord = nt.nodes.new("ShaderNodeTexCoord")
        tex_coord.location = (-380, -40)
        noise = nt.nodes.new("ShaderNodeTexNoise")
        noise.inputs["Scale"].default_value = 16.0
        noise.inputs["Detail"].default_value = 3.0
        noise.inputs["Roughness"].default_value = 0.65
        noise.location = (-160, -80)
        nt.links.new(tex_coord.outputs["Object"], noise.inputs["Vector"])

        noise_map = nt.nodes.new("ShaderNodeMapRange")
        noise_map.clamp = True
        noise_map.inputs["From Min"].default_value = 0.25
        noise_map.inputs["From Max"].default_value = 0.75
        noise_map.inputs["To Min"].default_value = -0.07
        noise_map.inputs["To Max"].default_value = 0.07
        noise_map.location = (40, -80)
        nt.links.new(noise.outputs["Fac"], noise_map.inputs["Value"])

        add_tex = nt.nodes.new("ShaderNodeMath")
        add_tex.operation = "ADD"
        add_tex.use_clamp = True
        add_tex.location = (330, 220)
        nt.links.new(mul_shade.outputs["Value"], add_tex.inputs[0])
        nt.links.new(noise_map.outputs["Result"], add_tex.inputs[1])

        ramp = nt.nodes.new("ShaderNodeValToRGB")
        ramp.color_ramp.interpolation = "CONSTANT"
        ramp.location = (470, 220)
        colors = mspec.ramp_rgb
        # Popula paradas secas da rampa (sombra segura -> meios-tons ricos -> highlights vivos no topo-esquerda!)
        cr = ramp.color_ramp
        while len(cr.elements) > 1:
            cr.elements.remove(cr.elements[-1])
        n_c = len(colors)
        if n_c == 1:
            cr.elements[0].position = 0.0
            cr.elements[0].color = srgb_rgb_to_linear_rgba(colors[0])
        else:
            if n_c == 6:
                positions = [0.0, 0.12, 0.26, 0.44, 0.64, 0.80]
            elif n_c == 5:
                positions = [0.0, 0.14, 0.34, 0.58, 0.78]
            elif n_c == 4:
                positions = [0.0, 0.18, 0.46, 0.74]
            elif n_c == 3:
                positions = [0.0, 0.28, 0.68]
            else:
                positions = [i / float(n_c) for i in range(n_c)]
            cr.elements[0].position = positions[0]
            cr.elements[0].color = srgb_rgb_to_linear_rgba(colors[0])
            for idx in range(1, n_c):
                el = cr.elements.new(positions[idx])
                el.color = srgb_rgb_to_linear_rgba(colors[idx])

        nt.links.new(add_tex.outputs["Value"], ramp.inputs["Fac"])

        cel_emit = nt.nodes.new("ShaderNodeEmission")
        cel_emit.name = "PH_Emit_Cel"
        cel_emit.inputs["Strength"].default_value = 1.0
        cel_emit.location = (680, 220)
        nt.links.new(ramp.outputs["Color"], cel_emit.inputs["Color"])

        # ---- 2. Ramo MATERIAL-ID (cor-chave única sem anti-aliasing) ----
        matid_emit = nt.nodes.new("ShaderNodeEmission")
        matid_emit.name = "PH_Emit_MatID"
        matid_emit.inputs["Color"].default_value = srgb_rgb_to_linear_rgba(mspec.key_rgb)
        matid_emit.inputs["Strength"].default_value = 1.0
        matid_emit.location = (680, 0)

        # ---- 3. Ramo DEPTH + CAMERA NORMAL (R=Nx, G=Ny, B=normalized_depth) ----
        sep_n = nt.nodes.new("ShaderNodeSeparateXYZ")
        sep_n.location = (-160, -240)
        nt.links.new(vtrans.outputs["Vector"], sep_n.inputs["Vector"])

        nx_map = nt.nodes.new("ShaderNodeMapRange")
        nx_map.clamp = True
        nx_map.inputs["From Min"].default_value = -1.0
        nx_map.inputs["From Max"].default_value = 1.0
        nx_map.inputs["To Min"].default_value = 0.0
        nx_map.inputs["To Max"].default_value = 1.0
        nx_map.location = (60, -180)
        nt.links.new(sep_n.outputs["X"], nx_map.inputs["Value"])

        ny_map = nt.nodes.new("ShaderNodeMapRange")
        ny_map.clamp = True
        ny_map.inputs["From Min"].default_value = -1.0
        ny_map.inputs["From Max"].default_value = 1.0
        ny_map.inputs["To Min"].default_value = 0.0
        ny_map.inputs["To Max"].default_value = 1.0
        ny_map.location = (60, -340)
        nt.links.new(sep_n.outputs["Y"], ny_map.inputs["Value"])

        cam_data_node = nt.nodes.new("ShaderNodeCameraData")
        cam_data_node.location = (-160, -460)

        z_map = nt.nodes.new("ShaderNodeMapRange")
        z_map.clamp = True
        z_map.inputs["From Min"].default_value = depth_min
        z_map.inputs["From Max"].default_value = depth_min + depth_span
        z_map.inputs["To Min"].default_value = 0.0
        z_map.inputs["To Max"].default_value = 1.0
        z_map.location = (60, -500)
        nt.links.new(cam_data_node.outputs["View Z Depth"], z_map.inputs["Value"])

        comb_dn = nt.nodes.new("ShaderNodeCombineColor")
        comb_dn.location = (420, -280)
        nt.links.new(nx_map.outputs["Result"], comb_dn.inputs["Red"])
        nt.links.new(ny_map.outputs["Result"], comb_dn.inputs["Green"])
        nt.links.new(z_map.outputs["Result"], comb_dn.inputs["Blue"])

        dn_emit = nt.nodes.new("ShaderNodeEmission")
        dn_emit.name = "PH_Emit_DepthNormal"
        dn_emit.inputs["Strength"].default_value = 1.0
        dn_emit.location = (680, -240)
        nt.links.new(comb_dn.outputs["Color"], dn_emit.inputs["Color"])

        # Liga Cel por padrão
        nt.links.new(cel_emit.outputs["Emission"], out_node.inputs["Surface"])
        materials[mid] = mat

    return materials


def _switch_materials_mode_bpy(materials: dict[int, Any], mode: str) -> None:
    node_name = {
        "cel": "PH_Emit_Cel",
        "mat_id": "PH_Emit_MatID",
        "depth_normal": "PH_Emit_DepthNormal",
    }[mode]
    for mat in materials.values():
        nt = mat.node_tree
        out_node = nt.nodes["PH_Output"]
        src_node = nt.nodes[node_name]
        for link in list(out_node.inputs["Surface"].links):
            nt.links.remove(link)
        nt.links.new(src_node.outputs["Emission"], out_node.inputs["Surface"])


def render_multimodal_passes_bpy(
    materials: dict[int, Any],
    out_dir: str | Path,
    *,
    spec: CameraRigSpec,
) -> dict[str, str]:
    """Renderiza `cel_rgba.png`, `mat_id.png` e `depth_normal.png` para a pose/vista atual."""
    import bpy  # type: ignore[import-not-found]

    scene = bpy.context.scene
    dest = Path(out_dir).resolve()
    dest.mkdir(parents=True, exist_ok=True)

    cel_path = dest / "cel_rgba.png"
    mat_id_path = dest / "mat_id.png"
    depth_normal_path = dest / "depth_normal.png"

    # 1. Cel Stepped RGBA (8-bit sRGB fiel)
    _switch_materials_mode_bpy(materials, "cel")
    scene.cycles.samples = spec.cel_samples
    scene.cycles.pixel_filter_type = "BOX"
    scene.cycles.filter_width = 0.65
    scene.render.image_settings.color_depth = "8"
    scene.view_settings.view_transform = "Standard"
    scene.render.filepath = str(cel_path)
    bpy.ops.render.render(write_still=True)

    # 2. Material-ID (1 sample, zero AA, 8-bit sRGB exato)
    _switch_materials_mode_bpy(materials, "mat_id")
    scene.cycles.samples = 1
    scene.cycles.pixel_filter_type = "BOX"
    scene.cycles.filter_width = 0.01
    scene.render.image_settings.color_depth = "8"
    scene.view_settings.view_transform = "Standard"
    scene.render.filepath = str(mat_id_path)
    bpy.ops.render.render(write_still=True)

    # 3. Depth + Normal (1 sample, zero AA, 16-bit LINEAR Raw para precisão máxima de profundidade!)
    _switch_materials_mode_bpy(materials, "depth_normal")
    scene.cycles.samples = 1
    scene.cycles.pixel_filter_type = "BOX"
    scene.cycles.filter_width = 0.01
    scene.render.image_settings.color_depth = "16"
    scene.view_settings.view_transform = "Raw"
    scene.render.filepath = str(depth_normal_path)
    bpy.ops.render.render(write_still=True)

    # Restaura Standard
    scene.view_settings.view_transform = "Standard"
    return {
        "cel_rgba": str(cel_path),
        "mat_id": str(mat_id_path),
        "depth_normal": str(depth_normal_path),
    }
