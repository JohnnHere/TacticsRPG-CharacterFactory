import bpy, bmesh, sys, json, math
from pathlib import Path
from dataclasses import asdict
from bpy_extras.object_utils import world_to_camera_view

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
piece("BracalEsq", 3, ["forearm.L"], [((0.505, 0.0, 0.955), (0.122, 0.122, 0.165))])
piece("LuvaDir", 3, ["hand.R"], [((-0.505, 0.0, 0.775), (0.106, 0.106, 0.082))])

# Base foot stance kept coherent with Idle front_r so boots stay planted without sliding
BASE_LEGS = {
    "thigh.L": (-10, -11, 6),
    "shin.L": (15, 6, 0),
    "foot.L": (-5, 0, 0),
    "thigh.R": (-3, 11, -6),
    "shin.R": (9, -6, 0),
    "foot.R": (-6, 0, 0),
}

poses = [
    (
        "k0_idle",
        PoseSpec(
            name="idle-C02",
            description="F00/F07 postura base desarmada (referência de travamento de câmera)",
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
        ),
    ),
    (
        "k1_nock",
        PoseSpec(
            name="bow-k1-nock",
            description="F01/F06 erguer arco à frente-direita na altura do peito e encaixar flecha",
            bone_rotations_deg={
                **BASE_LEGS,
                "pelvis": (1, 0, -5),
                "spine": (2, 0, -8),
                "chest": (3, 0, -12),
                "neck": (-10, 0, 9),
                "head": (-11, 0, 13),
                # Left bow-arm raising partway up to chest level (y_screen ~ 64)
                "shoulder.L": (0, -6, 0),
                "upper_arm.L": (-64, -22, 8),
                "forearm.L": (-16, 0, 6),
                "hand.L": (0, 0, 0),
                # Right draw-arm reaches forward across front of chest toward bow riser to nock arrow
                "shoulder.R": (2, 0, 8),
                "upper_arm.R": (-54, -8, 26),
                "forearm.R": (-82, 0, 56),
                "hand.R": (0, 0, 6),
            },
        ),
    ),
    (
        "k2_half_draw",
        PoseSpec(
            name="bow-k2-half-draw",
            description="F02 meia puxada: braço esquerdo aponta em front_r na altura do peito, mão direita puxa diante do esterno com cotovelo alinhado",
            bone_rotations_deg={
                **BASE_LEGS,
                "pelvis": (1, 0, -8),
                "spine": (2, 0, -12),
                "chest": (2, -1, -18),
                "neck": (-10, 1, 15),
                "head": (-11, 1, 20),
                # Left bow-arm raised high toward shoulder height (y_screen ~ 52, clear gap under arm!)
                "shoulder.L": (0, -10, -2),
                "upper_arm.L": (-78, -38, 12),
                "forearm.L": (-6, 0, 4),
                "hand.L": (0, 0, 0),
                # Right draw-arm: upper arm horizontally out-left, forearm folded forward-inward IN FRONT of chest!
                "shoulder.R": (0, 6, 2),
                "upper_arm.R": (-28, 24, 14),
                "forearm.R": (-110, 10, 66),
                "hand.R": (0, 0, 8),
            },
        ),
    ),
    (
        "k3_full_draw",
        PoseSpec(
            name="bow-k3-full-draw",
            description="F03/F04 puxada máxima ancorada na mandíbula: cotovelo direito, mão direita no queixo e mão esquerda do arco na MESMA linha de tiro front_r",
            bone_rotations_deg={
                **BASE_LEGS,
                "pelvis": (1, 0, -10),
                "spine": (2, -1, -15),
                "chest": (2, -2, -22),
                "neck": (-10, 2, 19),
                "head": (-12, 2, 25),
                # Left bow-arm locked straight horizontally at shoulder height toward front_r (y_screen ~ 48..52!)
                "shoulder.L": (0, -12, -4),
                "upper_arm.L": (-60, -45, 15),
                "forearm.L": (-3, 0, 2),
                "hand.L": (0, 0, 0),
                # Right draw-arm: upper arm raised horizontally left-back, forearm folded sharply IN FRONT of collar to right jaw!
                "shoulder.R": (4, 8, 6),
                "upper_arm.R": (-38, 36, 18),
                "forearm.R": (-124, 4, 62),
                "hand.R": (0, 0, 10),
            },
        ),
    ),
    (
        "k4_release",
        PoseSpec(
            name="bow-k4-release",
            description="F05 disparo / soltura: braço esquerdo firme na linha de tiro, mão direita abre para trás na mesma linha do cotovelo",
            bone_rotations_deg={
                **BASE_LEGS,
                "pelvis": (1, 0, -10),
                "spine": (2, -1, -15),
                "chest": (2, -2, -21),
                "neck": (-10, 2, 18),
                "head": (-12, 2, 24),
                # Left bow-arm braced steady horizontally at shoulder height absorbing bow kick
                "shoulder.L": (0, -13, -4),
                "upper_arm.L": (-58, -46, 15),
                "forearm.L": (-2, 0, 2),
                "hand.L": (5, 0, 0),
                # Right draw-arm snaps open back-left along the exact arrow line!
                "shoulder.R": (2, 10, 4),
                "upper_arm.R": (-24, 46, 12),
                "forearm.R": (-94, 4, 42),
                "hand.R": (12, 0, 4),
            },
        ),
    ),
]

def project_px(scene, cam_obj, world_pt, size_px=128):
    from mathutils import Vector
    ndc = world_to_camera_view(scene, cam_obj, Vector(world_pt))
    return [round(ndc.x * size_px, 2), round((1.0 - ndc.y) * size_px, 2), round(ndc.z, 4)]

scene = bpy.context.scene
scene.frame_start = 1
yaw = cam.VIEW_YAWS_DEG["front_r"]

manifest = {
    "character": "orc-archer",
    "clip": "AttackBow",
    "direction": "front_r",
    "pitch_deg": 35.0,
    "yaw_deg": yaw,
    "camera_locked_to_idle": True,
    "profile": asdict(p),
    "keyframes": {},
}

for idx, (kname, pose) in enumerate(poses, start=1):
    scene.frame_set(idx)
    scene.timeline_markers.new(f"front_r / {kname}", frame=idx)
    bbox = apply_pose_bpy(arm, pose, view_yaw_deg=yaw, mesh_objects=meshes)
    if idx == 1:
        # Lock camera strictly to F00 Idle framing so zero zoom/ground drift occurs across the shot!
        cam.refine_camera_framing_on_meshes_bpy(camera, meshes, spec, iterations=6)
        locked_lens = camera.data.lens
        locked_cam_loc = list(camera.location)
        locked_cam_rot = list(camera.rotation_euler)

    for key in ("rotation_euler", "location"):
        arm.keyframe_insert(data_path=key, frame=idx)
    camera.data.keyframe_insert(data_path="lens", frame=idx)
    for b in arm.pose.bones:
        if b.rotation_mode != "QUATERNION":
            b.rotation_mode = "QUATERNION"
        b.keyframe_insert(data_path="rotation_quaternion", frame=idx)
        b.keyframe_insert(data_path="location", frame=idx)

    skeleton = {}
    proj_128 = {}
    proj_256 = {}
    for b in arm.pose.bones:
        wh = list(arm.matrix_world @ b.head)
        wt = list(arm.matrix_world @ b.tail)
        skeleton[b.name] = [wh, wt]
        if b.name in ("head", "chest", "upper_arm.L", "forearm.L", "hand.L", "upper_arm.R", "forearm.R", "hand.R", "foot.L", "foot.R"):
            h128 = project_px(scene, camera, wh, 128)
            t128 = project_px(scene, camera, wt, 128)
            proj_128[b.name] = {"head": h128[:2], "tail": t128[:2], "depth": h128[2]}
            proj_256[b.name] = {
                "head": [round(h128[0] + 64.0, 2), round(h128[1] + 64.0, 2)],
                "tail": [round(t128[0] + 64.0, 2), round(t128[1] + 64.0, 2)],
                "depth": h128[2],
            }

    out_png = d / f"molde_{kname}.png"
    scene.render.filepath = str(out_png)
    bpy.ops.render.render(write_still=True)
    manifest["keyframes"][kname] = {
        "frame": idx,
        "pose": pose.to_dict(),
        "bbox": bbox,
        "lens_mm": locked_lens,
        "png": out_png.name,
        "proj_128": proj_128,
        "proj_256": proj_256,
        "skeleton": skeleton,
    }

scene.frame_end = len(poses)
for action in bpy.data.actions:
    for curve in action.fcurves:
        for kp in curve.keyframe_points:
            kp.interpolation = "CONSTANT"

scene.frame_set(1)
bpy.context.preferences.filepaths.save_version = 0
blend_path = d / "attack_bow_front_r.blend"
bpy.ops.wm.save_as_mainfile(filepath=str(blend_path), compress=True)
(d / "poses.json").write_text(json.dumps(manifest, indent=2), encoding="utf8")

bpy.ops.wm.open_mainfile(filepath=str(blend_path), load_ui=False)
sc2 = bpy.context.scene
assert sc2.frame_end == len(poses) and len(sc2.timeline_markers) == len(poses)
arm2 = next(o for o in sc2.objects if o.type == "ARMATURE")
for kname, info in manifest["keyframes"].items():
    sc2.frame_set(info["frame"])
    for bname, ends in info["skeleton"].items():
        for actual, exp in zip((arm2.pose.bones[bname].head, arm2.pose.bones[bname].tail), ends):
            delta = max(abs(a - b) for a, b in zip(arm2.matrix_world @ actual, exp))
            assert delta < 1e-4, (kname, bname, delta)

for kname, info in manifest["keyframes"].items():
    hl = info["proj_128"]["hand.L"]
    hr = info["proj_128"]["hand.R"]
    er = info["proj_128"]["forearm.R"]["head"]
    hd = info["proj_128"]["head"]
    print(f"{kname}: head={hd['head']}->tail={hd['tail']} | hand.L={hl['tail']} | elbow.R={er} | hand.R={hr['tail']}")
print("ATTACK_BOW 3D MOLDS & REOPEN VERIFIED OK")
