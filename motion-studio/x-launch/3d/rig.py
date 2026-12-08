"""rig.py — pose MPFB game-engine rigs for acting.

Limbs are IK (hands and feet go where the scene needs them), spine/neck/head are FK rotations,
fingers curl per gesture. A character is placed by its seat: pelvis over the bench, facing a yaw.
All poses are expressed in the character's seat frame: x = their left, y = their forward, z = up (metres).
"""
import bpy, math
from mathutils import Vector, Matrix, Euler

FINGERS = ("index", "middle", "ring", "pinky")


def _empty(name, size=.03):
    e = bpy.data.objects.new(name, None); e.empty_display_size = size; e.empty_display_type = 'SPHERE'
    bpy.context.scene.collection.objects.link(e); return e


class Actor:
    def __init__(self, name, arm, body, seat, yaw, pelvis_h=.58, seat_z=.46):
        """seat: (x, y) of the pelvis on the bench (world); yaw: radians, 0 = facing -Y (toward camera)."""
        self.name, self.arm, self.body = name, arm, body
        self.seat, self.yaw = Vector((seat[0], seat[1], seat_z)), yaw
        rest_pelvis = arm.data.bones["pelvis"].head_local.copy()
        self.drop = rest_pelvis.z - pelvis_h
        arm.rotation_mode = 'XYZ'; arm.rotation_euler = (0, 0, yaw)
        arm.location = (seat[0] - 0, seat[1], -self.drop)
        # correct for the pelvis not sitting at the armature origin in x/y
        off = Matrix.Rotation(yaw, 4, 'Z') @ Vector((rest_pelvis.x, rest_pelvis.y, 0))
        arm.location = (seat[0] - off.x, seat[1] - off.y, -self.drop)
        self.T = {}
        for side in ("l", "r"):
            for part, bone, chain in (("hand", "lowerarm_" + side, 2), ("foot", "calf_" + side, 2)):
                tgt = _empty(f"{name}.{part}.{side}"); pole = _empty(f"{name}.{part}pole.{side}", .02)
                c = arm.pose.bones[bone].constraints.new('IK'); c.target = tgt; c.chain_count = chain
                c.pole_target = pole; c.pole_angle = math.radians(-90 if part == "hand" else 90)
                self.T[f"{part}.{side}"] = tgt; self.T[f"{part}pole.{side}"] = pole
        for pb in arm.pose.bones: pb.rotation_mode = 'XYZ'

    # seat frame → world
    def W(self, p):
        """p = (left, forward, up) relative to the seat point on the bench surface."""
        x, f, z = p
        R = Matrix.Rotation(self.yaw, 3, 'Z')
        # character forward is -Y in rest; their left is +X
        return self.seat + R @ Vector((x, -f, z))

    def pose(self, P):
        a = self.arm.pose.bones
        sp = P.get("spine", (0, 0, 0))                      # (lean fwd, twist, side bend) radians, spread over 3 bones
        for i, bn in enumerate(("spine_01", "spine_02", "spine_03")):
            a[bn].rotation_euler = Euler((sp[0] * (.25, .35, .4)[i], sp[1] * (.2, .35, .45)[i], sp[2] * .33), 'XYZ')
        nk = P.get("neck", (0, 0, 0)); a["neck_01"].rotation_euler = Euler((nk[0], nk[1], nk[2]), 'XYZ')
        hd = P.get("head", (0, 0, 0)); a["head"].rotation_euler = Euler((hd[0], hd[1], hd[2]), 'XYZ')
        for side in ("l", "r"):
            s = 1 if side == "l" else -1
            hand = P.get("hand_" + side, (s * .22, .28, .3))
            self.T["hand." + side].location = self.W(hand)
            self.T["handpole." + side].location = self.W(P.get("elbow_" + side, (s * .45, -.2, .25)))
            foot = P.get("foot_" + side, (s * .12, .5, -.38))
            self.T["foot." + side].location = self.W(foot)
            self.T["footpole." + side].location = self.W((foot[0], foot[1] + .4, .1))
            a["hand_" + side].rotation_euler = Euler(P.get("wrist_" + side, (0, 0, 0)), 'XYZ')
            curl(a, side, P.get("grip_" + side, "relaxed"))


GRIPS = {   # (index, middle, ring, pinky) curl per joint in radians, thumb
    "relaxed": ((.25, .3, .25), (.3, .35, .3), (.35, .4, .3), (.4, .4, .3), (.1, .2)),
    "fist":    ((1.3, 1.5, .9), (1.4, 1.6, .9), (1.4, 1.6, .9), (1.4, 1.5, .9), (.4, .7)),
    "point":   ((0, .02, 0), (1.4, 1.6, .9), (1.4, 1.6, .9), (1.4, 1.5, .9), (.4, .6)),
    "open":    ((-.05, 0, 0), (-.05, 0, 0), (-.05, 0, 0), (-.05, 0, 0), (0, 0)),
    "hold":    ((.9, .9, .5), (1.0, 1.0, .5), (1.0, 1.0, .5), (1.0, .9, .5), (.5, .3)),
}


def curl(a, side, grip):
    g = GRIPS[grip]
    for fi, f in enumerate(FINGERS):
        for j in range(3):
            pb = a.get(f"{f}_0{j + 1}_{side}")
            if pb: pb.rotation_euler = Euler((g[fi][j], 0, 0), 'XYZ')
    for j, v in enumerate(g[4]):
        pb = a.get(f"thumb_0{j + 2}_{side}")
        if pb: pb.rotation_euler = Euler((v, 0, 0), 'XYZ')
