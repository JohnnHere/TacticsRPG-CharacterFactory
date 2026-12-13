"""Blender choreography for the unarmed OrcBrawler playtest. Units in degrees."""
from __future__ import annotations
from dataclasses import replace
from math import cos, sin, tau
from pixel_here.chassis3d.poses import PoseSpec, SURGICAL_POSES

def playtest_pose(action: str, i: int, view: str) -> PoseSpec:
    ready = SURGICAL_POSES["attack_unarmed_00"]
    bones = dict(ready.bone_rotations_deg)
    name = f"{action}_{view}_{i:02}"
    if action == "AttackUnarmed":
        strike = SURGICAL_POSES[f"attack_unarmed_{i:02}"]
        # Foreshortening in the far-side cameras must not hide the striking hand.
        # Retain the anatomical right arm, with a straighter line of travel.
        if view in ("front_l", "back_r") and i in (1, 2, 3):
            bones = dict(strike.bone_rotations_deg)
            if i == 1:
                bones["upper_arm.R"] = (27,-12,3)
                bones["forearm.R"] = (-74,-11,6)
            else:
                bones["spine"] = (1,1,6)
                bones["chest"] = (1,2,9)
                bones["shoulder.R"] = (0,8,7)
                bones["upper_arm.R"] = (-91 if i == 2 else -73,-25,-26 if i == 2 else -19)
                bones["forearm.R"] = (1 if i == 2 else -28,9,0)
                bones["neck"] = (-10,0,-6)
                bones["head"] = (-12,0,-7)
            return replace(strike,name=name,bone_rotations_deg=bones)
        return replace(strike, name=name)
    if action == "Idle":
        inhale = (0, .55, 1, .48, -.2)[i]
        bones.update(spine=(3-3*inhale, 1, -8), chest=(2-3*inhale, 2, -6),
                     neck=(-10+2*inhale, -1, 8),head=(-12+3*inhale, -1, 10))
        for side, sign in (("R",1),("L",-1)):
            key = "shoulder."+side
            x,y,z = bones[key]
            bones[key] = (x,y+sign*5*inhale,z)
    elif action == "Walk":
        phase = tau * i / (16 if view.startswith("front") else 8)
        swing = cos(phase)
        bones.update(pelvis=(0,2*sin(phase),-6*swing),spine=(4,-3*sin(phase),8*swing),
                     chest=(1,0,6*swing),neck=(-10,0,-4*swing),head=(-9,0,-4*swing))
        for side, sign in (("R",1),("L",-1)):
            stride = sign*swing
            lift = max(0,sign*sin(phase))
            knee = 9+47*lift**1.6
            hip = 27*stride-0.51*knee
            bones["thigh."+side]=(hip, -4*sign, -4*sign)
            bones["shin."+side]=(knee,0,0)
            bones["foot."+side]=(-hip-knee+22*lift,4*sign,0)
            bones["upper_arm."+side]=(-5-28*stride,-13*sign,6*sign)
            bones["forearm."+side]=(-17-9*stride,-6*sign,0)
    elif action == "Hit":
        bend,twist,guard = [(0,-5,0),(-28,19,13),(22,-24,52),(-12,12,3),(0,-6,0)][i]
        bones.update(spine=(bend*.60,twist*.24,twist*.42),chest=(bend*.40,twist*.22,twist*.58),
                     neck=(-10+bend*.24,0,-twist*.33),head=(-12+bend*.35,0,-twist*.45))
        for side, sign in (("R",1),("L",-1)):
            bones["upper_arm."+side]=(-7-guard*.42+sign*twist*.55,sign*(18 if i==1 else -11),0)
            bones["forearm."+side]=(-18-guard*1.3,-30*sign if i==2 else -10*sign,32*sign if i==2 else 0)
    elif action == "Defeat":
        if i==0:
            return playtest_pose("Hit",3,view)
        if i==4:
            fallen = SURGICAL_POSES["defeat_ground"]
            angle = (47 if view.startswith("front") else -29) * (1 if view.endswith("r") else -1)
            low = dict(fallen.bone_rotations_deg)
            for side, sign in (("R",1),("L",-1)):
                low["upper_arm."+side]=(-95,-25*sign,0)
                low["forearm."+side]=(-81,-8*sign,0)
            return replace(fallen,name=name,root_rotation_deg=(89,-2,angle),bone_rotations_deg=low)
        pitch,knee,reach=[(0,0,0),(28,78,25),(46,117,64),(78,126,113)][i]
        bones.update(spine=(pitch*.5,0,0),chest=(pitch*.5,0,0),neck=(8,0,0),head=(16,0,0))
        for side, sign in (("R",1),("L",-1)):
            bones["thigh."+side]=((-42,-19,-13)[i-1],6*sign,0)
            bones["shin."+side]=(knee,0,0)
            bones["foot."+side]=(-20,0,0)
            bones["upper_arm."+side]=(-reach,sign*-28,sign*1)
            bones["forearm."+side]=(-15,0,sign*8)
    else:
        raise ValueError(action)
    return PoseSpec(name, action, bone_rotations_deg=bones, recenter_xy_on_bbox=action=="Defeat")

