"""Definições de poses 3D cirúrgicas e utilitários de aplicação na Armature (Blender)."""

from __future__ import annotations

import math
from dataclasses import dataclass, field
from typing import Any


@dataclass(frozen=True)
class PoseSpec:
    """Pose esquelética em ângulos Euler XYZ (graus) locais por osso + offset/rotação da raiz."""

    name: str
    description: str
    root_rotation_deg: tuple[float, float, float] = (0.0, 0.0, 0.0)
    root_location: tuple[float, float, float] = (0.0, 0.0, 0.0)
    bone_rotations_deg: dict[str, tuple[float, float, float]] = field(default_factory=dict)
    # Permite ajuste fino de enquadramento horizontal no chão (ex.: Defeat deitado no centro)
    recenter_xy_on_bbox: bool = False

    def to_dict(self) -> dict[str, Any]:
        return {
            "name": self.name,
            "description": self.description,
            "root_rotation_deg": list(self.root_rotation_deg),
            "root_location": list(self.root_location),
            "bone_rotations_deg": {k: list(v) for k, v in self.bone_rotations_deg.items()},
            "recenter_xy_on_bbox": self.recenter_xy_on_bbox,
        }


# Convenção da Armature em Blender (Z-up, personagem olhando para -Y):
# - +X = esquerda anatômica do personagem, -X = direita anatômica do personagem
# - Rotação local X positiva em ossos apontando para cima (+Z): inclina para FRENTE (-Y)
# - Rotação local X positiva em ossos apontando para baixo (-Z, pernas/braços): balança para TRÁS (+Y),
#   e X negativa balança para FRENTE (-Y).
# - Z positiva gira anti-horário visto de cima (ombro direito vai para frente -Y, ombro esquerdo recua +Y).

ATTACK_UNARMED_5F_POSES = tuple(f"attack_unarmed_{i:02d}" for i in range(5))
ATTACK_UNARMED_PITCH_DEG = 26.0

# Mesmo apoio nas cinco poses. O giro parte da coluna, sem deslocar as botas.
_ATTACK_BASE = {
    "pelvis": (0.0, 0.0, -4.0),
    "thigh.L": (-8.0, -10.0, 8.0),
    "shin.L": (14.0, 5.0, 0.0),
    "foot.L": (-6.0, 5.0, 6.0),
    "thigh.R": (-8.0, 10.0, -8.0),
    "shin.R": (14.0, -5.0, 0.0),
    "foot.R": (-6.0, -5.0, -6.0),
}

SURGICAL_POSES: dict[str, PoseSpec] = {
    "idle": PoseSpec(
        name="idle",
        description="Postura marcial compacta de Orc Brawler (guarda pugilista fechada, pés nivelados em groundY).",
        root_rotation_deg=(0.0, 0.0, 0.0),
        bone_rotations_deg={
            # Tronco firme e peito aberto (pés quase no mesmo plano de solo, silhueta heróica ~76-82px!)
            "pelvis": (0.0, 0.0, -4.0),
            "spine": (2.0, 0.0, -4.0),
            "chest": (0.0, 0.0, -3.0),
            "neck": (-10.0, 0.0, 5.0),
            "head": (-12.0, 0.0, 6.0),
            # Braço esquerdo fechado em guarda marcial sólida
            "shoulder.L": (0.0, 10.0, 6.0),
            "upper_arm.L": (-16.0, 24.0, -10.0),
            "forearm.L": (-60.0, 12.0, 22.0),
            "hand.L": (-8.0, 0.0, 10.0),
            # Braço direito dominante fechado e pronto para golpear
            "shoulder.R": (0.0, -10.0, -6.0),
            "upper_arm.R": (-10.0, -24.0, 10.0),
            "forearm.R": (-50.0, -12.0, -18.0),
            "hand.R": (-6.0, 0.0, -8.0),
            # Base larga nivelada (ambas as botas firmes perto de groundY=126!)
            "thigh.L": (-8.0, -10.0, 8.0),
            "shin.L": (14.0, 5.0, 0.0),
            "foot.L": (-6.0, 5.0, 6.0),
            "thigh.R": (-8.0, 10.0, -8.0),
            "shin.R": (14.0, -5.0, 0.0),
            "foot.R": (-6.0, -5.0, -6.0),
        },
    ),
    "attack_unarmed_peak": PoseSpec(
        name="attack_unarmed_peak",
        description="F02 pico do soco cruzado direito em 3D real: torção de quadril/peito, punho direito estendido e esquerdo em guarda.",
        root_rotation_deg=(0.0, 0.0, 0.0),
        bone_rotations_deg={
            # Torção agressiva em +Z com altura corporal mantida (~110-116px) e rosto firme no alvo!
            "pelvis": (4.0, -2.0, 12.0),
            "spine": (6.0, -2.0, 16.0),
            "chest": (5.0, -3.0, 20.0),
            "neck": (-12.0, 3.0, -22.0),
            "head": (-14.0, 3.0, -24.0),
            # Braço DIREITO dominante: soco cruzado pesado estendido para frente-direita!
            "shoulder.R": (6.0, -10.0, 18.0),
            "upper_arm.R": (-80.0, -20.0, 16.0),
            "forearm.R": (-10.0, -6.0, -6.0),
            "hand.R": (4.0, 0.0, 0.0),
            # Braço ESQUERDO: recolhido em guarda alta à frente do queixo (ambos os braços legíveis!)
            "shoulder.L": (4.0, 8.0, -8.0),
            "upper_arm.L": (-42.0, 18.0, -14.0),
            "forearm.L": (-88.0, 14.0, 24.0),
            "hand.L": (-10.0, 0.0, 14.0),
            # Pernas firmes em avanço
            "thigh.L": (-18.0, -9.0, 8.0),
            "shin.L": (24.0, 4.0, 0.0),
            "foot.L": (-6.0, 6.0, 6.0),
            "thigh.R": (10.0, 10.0, -12.0),
            "shin.R": (16.0, -4.0, 0.0),
            "foot.R": (-22.0, -6.0, -6.0),
        },
        recenter_xy_on_bbox=True,
    ),
    "attack_unarmed_00": PoseSpec(
        name="attack_unarmed_00",
        description="F00 Postura inicial com punhos ao lado do quadril.",
        bone_rotations_deg={
            **_ATTACK_BASE,
            "spine": (0.0, 1.0, -8.0),
            "chest": (-1.0, 2.0, -6.0),
            "shoulder.R": (0.0, 5.0, -11.0),
            "upper_arm.R": (-8.0, -6.0, 16.0),
            "forearm.R": (-16.0, -18.0, 0.0),
            "shoulder.L": (0.0, -6.0, 16.0),
            "upper_arm.L": (-5.0, 5.0, -6.0),
            "forearm.L": (-18.0, 7.0, 8.0),
            "neck": (-10.0, -1.0, 8.0),
            "head": (-12.0, -1.0, 10.0),
        },
    ),
    "attack_unarmed_01": PoseSpec(
        name="attack_unarmed_01",
        description="F01 Cotovelo recua dobrado e o punho sobe até a costela.",
        bone_rotations_deg={
            **_ATTACK_BASE,
            "spine": (0.0, 0.0, -11.0),
            "chest": (-1.0, 2.0, -10.0),
            "shoulder.R": (1.0, 12.0, -8.0),
            "upper_arm.R": (12.0, 13.0, 28.0),
            "forearm.R": (-76.0, -20.0, 12.0),
            "shoulder.L": (2.0, -8.0, 15.0),
            "upper_arm.L": (4.0, 7.0, -7.0),
            "forearm.L": (-11.0, 5.0, 12.0),
            "neck": (-10.0, -1.0, 12.0),
            "head": (-12.0, -1.0, 13.0),
        },
    ),
    "attack_unarmed_02": PoseSpec(
        name="attack_unarmed_02",
        description="F02 O ombro avança e o braço inteiro se estende na diagonal.",
        bone_rotations_deg={
            **_ATTACK_BASE,
            "spine": (-1.0, 4.0, 11.0),
            "chest": (0.0, 7.0, 20.0),
            "shoulder.R": (2.0, 14.0, 13.0),
            "upper_arm.R": (-96.0, -28.0, 28.0),
            "forearm.R": (6.0, 8.0, -6.0),
            "shoulder.L": (-2.0, -12.0, 6.0),
            "upper_arm.L": (-14.0, 9.0, -16.0),
            "forearm.L": (-11.0, 15.0, 6.0),
            "neck": (-10.0, -5.0, -14.0),
            "head": (-12.0, -4.0, -13.0),
        },
    ),
    "attack_unarmed_03": PoseSpec(
        name="attack_unarmed_03",
        description="F03 O cotovelo dobra enquanto o punho retorna na mesma diagonal.",
        bone_rotations_deg={
            **_ATTACK_BASE,
            "spine": (-1.0, 5.0, 6.0),
            "chest": (0.0, 6.0, 16.0),
            "shoulder.R": (1.0, 14.0, 8.0),
            "upper_arm.R": (-82.0, -7.0, 21.0),
            "forearm.R": (6.0, -12.0, -5.0),
            "shoulder.L": (-2.0, -12.0, 9.0),
            "upper_arm.L": (-15.0, 2.0, -19.0),
            "forearm.L": (-10.0, 17.0, 4.0),
            "neck": (-10.0, -5.0, -10.0),
            "head": (-12.0, -4.0, -8.0),
        },
    ),
    "attack_unarmed_04": PoseSpec(
        name="attack_unarmed_04",
        description="F04 Retorno à base com a mão próxima ao quadril.",
        bone_rotations_deg={
            **_ATTACK_BASE,
            "spine": (0.0, 2.0, -8.0),
            "chest": (0.0, 3.0, -7.0),
            "shoulder.R": (0.0, 6.0, -13.0),
            "upper_arm.R": (-5.0, -13.0, 15.0),
            "forearm.R": (-18.0, -21.0, 2.0),
            "shoulder.L": (0.0, -8.0, 19.0),
            "upper_arm.L": (-5.0, 5.0, -8.0),
            "forearm.L": (-17.0, 9.0, 8.0),
            "neck": (-10.0, -1.0, 8.0),
            "head": (-12.0, -1.0, 10.0),
        },
    ),
    "defeat_ground": PoseSpec(
        name="defeat_ground",
        description="F04 colapso real de bruços no chão em 3D (alinhado horizontalmente no solo em 37.5 deg, h~44-55px, igual OrcWarrior F04).",
        # Com front_r yaw=+28 deg, root Z=+62 deg soma ~90 deg -> corpo deita HORIZONTALMENTE da esquerda (botas) para direita (cabeça)!
        root_rotation_deg=(88.0, -2.0, 62.0),
        bone_rotations_deg={
            "pelvis": (2.0, 0.0, 0.0),
            "spine": (-4.0, 2.0, 4.0),
            "chest": (-6.0, 2.0, 4.0),
            # Cabeça caída de bruços para baixo-direita (nuca, faixa e rosto de perfil no chão)
            "neck": (16.0, -6.0, -10.0),
            "head": (24.0, -8.0, -14.0),
            # Braços dobrados rentes ao chão ao lado da cabeça (h ~ 46-54px, ZERO braço vazando para baixo!)
            "shoulder.L": (8.0, 14.0, 8.0),
            "upper_arm.L": (-132.0, 18.0, -22.0),
            "forearm.L": (-30.0, 6.0, 32.0),
            "hand.L": (18.0, 0.0, 0.0),
            "shoulder.R": (8.0, -14.0, -8.0),
            "upper_arm.R": (-144.0, -16.0, 28.0),
            "forearm.R": (-24.0, -8.0, -44.0),
            "hand.R": (18.0, 0.0, 0.0),
            # Pernas com dobra suave compactando a largura total para ~115-120px com folga lateral!
            "thigh.L": (-10.0, -5.0, 8.0),
            "shin.L": (26.0, 3.0, 0.0),
            "foot.L": (40.0, 6.0, 12.0),
            "thigh.R": (2.0, 5.0, -8.0),
            "shin.R": (24.0, -3.0, 0.0),
            "foot.R": (42.0, -6.0, -10.0),
        },
        recenter_xy_on_bbox=True,
    ),
}


def apply_pose_bpy(
    armature_obj: Any,
    pose_spec: PoseSpec,
    *,
    view_yaw_deg: float = 0.0,
    mesh_objects: list[Any] | None = None,
) -> dict[str, Any]:
    """Aplica uma `PoseSpec` + rotação de vista `view_yaw_deg` na Armature dentro do Blender e crava Z_min = 0."""
    import bpy  # type: ignore[import-not-found]
    from mathutils import Euler, Vector  # type: ignore[import-not-found]

    # Reseta todos os pose bones primeiro
    for pbone in armature_obj.pose.bones:
        pbone.rotation_mode = "XYZ"
        pbone.rotation_euler = Euler((0.0, 0.0, 0.0), "XYZ")
        pbone.location = Vector((0.0, 0.0, 0.0))
        pbone.scale = Vector((1.0, 1.0, 1.0))

    # Aplica rotações em espaço anatômico intuitivo do personagem (X=pitch, Y=roll, Z=yaw)
    # convertendo pela matriz de repouso do osso para ficar 100% independente de bone roll do Blender.
    for bone_name, deg_xyz in pose_spec.bone_rotations_deg.items():
        pbone = armature_obj.pose.bones.get(bone_name)
        if pbone is None:
            continue
        r_world = Euler(
            (math.radians(deg_xyz[0]), math.radians(deg_xyz[1]), math.radians(deg_xyz[2])),
            "XYZ",
        ).to_matrix()
        r_rest = pbone.bone.matrix_local.to_3x3()
        r_local = r_rest.inverted() @ r_world @ r_rest
        pbone.rotation_mode = "QUATERNION"
        pbone.rotation_quaternion = r_local.to_quaternion()

    # Aplica rotação da raiz (pose) + yaw da vista no objeto da Armature
    root_pbone = armature_obj.pose.bones.get("root")
    if root_pbone is not None:
        rx, ry, rz = pose_spec.root_rotation_deg
        r_world = Euler((math.radians(rx), math.radians(ry), math.radians(rz)), "XYZ").to_matrix()
        r_rest = root_pbone.bone.matrix_local.to_3x3()
        r_local = r_rest.inverted() @ r_world @ r_rest
        root_pbone.rotation_mode = "QUATERNION"
        root_pbone.rotation_quaternion = r_local.to_quaternion()
        root_pbone.location = Vector(pose_spec.root_location)

    armature_obj.rotation_mode = "XYZ"
    armature_obj.rotation_euler = Euler((0.0, 0.0, math.radians(view_yaw_deg)), "XYZ")
    armature_obj.location = Vector((0.0, 0.0, 0.0))

    bpy.context.view_layer.update()

    # Calcula bounding box real pós-deformação para aterramento exato em Z = 0.0
    depsgraph = bpy.context.evaluated_depsgraph_get()
    targets = mesh_objects if mesh_objects is not None else [
        obj for obj in bpy.data.objects if obj.type == "MESH" and not obj.hide_render
    ]

    min_x = min_y = min_z = float("inf")
    max_x = max_y = max_z = float("-inf")
    for obj in targets:
        eval_obj = obj.evaluated_get(depsgraph)
        me = eval_obj.to_mesh()
        try:
            mat = eval_obj.matrix_world
            for v in me.vertices:
                co = mat @ v.co
                if co.x < min_x:
                    min_x = co.x
                if co.x > max_x:
                    max_x = co.x
                if co.y < min_y:
                    min_y = co.y
                if co.y > max_y:
                    max_y = co.y
                if co.z < min_z:
                    min_z = co.z
                if co.z > max_z:
                    max_z = co.z
        finally:
            eval_obj.to_mesh_clear()

    if math.isfinite(min_z):
        shift_z = -min_z
        shift_x = -0.5 * (min_x + max_x) if pose_spec.recenter_xy_on_bbox else 0.0
        shift_y = -0.5 * (min_y + max_y) if pose_spec.recenter_xy_on_bbox else 0.0
        armature_obj.location = Vector((shift_x, shift_y, shift_z))
        bpy.context.view_layer.update()
        min_x += shift_x
        max_x += shift_x
        min_y += shift_y
        max_y += shift_y
        min_z += shift_z
        max_z += shift_z

    return {
        "bbox_min": [round(min_x, 4), round(min_y, 4), round(min_z, 4)],
        "bbox_max": [round(max_x, 4), round(max_y, 4), round(max_z, 4)],
        "world_height": round(max_z - min_z, 4) if math.isfinite(min_z) else 0.0,
        "world_width_x": round(max_x - min_x, 4) if math.isfinite(min_x) else 0.0,
    }
