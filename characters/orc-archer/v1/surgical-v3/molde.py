import bpy,bmesh,sys,json
from pathlib import Path
from dataclasses import replace,asdict
sys.path.insert(0,sys.argv[-1])
from pixel_here.chassis3d import rig_builder as rig,camera_rig as cam
from pixel_here.chassis3d.materials import build_orc_brawler_materials
from pixel_here.chassis3d.poses import PoseSpec,apply_pose_bpy
d=Path(__file__).resolve().parent
rig._clear_scene_bpy()
spec=cam.CameraRigSpec(pitch_deg=35.0,render_size=512,target_standing_height_px=464,target_ground_y_px=498,cel_samples=4,screen_light_dir=(-.64,.62,-.23))
cam.setup_render_engine_bpy(spec)
camera,meta=cam.setup_camera_and_light_bpy(1.92,spec)
m=cam.build_multimode_materials_bpy(build_orc_brawler_materials(str(d.parents[3]/'config/master-materials.json')),cam_meta=meta,spec=spec)
p=rig.BodyProfile('OrcArcher',heads_proportion=5.25,shoulder_half_width=.33,chest_half_width=.276,waist_half_width=.18,arm_muscle_scale =1.14,leg_muscle_scale=1.03,upper_arm_drop=.35,forearm_drop=.305,articulated_arms=True,head_scale=1.1)
arm,bones=rig._build_armature_bpy(p)
skin,arms=rig._build_orc_skin_body_bpy(p,bones,m)
rig._bind_mesh_to_armature_bpy(skin,arm,bones)
meshes=[skin]
for side,obj in arms:
    rig._bind_mesh_to_armature_bpy(obj,arm,bones,allowed_bones=[x+'.'+side for x in ['upper_arm','forearm','hand']])
    obj.modifiers['Armature'].use_deform_preserve_volume=True
    meshes.append(obj)
for obj in rig._build_orc_brawler_kit_bpy(p,bones,m,arm):
    if obj.name in ['OrcEars','OrcTusksAndEyes','OrcFaceDetails','OrcFighterPants','OrcHeavyBoots','OrcBootCuffs','OrcWarBelt','OrcBeltBuckle']: meshes.append(obj)
    else: bpy.data.objects.remove(obj,do_unlink=True)
def piece(name,mat,bind,shapes):
    bm=bmesh.new()
    for pos,size in shapes: rig._add_ellipsoid_part(bm,pos,size)
    obj=rig._mesh_from_bmesh_bpy(name,bm,m[mat])
    rig._bind_mesh_to_armature_bpy(obj,arm,bones,allowed_bones=bind)
    meshes.append(obj)
piece('Gibao',3,['spine','chest'],[((0,-.063,1.355),(.322,.302,.261)),((0,-.02,1.18),(.238,.211,.226))])
piece('Gola',2,['chest'],[((0,-.04,1.555),(.27,.244,.095)),((-.12,-.17,1.49),(.127,.107,.135))])
# piece('Capuz',11,['head'],[((0,.005,1.81),(.184,.192,.19)),((0,.092,1.713),(.153,.168,.14))])
piece('Bracal',3,['forearm.L'],[((.515,0,.946),(.103,.103,.156))])
pose=PoseSpec(name='concept-C02',description='Vigia em escuta',bone_rotations_deg={'chest':(3,0,-9),'neck':(-11,0,6),'head':(-12,0,9),'upper_arm.L':(-1,-7,2),'forearm.L':(-34,-4,8),'upper_arm.R':(6,-9,5),'forearm.R':(-37,-4,-10),'thigh.L':(-8,-10,5),'shin.L':(13,6,0),'thigh.R':(-4,10,-5),'shin.R':(8,-6,0),'foot.R':(-5,0,0)})
from pixel_here.chassis3d.poses import SURGICAL_POSES
pose=SURGICAL_POSES['defeat_ground']
pose=replace(pose,root_rotation_deg=(88,-2,42),bone_rotations_deg={**pose.bone_rotations_deg,'upper_arm.R':(-24,0,56),'forearm.R':(-116,0,10),'upper_arm.L':(-123,0,-51),'forearm.L':(-12,0,-64),'head':(10,0,6),'neck':(8,0,5),'thigh.L':(-3,5,1),'thigh.R':(1,-5,-1),'shin.L':(6,0,0),'shin.R':(5,0,0),'foot.L':(15,0,0),'foot.R':(15,0,0)})
yaw=cam.VIEW_YAWS_DEG['front_r']
bbox=apply_pose_bpy(arm,pose,view_yaw_deg=yaw,mesh_objects=meshes)
from mathutils import Vector
bpy.context.view_layer.update()
dg=bpy.context.evaluated_depsgraph_get()
pts=[camera.matrix_world.inverted() @ ob.matrix_world @ v.co for obj in meshes for ob in [obj.evaluated_get(dg)] for v in ob.data.vertices]
x=[v.x for v in pts]
y=[v.y for v in pts]
camera.data.type='ORTHO'
camera.data.ortho_scale=(max(x)-min(x))*512/468
camera.location+=camera.matrix_world.to_quaternion() @ Vector(((max(x)+min(x))/2,min(y)+camera.data.ortho_scale*(.5-12/512),0))
(d/'pose.json').write_text(json.dumps(dict(profile=asdict(p),pose=asdict(pose),yaw=yaw,pitch=35.0,bbox=bbox),indent=2))
bpy.context.scene.render.filepath=str(d/'molde.png')
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(d/'molde.blend'))
bpy.ops.render.render(write_still=True)









