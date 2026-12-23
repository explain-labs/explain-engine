# Builds scripts/reference/pavsd_mapca_duct.json and pavsd_mapca.json (docs/PavsdReference.md): pulmonary atresia
# with a ventricular septal defect and major aortopulmonary collateral arteries at 72 h, two patterns of pulmonary
# supply (user decisions 2026-12-23):
#   pavsd_mapca_duct  Basel 079: confluent hypoplastic central PAs fed by a duct on PGE1 + one collateral per lung
#   pavsd_mapca       Basel 080: no central PAs, no duct, four collaterals (two per lung)
# Both "balanced" (Trezzi 2022); SpO2 80-88 % and Qp:Qs 1.0-1.5 are TARGETS set from complete mixing (user decision
# 2026-12-23), not cohort values: no neonatal cohort reports them. The intracardiac rows follow the ToF sets
# (_build_tof_reference.py); borrowed rows come from term_neonate_72h.json.
# Usage: python3 scripts/reference/_build_pavsd_reference.py .   (from the engine root)
import json, sys, copy
ENG = sys.argv[1]
term = json.load(open(f"{ENG}/scripts/reference/term_neonate_72h.json"))
tv = {v["key"]: v for v in term["variables"]}

SOURCES = {
  "rudolph2009": {"cite": "Rudolph AM. Congenital Diseases of the Heart: Clinical-Physiological Considerations, 3rd ed. Wiley-Blackwell 2009; ch 14 (tetralogy of Fallot with pulmonary atresia; MAPCAs: 'Source of pulmonary blood flow', 'Pulmonary atresia', catheterization section)", "doi": None, "pmid": None},
  "trezzi2022": {"cite": "Trezzi M et al. Children (Basel) 2022;9:515 (PMC9030555): the three groups (cyanotic / heart failure / balanced); most need no neonatal treatment", "doi": "10.3390/children9040515", "pmid": "35455558"},
  "reddy1995": {"cite": "Reddy VM, Liddicoat JR, Hanley FL. J Thorac Cardiovasc Surg 1995;109:832-45: 2-5 collaterals per patient (median 4), supplying a median of 15 of 20 lung segments", "doi": "10.1016/S0022-5223(95)70305-5", "pmid": "7739241"},
  "barron2018": {"cite": "Barron DJ, Botha P. Semin Thorac Cardiovasc Surg Pediatr Card Surg Annu 2018;21:64-74: 20 % have no intrapericardial native pulmonary arteries", "doi": "10.1053/j.pcsu.2017.11.001", "pmid": "29425527"},
  "uygur2023": {"cite": "Uygur L et al. Echocardiography 2023;40:1259-68: 24 fetuses with PA-VSD, 6 MAPCA-dependent, 7 dual (MAPCA + duct), 11 duct-dependent", "doi": "10.1111/echo.15706", "pmid": "37878331"},
  "ugurlucan2009": {"cite": "Ugurlucan M et al. Thorac Cardiovasc Surg 2009;57:85-90: room-air SpO2 68-83 % in infants with pulmonary atresia before a central shunt (13 patients, 1-235 d)", "doi": "10.1055/s-2008-1039045", "pmid": "19241309"},
  "soquet2019": {"cite": "Soquet J, Barron DJ, d'Udekem Y. Ann Thorac Surg 2019;108:601-12: review of PA/VSD/MAPCAs management", "doi": "10.1016/j.athoracsur.2019.01.046", "pmid": "30831109"},
}

BORROW_NOTE = "Borrowed from term_neonate_72h (no PA-VSD-MAPCA-specific neonatal data; compensated neonate, as the ToF and PA-IVS sets). "
def borrow(key, **over):
    r = copy.deepcopy(tv[key])
    r["grade"] = "C (borrowed: " + r["grade"] + ")"
    r["notes"] = BORROW_NOTE + (r.get("notes") or "")
    r.update(over)
    return r

def row(key, group, label, unit, mean, low, high, sources, grade, readout, notes, range_type="target range", method="", age="72 h (by assumption)", sd=None, n=None):
    return dict(key=key, group=group, label=label, unit=unit, mean=mean, sd=sd, low=low, high=high, range_type=range_type,
                method=method, age=age, n=n, sources=sources, grade=grade, model_readout=readout, notes=notes)

MIX = "Complete mixing in the aorta: SaO2 is set by Qp:Qs (Rudolph ch 14). "

def shared():
    rows = [borrow(k) for k in ["hr", "sbp", "dbp", "map"]]
    rows.append(row("cvp", "hemodynamics", "Right atrial mean pressure", "mmHg", 5, 2, 8, ["rudolph2009"], "B/C",
        "Monitor.minmax.cvp_pres_mean", "As the ToF sets: RA mean usually normal (Rudolph Figs 14.2-14.4).", method="catheter, textbook figure"))
    rows.append(row("rv_lv_peak", "tof", "RV minus LV peak systolic pressure", "mmHg", 0, -5, 5, ["rudolph2009"], "B",
        "per-beat max RV.pres - per-beat max LV.pres", "Non-restrictive VSD: RV and LV systolic pressures equal (Rudolph). Tests that the VSD is non-restrictive.", method="catheter rule"))
    rows += [borrow("ph"), borrow("pco2", notes=BORROW_NOTE + "Rudolph: PCO2 normal or low in cyanotic infants."),
             borrow("glucose"), borrow("lactate"), borrow("hb"), borrow("hct"), borrow("temp")]
    rows.append(row("spo2", "gases", "SpO2 (pre-ductal)", "%", 84, 80, 88, ["trezzi2022", "rudolph2009", "ugurlucan2009"], "C (target)",
        "Monitor.sao2_pre",
        MIX + "Target for the 'balanced' group (Trezzi 2022: mild cyanosis, no heart failure), set by the user 2026-12-23; no neonatal cohort value. Ugurlucan 2009: 68-83 % before a shunt, a sicker group, so only the lower end.",
        method="target"))
    rows.append(row("qp_qs", "flows", "Qp:Qs", "-", 1.25, 1.0, 1.5, ["trezzi2022", "rudolph2009"], "C (target)",
        "pulmonary venous return (LL_VEN_PV + RL_VEN_PV) / qs",
        MIX + "Target with the SpO2 row (user 2026-12-23). Large MAPCAs flood the lungs and load the LV into failure within weeks (Rudolph); a balanced circulation stays below that.", method="target"))
    rows.append(row("qs", "flows", "Systemic output (Qs)", "mL/kg/min", 196, 108, 284, ["rudolph2009", "agata1994"], "C",
        "(LV_AA + RV_AA flow) - duct - collaterals, per kg", "As the ToF sets: range borrowed from the term LVO row. The collaterals, like the duct, take aortic blood to the lungs, so both come off the aortic output."))
    rows.append(row("svo2_ven", "gases", "Systemic venous O2 saturation", "%", 60, 55, 65, ["rudolph2009"], "B/C",
        "RAIVCI/RASVC so2 weighted by their tricuspid flows", "As tof_pa (by analogy with Rudolph Fig 14.3).", method="catheter, textbook figure"))
    rows.append(row("pa_so2", "gases", "PA O2 saturation", "%", None, None, None, ["rudolph2009"], "-", "PA.so2",
        "Reported: = aortic saturation (complete mixing; all pulmonary supply is aortic blood).", method="catheter"))
    rows.append(row("override", "tof", "RV share of aortic inflow (override)", "%", None, None, None, [], "-",
        "RV_AA flow / (RV_AA + LV_AA flow)", "Reported only (structural, as tof_pa)."))
    rows.append(row("vsd_size", "tof", "VSD", "mm", None, None, None, ["rudolph2009"], "-",
        "Shunts.diameter_vsd", "Large malaligned, non-restrictive; judged by rv_lv_peak."))
    rows.append(row("rvpa", "shunts", "Antegrade pulmonary-valve flow", "mL/kg/min", 0, 0, 0, ["rudolph2009"], "A (definition)",
        "RV_PA.flow per kg", "Atresia: no antegrade flow.", method="definition"))
    rows.append(row("mapca_d", "mapca", "Collateral lumen (each)", "mm", None, None, None, [], "-",
        "mean Mapca.diameter_min", "Reported: the calibration lever (lumen set so that SpO2 and Qp:Qs meet their targets). No neonatal collateral diameters found; flow scales roughly with the fourth power of the lumen.", method="calibration lever"))
    rows.append(row("mapca_v", "mapca", "Collateral peak jet velocity", "m/s", None, None, None, [], "-",
        "mean per-beat peak Mapca.velocity", "Reported: continuous flow from the aorta to the lung; the Doppler of a collateral. No neonatal reference found.", method="reported"))
    rows.append(row("mapca_v_ed", "mapca", "Collateral end-diastolic velocity", "m/s", None, None, None, [], "-",
        "mean per-beat lowest Mapca.velocity", "Reported.", method="reported"))
    rows.append(row("lung_art_m", "mapca", "Intrapulmonary arterial mean pressure", "mmHg", None, None, None, ["rudolph2009"], "-",
        "mean of LL_ART.pres and RL_ART.pres", "Reported. Rudolph: an unobstructed collateral carries systemic pressure to the lung; the model's narrow, 25 mm collaterals take off part of it, which is what keeps the circulation balanced.", method="reported"))
    return rows

def ptype(d):
    out = []
    out.append(row("mapca_n", "mapca", "Number of collaterals", "-", d["n"], 2, 5, ["reddy1995"], "B",
        "count of enabled Mapca models", "Reddy 1995: 2-5 per patient, median 4. " + d["n_note"], method="angiography", range_type="range"))
    out.append(row("mapca_flow", "mapca", "Collateral flow (all, aorta -> lung)", "mL/kg/min", *d["mflow"], ["rudolph2009"], "C (rule)",
        "sum of the Mapca resistor flows, per kg", d["mflow_note"], method="direction rule"))
    out.append(row("mapca_frac", "mapca", "Collateral share of Qp", "%", *d["frac"], d["frac_src"], d["frac_grade"],
        "collateral flow / pulmonary venous return", d["frac_note"], method=d["frac_method"]))
    out.append(row("native_pa", "mapca", "Flow through the native central PAs", "mL/kg/min", *d["npa"], d["npa_src"], d["npa_grade"],
        "PAAL_LL_ART + PAAR_RL_ART flow per kg", d["npa_note"], method=d["npa_method"]))
    out.append(row("duct", "shunts", "Ductal flow (Ao->PA positive)", "mL/kg/min", *d["duct"], d["duct_src"], d["duct_grade"],
        "Pda flow per kg (Ao->PA positive)", d["duct_note"], method=d["duct_method"]))
    out += d.get("extra", [])
    return out

P = {
 "pavsd_mapca_duct": dict(
   title="Pulmonary atresia, VSD and MAPCAs with dual supply (duct + collaterals), on PGE1",
   desc="Term neonate 3.545 kg at 72 h with PA-VSD and MAPCAs (Basel 079): confluent hypoplastic central pulmonary arteries fed by the duct (2.5 mm, PGE1) and one collateral (1.5 mm) to each lung; balanced circulation.",
   n=2, n_note="Two (one per lung), the dual-supply pattern of Basel figure 079.",
   mflow=(None, 0, None), mflow_note="Rule: aorta -> lung (systemic pressure drives it).",
   frac=(None, None, None), frac_src=["uygur2023"], frac_grade="-", frac_method="reported",
   frac_note="Reported: the share the collaterals carry next to the duct. Uygur 2023: 7 of 24 fetuses had dual supply.",
   npa=(None, 0, None), npa_src=["barron2018"], npa_grade="B (rule)", npa_method="direction rule",
   npa_note="Present and fed by the duct (aorta -> duct -> central PAs -> lungs). Their resistance is raised x4 for hypoplasia (Barron 2018: native vessels often small; Trezzi 2022 rehabilitates them when the PA index is < 100 mm2/m2).",
   duct=(None, 0, None), duct_src=["rudolph2009"], duct_grade="B/C", duct_method="structural / direction",
   duct_note="Ao -> PA. Structural: 2.5 mm on PGE1, as tof_pa.",
   extra=[row("spo2_closed", "test", "SpO2 after duct closure", "%", None, 40, None, ["rudolph2009"], "C (rule)",
       "probe duct-closure pass: Monitor.sao2_pre",
       "Rule: with dual supply the collaterals keep part of the pulmonary flow, so closing the duct deepens the cyanosis but does not collapse the circulation, unlike tof_pa (~14 %, duct-only).", method="rule")],
 ),
 "pavsd_mapca": dict(
   title="Pulmonary atresia, VSD and MAPCAs, no central PAs or duct",
   desc="Term neonate 3.545 kg at 72 h with PA-VSD and MAPCAs (Basel 080): no central pulmonary arteries and no duct; four collaterals (1.7 mm, two per lung) are the whole pulmonary supply; balanced circulation, not duct-dependent.",
   n=4, n_note="Four (two per lung), the median of Reddy 1995 and the number drawn in Basel figure 080_2.",
   mflow=(None, 0, None), mflow_note="Rule: aorta -> lung; equals Qp (the only supply).",
   frac=(100, 99, 100), frac_src=["barron2018"], frac_grade="A (definition)", frac_method="definition",
   frac_note="No central PAs and no duct: the collaterals are the whole pulmonary supply (Barron 2018: 20 % have no intrapericardial native PAs).",
   npa=(0, 0, 0), npa_src=["barron2018"], npa_grade="A (definition)", npa_method="definition",
   npa_note="Absent central pulmonary arteries.",
   duct=(0, 0, 0), duct_src=["rudolph2009"], duct_grade="A (definition)", duct_method="definition",
   duct_note="No duct: 'particularly in the presence of large MAPCAs, a ductus arteriosus is not detectable' (Rudolph).",
 ),
}

# known, deliberate mismatches: the probe flags them "lim" (filled after the first probe run, if any)
LIMITS = {}

for name, d in P.items():
    rows = shared() + ptype(d)
    for r in rows:
        if r["key"] in LIMITS: r["limitation"] = LIMITS[r["key"]]
    used = sorted({s for r in rows for s in r["sources"]})
    src = {k: (SOURCES.get(k) or term["sources"][k]) for k in used}
    out = {"name": name, "title": d["title"], "description": d["desc"], "state": "calm, mixed sleep/awake",
           "compiled": "2026-12-23", "doc": "docs/PavsdReference.md", "base": "term_neonate_72h",
           "grades": "A = definition; B = PA-VSD-MAPCA series or textbook; C = target, derived, rule or borrowed from term_neonate_72h",
           "sources": src, "variables": rows}
    json.dump(out, open(f"{ENG}/scripts/reference/{name}.json", "w"), indent=1, ensure_ascii=False)
    print(name, len(rows), "rows,", len(src), "sources")
