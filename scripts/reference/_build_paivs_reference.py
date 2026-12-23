# Builds scripts/reference/paivs.json and paivs_small_rv.json (docs/PaivsReference.md): pulmonary atresia with an
# intact ventricular septum at 72 h on PGE1, two types (user decisions 2026-12-23):
#   paivs           tripartite RV, near-normal tricuspid valve, severe TR with a large regurgitant volume
#   paivs_small_rv  small hypertrophied RV, small tricuspid valve, little TR volume at a fast jet
# Both have a SUPRASYSTEMIC RV (the catheter data, user decision), not Rudolph's "at or below systemic" for the
# larger RV. Borrowed rows come from term_neonate_72h.json, as in _build_tof_reference.py.
# Usage: python3 scripts/reference/_build_paivs_reference.py .   (from the engine root)
import json, sys, copy
ENG = sys.argv[1]
term = json.load(open(f"{ENG}/scripts/reference/term_neonate_72h.json"))
tv = {v["key"]: v for v in term["variables"]}

SOURCES = {
  "rudolph2009": {"cite": "Rudolph AM. Congenital Diseases of the Heart: Clinical-Physiological Considerations, 3rd ed. Wiley-Blackwell 2009; ch 15 (Fig 15.4, newborn with pulmonary atresia; 'Circulatory adjustments after birth')", "doi": None, "pmid": None},
  "lee2009": {"cite": "Lee ML et al. Yonsei Med J 2009;50:245-51 (PMC2678700): 6 neonates, tripartite RV, severe TR, catheter before valvulotomy", "doi": "10.3349/ymj.2009.50.2.245", "pmid": "19430558"},
  "giordano2022": {"cite": "Giordano M et al. Echocardiography 2022;39:724-31 (PMC9322398): 55 neonates with PA-IVS or critical PS before RV decompression", "doi": "10.1111/echo.15358", "pmid": "35466466"},
  "manhem2025": {"cite": "Manhem S et al. Pediatr Cardiol 2025;46:1523-36 (PMC12296880): all Swedish PA-IVS neonates 2007-2019, Tables 1-2", "doi": "10.1007/s00246-024-03566-x", "pmid": "38967792"},
  "satou2000": {"cite": "Satou GM et al. Am J Cardiol 2000;85:1319-24: TV z-score predicts RV-dependent coronaries (30 infants, median 1 d)", "doi": "10.1016/s0002-9149(00)00763-3", "pmid": "10831947"},
  "akagi1993": {"cite": "Akagi T et al. Am J Cardiol 1993;72:586-90: RV/LV systolic ratio with vs without coronary abnormalities (21 patients >= 6 mo)", "doi": "10.1016/0002-9149(93)90356-h", "pmid": "8362775"},
  "gentles1993": {"cite": "Gentles TL et al. Circulation 1993;88(5 Pt 2):II183-8: LV EDV and EF in PA-IVS (24 patients, 2 d - 33 mo)", "doi": None, "pmid": "8222152"},
  "matter2013": {"cite": "Matter M et al. Pediatr Cardiol 2013;34:1100-6: narrowest duct before stenting in duct-dependent pulmonary flow (33 infants, 4 PA-IVS)", "doi": "10.1007/s00246-012-0608-x", "pmid": "23239311"},
}

BORROW_NOTE = "Borrowed from term_neonate_72h (no PA-IVS-specific neonatal data; compensated neonate on PGE1, as the ToF and TAPVC sets). "
def borrow(key, **over):
    r = copy.deepcopy(tv[key])
    r["grade"] = "C (borrowed: " + r["grade"] + ")"
    r["notes"] = BORROW_NOTE + (r.get("notes") or "")
    r.update(over)
    return r

def row(key, group, label, unit, mean, low, high, sources, grade, readout, notes, range_type="target range", method="", age="72 h (by assumption)", sd=None, n=None):
    return dict(key=key, group=group, label=label, unit=unit, mean=mean, sd=sd, low=low, high=high, range_type=range_type,
                method=method, age=age, n=n, sources=sources, grade=grade, model_readout=readout, notes=notes)

RUDOLPH_FIG = "Rudolph Fig 15.4 (newborn with pulmonary atresia, duct patent): RV 120/12, aorta 80/50 m62, RA a12 v9 m7, LA a4 v6 m5; saturations systemic venous ~50, pulmonary venous 98, aortic ~80."

def shared():
    rows = [borrow(k) for k in ["hr", "sbp", "dbp", "map"]]
    rows += [borrow("ph"), borrow("pco2", notes=BORROW_NOTE + "Cyanotic infants run a normal or low PCO2 (Rudolph)."),
             borrow("glucose"), borrow("lactate"), borrow("hb"), borrow("hct"), borrow("temp")]
    rows.append(row("spo2", "gases", "SpO2 (pre-ductal)", "%", 80, 70, 90, ["rudolph2009", "giordano2022"], "B",
        "Monitor.sao2_pre",
        "Complete mixing in the left atrium: SaO2 is set by Qp:Qs (Rudolph). Fig 15.4: aortic ~80 %. Giordano 2022 at admission: 89.3 +/- 6.3 % overall, 85.4 +/- 6.8 % in those who stayed duct-dependent (mixed PA-IVS + critical PS, so an upper bound for atresia).",
        method="pulse oximetry / catheter"))
    rows.append(row("po2", "gases", "PaO2", "mmHg", 37.5, 35, 40, ["rudolph2009"], "B",
        "arterial po2 (AA)", "Rudolph: infants with pulmonary atresia who survive days to weeks on a patent duct usually have an arterial PO2 of 35-40 mmHg.", method="arterial blood gas"))
    rows.append(row("svo2_ven", "gases", "Systemic venous O2 saturation", "%", 50, 45, 60, ["rudolph2009"], "B/C",
        "so2 of RAIVCI/RASVC weighted by their right-to-left foramen flows (the whole systemic venous return); Monitor.svo2 reads the PA, which carries aortic blood here",
        RUDOLPH_FIG, method="catheter, textbook figure"))
    rows.append(row("pa_so2", "gases", "PA O2 saturation", "%", None, None, None, ["rudolph2009"], "-",
        "PA.so2", "Reported: = aortic saturation (the duct is the only inflow).", method="catheter"))
    rows.append(row("qp_qs", "flows", "Qp:Qs", "-", 1.7, 1.2, 2.2, ["rudolph2009"], "C (derived)",
        "pulmonary venous return (LL_VEN_PV + RL_VEN_PV) / qs",
        "Complete-mixing relation from Fig 15.4: (Ao 80 - venous 50) / (PV 98 - Ao 80) = 1.67.", method="Fick from figure saturations"))
    rows.append(row("qs", "flows", "Systemic output (Qs)", "mL/kg/min", 196, 108, 284, ["agata1994", "groves2011"], "C",
        "LV_AA flow - ductal Ao->PA flow, per kg", "Range borrowed from the term LVO row: the LV carries Qp + Qs, so Qs is its output less the duct."))
    rows.append(row("lvo", "flows", "LV output (= Qp + Qs)", "mL/kg/min", None, None, None, [], "-",
        "LV_AA flow per kg", "Reported: the only ventricle that ejects; carries the pulmonary AND systemic flow (Rudolph)."))
    rows.append(row("lv_ef", "function", "LV ejection fraction", "%", 60, 51, 69, ["gentles1993"], "B",
        "Heart.lv_ef", "Gentles 1993: LVEF 60 +/- 9 % before RV decompression, the same with and without coronary abnormalities (2 d - 33 mo).", sd=9, n=24, range_type="mean +/- SD", method="2D echo"))
    rows.append(row("cvp", "hemodynamics", "Right atrial mean pressure", "mmHg", 7, 4, 10, ["rudolph2009"], "B",
        "Monitor.minmax.cvp_pres_mean", RUDOLPH_FIG + " RA above LA: the gradient that drives the obligate right-to-left shunt.", method="catheter, textbook figure"))
    rows.append(row("la_m", "hemodynamics", "Left atrial mean pressure", "mmHg", 5, 3, 8, ["rudolph2009"], "B",
        "LA.pres (window mean)", RUDOLPH_FIG, method="catheter, textbook figure"))
    rows.append(row("asd_flow", "shunts", "Atrial shunt, right-to-left positive", "mL/kg/min", None, 0, None, ["rudolph2009"], "B (rule)",
        "-(LA_RAIVCI + LA_RASVC flow) per kg",
        "Obligate: 'eventually all systemic venous blood crosses the atrial septum' (Rudolph), so it equals Qs. Direction rule only.", method="direction rule"))
    rows.append(row("asd_size", "shunts", "Atrial communication", "mm", None, None, None, ["rudolph2009"], "-",
        "Shunts.diameter_fo", "Structural, 6 mm (non-restrictive). Rudolph: the foramen is unlikely to be restrictive in the neonatal period. No PA-IVS-specific neonatal diameter found."))
    rows.append(row("rvpa", "shunts", "Antegrade pulmonary-valve flow", "mL/kg/min", 0, 0, 0, ["rudolph2009"], "A (definition)",
        "RV_PA.flow per kg", "Atresia: no antegrade flow.", method="definition"))
    rows.append(row("duct", "shunts", "Ductal flow (Ao->PA positive)", "mL/kg/min", None, 0, None, ["rudolph2009", "matter2013"], "B/C",
        "Pda flow per kg (Ao->PA positive)",
        "The sole pulmonary supply (= Qp), aorta -> PA. Structural: 3.5 mm on PGE1 (user decision 2026-12-23, SpO2 sweep). Matter 2013: narrowest 1.9 +/- 0.6 mm before stenting in duct-dependent infants 3-56 d (only 4 PA-IVS), i.e. ducts that were failing.",
        method="structural / direction"))
    rows.append(row("spo2_closed", "test", "SpO2 after duct closure", "%", None, None, 40, ["rudolph2009"], "C",
        "probe duct-closure pass: Monitor.sao2_pre",
        "Sole pulmonary supply: 'the establishment of adequate pulmonary blood flow postnatally depends almost entirely on the diameter of the ductus' (Rudolph). Expect collapse.", method="rule"))
    return rows

def ptype(d):
    out = []
    out.append(row("rv_peak", "paivs", "RV peak systolic pressure", "mmHg", *d["rv"], d["rv_src"], d["rv_grade"],
        "per-beat max RV.pres", d["rv_note"], method="catheter", sd=d.get("rv_sd"), n=d.get("rv_n"), range_type=d.get("rv_rt", "target range")))
    out.append(row("rv_lv_ratio", "paivs", "RV / LV peak systolic pressure", "-", *d["ratio"], d["ratio_src"], "B/C",
        "per-beat max RV.pres / per-beat max LV.pres", d["ratio_note"], method="catheter"))
    out.append(row("tr_flow", "paivs", "Tricuspid regurgitant volume", "mL/kg/min", *d["trq"], ["rudolph2009"], "C (rule)",
        "backward RAIVCI_RV + RASVC_RV flow, window mean, per kg", d["trq_note"], method="direction / size rule"))
    out.append(row("tr_v", "paivs", "TR peak jet velocity", "m/s", *d["trv"], d["trv_src"], "C (derived)",
        "per-beat max of backward tricuspid flow / open area of each half (the valve's velocity read-out is blank while the leaflets are shut)",
        d["trv_note"], method="modified Bernoulli from the RV - RA pressure"))
    out.append(row("tv_mv", "paivs", "Tricuspid / mitral annulus ratio", "-", *d["tvmv"], ["manhem2025", "satou2000"], "A",
        "sqrt(2) x RAIVCI_RV.diameter / LA_LV.diameter (the tricuspid is split over the two RA halves)", d["tvmv_note"], method="echo", range_type="median (IQR)"))
    out.append(row("ecc_es", "paivs", "LV eccentricity index, end-systole", "-", None, None, None, [], "-",
        "IVS.ecc_index_es", d["ecc_note"], method="reported"))
    return out

P = {
 "paivs": dict(
   title="Pulmonary atresia with intact ventricular septum, tripartite RV, on PGE1",
   desc="Term neonate 3.545 kg at 72 h with PA-IVS, a tripartite right ventricle and severe tricuspid regurgitation: the blind RV is suprasystemic and empties only backwards into the RA; all systemic venous return crosses the foramen right-to-left; the duct (3.5 mm, PGE1) is the sole pulmonary supply.",
   rv=(100, 77, 140), rv_src=["giordano2022", "lee2009"], rv_grade="B",
   rv_note="Target from the agreed RV/LV band x the model's LV peak (~70). Giordano 2022: 77.7 +/- 18.1 (45-140) mmHg before decompression (mixed with critical PS); Lee 2009: RV-PA gradient 76-136 mmHg in tripartite RVs with severe TR.",
   ratio=(1.4, 1.3, 1.5), ratio_src=["lee2009", "giordano2022", "akagi1993"],
   ratio_note="User decision 2026-12-23: suprasystemic, ~1.3-1.5. Lee 2009: 1.43-2.33 with a tripartite RV, severe TR and TV z -0.1 to -1.7; Giordano 2022 RV/aorta 1.6 +/- 0.4. Rudolph's 'RV does not usually exceed systemic' with a large RV and severe TR describes the dilated, Ebstein-like variant (rejected for this patient). Akagi 1993 (>= 6 mo): 0.72 +/- 0.50 without coronary abnormalities.",
   trq=(None, 150, None), trq_note="Rule: a large regurgitant volume. Rudolph: when the tricuspid orifice is large there is free regurgitation and, in view of the greater volume entering it, the RV cavity is considerably larger; RA enlarged with a prominent v wave. No neonatal volume measured; the 150 mL/kg/min floor (about the systemic output) is a C-grade choice.",
   trv=(4.6, 3.9, 5.3), trv_src=["giordano2022"],
   trv_note="From Giordano 2022's echo RVSP by TR Doppler, 93.2 +/- 26.3 mmHg, less an RA of ~7: v = sqrt((RVSP - RA)/4) = 4.6 (3.9-5.3 at +/- 1 SD).",
   tvmv=(0.95, 0.78, 1.09), tvmv_note="Manhem 2025 Table 2 (RV decompressed, bi/tripartite, membranous atresia): TV/MV 0.93 (0.85-1.09) and 0.95 (0.78-1.04); TV 11.5-12.0 mm, z -0.04 / 0.52. Structural lever (TV 11.6 mm in the model).",
   ecc_note="Reported: the septum stays about flat (the RV's pressure is offloaded by the TR)."),
 "paivs_small_rv": dict(
   title="Pulmonary atresia with intact ventricular septum, small RV, on PGE1",
   desc="Term neonate 3.545 kg at 72 h with PA-IVS, a small hypertrophied right ventricle and a small tricuspid valve (the RV-dependent-coronary type; sinusoids not modelled): the blind RV is markedly suprasystemic with little TR volume; all systemic venous return crosses the foramen right-to-left; the duct (3.5 mm, PGE1) is the sole pulmonary supply.",
   rv=(120, 90, 140), rv_src=["rudolph2009", "giordano2022"], rv_grade="B",
   rv_note="Rudolph Fig 15.4 (the small-RV newborn): RV 120/12. Upper bound: the maximum in Giordano 2022 (140 mmHg).",
   ratio=(1.75, 1.5, 2.0), ratio_src=["rudolph2009", "lee2009", "giordano2022", "akagi1993"],
   ratio_note="User decision 2026-12-23: ~1.5-2. Rudolph Fig 15.4: 120 / 80 = 1.5; Giordano 2022 RV/aorta 1.6 +/- 0.4 (to 2.3); Akagi 1993 (>= 6 mo) 1.33 +/- 0.24 with ventriculo-coronary connections and coronary abnormalities.",
   trq=(None, None, 100), trq_note="Rule: a small regurgitant volume. Rudolph: with a small annulus 'the volume of blood that enters the ventricle and ejected back into the atrium is quite small; the circulation is very similar to that in tricuspid atresia'. The 100 mL/kg/min ceiling is a C-grade choice.",
   trv=(5.3, 4.6, 5.9), trv_src=["rudolph2009", "giordano2022"],
   trv_note="From the RV band less an RA of ~7: sqrt((120 - 7)/4) = 5.3 (4.6-5.9 for RV 90-140).",
   tvmv=(0.55, 0.41, 0.82), tvmv_note="Manhem 2025 Table 1 (RV not decompressed): TV/MV 0.50 (0.41-0.68) and 0.57 (0.47-0.82); TV 6.7-7.5 mm, z -2.08 / -2.43, ventriculo-coronary connections in 60-70 %. Satou 2000: TV z <= -2.5 predicts RV-dependent coronaries (sensitivity 100 %, specificity 83 %). Structural lever (TV 6.7 mm in the model).",
   ecc_note="Reported: the suprasystemic RV flattens the septum into the LV in systole (D-shaped LV, index > 1)."),
}

# known, deliberate mismatches (user decision 2026-12-23: document, do not tune); the probe flags them "lim"
LIMITS = {
  "map": "Duct runoff: the 3.5 mm PGE1 duct drains the aorta in diastole (diastolic ~31 mmHg), as in tof_pa (MAP 46.7). "
         "The 45 mmHg floor is borrowed from the healthy term baby; no measured PA-IVS neonatal pressure was found, so "
         "systemic resistance is not raised to meet it.",
  "po2": "Rudolph's two figures do not fit one curve: SaO2 ~80 % and PaO2 35-40 mmHg belong together only on an adult "
         "dissociation curve. At 72 h, with mostly fetal haemoglobin, the model's SpO2 of 77-79 % (inside Rudolph's ~80) "
         "corresponds to a PaO2 of ~30 mmHg. The saturation is matched; the PaO2 follows from it.",
  "lv_ef": "The LV is the only ventricle that ejects and carries Qp + Qs (~320 mL/kg/min, ~1.6 x the term output), so the "
           "volume-loaded LV ejects a larger fraction. Gentles 1993 is 2 d - 33 mo, mostly beyond the duct-dependent "
           "neonatal state; no 72 h value on PGE1 was found.",
}

for name, d in P.items():
    rows = shared() + ptype(d)
    for r in rows:
        if r["key"] in LIMITS: r["limitation"] = LIMITS[r["key"]]
    used = sorted({s for r in rows for s in r["sources"]})
    src = {k: (SOURCES.get(k) or term["sources"][k]) for k in used}
    out = {"name": name, "title": d["title"], "description": d["desc"], "state": "calm, mixed sleep/awake",
           "compiled": "2026-12-23", "doc": "docs/PaivsReference.md", "base": "term_neonate_72h",
           "grades": "A = neonatal PA-IVS primary data/definition; B = PA-IVS catheter/echo series or textbook figure; C = derived, rule or borrowed from term_neonate_72h",
           "sources": src, "variables": rows}
    json.dump(out, open(f"{ENG}/scripts/reference/{name}.json", "w"), indent=1, ensure_ascii=False)
    print(name, len(rows), "rows,", len(src), "sources")
