"""cast.py — build the five friends and the chaiwala as MPFB humans (CC0 MakeHuman assets).

Each spec sets phenotype (gender, age, build, ethnicity mix toward South Asian), skin, hair, brows,
clothes and a rig. make_human() returns (basemesh, armature).
"""
import bpy
from bl_ext.blender_org.mpfb.services.humanservice import HumanService
from bl_ext.blender_org.mpfb.services.targetservice import TargetService

# South Asian phenotypes are approximated as a mix of the three MakeHuman race targets.
def race(asian, caucasian, african):
    s = asian + caucasian + african
    return {"asian": asian / s, "caucasian": caucasian / s, "african": african / s}

CAST = {
    "arjun": dict(gender=1.0, age=.5, muscle=.55, weight=.5, height=.6, race=race(.25, .5, .25),
                  skin="young_caucasian_male/young_caucasian_male.mhmat", hair="short02/short02.mhclo", brows="eyebrow001/eyebrow001.mhclo",
                  clothes=["male_casualsuit02/male_casualsuit02.mhclo", "shoes02/shoes02.mhclo"], tone=.55),
    "meera": dict(gender=0.0, age=.48, muscle=.45, weight=.45, height=.45, race=race(.25, .45, .3),
                  skin="young_caucasian_female/young_caucasian_female.mhmat", hair="long01/long01.mhclo", brows="eyebrow010/eyebrow010.mhclo",
                  clothes=["female_casualsuit01/female_casualsuit01.mhclo", "shoes05/shoes05.mhclo"], tone=.6),
    "kabir": dict(gender=1.0, age=.45, muscle=.5, weight=.6, height=.55, race=race(.3, .5, .2),
                  skin="young_asian_male/young_asian_male.mhmat", hair="short04/short04.mhclo", brows="eyebrow003/eyebrow003.mhclo",
                  clothes=["male_casualsuit04/male_casualsuit04.mhclo", "shoes01/shoes01.mhclo"], tone=.45),
    "rohan": dict(gender=1.0, age=.52, muscle=.45, weight=.45, height=.5, race=race(.2, .45, .35),
                  skin="young_african_male/young_african_male.mhmat", hair="short01/short01.mhclo", brows="eyebrow006/eyebrow006.mhclo",
                  clothes=["male_casualsuit01/male_casualsuit01.mhclo", "shoes03/shoes03.mhclo"], tone=.7),
    "zoya": dict(gender=0.0, age=.45, muscle=.45, weight=.5, height=.4, race=race(.3, .45, .25),
                 skin="young_asian_female/young_asian_female.mhmat", hair="ponytail01/ponytail01.mhclo", brows="eyebrow011/eyebrow011.mhclo",
                 clothes=["female_casualsuit02/female_casualsuit02.mhclo", "shoes06/shoes06.mhclo"], tone=.5),
    "chaiwala": dict(gender=1.0, age=.75, muscle=.5, weight=.62, height=.45, race=race(.2, .4, .4),
                     skin="middleage_african_male/middleage_african_male.mhmat", hair="short03/short03.mhclo", brows="eyebrow005/eyebrow005.mhclo",
                     clothes=["male_worksuit01/male_worksuit01.mhclo"], tone=.75),
}


def make_human(name, rig="default"):
    s = CAST[name]
    info = HumanService._create_default_human_info_dict()
    info["name"] = name
    info["phenotype"].update({k: s[k] for k in ("gender", "age", "muscle", "weight", "height")})
    info["phenotype"]["race"] = s["race"]
    info["phenotype"]["proportions"] = .6
    info["skin_mhmat"] = s["skin"]
    info["skin_material_type"] = "ENHANCED_SSS"
    info["eyes"] = "high-poly/high-poly.mhclo"
    info["eyes_material_type"] = "PROCEDURAL_EYES"
    info["eyebrows"] = s["brows"]
    info["eyelashes"] = "eyelashes01/eyelashes01.mhclo"
    info["teeth"] = "teeth_base/teeth_base.mhclo"
    info["tongue"] = ""
    info["hair"] = s["hair"]
    info["clothes"] = s["clothes"]
    info["rig"] = rig
    info["alternative_materials"] = {}
    settings = HumanService.get_default_deserialization_settings()
    settings["subdiv_levels"] = 1
    basemesh = HumanService.deserialize_from_dict(info, settings)
    basemesh.name = name + ".body"
    arm = basemesh.parent if basemesh.parent and basemesh.parent.type == 'ARMATURE' else None
    return basemesh, arm


def load_face_units(basemesh, names):
    """Load expression face units as shape keys (e.g. 'mouth-open', 'eye-left-closure')."""
    keys = {}
    eth = "asian"
    for n in names:
        path = TargetService.target_full_path(n) if hasattr(TargetService, "target_full_path") else None
        if path is None:
            import os
            from bl_ext.blender_org.mpfb.services.locationservice import LocationService
            path = os.path.join(LocationService.get_mpfb_data("targets"), "expression", "units", eth, n + ".target.gz")
        TargetService.load_target(basemesh, path, weight=0.0, name="ex-" + n)
        keys[n] = basemesh.data.shape_keys.key_blocks["ex-" + n]
    return keys
