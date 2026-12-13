"""Build the editable Blender pose library, no window or GPU required."""
import json
import sys
from pathlib import Path
from dataclasses import replace
import bpy
root=Path.cwd()
sys.path.insert(0,str(root/'src'))
from pixel_here.chassis3d.brawler_motion import playtest_pose
from pixel_here.chassis3d.poses import apply_pose_bpy
from pixel_here.chassis3d.rig_builder import ORC_BRAWLER_SPEC, _clear_scene_bpy, build_character_scene_bpy
from pixel_here.chassis3d.camera_rig import (CameraRigSpec,setup_camera_and_light_bpy,setup_render_engine_bpy,
    build_multimode_materials_bpy,_switch_materials_mode_bpy)
from pixel_here.chassis3d.materials import build_orc_brawler_materials

def main():
    out=root/'outputs/brawler_playtest_v3'
    dest=out/'evidence'/'blender'
    dest.mkdir(exist_ok=True,parents=True)
    _clear_scene_bpy()
    scene=bpy.context.scene
    cam_spec=CameraRigSpec(render_size=384,pitch_deg=37.5,cel_samples=3,screen_light_dir=(-.64,.62,-.23))
    setup_render_engine_bpy(cam_spec)
    camera,meta=setup_camera_and_light_bpy(1.92,cam_spec)
    mats=build_multimode_materials_bpy(build_orc_brawler_materials(),cam_meta=meta,spec=cam_spec)
    model=replace(ORC_BRAWLER_SPEC, body_profile=replace(ORC_BRAWLER_SPEC.body_profile,upper_arm_drop=.35,forearm_drop=.305,articulated_arms=True))
    rig,meshes=build_character_scene_bpy(model,materials=mats)
    _switch_materials_mode_bpy(mats,'cel')
    scene.frame_start=1
    scene.render.filepath='//renders/'
    scene.render.fps=10
    n=0
    timeline={}
    import math
    for view in ['front_r','front_l','back_r','back_l']:
        report=json.loads((out/'guides'/('Walk_'+view)/'render_manifest.json').read_text(encoding='utf8'))
        D=report['camera']['distance']
        pitch=math.radians(37.5)
        camera.location=(0,-D*math.cos(pitch),report['camera']['target_z']+D*math.sin(pitch))
        for shot in sorted(report['shots'],key=lambda s:(['Idle','Walk','AttackUnarmed','Hit','Defeat'].index(s['pose']),s['id'])):
            n+=1
            scene.frame_set(n)
            i=int(shot['id'][-2:])
            if i==0:scene.timeline_markers.new(view+' / '+shot['pose'],frame=n)
            spec=playtest_pose(shot['pose'],i,view)
            apply_pose_bpy(rig,spec,view_yaw_deg=shot['yaw_deg'],mesh_objects=meshes)
            camera.data.lens=shot['lens_mm']
            camera.data.keyframe_insert(data_path='lens',frame=n)
            for key in ('rotation_euler','location'):
                rig.keyframe_insert(data_path=key,frame=n)
            for bone in rig.pose.bones:
                if bone.rotation_mode!='QUATERNION':
                    bone.rotation_mode='QUATERNION'
                    bone.rotation_quaternion=(1,0,0,0)
                bone.keyframe_insert(data_path='rotation_quaternion',frame=n)
                bone.keyframe_insert(data_path='location',frame=n)
            timeline[n]=shot['id']
    assert n==128
    scene.frame_end=n
    for action in bpy.data.actions:
        for curve in action.fcurves:
            for key in curve.keyframe_points:
                key.interpolation='CONSTANT'
    scene.frame_set(1)
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(dest/'OrcBrawler.blend'),compress=True)
    (dest/'timeline.json').write_text(json.dumps(timeline,indent=2),encoding='utf8')
    bpy.ops.wm.open_mainfile(filepath=str(dest/'OrcBrawler.blend'),load_ui=False)
    scene=bpy.context.scene
    assert scene.frame_end==128 and len(scene.timeline_markers)==20
    rig=next(obj for obj in scene.objects if obj.type=='ARMATURE')
    for frame,sid in timeline.items():
        scene.frame_set(frame)
        view=sid.split('_',1)[1][:-3]
        shots=json.loads((out/'guides'/('Walk_'+view)/'render_manifest.json').read_text(encoding='utf8'))['shots']
        shot=next(s for s in shots if s['id']==sid)
        for name,ends in shot["skeleton"].items():
            for pos,expected in zip((rig.pose.bones[name].head,rig.pose.bones[name].tail),ends):
                delta=max(abs(a-b) for a,b in zip(rig.matrix_world@pos,expected))
                assert delta<.0001,(sid,name,delta)
    print('128 frames verified')
main()
