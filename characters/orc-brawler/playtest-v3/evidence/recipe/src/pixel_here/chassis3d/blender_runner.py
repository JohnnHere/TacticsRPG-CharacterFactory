"""Runner headless executado pelo Blender (`blender --background --factory-startup --python blender_runner.py -- job.json`)."""

from __future__ import annotations

import json
import sys
from dataclasses import replace
from pathlib import Path


def _bootstrap_repo_src() -> None:
    # Adiciona `<repo>/src` ao sys.path do Python embutido do Blender
    src_dir = Path(__file__).resolve().parents[2]
    if str(src_dir) not in sys.path:
        sys.path.insert(0, str(src_dir))


def _project_arm(arm_obj, cam_obj):
    """Posições no canvas de 128 px, antes do contorno e do ajuste de chão."""
    import bpy
    from bpy_extras.object_utils import world_to_camera_view

    bones = arm_obj.pose.bones
    points = {
        "crown": bones["head"].tail,
        "chest": bones["chest"].head,
        "hip": bones["pelvis"].head,
        "left_shoulder": bones["upper_arm.L"].head,
        "left_fist": bones["hand.L"].head.lerp(bones["hand.L"].tail, 0.52),
        "shoulder": bones["upper_arm.R"].head,
        "elbow": bones["forearm.R"].head,
        "fist": bones["hand.R"].head.lerp(bones["hand.R"].tail, 0.52),
    }
    result = {}
    for name, point in points.items():
        p = world_to_camera_view(bpy.context.scene, cam_obj, arm_obj.matrix_world @ point)
        result[name] = [round(128 * p.x, 2), round(128 * (1 - p.y), 2)]
    return result


def _skeleton_world(arm_obj):
    """Bone endpoints in world space for CPU material and depth passes."""
    return {
        bone.name: [[round(float(c), 6) for c in arm_obj.matrix_world @ point]
                    for point in (bone.head, bone.tail)]
        for bone in arm_obj.pose.bones
    }


def main() -> int:
    _bootstrap_repo_src()
    argv = sys.argv
    if "--" not in argv:
        raise SystemExit("Uso: blender --background --factory-startup --python blender_runner.py -- <job.json>")
    job_path = Path(argv[argv.index("--") + 1]).resolve()
    job = json.loads(job_path.read_text(encoding="utf-8"))

    from pixel_here.chassis3d.camera_rig import (
        VIEW_YAWS_DEG,
        CameraRigSpec,
        build_multimode_materials_bpy,
        refine_camera_framing_on_meshes_bpy,
        render_multimodal_passes_bpy,
        setup_camera_and_light_bpy,
        setup_render_engine_bpy,
    )
    from pixel_here.chassis3d.materials import build_orc_brawler_materials
    from pixel_here.chassis3d.poses import ATTACK_UNARMED_5F_POSES, SURGICAL_POSES, apply_pose_bpy
    from pixel_here.chassis3d.rig_builder import ORC_BRAWLER_SPEC, _clear_scene_bpy, build_character_scene_bpy

    out_dir = Path(job["out_dir"]).resolve()
    out_dir.mkdir(parents=True, exist_ok=True)
    master_materials_path = job.get("master_materials_path")
    mat_specs = build_orc_brawler_materials(master_materials_path)

    cam_spec = CameraRigSpec(
        pitch_deg=float(job.get("pitch_deg", 37.5)),
        lens_mm=float(job.get("lens_mm", 78.0)),
        render_size=int(job.get("render_size", 512)),
        target_standing_height_px=float(job.get("target_standing_height_px", 464.0)),
        target_ground_y_px=float(job.get("target_ground_y_px", 500.0)),
        cel_samples=int(job.get("cel_samples", 16)),
        ao_distance=float(job.get("ao_distance", 0.24)),
    )

    requested = job.get("shots") or []
    attack_strip = bool(requested) and all(shot["pose"] in ATTACK_UNARMED_5F_POSES for shot in requested)
    playtest = job.get("profile") == "brawler_playtest_v3"
    if attack_strip or playtest:
        # Em espaço de câmera do Cycles, -Z ilumina a face visível do braço.
        cam_spec = replace(cam_spec, screen_light_dir=(-0.64, 0.62, -0.23))

    _clear_scene_bpy()
    setup_render_engine_bpy(cam_spec)

    # Estima câmera preliminar pela altura nominal e constrói cena 1 única vez
    cam_obj, cam_meta = setup_camera_and_light_bpy(ORC_BRAWLER_SPEC.body_profile.standing_height_m, cam_spec)
    materials = build_multimode_materials_bpy(mat_specs, cam_meta=cam_meta, spec=cam_spec)
    # A sequência usa um único esqueleto calibrado para o alcance do piloto.
    # As proporções são fixas em repouso e valem para os dois braços em todos os quadros.
    character = ORC_BRAWLER_SPEC
    if attack_strip or playtest:
        profile = replace(character.body_profile, upper_arm_drop=0.35, forearm_drop=0.305, articulated_arms=True)
        character = replace(character, body_profile=profile)
    arm_obj, meshes = build_character_scene_bpy(character, materials=materials)

    # Recalibra a câmera pela projeção 2D REAL de todos os vértices na pose `idle front_r`
    # (garantindo exatamente ~118-120px em pé com contorno 1px, zero corte e groundY=126!)
    idle_bbox = apply_pose_bpy(
        arm_obj,
        SURGICAL_POSES["idle"],
        view_yaw_deg=VIEW_YAWS_DEG["front_r"],
        mesh_objects=meshes,
    )
    actual_standing_h = float(idle_bbox["world_height"])
    cam_meta = refine_camera_framing_on_meshes_bpy(cam_obj, meshes, cam_spec, iterations=6)
    # Atualiza depth_min/depth_max nos shaders
    d_min = float(cam_meta["depth_min"])
    d_max = float(cam_meta["depth_max"])
    for mat in materials.values():
        for node in mat.node_tree.nodes:
            if node.type == "MAP_RANGE" and abs(node.location.y - (-500)) < 10:
                node.inputs["From Min"].default_value = d_min
                node.inputs["From Max"].default_value = d_max

    shots_requested = requested or [
        {"id": "idle_front_r", "pose": "idle", "view": "front_r"},
        {"id": "idle_front_l", "pose": "idle", "view": "front_l"},
        {"id": "idle_back_r", "pose": "idle", "view": "back_r"},
        {"id": "idle_back_l", "pose": "idle", "view": "back_l"},
        {"id": "attack_unarmed_front_r_02", "pose": "attack_unarmed_peak", "view": "front_r"},
        {"id": "defeat_front_r_04", "pose": "defeat_ground", "view": "front_r"},
    ]

    rendered_shots = []
    for shot in shots_requested:
        shot_id = str(shot["id"])
        pose_name = str(shot["pose"])
        view_name = str(shot["view"])
        if playtest:
            from pixel_here.chassis3d.brawler_motion import playtest_pose
            pose_spec = playtest_pose(pose_name, int(shot["frame"]), view_name)
        else:
            pose_spec = SURGICAL_POSES[pose_name]
        yaw_deg = float(VIEW_YAWS_DEG[view_name])
        if playtest and pose_name == "Walk":
            yaw_deg = (42 if view_name.startswith("front") else 138) * (1 if view_name.endswith("r") else -1)

        bbox_info = apply_pose_bpy(arm_obj, pose_spec, view_yaw_deg=yaw_deg, mesh_objects=meshes)
        shot_dir = out_dir / shot_id
        if playtest:
            import bpy
            from pixel_here.chassis3d.camera_rig import _switch_materials_mode_bpy
            # Margem extra para mãos e botas nas poses de queda e caminhada.
            wide = pose_name == "Defeat" or (pose_name == "AttackUnarmed" and view_name == "front_l")
            cam_obj.data.lens = cam_spec.lens_mm * (0.68 if wide else 0.83)
            bpy.context.view_layer.update()
            shot_dir.mkdir(exist_ok=True, parents=True)
            _switch_materials_mode_bpy(materials, "cel")
            passes = {"cel_rgba": str(shot_dir / "cel_rgba.png")}
            bpy.context.scene.render.filepath = passes["cel_rgba"]
            bpy.ops.render.render(write_still=True)
        else:
            passes = render_multimodal_passes_bpy(materials, shot_dir, spec=cam_spec)
        rendered_shots.append(
            {
                "id": shot_id,
                "pose": pose_name,
                "view": view_name,
                "yaw_deg": yaw_deg,
                "bbox_world": bbox_info,
                "right_arm_128": _project_arm(arm_obj, cam_obj),
                "lens_mm": cam_obj.data.lens,
                **({"skeleton": _skeleton_world(arm_obj)} if playtest else {}),
                "passes": passes,
            }
        )

    manifest = {
        "character_id": ORC_BRAWLER_SPEC.character_id,
        "camera": cam_meta,
        "standing_height_world": actual_standing_h,
        "shots": rendered_shots,
    }
    manifest_path = out_dir / "render_manifest.json"
    manifest_path.write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    print(f"RENDER_OK: {manifest_path}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
