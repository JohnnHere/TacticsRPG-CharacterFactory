import bpy, bmesh, sys, json
from pathlib import Path
from dataclasses import asdict

sys.path.insert(0, sys.argv[-1])
from pixel_here.chassis3d import rig_builder as rig, camera_rig as cam
from pixel_here.chassis3d.materials import build_orc_brawler_materials
from pixel_here.chassis3d.poses import PoseSpec, apply_pose_bpy

d = Path(__file__).resolve().parent
root = d.parents[3]
rig._clear_scene_bpy()

spec = cam.CameraRigSpec(
    pitch_deg=35.0,
    render_size=512,
    target_standing_height_px=464,
    target_ground_y_px=498,
    cel_samples=4,
    screen_light_dir=(-0.64, 0.62, -0.23),
)
cam.setup_render_engine_bpy(spec)
camera, meta = cam.setup_camera_and_light_bpy(1.92, spec)
m = cam.build_multimode_materials_bpy(
    build_orc_brawler_materials(str(root / "config/master-materials.json")),
    cam_meta=meta,
    spec=spec,
)

p = rig.BodyProfile(
    "OrcArcher",
    heads_proportion=5.25,
    shoulder_half_width=0.33,
    chest_half_width=0.276,
    waist_half_width=0.18,
    arm_muscle_scale=1.14,
    leg_muscle_scale=1.03,
    upper_arm_drop=0.35,
    forearm_drop=0.305,
    articulated_arms=True,
    head_scale=1.1,
)

arm, bones = rig._build_armature_bpy(p)
skin, arms = rig._build_orc_skin_body_bpy(p, bones, m)
rig._bind_mesh_to_armature_bpy(skin, arm, bones)
meshes = [skin]
for side, obj in arms:
    rig._bind_mesh_to_armature_bpy(
        obj, arm, bones, allowed_bones=[x + "." + side for x in ["upper_arm", "forearm", "hand"]]
    )
    obj.modifiers["Armature"].use_deform_preserve_volume = True
    meshes.append(obj)

for obj in rig._build_orc_brawler_kit_bpy(p, bones, m, arm):
    if obj.name in [
        "OrcEars",
        "OrcTusksAndEyes",
        "OrcFaceDetails",
        "OrcFighterPants",
        "OrcHeavyBoots",
        "OrcBootCuffs",
        "OrcWarBelt",
        "OrcBeltBuckle",
    ]:
        meshes.append(obj)
    else:
        bpy.data.objects.remove(obj, do_unlink=True)

def piece(name, mat, bind, shapes):
    bm = bmesh.new()
    for pos, size in shapes:
        rig._add_ellipsoid_part(bm, pos, size)
    obj = rig._mesh_from_bmesh_bpy(name, bm, m[mat])
    rig._bind_mesh_to_armature_bpy(obj, arm, bones, allowed_bones=bind)
    meshes.append(obj)

# Full sleeveless leather jerkin covering front AND entire upper back/scapulae + split waist tassets
piece(
    "Gibao",
    3,
    ["spine", "chest"],
    [
        ((0, -0.045, 1.36), (0.332, 0.295, 0.265)),
        ((0, 0.055, 1.375), (0.336, 0.265, 0.258)),
        ((0, 0.0, 1.18), (0.252, 0.235, 0.225)),
        ((-0.135, 0.0, 0.985), (0.135, 0.22, 0.115)),
        ((0.135, 0.0, 0.985), (0.135, 0.22, 0.115)),
    ],
)
# Wine scarf + asymmetric right-collarbone tail + folded hood behind neck
piece(
    "GolaCapuz",
    2,
    ["chest"],
    [
        ((0, -0.02, 1.56), (0.282, 0.268, 0.098)),
        ((-0.12, -0.175, 1.485), (0.115, 0.105, 0.135)),
        ((0, 0.145, 1.595), (0.215, 0.145, 0.102)),
    ],
)
# 360-degree long protective leather bracer strictly on LEFT forearm (forearm.L)
piece("BracalEsq", 3, ["forearm.L"], [((0.505, 0.0, 0.955), (0.122, 0.122, 0.165))])
# Short fingerless leather glove strictly on RIGHT wrist/hand (hand.R)
piece("LuvaDir", 3, ["hand.R"], [((-0.505, 0.0, 0.775), (0.106, 0.106, 0.082))])

pose = PoseSpec(
    name="idle-C02",
    description="Vigia em escuta (4 vistas reais sem espelhamento)",
    bone_rotations_deg={
        "chest": (3, 0, -9),
        "neck": (-11, 0, 6),
        "head": (-12, 0, 9),
        "upper_arm.L": (-1, -7, 2),
        "forearm.L": (-34, -4, 8),
        "upper_arm.R": (6, -9, 5),
        "forearm.R": (-37, -4, -10),
        "thigh.L": (-8, -10, 5),
        "shin.L": (13, 6, 0),
        "thigh.R": (-4, 10, -5),
        "shin.R": (8, -6, 0),
        "foot.R": (-5, 0, 0),
    },
)

scene = bpy.context.scene
scene.frame_start = 1
views = ["front_r", "front_l", "back_r", "back_l"]
manifest = {"profile": asdict(p), "pose": asdict(pose), "pitch_deg": 35.0, "views": {}}

for idx, v in enumerate(views, start=1):
    scene.frame_set(idx)
    scene.timeline_markers.new(f"{v} / Idle", frame=idx)
    yaw = cam.VIEW_YAWS_DEG[v]
    bbox = apply_pose_bpy(arm, pose, view_yaw_deg=yaw, mesh_objects=meshes)
    cam.refine_camera_framing_on_meshes_bpy(camera, meshes, spec, iterations=6)
    for key in ("rotation_euler", "location"):
        arm.keyframe_insert(data_path=key, frame=idx)
    camera.data.keyframe_insert(data_path="lens", frame=idx)
    for b in arm.pose.bones:
        if b.rotation_mode != "QUATERNION":
            b.rotation_mode = "QUATERNION"
        b.keyframe_insert(data_path="rotation_quaternion", frame=idx)
        b.keyframe_insert(data_path="location", frame=idx)
    skeleton = {}
    for b in arm.pose.bones:
        skeleton[b.name] = [list(arm.matrix_world @ b.head), list(arm.matrix_world @ b.tail)]
    out_png = d / f"molde_{v}.png"
    scene.render.filepath = str(out_png)
    bpy.ops.render.render(write_still=True)
    manifest["views"][v] = {"frame": idx, "yaw_deg": yaw, "bbox": bbox, "lens_mm": camera.data.lens, "png": out_png.name, "skeleton": skeleton}

scene.frame_end = len(views)
for action in bpy.data.actions:
    for curve in action.fcurves:
        for kp in curve.keyframe_points:
            kp.interpolation = "CONSTANT"

scene.frame_set(1)
bpy.context.preferences.filepaths.save_version = 0
blend_path = d / "directions.blend"
bpy.ops.wm.save_as_mainfile(filepath=str(blend_path), compress=True)
(d / "poses.json").write_text(json.dumps(manifest, indent=2), encoding="utf8")

bpy.ops.wm.open_mainfile(filepath=str(blend_path), load_ui=False)
sc2 = bpy.context.scene
assert sc2.frame_end == 4 and len(sc2.timeline_markers) == 4
arm2 = next(o for o in sc2.objects if o.type == "ARMATURE")
for v, info in manifest["views"].items():
    sc2.frame_set(info["frame"])
    for bname, ends in info["skeleton"].items():
        for actual, exp in zip((arm2.pose.bones[bname].head, arm2.pose.bones[bname].tail), ends):
            delta = max(abs(a - b) for a, b in zip(arm2.matrix_world @ actual, exp))
            assert delta < 1e-4, (v, bname, delta)
print("4 VIEWS REFINED AND REOPEN VERIFIED OK")
