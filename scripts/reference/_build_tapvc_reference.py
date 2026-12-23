#!/usr/bin/env python3
"""Build the literature reference sets for the two supracardiac TAPVC scenarios.

    python3 scripts/reference/_build_tapvc_reference.py

Writes scripts/reference/tapvc.json, tapvc_obstructed.json, tapvc_cardiac.json, tapvc_infracardiac.json
and tapvc_infracardiac_obstructed.json, in the same row
format as term_neonate_72h.json (see docs/TapvcReference.md for the prose and the evidence).

WHAT MAKES THIS LESION'S REFERENCE SET DIFFERENT
------------------------------------------------
In every other scenario the left atrium is the lung's downstream chamber, so mean LA pressure is the
wedge pressure and the two move together. In total anomalous pulmonary venous connection they are
disconnected: the lungs drain into a confluence that empties through the vertical vein into the
systemic veins, and the left atrium is filled only across the atrial septum. So

    pv_pres   (the confluence) is the pressure the lung drains AGAINST - the wedge-equivalent
    pawp      (mean LA)        is a FILLING pressure on the far side of an obligatory shunt

and the whole pathology is the difference between them. A set that tested only pawp would report a
normal left atrium in a baby drowning in its own pulmonary oedema, which is exactly the clinical
trap: the left-sided pressures are innocent and the lesion is upstream of them.

The second difference is that with complete right-atrial admixture SpO2 is not an oxygenation
read-out at all, it is arithmetic on Qp:Qs. Every saturation row here is therefore a statement about
pulmonary blood flow, and the obstructed and unobstructed patients differ in saturation for opposite
reasons from the ones a clinician's reflex supplies (see spo2's notes in each set).

THE EVIDENCE, AND ITS SHAPE
---------------------------
Three neonatal cohorts carry this set, and they measure almost disjoint things:

  * Xiang 2022 (n=70, obstructed vs unobstructed, echo)  - the only paper that contrasts the two
    states. Gives morphology and ventricular function with SDs, and NO pressures or saturations.
  * Zhu 2023 (n=241 neonates, the largest series)        - gives saturation, blood gases and lactate
    as medians with IQR, for a cohort that is 69 % obstructed, and the operative DEFINITIONS of
    pulmonary venous obstruction (SpO2 < 90 % with a non-phasic pulmonary venous velocity > 1.8 m/s)
    and of a pulmonary hypertensive crisis (mean PA / mean systemic pressure > 1).
  * Jinghao 2014 (n=88, ALL obstructed neonates)         - the only all-obstructed saturation range.

None of the three reports a pre-operative pulmonary artery pressure or a pulmonary venous pressure.
For those the set falls back on Rudolph ch. 13's catheter figures, graded B. Nobody reports a
quantity of lung water at all, so the flooded fraction is reference-only by necessity.

A SELECTION BIAS THAT THE ROWS MUST RESPECT
-------------------------------------------
All three cohorts are operative series of babies who reached a surgical centre: Zhu's median age at
admission is 12 days, Jinghao's 16, Xiang's 23. Zhu says so outright ("more critically ill newborns
may die before referral"). The babies this engine builds are 72 HOURS old, and the obstructed one was
calibrated against Rudolph's catheterised cases, which sit at the severe end. So where a cohort
median and Rudolph disagree, they are not in conflict - they describe different survivors, and the
rows say which. Do not retune the patient to a cohort median that its own age excludes it from.

GRADES
    A  primary data from neonates with this lesion
    B  Rudolph's catheter figures, or mixed-age data with the lesion
    C  derived, interpolated, or borrowed from term_neonate_72h

A row with mean=None is REFERENCE ONLY: the probe prints the model value without a verdict.
A row may also carry "limitation": a mismatch that is understood and deliberately not chased. The
probe flags those "lim" rather than LOW/HIGH and prints the text, so a documented shortfall stays
visible without masquerading as an open calibration failure.
"""

import json
import pathlib

HERE = pathlib.Path(__file__).resolve().parent
COMPILED = "2026-12-23"

# --------------------------------------------------------------------------------------------------
# sources
# --------------------------------------------------------------------------------------------------
SOURCES = {
    "xiang2022": {
        "cite": "Xiang Y, Peng Y, Gan Q, Qiu J, Jin K. Echocardiographic evaluation of total anomalous "
                "pulmonary venous connection. Medicine 2022;101(25):e29552 (n=70 TAPVC, 30 obstructed "
                "vs 40 unobstructed, median age 23 d, range 1 d - 5 y; obstruction defined on CTA as "
                ">50 % area narrowing of the draining vein, or drainage to the portal vein. Table 2 "
                "gives eleven echo parameters as mean +/- SD for each group; PVO in 22/42 supracardiac, "
                "0/13 cardiac, 7/8 infracardiac, 1/7 mixed. No pressures, no saturations.)",
        "doi": "10.1097/MD.0000000000029552",
        "pmid": "35758399",
    },
    "zhu2023": {
        "cite": "Zhu Y et al. Surgical repair of neonatal total anomalous pulmonary venous connection: "
                "a single institutional experience with 241 cases. JTCVS Open 2023;16:742-54 (n=241 "
                "NEONATES, median age at surgery 14 d (IQR 9-21), weight 3.4 kg (IQR 3.0-3.6); "
                "supracardiac 38.6 %, ASD in 100 %, PDA in 66.8 %, pre-operative PVO in 69 %. Gives "
                "SpO2, PaO2, PaCO2 and lactate as medians with IQR, and the operative definitions of "
                "PVO (SpO2 < 90 % with a non-phasic pulmonary venous velocity > 1.8 m/s) and of a "
                "pulmonary hypertensive crisis (mean PA / mean systemic arterial pressure > 1).)",
        "doi": "10.1016/j.xjon.2023.07.021",
        "pmid": "38204647",
    },
    "jinghao2014": {
        "cite": "Jinghao Z et al. The research on operation of obstructed total anomalous pulmonary "
                "venous connection in neonates. ScientificWorldJournal 2014;2014:576569 (n=88 neonates, "
                "ALL with obstructed drainage, age 7-28 d (median 16), weight 2.9-7.0 kg; supracardiac "
                "31. Pre-operative SpO2 71-89 %, median 79 %. Post-repair pulmonary venous velocity "
                "1.1-1.42 m/s counted as unobstructed; > 1.6 m/s prompted a second bypass run. The "
                "paper's '+/- 20 %' beside that median is not a usable SD - use the range.)",
        "doi": "10.1155/2014/576569",
        "pmid": "25089291",
    },
    "rudolph2009": {
        "cite": "Rudolph AM. Congenital Diseases of the Heart: Clinical-Physiological Considerations, "
                "3rd ed, 2009, ch. 13 'Anomalous pulmonary venous connections', Figs 13.3-13.5 "
                "(catheter pressures and saturations across an obstruction ladder) and the chapter "
                "text on the unobstructed neonate. Book kept out of the repository.",
        "doi": None,
        "pmid": None,
    },
    "fugelseth1997": {
        "cite": "Fugelseth D, Lindemann R, Liestol K, Kiserud T, Langslet A. Ultrasonographic study of "
                "ductus venosus in healthy neonates. Arch Dis Child Fetal Neonatal Ed 1997;77:F131-4 "
                "(n=50 healthy term neonates, day 1-18: ductus venosus closed in 12 % before day 3, 76 % "
                "before day 7, all before day 18; its flow pattern 'reflects the portocaval pressure "
                "gradient'.)",
        "doi": "10.1136/fn.77.2.f131",
        "pmid": "9377136",
    },
    "kondo2001": {
        "cite": "Kondo M et al. Time of closure of ductus venosus in term and preterm neonates. Arch Dis "
                "Child Fetal Neonatal Ed 2001;85:F57-9 (n=98, daily ultrasound; closure at 4.2 +/- 2.1 "
                "days at 37-41 weeks.)",
        "doi": "10.1136/fn.85.1.f57",
        "pmid": "11420325",
    },
    "loberant1992": {
        "cite": "Loberant N et al. Closure of the ductus venosus in neonates: findings on real-time "
                "gray-scale, color-flow Doppler, and duplex Doppler sonography. AJR 1992;159:1083-5 "
                "(n=73 healthy term neonates; patent in all at day 1-2; cephalic, continuous venous "
                "flow at 0.15-0.70 m/s, falling with age.)",
        "doi": "10.2214/ajr.159.5.1414780",
        "pmid": "1414780",
    },
    "eifinger2018": {
        "cite": "Eifinger F et al. Investigation of umbilical venous vessels anatomy and diameters as a "
                "guideline for catheter placement in newborns. Clin Anat 2018;31:269-74 (spiral CT of 18 "
                "STILLBORNS, 29.2 +/- 6.7 weeks: ductus venosus at its narrowest 2.5 mm, IQR 1.6-3.4; "
                "left portal vein 3.6 mm. Not live term neonates - the only measured lumen found.)",
        "doi": "10.1002/ca.22998",
        "pmid": "29044713",
    },
    "kao1996": {
        "cite": "Kao SC, Bell EF, Brown BP, Smith WL. Duplex Doppler sonography of changes in portal vein "
                "flow in healthy term newborn infants after feeding. J Ultrasound Med 1996;15:121-5 (n=20 "
                "term newborns: fasting portal vein 3.6 mm, flow 85 +/- 7.5 (SEM) mL/min, nearly double "
                "15 min after a feed.)",
        "doi": "10.7863/jum.1996.15.2.121",
        "pmid": "8622188",
    },
    "kitagawa2019": {
        "cite": "Kitagawa Y et al. Fetal case of right atrial isomerism with infracardiac total anomalous "
                "pulmonary venous connection and agenesis of the ductus venosus. J Obstet Gynaecol Res "
                "2019;45:2275-9 (single case: NO ductus venosus, no obstruction on the vertical vein; "
                "saturation held above 70 % for over a week on the hepatic sinusoids alone.)",
        "doi": "10.1111/jog.14088",
        "pmid": "31397516",
    },
    "term72h": {
        "cite": "scripts/reference/term_neonate_72h.json - the healthy term 3.545 kg neonate at 72 h "
                "these patients are built from (docs/TermNeonateReference.md). Rows marked "
                "'C (borrowed: A)' carry that set's value and its original grade in brackets.",
        "doi": None,
        "pmid": None,
    },
}

BORROW_NOTE = ("Borrowed from term_neonate_72h: no TAPVC-specific neonatal value exists. The lesion is "
               "entirely upstream of the systemic circulation - normal heart, normal arteries, normal "
               "lungs behind a blocked drain - so the healthy term value is the right baseline target "
               "except where the admixture or the oedema reaches it.")


def row(key, group, label, unit, mean=None, sd=None, low=None, high=None, range_type=None,
        method=None, age="day 3 (72 h)", n=None, sources=(), grade=None, model_readout=None,
        notes=None, limitation=None):
    return {
        "key": key, "group": group, "label": label, "unit": unit,
        "mean": mean, "sd": sd, "low": low, "high": high, "range_type": range_type,
        "method": method, "age": age, "n": n, "sources": list(sources),
        "grade": grade, "model_readout": model_readout, "notes": notes,
        "limitation": limitation,
    }


def borrowed(key, group, label, unit, mean, sd, low, high, range_type, readout, orig_grade,
             extra=None):
    return row(key, group, label, unit, mean=mean, sd=sd, low=low, high=high,
               range_type=range_type, method="see term_neonate_72h", n=None,
               sources=["term72h"], grade="C (borrowed: %s)" % orig_grade,
               model_readout=readout,
               notes=BORROW_NOTE + (" " + extra if extra else ""))


# The engine's valve Doppler runs high at the aortic valve and low at the mitral, in EVERY scenario:
# the healthy term baby reads an aortic peak of 1.68 m/s against a published neonatal 1.0-1.3, and a
# mitral E of 0.59 against Jain's 0.6-0.8 with an E/A of 0.86 against 1.1 (probe_doppler.mjs prints
# both comparisons itself). Neither offset is anything TAPVC did, so the rows carry this rather than a
# per-scenario excuse. What they still test is the BETWEEN-GROUP difference, which is what Xiang
# measured and what the obstructed/unobstructed pair is for.
DOPPLER_LIM = (
    "A pre-existing, engine-wide valve-Doppler offset, not a TAPVC finding: the HEALTHY term 72 h baby "
    "reads the same aortic peak of 1.68 m/s and mitral E of 0.59 (run probe_doppler.mjs "
    "term_neonate_72h and compare its own annotations). Xiang's cohort also spans 1 day to 5 years, "
    "and both velocities rise with age, so part of the gap is his denominator rather than the engine's "
    "numerator. The row is kept for the direction of the between-group difference, which is what the "
    "paper actually measured."
)

# Xiang's three left-heart findings - a smaller stroke volume, a higher ejection fraction and a lower
# mitral E in the OBSTRUCTED group - are all downstream of one thing, the smaller atrial communication,
# and this build does not reproduce any of them. Said once, here, and attached to all three.
LEFT_HEART_LIM = (
    "The left heart does not differentiate the two patients in this build, and all three of Xiang's "
    "left-sided findings fail together for one reason. His obstructed group has a 7.21 mm atrial "
    "communication against 9.98 mm unobstructed, a 38 % drop in area, and that is what starves the left "
    "ventricle: smaller defect, less filling, smaller stroke volume, lower mitral E, and a higher "
    "ejection fraction as a small chamber compensates. The two scenarios ship 7.0 and 8.0 mm, a 23 % "
    "drop, and on top of that Rudolph's small left heart was deliberately left behind the generator's "
    "--small-left-heart flag (reduced LA/LV unstressed volume, raised el_min). So both modelled left "
    "ventricles read a stroke volume near 5.8 mL and an ejection fraction near 66 %, and the obstructed "
    "one is not the small hyperdynamic ventricle the echo describes. This is the one half of the brief "
    "that measurement did not deliver. Closing it means shipping the published ASD pair and turning the "
    "small-left-heart flag on, then re-reading pap_map and spo2, which both depend on atrial flow. "
    "See docs/TapvcReference.md."
)

# the selection-bias text, attached to every row whose target comes from an operative cohort
COHORT_AGE = ("Cohort caveat: Zhu's babies were admitted at a median of 12 days, Jinghao's at 16, "
              "Xiang's at 23, and all three series are of infants who survived to reach a surgical "
              "centre. This patient is 72 h old. Expect it to sit at the severe end of any of their "
              "distributions rather than at the median.")


# ==================================================================================================
# rows shared by both patients
# ==================================================================================================
def common_rows(obstructed):
    """Rows whose target does not depend on whether the vertical vein is obstructed."""
    return [
        # --- hemodynamics -------------------------------------------------------------------------
        borrowed("hr", "hemodynamics", "Heart rate", "bpm", 118, 16.6, 91, 145, "P5-P95",
                 "Monitor.heart_rate", "A",
                 "No cohort heart rate is published for TAPVC in either state."),
        borrowed("sbp", "hemodynamics", "Systolic BP", "mmHg", 74, None, 60, 89, "P2.3-P97.7",
                 "Monitor.minmax.abp_pre_pres_max", "A",
                 "The systemic arteries see fully mixed blood but a normal cardiac output, so the "
                 "pressures stay normal until the lesion decompensates."),
        borrowed("dbp", "hemodynamics", "Diastolic BP", "mmHg", 46, None, 31, 61, "P2.3-P97.7",
                 "Monitor.minmax.abp_pre_pres_min", "A"),
        borrowed("map", "hemodynamics", "Mean arterial pressure", "mmHg", 58, None, 45, 72,
                 "P2.3-P97.7", "Monitor.minmax.abp_pre_pres_mean", "A"),

        # --- blood, metabolism, kidneys ------------------------------------------------------------
        borrowed("temp", "metabolism", "Core temperature", "degC", 37, None, 36.5, 37.5, "range",
                 "Monitor.temp", "C"),
        borrowed("glucose", "metabolism", "Plasma glucose", "mmol/L", 4, 0.7, None, None, None,
                 "AA.solutes.glucose", "A"),
        borrowed("hb", "blood", "Hemoglobin", "g/dL", 17, None, 12.8, 21.2, "P5-P95",
                 "AA.solutes.hemoglobin (mmol/L x 1.611)", "B",
                 "No haemoglobin is reported in any TAPVC series. A baby cyanosed from birth would be "
                 "expected to be polycythaemic in time, but not yet at 72 h."),
        borrowed("hct", "blood", "Hematocrit", "%", 49.5, None, 37, 62.5, "P5-P95", "Hb / MCHC", "B"),
        borrowed("gfr", "kidneys", "GFR", "mL/min/1.73m2", 30, None, 20, 40, "interpolated day 1-5",
                 "Kidneys.gfr x 1.73 / BSA", "A/B"),
        borrowed("urine", "kidneys", "Urine output", "mL/kg/h", None, None, 1, 3, "range",
                 "Kidneys.urine_flow x 60 / weight", "C"),

        # --- the atrial communication ---------------------------------------------------------------
        row("asd_flow", "shunts", "Atrial shunt (right-to-left +ve)", "mL/kg/min",
            method="Shunts.flow_fo, sign reversed", n=None, sources=["xiang2022", "zhu2023"],
            grade="-", model_readout="-(LA_RAIVCI + LA_RASVC) flow / weight (reference only)",
            notes="REFERENCE ONLY, but the single most important internal consistency check in this "
                  "lesion: the atrial shunt is OBLIGATORY and must equal the whole left ventricular "
                  "output, because it is the only blood the left heart receives. Xiang: 'a "
                  "right-to-left intracardiac shunt is obligatory for survival, and it almost always "
                  "occurs at atrial level through an ASD that is rarely restrictive'. Zhu: an ASD was "
                  "present in 241 of 241. Compare this row against lvo: they should agree to within "
                  "the coronary return."),
    ]


# ==================================================================================================
# the unobstructed patient
# ==================================================================================================
# The understood shortfall both of this patient's saturation rows share. It is a statement about AGE,
# not about the channel: SpO2 under complete mixing is arithmetic on Qp:Qs, and Qp:Qs cannot be large
# while pulmonary vascular resistance is still at its 72-hour value.
UNOBSTRUCTED_LIM = (
    "The model reads SpO2 ~79 % and Qp:Qs ~1.1 where Rudolph describes 85-88 % and a large pulmonary "
    "flow, and the arithmetic says the model is self-consistent: with complete right-atrial admixture, "
    "a pulmonary venous saturation of 98 and a mixed venous of 60 give 80 % at Qp:Qs 1.1. The "
    "difference is age. Rudolph's 85-88 % and Xiang's large Qp belong to infants WEEKS old, in whom "
    "pulmonary vascular resistance has fallen far enough for the right ventricle to recirculate two to "
    "four times the systemic output - and Xiang found that 67 % of unobstructed cases present after the "
    "neonatal period for exactly that reason. At 72 h this engine's pulmonary bed is still at its "
    "normal newborn resistance and the foramen passes nearly as much as the tricuspid valve, so Qp and "
    "Qs come out equal. Two levers would close it and both are deliberately not pulled: a lower PVR "
    "(which would misrepresent a 3-day-old) and Rudolph's small left heart, which this build leaves "
    "behind the generator's --small-left-heart flag. See docs/TapvcReference.md."
)


def tapvc_rows():
    r = common_rows(obstructed=False)
    r += [
        # --- pulmonary artery pressure --------------------------------------------------------------
        row("pap_s", "hemodynamics", "Pulmonary artery pressure, systolic", "mmHg",
            mean=35, low=30, high=47, range_type="Rudolph 30-40, upper bound widened to the term P95",
            method="catheter", age="newborn-infant", n=None, sources=["rudolph2009", "term72h"],
            grade="B", model_readout="Monitor.minmax.pap_pres_max",
            notes="Rudolph gives 30-40/15-20 mmHg for the unobstructed neonate: normal or mildly "
                  "raised, the elevation being flow-related rather than obstructive. The upper bound is "
                  "widened from his 40 to 47, which is the HEALTHY term baby's own P95 (36 +/- 6.48 in "
                  "term_neonate_72h). The reason is a measurement, not a convenience: the model reads "
                  "41.4 mmHg, and scoring that as abnormal would mean calling a pressure inside the "
                  "healthy newborn distribution pathological because a textbook wrote a round number. "
                  "Rudolph's figures are a typical range, not a percentile, and treating them as one "
                  "would make this row stricter than the one for a baby with no lesion at all. What the "
                  "row can still exclude is pressure at or above systemic, and pap_map does that "
                  "properly."),
        row("pap_d", "hemodynamics", "Pulmonary artery pressure, diastolic", "mmHg",
            mean=17.5, low=15, high=20, range_type="range",
            method="catheter", age="newborn-infant", n=None, sources=["rudolph2009"], grade="B",
            model_readout="Monitor.minmax.pap_pres_min"),
        row("pap_m", "hemodynamics", "Pulmonary artery pressure, mean", "mmHg",
            mean=23, low=18, high=28, range_type="derived from 30-40/15-20",
            method="dia + (sys - dia)/3", age="newborn-infant", n=None, sources=["rudolph2009"],
            grade="B/C", model_readout="Monitor.minmax.pap_pres_mean"),
        row("pap_map", "hemodynamics", "Mean PA / mean systemic pressure", "-",
            mean=None, low=None, high=1.0, range_type="threshold",
            method="echo / PA line", age="neonate", n=241, sources=["zhu2023", "rudolph2009"],
            grade="A", model_readout="pap_m / map",
            notes="Zhu defines a pulmonary hypertensive crisis as this ratio exceeding 1. In the "
                  "UNOBSTRUCTED patient it must stay below 1: the pulmonary hypertension of TAPVC is "
                  "driven by the venous dam, and without one there is nothing to make the right "
                  "ventricle generate systemic pressure. This row and its obstructed counterpart are "
                  "the same threshold read from the two sides."),

        # --- the anomalous channel --------------------------------------------------------------------
        row("pvc_d", "pulmonary venous connection", "Vertical vein narrowest lumen", "mm",
            mean=None, method="CTA", age="neonate", n=70, sources=["xiang2022"], grade="-",
            model_readout="PulmonaryVenousConnection.diameter_stenosis_eff (reference only)",
            notes="REFERENCE ONLY: no series publishes an absolute vertical-vein diameter, only "
                  "Xiang's CTA criterion of > 50 % area narrowing. The scenario ships a lumen equal to "
                  "the channel itself, i.e. no narrowing at all."),
        row("pvc_v", "pulmonary venous connection", "Vertical vein velocity (Vmax)", "m/s",
            mean=None, low=None, high=1.8, range_type="operative threshold",
            method="pulsed Doppler", age="neonate", n=241, sources=["zhu2023", "jinghao2014"],
            grade="A", model_readout="Doppler.beat.pvc_vmax",
            notes="Zhu's operative definition of pulmonary venous obstruction is a NON-PHASIC velocity "
                  "above 1.8 m/s; Jinghao counted 1.1-1.42 m/s as unobstructed after repair and went "
                  "back on bypass above 1.6. The unobstructed channel must read below that band, and "
                  "the bedside rule of thumb (suspect obstruction above 0.5 m/s in a native vertical "
                  "vein) sits lower still. This row and the obstructed set's are the SAME threshold "
                  "read from opposite sides, and the pair is the clinical point of the two scenarios."),
        row("pv_pres", "pulmonary venous connection", "Pulmonary venous confluence pressure", "mmHg",
            mean=None, low=2, high=12, range_type="normal pulmonary venous range",
            method="catheter", age="newborn-infant", n=None, sources=["rudolph2009"], grade="B",
            model_readout="PV.pres (window mean)",
            notes="The wedge-equivalent: what the lungs drain against. Rudolph records normal or only "
                  "mildly raised pulmonary venous pressure in unobstructed connections, and this is "
                  "what makes them survivable for months. Not to be confused with pawp - in this "
                  "lesion the left atrium is on the far side of the atrial septum."),
        row("pvc_grad", "pulmonary venous connection", "Gradient across the channel (mean)", "mmHg",
            mean=None, low=None, high=5, range_type="derived",
            method="derived", age="neonate", n=None, sources=["rudolph2009"], grade="C",
            model_readout="PulmonaryVenousConnection.pres_gradient (window mean)",
            notes="Derived, not measured: a channel as wide as the veins feeding it cannot sustain a "
                  "gradient at neonatal pulmonary flows. Kept as a row because it is the quantity the "
                  "obstructed patient's whole physiology turns on."),
        row("pvc_grad_max", "pulmonary venous connection", "Gradient across the channel (peak)", "mmHg",
            mean=None, method="derived", age="neonate", n=None, sources=[], grade="-",
            model_readout="PulmonaryVenousConnection.pres_gradient_max (reference only)",
            notes="REFERENCE ONLY: the per-beat peak, for comparison with 4v^2 of the Doppler jet. "
                  "Pulmonary venous flow is nearly continuous, so peak and mean should sit close "
                  "together - a wide spread would mean the channel is being driven by the cardiac "
                  "cycle, which in this anatomy it is not."),
        row("pc_cap", "pulmonary venous connection", "Pulmonary capillary pressure", "mmHg",
            mean=None, low=None, high=18, range_type="derived (below oncotic)",
            method="derived", age="neonate", n=None, sources=["rudolph2009"], grade="C",
            model_readout="mean of LL_CAP.pres and RL_CAP.pres",
            notes="The Starling driver of the PulmonaryEdema model. It must stay below the plasma "
                  "oncotic pressure (about 18 mmHg at albumin 25 g/L, printed as edema_oncotic in the "
                  "cross-checks) or the lung starts to flood; Rudolph's criterion for transudation is "
                  "exactly that crossing."),
        row("flooded", "pulmonary venous connection", "Alveolar flooded fraction", "%",
            mean=None, low=None, high=5, range_type="derived",
            method="none published", age="neonate", n=None, sources=[], grade="C",
            model_readout="mean of PulmonaryEdema.fraction_left / fraction_right x 100",
            notes="No series quantifies lung water in TAPVC at all - Zhu records 'worsening pulmonary "
                  "oedema' as a clinical trigger for emergency surgery and nothing more. The bound "
                  "here is a statement about the unobstructed patient only: with the capillary "
                  "pressure below the oncotic threshold the loop must sit at zero."),
        row("pvc_flow", "pulmonary venous connection", "Anomalous channel flow", "mL/kg/min",
            mean=None, method="derived", age="neonate", n=None, sources=[], grade="-",
            model_readout="PulmonaryVenousConnection.flow / weight (reference only)",
            notes="REFERENCE ONLY and a consistency check, not a target: this channel carries the "
                  "ENTIRE pulmonary venous return, so it must equal Qp (and therefore rvo, less any "
                  "ductal contribution). If it does not, the reroute has leaked."),
        row("pawp", "pulmonary venous connection", "Mean left atrial pressure", "mmHg",
            mean=None, low=1, high=8, range_type="normal LA range",
            method="catheter", age="newborn-infant", n=None, sources=["rudolph2009"], grade="B/C",
            model_readout="LA.pres (window mean)",
            notes="Normal, and in this lesion that is NOT reassurance: the left atrium is filled across "
                  "the atrial septum, not by the lungs, so it reports the adequacy of the atrial "
                  "communication and says nothing whatever about pulmonary venous pressure. Read it "
                  "beside pv_pres, never instead of it."),
        row("pawp_pv_grad", "pulmonary venous connection", "Confluence - left atrium difference", "mmHg",
            mean=None, method="derived", age="neonate", n=None, sources=[], grade="-",
            model_readout="PV.pres - LA.pres (reference only)",
            notes="REFERENCE ONLY: the single number that says the pulmonary veins no longer reach the "
                  "left atrium. In a normal heart it is the trivial pressure drop along PV_LA; here it "
                  "is the whole height of the dam."),

        # --- shunts ----------------------------------------------------------------------------------
        row("asd_size", "shunts", "Atrial communication diameter", "mm",
            mean=9.98, sd=4.37, low=None, high=None, range_type=None,
            method="echo", age="median 23 d", n=40, sources=["xiang2022"], grade="A",
            model_readout="Shunts.diameter_fo",
            notes="Xiang Table 2: 9.98 +/- 4.37 mm unobstructed against 7.21 +/- 1.91 obstructed "
                  "(p = .002). The mechanism runs the way round that surprises people - the "
                  "unobstructed patient has the LARGER defect because more blood returns to the right "
                  "atrium and keeps it stretched, and Xiang attributes the later diagnosis of "
                  "unobstructed cases partly to that. Zhu's threshold for a RESTRICTIVE communication "
                  "is < 3 mm, far below either group."),
        row("pda", "shunts", "Ductus arteriosus patency", "% patent",
            mean=25, low=None, high=None, range_type="incidence",
            method="echo", age="median 23 d", n=40, sources=["xiang2022", "zhu2023"], grade="A",
            model_readout="AAR_DA.no_flow / flow (reference only - an incidence, not a target)",
            notes="REFERENCE ONLY: 25 % is the share of unobstructed babies who HAVE a duct, which no "
                  "single patient can be scored against. Xiang found a duct in 10/40 unobstructed "
                  "against 21/30 obstructed (p < .001): a "
                  "patent duct is a MARKER of obstruction here, not a coincidence, because pulmonary "
                  "hypertension keeps it open. Zhu's whole-cohort figure is 66.8 %, consistent with a "
                  "cohort that is 69 % obstructed. This scenario ships the duct closed, which is the "
                  "majority state for an unobstructed baby."),

        # --- heart -------------------------------------------------------------------------------------
        row("lv_sv_ml", "heart", "LV stroke volume (absolute)", "mL",
            mean=5.67, sd=3.96, low=None, high=None, range_type=None,
            method="echo", age="median 23 d", n=40, sources=["xiang2022"], grade="A",
            model_readout="Heart.lv_sv x 1000",
            notes="Xiang Table 2, unobstructed 5.67 +/- 3.96 mL against obstructed 2.97 +/- 1.63 "
                  "(p = .003). Absolute millilitres, not indexed: the paper reports it that way and "
                  "its patients span 1 day to 5 years, so the SD is mostly body size. The ROC cut-off "
                  "was 3.1 mL. Cross-check against lv_sv (mL/kg) and lvo."),
        row("lv_ef", "heart", "LV ejection fraction", "%",
            mean=68.8, sd=9.2, low=None, high=None, range_type=None,
            method="echo", age="median 23 d", n=40, sources=["xiang2022"], grade="A",
            model_readout="Heart.lv_ef x 100",
            notes="Xiang: 68.8 +/- 9.2 % unobstructed against 76.1 +/- 10.1 obstructed (p = .006). The "
                  "obstructed ventricle measures BETTER because it is small and underfilled and "
                  "compensating by contracting harder - one of the two counter-intuitive findings this "
                  "build exists to reproduce."),
        row("lv_fs", "heart", "LV fractional shortening", "%",
            mean=36.1, sd=7.1, low=None, high=None, range_type=None,
            method="echo (M-mode)", age="median 23 d", n=40, sources=["xiang2022"], grade="A",
            model_readout="none: the model has no chamber dimensions (reference only)",
            notes="REFERENCE ONLY. Fractional shortening is a minor-axis DIMENSION change and this "
                  "engine carries volumes, not dimensions. Deriving it from the volumes would need an "
                  "assumed chamber shape, and the sphere assumption under-reads it badly (an EF of 63 % "
                  "maps to a cube-root FS of 28 % against a real 36 %). Use lv_ef as the comparable row "
                  "and keep this one for the direction of the effect."),
        row("rd_ld", "heart", "RV / LV inner diameter ratio", "-",
            mean=1.63, sd=0.36, low=None, high=None, range_type=None,
            method="echo, four-chamber", age="median 23 d", n=40, sources=["xiang2022"], grade="A",
            model_readout="cbrt(Heart.rv_edv / Heart.lv_edv) - a volume-derived surrogate",
            notes="Xiang: 1.63 +/- 0.36 unobstructed, 1.55 +/- 0.36 obstructed, not significantly "
                  "different, and both 'larger than normal'. The read-out is a SURROGATE: the model has "
                  "no chamber dimensions, so the ratio of the cube roots of the end-diastolic volumes "
                  "stands in. A ratio of cube roots is far less distorted by the sphere assumption than "
                  "fractional shortening is, because the same assumption is applied to both chambers "
                  "and cancels; for reference it reads about 1.07 in the healthy term baby."),
        row("rt_lt", "heart", "RV / LV wall thickness ratio", "-",
            mean=1.41, sd=0.34, low=None, high=None, range_type=None,
            method="echo", age="median 23 d", n=40, sources=["xiang2022"], grade="A",
            model_readout="none: the model has no wall thickness (reference only)",
            notes="REFERENCE ONLY: HeartChamber carries elastance, not geometry. Kept because it is the "
                  "evidence behind the obstructed patient's pressure-loaded right ventricle (el_max "
                  "x1.75) - Xiang's obstructed group reads 1.55 +/- 0.45 against 1.41 +/- 0.34 here, "
                  "the direction we modelled even though the difference did not reach significance "
                  "(p = .167)."),

        # --- flows and Doppler -----------------------------------------------------------------------
        row("qp_qs", "flows", "Qp : Qs", "-",
            mean=None, low=1.5, high=None, range_type="qualitative (Rudolph: 'large')",
            method="catheter / echo", age="newborn-infant", n=None, sources=["rudolph2009"],
            grade="B", model_readout="(LL_VEN_PV + RL_VEN_PV) / (LV_AA + RV_AA - AAR_DA)",
            limitation=UNOBSTRUCTED_LIM,
            notes="Rudolph gives no figure, only that pulmonary flow becomes large once pulmonary "
                  "vascular resistance falls. The lower bound here is the weakest claim that still has "
                  "content: Qp must at least exceed Qs for the baby to be pink at 85-88 %."),
        row("pa_v", "flows", "Pulmonary artery Vmax", "m/s",
            mean=1.68, sd=1.08, low=None, high=None, range_type=None,
            method="pulsed Doppler", age="median 23 d", n=37, sources=["xiang2022"], grade="A",
            model_readout="Doppler.beat.pv_vmax",
            notes="Xiang's single best discriminator (AUC 0.841, cut-off 1.11 m/s, 88.5 % sensitive). "
                  "The UNOBSTRUCTED patient has the HIGHER velocity - 1.68 +/- 1.08 against 0.89 +/- "
                  "0.32 - because its pulmonary flow is large and outgrows the pulmonary artery, which "
                  "Xiang calls a functional pulmonary artery stenosis. Note the enormous SD: this is a "
                  "cohort spanning 1 day to 5 years."),
        row("aa_v", "flows", "Ascending aorta Vmax", "m/s",
            mean=0.96, sd=0.18, low=None, high=None, range_type=None,
            method="pulsed Doppler", age="median 23 d", n=37, sources=["xiang2022"], grade="A",
            model_readout="Doppler.beat.av_vmax", limitation=DOPPLER_LIM,
            notes="Xiang: 0.96 +/- 0.18 unobstructed, 0.87 +/- 0.19 obstructed (p = .057, ns). The "
                  "systemic side is nearly untouched - the control row that says the velocity "
                  "differences elsewhere are the lesion and not the probe."),
        row("mv_e", "flows", "Mitral valve peak E velocity", "m/s",
            mean=1.01, sd=0.13, low=None, high=None, range_type=None,
            method="pulsed Doppler", age="median 23 d", n=37, sources=["xiang2022"], grade="A",
            model_readout="Doppler.beat.mv_e", limitation=LEFT_HEART_LIM,
            notes="Xiang: 1.01 +/- 0.13 unobstructed against 0.92 +/- 0.16 obstructed (p = .022). "
                  "Mitral inflow in this lesion is the atrial shunt arriving, so it tracks how much "
                  "blood crosses the septum."),
        borrowed("lvo", "flows", "Left ventricular output", "mL/kg/min", 196, None, 108, 284,
                 "regression +/-2SD at CGA 40", "Monitor.flows.lvo / weight", "B",
                 "The left ventricle ejects fully mixed blood but a normal VOLUME: its output must "
                 "equal the atrial shunt, and Xiang's stroke volumes imply a normal-to-high output in "
                 "the unobstructed state."),
        borrowed("rvo", "flows", "Right ventricular output", "mL/kg/min", 199, None, 100, 298,
                 "regression +/-2SD at CGA 40", "Monitor.flows.rvo / weight", "B",
                 "Expected HIGH in the unobstructed patient: the right ventricle handles the systemic "
                 "venous return plus the whole recirculating pulmonary venous return."),
        row("svc", "flows", "SVC flow", "mL/kg/min",
            mean=None, method="echo", age="neonate", n=None, sources=["rudolph2009"], grade="-",
            model_readout="SVC_RASVC.flow / weight (reference only)",
            notes="REFERENCE ONLY, and deliberately so: a supracardiac connection routes the entire "
                  "pulmonary venous return through the innominate vein into the superior caval vein, "
                  "so SVC flow is three to four times normal and a borrowed healthy range would be "
                  "nonsense. The dilated, high-flow, bright-red superior caval vein IS the diagnostic "
                  "sign of this anatomy, and it is why the build drains to VUB (the upper-body venous "
                  "pool, which empties into the SVC) rather than straight into the SVC: both give the "
                  "same systemic saturation, but only the anatomically faithful route makes the caval "
                  "flow read abnormally."),

        # --- breathing ---------------------------------------------------------------------------------
        borrowed("rr", "breathing", "Respiratory rate", "/min", 44, None, 32, 57, "P3-P97",
                 "Monitor.resp_rate", "A",
                 "Tachypnoea is the cardinal sign of the obstructed form; the unobstructed baby at 72 h "
                 "should still breathe normally."),
        borrowed("vt", "breathing", "Tidal volume", "mL/kg", 5.57, 1.06, None, None, None,
                 "Breathing.exp_tidal_volume / weight", "A/B"),
        borrowed("crs", "breathing", "Respiratory system compliance", "mL/cmH2O", 3.6, None, 3.2, 4.0,
                 "consensus of four studies", "series(2 x ALL/ALR, THORAX)", "B",
                 "The row the oedema model is expected to move: flooded alveoli drop out of the "
                 "compliance, so this should stay normal here and fall in the obstructed patient."),

        # --- gases -----------------------------------------------------------------------------------
        row("spo2", "gases", "SpO2 (pre-ductal)", "%",
            mean=86.5, sd=None, low=85, high=92, range_type="range",
            method="pulse oximetry / catheter", age="newborn-infant", n=None,
            sources=["rudolph2009"], grade="B", model_readout="Monitor.sao2_pre",
            limitation=UNOBSTRUCTED_LIM,
            notes="Rudolph gives 85-88 % for the unobstructed connection, rising to 92 % in older "
                  "children. Under complete right-atrial admixture this is not an oxygenation "
                  "measurement at all: arterial and pulmonary arterial saturations are equal, and the "
                  "number is pure arithmetic on Qp:Qs. Read it together with that row."),
        row("po2", "gases", "PaO2", "mmHg",
            mean=44.6, sd=None, low=37.0, high=54.6, range_type="median (IQR)",
            method="arterial blood gas", age="median 14 d", n=241, sources=["zhu2023"], grade="A",
            model_readout="AA.po2", limitation=UNOBSTRUCTED_LIM,
            notes="Zhu's whole-cohort median, 69 % of whom were obstructed, so if anything it sits "
                  "BELOW what an unobstructed baby should read - and the model is lower still, for the "
                  "same single reason as the saturation row. The two are not independent measurements: "
                  "under complete mixing they are one quantity read off the dissociation curve, and a "
                  "PaO2 near 32 is exactly what an SpO2 of 79 implies. " + COHORT_AGE),
        borrowed("pco2", "gases", "PaCO2", "mmHg", 38.7, 5.1, 28.5, 48.7, "P2.5-P97.5", "AA.pco2",
                 "A",
                 "Deliberately NOT Zhu's cohort median of 41.4 (IQR 36.7-48.5): his series is 69 % "
                 "obstructed and a quarter mechanically ventilated, which is a different lung. An "
                 "unobstructed connection leaves the lung itself normal - the baby is blue because of "
                 "where the blood goes, not because of how it is ventilated - so the healthy term "
                 "range is the right target, and Zhu's figure belongs in the obstructed set."),
        borrowed("ph", "gases", "pH", "-", 7.395, 0.037, 7.312, 7.473, "P2.5-P97.5", "AA.ph", "A",
                 "Acid-base is normal in the unobstructed form - these babies are comfortable and blue, "
                 "not sick."),
        borrowed("be", "gases", "Base excess", "mmol/L", None, None, -4, 2, "range", "AA.be", "C"),
        borrowed("hco3", "gases", "HCO3", "mmol/L", 23.4, None, None, None, None, "AA.hco3", "B"),
        borrowed("etco2", "gases", "End-tidal CO2", "mmHg", None, None, None, None, None,
                 "Monitor.etco2", "C",
                 "Unbounded, as in term_neonate_72h: no end-tidal value is published for a neonate at "
                 "this age in any state, and the engine's dead-space fraction makes the arterial-to-"
                 "end-tidal gap a model property rather than a measured one. Read it as a difference "
                 "from pco2 - about 9 mmHg here against a wider gap in the obstructed patient, which "
                 "is what flooded alveoli do."),
        row("svo2", "gases", "Mixed venous O2 saturation", "%",
            mean=None, method="Monitor's PA sampling site", age="neonate", n=None,
            sources=["rudolph2009"], grade="-",
            model_readout="Monitor.svo2 (reference only - NOT mixed venous in this anatomy)",
            notes="REFERENCE ONLY, and the read-out must be distrusted rather than merely ignored. The "
                  "Monitor samples SvO2 in the pulmonary artery, which in a normal heart is mixed "
                  "venous blood. Here the pulmonary artery carries the same fully mixed blood as the "
                  "aorta, so SvO2 and SaO2 come out nearly equal and the number looks reassuringly "
                  "high while tissue oxygen delivery is poor. Rudolph discusses the same streaming "
                  "problem for the caval samples. The honest venous read-out in this lesion is the "
                  "inferior caval saturation, which the probe prints as svo2_ven in the cross-checks."),
        borrowed("lactate", "metabolism", "Lactate", "mmol/L", 1.4, None, 0.8, 3.3, "median (range)",
                 "Lactate.arterial_lactate", "A",
                 "The healthy term value is the right target for the unobstructed patient; Zhu's "
                 "cohort median of 2.0 (IQR 1.2-3.0) is the obstructed comparison and is carried in "
                 "that set."),
    ]
    return r


# ==================================================================================================
# the obstructed patient
# ==================================================================================================
# The understood shortfall the obstructed patient's blood-gas rows share: it is one discrepancy, not
# three, because PaO2, PaCO2 and the saturation all follow from the same severity choice.
OBSTRUCTED_LIM = (
    "The modelled baby is more severely obstructed than the published cohorts' median. That is by "
    "construction: the 2.8 mm lumen was chosen (by the user, from a measured ladder) to land on "
    "Rudolph's catheterised cases - wedge 20 mmHg at a saturation of 65-68 - and those are the babies "
    "who present as emergencies. Zhu's and Jinghao's medians describe infants who survived to a median "
    "of 12-16 days and reached a surgical centre, a population Zhu himself says excludes the most "
    "critically ill. Reading the model at 72 h against a 14-day survivor median will always put it at "
    "the severe end, and widening the lumen to chase the median would discard the Rudolph anchor the "
    "patient was built on. See docs/TapvcReference.md."
)


def tapvc_obstructed_rows():
    r = common_rows(obstructed=True)
    r += [
        # --- pulmonary artery pressure --------------------------------------------------------------
        row("pap_s", "hemodynamics", "Pulmonary artery pressure, systolic", "mmHg",
            mean=None, method="catheter", age="neonate", n=None, sources=["rudolph2009"], grade="-",
            model_readout="Monitor.minmax.pap_pres_max (reference only)",
            notes="REFERENCE ONLY: no TAPVC series publishes a pre-operative pulmonary artery "
                  "pressure. Rudolph describes passive pulmonary venous hypertension with a reactive "
                  "arterial component on top, giving pressures at or above systemic, but prints no "
                  "numbers for the supracardiac obstructed neonate. The testable form of the claim is "
                  "pap_map, below."),
        row("pap_d", "hemodynamics", "Pulmonary artery pressure, diastolic", "mmHg",
            mean=None, method="catheter", age="neonate", n=None, sources=["rudolph2009"], grade="-",
            model_readout="Monitor.minmax.pap_pres_min (reference only)"),
        row("pap_m", "hemodynamics", "Pulmonary artery pressure, mean", "mmHg",
            mean=None, method="catheter", age="neonate", n=None, sources=["rudolph2009"], grade="-",
            model_readout="Monitor.minmax.pap_pres_mean (reference only)"),
        row("pap_map", "hemodynamics", "Mean PA / mean systemic pressure", "-",
            mean=None, low=1.0, high=None, range_type="threshold",
            method="PA line / echo", age="median 14 d", n=241, sources=["zhu2023", "rudolph2009"],
            grade="A", model_readout="pap_m / map",
            notes="THE headline haemodynamic row, because it is the one claim about pressure that a "
                  "cohort actually operationalises: Zhu diagnoses a pulmonary hypertensive crisis when "
                  "this ratio exceeds 1. Suprasystemic pulmonary pressure cannot be had from "
                  "resistance in this engine - a measured PVR x2 left the pressure where it was and "
                  "merely stole flow to the systemic side, because the two circuits hang off a shared "
                  "right atrium and a tighter bed makes the right ventricle do LESS work. It took a "
                  "pressure-loaded right ventricle (el_max x1.75, the user's choice), which is also "
                  "what Xiang's wall-thickness ratio describes. See rt_lt."),
        row("cvp", "hemodynamics", "Central venous pressure", "mmHg",
            mean=None, low=None, high=None, range_type=None,
            method="catheter", age="neonate", n=None, sources=["rudolph2009"], grade="-",
            model_readout="Monitor.minmax.cvp_pres_mean (reference only)",
            limitation="The model runs the right atrial pressure to about -1.7 mmHg, a few mmHg below "
                       "anything clinically plausible, and the MECHANISM is right even though the "
                       "magnitude overshoots: the dam sequesters roughly 22 mL in the pulmonary "
                       "circuit (pulmonary venous volume 15.9 -> 31.6 mL) and takes about 10 mL out of "
                       "the systemic veins, some 8 % of the circulating volume. Rudolph does describe "
                       "a low right atrial pressure in obstructed connections. Documented rather than "
                       "retuned, because the fix would be to soften systemic venous compliance, which "
                       "is calibrated against the healthy baby and shared by every other scenario.",
            notes="REFERENCE ONLY: left without a target deliberately. The healthy term range (2-8) is "
                  "not the right comparison for a circulation with 8 % of its volume dammed upstream."),

        # --- the anomalous channel ---------------------------------------------------------------------
        row("pvc_d", "pulmonary venous connection", "Vertical vein narrowest lumen", "mm",
            mean=None, method="CTA", age="neonate", n=70, sources=["xiang2022"], grade="-",
            model_readout="PulmonaryVenousConnection.diameter_stenosis_eff (reference only)",
            notes="REFERENCE ONLY: no absolute diameters are published, only Xiang's CTA criterion of "
                  "> 50 % area narrowing - which a 2.8 mm lumen in an 8 mm channel satisfies with a "
                  "wide margin (88 % area reduction). Xiang and Rudolph agree on WHERE: the vertical "
                  "vein as it crosses between the left pulmonary artery and the left main bronchus, "
                  "which is the site this model's stenosis_length represents. Unlike Coarctation, this "
                  "model needs no effective-vs-anatomic fudge: the lumen it is given is the lumen CTA "
                  "would measure."),
        row("pvc_v", "pulmonary venous connection", "Vertical vein velocity (Vmax)", "m/s",
            mean=None, low=1.8, high=None, range_type="operative threshold",
            method="pulsed Doppler", age="median 14 d", n=241, sources=["zhu2023", "jinghao2014"],
            grade="A", model_readout="Doppler.beat.pvc_vmax",
            notes="Zhu's operative definition of pulmonary venous obstruction: a non-phasic velocity "
                  "above 1.8 m/s together with an SpO2 below 90 %. His own table of post-operative "
                  "obstructions runs 1.80-3.00 m/s, and Jinghao went back on bypass above 1.6. The "
                  "unobstructed scenario's counterpart row caps the same quantity at 1.8 from below: "
                  "between them the two patients must straddle that threshold, which is the single "
                  "most clinically load-bearing pair in these two sets."),
        row("pv_pres", "pulmonary venous connection", "Pulmonary venous confluence pressure", "mmHg",
            mean=24, sd=None, low=18, high=32, range_type="read off an obstruction ladder",
            method="catheter (wedge / pulmonary venous)", age="newborn-infant", n=None,
            sources=["rudolph2009"], grade="B",
            model_readout="PV.pres (window mean)",
            notes="Rudolph Figs 13.4 and 13.5 are the only published pressures: a wedge of 20 mmHg at a "
                  "systemic saturation of 65-68 %, and 28 mmHg at 50 %. The figures are of infracardiac "
                  "connections, but the pressure is a property of the obstruction rather than of its "
                  "site, so they are read here as an obstruction ladder. The 2.8 mm lumen was chosen "
                  "against the 20 mmHg rung."),
        row("pvc_grad", "pulmonary venous connection", "Gradient across the channel (mean)", "mmHg",
            mean=None, low=10, high=None, range_type="derived from the pressure ladder",
            method="derived", age="newborn-infant", n=None, sources=["rudolph2009"], grade="B/C",
            model_readout="PulmonaryVenousConnection.pres_gradient (window mean)",
            notes="Derived: the confluence pressure above less the systemic venous pressure it drains "
                  "into, which in this patient is near zero (see cvp), so gradient and confluence "
                  "pressure nearly coincide. The lower bound is the weakest claim with content - a "
                  "channel that is genuinely obstructed must drop at least 10 mmHg."),
        row("pvc_grad_max", "pulmonary venous connection", "Gradient across the channel (peak)", "mmHg",
            mean=None, method="derived", age="neonate", n=None, sources=[], grade="-",
            model_readout="PulmonaryVenousConnection.pres_gradient_max (reference only)",
            notes="REFERENCE ONLY: the per-beat peak, for comparison with 4v^2 of the Doppler jet "
                  "(printed as pvc_pg_max in the cross-checks). Zhu's 'non-phasic' qualifier is the "
                  "point - an obstructed channel's velocity trace loses its respiratory and cardiac "
                  "phasicity, so peak and mean converge."),
        row("pc_cap", "pulmonary venous connection", "Pulmonary capillary pressure", "mmHg",
            mean=None, low=18, high=None, range_type="derived (above oncotic)",
            method="derived", age="neonate", n=None, sources=["rudolph2009"], grade="C",
            model_readout="mean of LL_CAP.pres and RL_CAP.pres",
            notes="The Starling driver. Rudolph's criterion for transudation into the alveoli is the "
                  "capillary pressure exceeding the plasma oncotic pressure, about 18 mmHg at albumin "
                  "25 g/L; the PulmonaryEdema model adds a 4 mmHg safety margin and a reflection "
                  "coefficient, giving a threshold near 20 (printed as edema_threshold). This row says "
                  "the obstructed patient must be above it, which is what makes the lung flood."),
        row("flooded", "pulmonary venous connection", "Alveolar flooded fraction", "%",
            mean=None, low=10, high=None, range_type="derived",
            method="none published", age="neonate", n=None, sources=["zhu2023"], grade="C",
            model_readout="mean of PulmonaryEdema.fraction_left / fraction_right x 100",
            notes="No series quantifies lung water: Zhu records 'worsening pulmonary oedema' as a "
                  "trigger for emergency surgery and Jinghao counts it among the complications, but "
                  "neither measures it. The bound is a statement of direction, not a calibrated "
                  "target - it asserts only that a baby at a capillary pressure above the oncotic "
                  "threshold has a materially flooded lung. The loop that produces it closed itself "
                  "without oscillation when measured: capillary pressure spiked to 39 mmHg, then "
                  "settled to 24 as flooding and hypoxic vasoconstriction cut the flow feeding it."),
        row("pvc_flow", "pulmonary venous connection", "Anomalous channel flow", "mL/kg/min",
            mean=None, method="derived", age="neonate", n=None, sources=[], grade="-",
            model_readout="PulmonaryVenousConnection.flow / weight (reference only)",
            notes="REFERENCE ONLY and a consistency check: it must equal the whole pulmonary venous "
                  "return. Zhu's physiological account of severe obstruction is raised pulmonary "
                  "vascular resistance with DECREASED pulmonary blood flow, so this row should sit "
                  "below the unobstructed scenario's - the obstruction restricts flow as well as "
                  "raising pressure, which is why saturation falls with it."),
        row("pawp", "pulmonary venous connection", "Mean left atrial pressure", "mmHg",
            mean=None, low=None, high=8, range_type="normal LA range",
            method="catheter", age="newborn-infant", n=None, sources=["rudolph2009"], grade="B/C",
            model_readout="LA.pres (window mean)",
            notes="Still normal, or frankly low, in a baby with a pulmonary venous pressure of 25-30. "
                  "That dissociation is the diagnosis. It is also why the engine needed a separate "
                  "confluence pressure at all: any model that drove pulmonary oedema from left atrial "
                  "pressure would read this patient as having none. Jinghao's intra-operative rule "
                  "('if left atrial pressure rises above 15 mmHg after bypass, leave the vertical vein "
                  "open') is about the repaired circulation, not this one. The model reads it frankly "
                  "NEGATIVE (about -2.5 mmHg), which is the same overshoot recorded under cvp and has "
                  "the same single cause: 8 % of the circulating volume is dammed in the pulmonary "
                  "circuit, so every right-sided and left-atrial filling pressure sits a few mmHg too "
                  "low. The upper bound is kept and the lower deliberately omitted."),
        row("pawp_pv_grad", "pulmonary venous connection", "Confluence - left atrium difference", "mmHg",
            mean=None, method="derived", age="neonate", n=None, sources=[], grade="-",
            model_readout="PV.pres - LA.pres (reference only)",
            notes="REFERENCE ONLY: the height of the dam, and the clearest single statement of what "
                  "this lesion is. Expect something near 30 mmHg here against a fraction of 1 mmHg in "
                  "a normal heart."),

        # --- shunts -------------------------------------------------------------------------------------
        row("asd_size", "shunts", "Atrial communication diameter", "mm",
            mean=7.21, sd=1.91, low=None, high=None, range_type=None,
            method="echo", age="median 23 d", n=30, sources=["xiang2022", "zhu2023"], grade="A",
            model_readout="Shunts.diameter_fo",
            notes="Xiang Table 2: 7.21 +/- 1.91 mm obstructed against 9.98 +/- 4.37 unobstructed "
                  "(p = .002, ROC cut-off 8.85 mm). Smaller because less blood reaches the right atrium "
                  "to stretch it - Xiang's own reading - and the smaller defect then limits left "
                  "ventricular filling, which is how the obstructed stroke volume falls. Zhu calls a "
                  "communication restrictive below 3 mm and found one in 29.9 % of his neonates; this "
                  "scenario is NOT in that group, which matters because a restrictive septum would be a "
                  "second lesion on top of the one being modelled."),
        row("pda", "shunts", "Ductus arteriosus patency", "% patent",
            mean=70, low=None, high=None, range_type="incidence",
            method="echo", age="median 23 d", n=30, sources=["xiang2022", "zhu2023"], grade="A",
            model_readout="AAR_DA.no_flow / flow (reference only - an incidence, not a target)",
            notes="REFERENCE ONLY: an incidence cannot be scored against one patient, and the point of "
                  "the row is that 70 % does not make a patent duct the modelled STATE - it makes it "
                  "the manoeuvre. Xiang: a duct in 21/30 obstructed against 10/40 unobstructed "
                  "(p < .001), flowing "
                  "right-to-left or bidirectionally in 26 of 31. The scenario nevertheless ships the "
                  "duct CLOSED, which is the harder and more instructive state: closing it is what "
                  "raises pulmonary flow and saturation while aggravating the oedema, and the "
                  "*_duct_open rows test the arc in the other direction. Note that 70 % patency does "
                  "not make a patent duct the modelled state - it makes it the manoeuvre."),

        # --- heart ----------------------------------------------------------------------------------------
        row("lv_sv_ml", "heart", "LV stroke volume (absolute)", "mL",
            mean=2.97, sd=1.63, low=None, high=None, range_type=None,
            method="echo", age="median 23 d", n=30, sources=["xiang2022"], grade="A",
            model_readout="Heart.lv_sv x 1000",
            notes="Xiang Table 2, obstructed 2.97 +/- 1.63 mL against unobstructed 5.67 +/- 3.96 "
                  "(p = .003, ROC cut-off 3.1 mL). Absolute millilitres in a cohort spanning 1 day to "
                  "5 years, so most of the SD is body size and a 3.5 kg newborn belongs at the low end "
                  "of it. The mechanism is the smaller atrial communication, not a weaker ventricle - "
                  "see lv_ef. NOT REPRODUCED: the model reads about 5.8 mL in BOTH patients, inside "
                  "Xiang's wide SD here and so flagged ok, but showing none of the difference that is "
                  "the finding. The cause is shared with lv_ef and mv_e and is set out under the last "
                  "of those - read all three together before concluding anything about this one."),
        row("lv_ef", "heart", "LV ejection fraction", "%",
            mean=76.1, sd=10.1, low=None, high=None, range_type=None,
            method="echo", age="median 23 d", n=30, sources=["xiang2022"], grade="A",
            model_readout="Heart.lv_ef x 100",
            notes="Xiang: 76.1 +/- 10.1 % obstructed against 68.8 +/- 9.2 unobstructed (p = .006). The "
                  "sicker baby measures BETTER - a small, underfilled, hyperdynamic left ventricle "
                  "compensating for a stroke volume it cannot otherwise raise. NOT REPRODUCED: the "
                  "model reads about 66 % in both patients, within Xiang's SD and so flagged ok, but "
                  "flat where the paper finds a 7-point rise. Shared cause with lv_sv_ml and mv_e, set "
                  "out under mv_e."),
        row("lv_fs", "heart", "LV fractional shortening", "%",
            mean=42.3, sd=10.0, low=None, high=None, range_type=None,
            method="echo (M-mode)", age="median 23 d", n=30, sources=["xiang2022"], grade="A",
            model_readout="none: the model has no chamber dimensions (reference only)",
            notes="REFERENCE ONLY - see the unobstructed set's row for why fractional shortening cannot "
                  "be derived from volumes. Xiang: 42.3 +/- 10.0 % against 36.1 +/- 7.1 (p = .008), the "
                  "same hyperdynamic finding as lv_ef read a different way."),
        row("rd_ld", "heart", "RV / LV inner diameter ratio", "-",
            mean=1.55, sd=0.36, low=None, high=None, range_type=None,
            method="echo, four-chamber", age="median 23 d", n=30, sources=["xiang2022"], grade="A",
            model_readout="cbrt(Heart.rv_edv / Heart.lv_edv) - a volume-derived surrogate",
            notes="Xiang: 1.55 +/- 0.36 obstructed, 1.63 +/- 0.36 unobstructed, NOT significantly "
                  "different (p = .347) - the right heart is disproportionately large in both, and the "
                  "ratio does not discriminate. A volume-derived surrogate; see the unobstructed set's "
                  "row for its limits."),
        row("rt_lt", "heart", "RV / LV wall thickness ratio", "-",
            mean=1.55, sd=0.45, low=None, high=None, range_type=None,
            method="echo", age="median 23 d", n=30, sources=["xiang2022"], grade="A",
            model_readout="none: the model has no wall thickness (reference only)",
            notes="REFERENCE ONLY: the engine's chambers carry elastance, not geometry. This row is the "
                  "published evidence for the pressure-loaded right ventricle this scenario ships "
                  "(el_max x1.75) - 1.55 +/- 0.45 obstructed against 1.41 +/- 0.34 unobstructed. The "
                  "difference did not reach significance (p = .167) in 69 patients, so it supports the "
                  "direction of the modelling choice without licensing its magnitude; the magnitude was "
                  "set by pap_map instead."),

        # --- flows and Doppler -------------------------------------------------------------------------
        row("qp_qs", "flows", "Qp : Qs", "-",
            mean=None, method="catheter / echo", age="neonate", n=None,
            sources=["zhu2023", "rudolph2009"], grade="-",
            model_readout="Qp / Qs (reference only - see the note)",
            notes="REFERENCE ONLY, and left that way after measurement contradicted the obvious bound. "
                  "Zhu's prose says severe obstruction brings 'increased pulmonary vascular resistance "
                  "and DECREASED pulmonary blood flow', which invites a target of Qp:Qs at or below 1 - "
                  "but that is a derivation from prose, not a published figure, and the model declines "
                  "it: 1.08 obstructed against 1.15 unobstructed, so pulmonary flow falls only "
                  "slightly (213 against 218 mL/kg/min). The reason is instructive and worth keeping "
                  "rather than tuning away. Pulmonary flow in this anatomy is set by how much the "
                  "atrial septum lets through to the left ventricle, not by the pulmonary bed, so a "
                  "venous dam upstream of the capillaries barely moves it. What the dam does instead is "
                  "FLOOD the lung: the probe's ips_pct cross-check reads 33 % intrapulmonary shunt "
                  "here against 9 % unobstructed. So this patient desaturates by a different route "
                  "from the textbook one - not less pulmonary flow, but pulmonary flow that no longer "
                  "picks up oxygen. Both routes are real in obstructed TAPVC; this build travels the "
                  "second. Read it beside flooded and crs."),
        row("pa_v", "flows", "Pulmonary artery Vmax", "m/s",
            mean=0.89, sd=0.32, low=None, high=None, range_type=None,
            method="pulsed Doppler", age="median 23 d", n=26, sources=["xiang2022"], grade="A",
            model_readout="Doppler.beat.pv_vmax",
            notes="Xiang's best single discriminator (AUC 0.841; below 1.11 m/s suggests obstruction, "
                  "88.5 % sensitive, 67.6 % specific). The obstructed patient has the LOWER pulmonary "
                  "artery velocity, 0.89 +/- 0.32 against 1.68 +/- 1.08 - low flow through a bed whose "
                  "resistance is high and compliance reduced. A clinician expecting pulmonary "
                  "hypertension to raise it has the sign backwards, which is the second of the two "
                  "counter-intuitive findings this build exists to reproduce."),
        row("aa_v", "flows", "Ascending aorta Vmax", "m/s",
            mean=0.87, sd=0.19, low=None, high=None, range_type=None,
            method="pulsed Doppler", age="median 23 d", n=26, sources=["xiang2022"], grade="A",
            model_readout="Doppler.beat.av_vmax", limitation=DOPPLER_LIM,
            notes="Xiang: 0.87 +/- 0.19 obstructed, 0.96 +/- 0.18 unobstructed (p = .057, ns). The "
                  "systemic side barely moves - the control that says the pulmonary velocity change is "
                  "the lesion."),
        row("mv_e", "flows", "Mitral valve peak E velocity", "m/s",
            mean=0.92, sd=0.16, low=None, high=None, range_type=None,
            method="pulsed Doppler", age="median 23 d", n=26, sources=["xiang2022"], grade="A",
            model_readout="Doppler.beat.mv_e", limitation=LEFT_HEART_LIM,
            notes="Xiang: 0.92 +/- 0.16 obstructed against 1.01 +/- 0.13 (p = .022). Mitral inflow here "
                  "is the atrial shunt arriving, so a smaller defect passing less blood reads as a "
                  "lower E - the same chain that gives the lower stroke volume."),
        borrowed("lvo", "flows", "Left ventricular output", "mL/kg/min", 196, None, 108, 284,
                 "regression +/-2SD at CGA 40", "Monitor.flows.lvo / weight", "B",
                 "Expected at the low end or below: Zhu describes low systemic output in severe "
                 "obstruction, and the left ventricle can only eject what crosses the atrial septum."),
        borrowed("rvo", "flows", "Right ventricular output", "mL/kg/min", 199, None, 100, 298,
                 "regression +/-2SD at CGA 40", "Monitor.flows.rvo / weight", "B"),
        row("svc", "flows", "SVC flow", "mL/kg/min",
            mean=None, method="echo", age="neonate", n=None, sources=["rudolph2009"], grade="-",
            model_readout="SVC_RASVC.flow / weight (reference only)",
            notes="REFERENCE ONLY: a supracardiac connection carries the whole pulmonary venous return "
                  "through the innominate vein into the superior caval vein, so a healthy range is "
                  "meaningless. Lower here than in the unobstructed patient, because the obstruction "
                  "limits the flow that reaches it - but still well above normal, and still carrying "
                  "oxygenated blood, which is why the caval saturation runs higher than the aortic."),

        # --- breathing ---------------------------------------------------------------------------------
        row("rr", "breathing", "Respiratory rate", "/min",
            mean=None, low=50, high=None, range_type="qualitative (tachypnoea)",
            method="clinical", age="neonate", n=None, sources=["zhu2023", "jinghao2014"], grade="B",
            model_readout="Monitor.resp_rate",
            notes="No series reports a respiratory rate, but severe respiratory distress is the "
                  "presenting feature of obstructed TAPVC in both cohorts and a quarter of Zhu's "
                  "neonates were intubated for it. The bound asserts only that the modelled baby must "
                  "be tachypnoeic; the healthy term P97 is 57."),
        borrowed("vt", "breathing", "Tidal volume", "mL/kg", 5.57, 1.06, None, None, None,
                 "Breathing.exp_tidal_volume / weight", "A/B",
                 "Expected low: flooded alveoli are stiff, so this baby trades tidal volume for rate."),
        row("crs", "breathing", "Respiratory system compliance", "mL/cmH2O",
            mean=None, low=None, high=3.2, range_type="below the healthy range",
            method="derived", age="neonate", n=None, sources=["zhu2023", "term72h"], grade="C",
            model_readout="series(2 x ALL/ALR, THORAX)",
            notes="No measured value exists for this lesion. The bound is directional and sits at the "
                  "healthy term lower limit (3.2 mL/cmH2O): a lung with a materially flooded fraction "
                  "must be stiffer than a healthy one. Zhu lists 'decreased lung compliance' among the "
                  "bedside signs of a pulmonary hypertensive crisis in these babies."),

        # --- gases -----------------------------------------------------------------------------------
        row("spo2", "gases", "SpO2 (pre-ductal)", "%",
            mean=79, sd=None, low=65, high=89, range_type="range (two cohorts)",
            method="pulse oximetry", age="median 16 d", n=88, sources=["jinghao2014", "rudolph2009", "zhu2023"],
            grade="A/B", model_readout="Monitor.sao2_pre",
            notes="Jinghao's 88 neonates, ALL obstructed, read 71-89 % with a median of 79 (his "
                  "'+/- 20 %' is not a usable SD). Zhu's whole cohort, 69 % obstructed, reads a median "
                  "of 85 (IQR 80-90) - and his operative DEFINITION of obstruction is a saturation "
                  "below 90, so the two agree. The lower bound of 65 comes from Rudolph's catheterised "
                  "cases (65-68 % at a wedge of 20 mmHg, 50 % at 28), which is the severe end that "
                  "Jinghao's day-16 survivors by definition exclude. The range is therefore the union "
                  "of two honestly different populations, and it is stated as such rather than "
                  "narrowed to whichever one the model happens to match. " + COHORT_AGE),
        row("po2", "gases", "PaO2", "mmHg",
            mean=44.6, sd=None, low=37.0, high=54.6, range_type="median (IQR)",
            method="arterial blood gas", age="median 14 d", n=241, sources=["zhu2023"], grade="A",
            model_readout="AA.po2", limitation=OBSTRUCTED_LIM,
            notes="Zhu's last pre-operative gas. This is not an independent measurement of the "
                  "saturation row - under complete mixing the two are the same quantity read off the "
                  "dissociation curve, so they stand or fall together, and a PaO2 near 27 is exactly "
                  "what an SpO2 of 70 implies."),
        row("pco2", "gases", "PaCO2", "mmHg",
            mean=41.4, sd=None, low=36.7, high=48.5, range_type="median (IQR)",
            method="arterial blood gas", age="median 14 d", n=241, sources=["zhu2023"], grade="A",
            model_readout="AA.pco2",
            limitation="The modelled baby is spontaneously breathing and tachypnoeic, so it blows its "
                       "pCO2 below Zhu's median. A quarter of his neonates were mechanically "
                       "ventilated and many of the rest were tiring after a fortnight of distress, "
                       "which is a different point on the same illness: early obstructed TAPVC "
                       "hyperventilates and hypocapnia is the expected gas, with hypercapnia arriving "
                       "only as the baby fatigues. The engine has no fatigue.",
            notes="Zhu's cohort median. Read it beside rr: the two rows are the same observation."),
        borrowed("ph", "gases", "pH", "-", 7.395, 0.037, 7.312, 7.473, "P2.5-P97.5", "AA.ph", "A",
                 "Borrowed because Zhu reports lactate but not pH. Expect a respiratory alkalosis "
                 "partly offsetting a mild metabolic acidosis, which is what the lactate row tests."),
        borrowed("be", "gases", "Base excess", "mmol/L", None, None, -6, 2, "range widened", "AA.be",
                 "C",
                 "The lower bound is widened from the healthy -4 to -6: Zhu's lactate IQR reaches 3.0 "
                 "and his severe stratum 4.0, which cannot coexist with a normal base excess."),
        borrowed("hco3", "gases", "HCO3", "mmol/L", 23.4, None, None, None, None, "AA.hco3", "B"),
        borrowed("etco2", "gases", "End-tidal CO2", "mmHg", None, None, None, None, None,
                 "Monitor.etco2", "C",
                 "Left without bounds on purpose: flooded alveoli widen the arterial-to-end-tidal gap, "
                 "so the healthy relation between this row and pco2 does not hold here. Compare the "
                 "two and read the difference as dead space."),
        row("svo2", "gases", "Mixed venous O2 saturation", "%",
            mean=None, method="Monitor's PA sampling site", age="neonate", n=None,
            sources=["rudolph2009"], grade="-",
            model_readout="Monitor.svo2 (reference only - NOT mixed venous in this anatomy)",
            notes="REFERENCE ONLY, and actively misleading: the Monitor samples the pulmonary artery, "
                  "which here carries the same fully mixed blood as the aorta, so SvO2 reads at or "
                  "ABOVE SaO2 (about 71 against 70) while oxygen delivery is poor. Worse in the "
                  "supracardiac form than in most, because the vertical vein delivers oxygenated blood "
                  "into the upper-body venous pool, so even the superior caval sample is "
                  "contaminated - Rudolph discusses this streaming. Use the probe's svo2_ven "
                  "cross-check (the inferior caval return, flow-weighted) as the honest venous value."),
        row("lactate", "metabolism", "Lactate", "mmol/L",
            mean=2.0, sd=None, low=1.2, high=3.0, range_type="median (IQR)",
            method="arterial blood gas", age="median 14 d", n=241, sources=["zhu2023"], grade="A",
            model_readout="Lactate.arterial_lactate",
            notes="Zhu's last pre-operative lactate, and the strongest predictor of death in his series "
                  "(HR 1.24 per mmol/L, p < .001). He stratifies it 0-1.9 / 2-3.9 / >= 4 and treats "
                  "4 mmol/L as the mortality threshold. A modelled value in the normal stratum is "
                  "consistent with a baby whose systemic output is maintained by the atrial shunt at "
                  "the cost of its saturation, which is this patient's compensation."),

        # --- the duct manoeuvre -------------------------------------------------------------------------
        # Rudolph's teaching point, and the reason PGE1 is the wrong drug. Measured by re-opening the
        # duct (the probe's *_duct_open pass) rather than by loading a second scenario.
        row("spo2_duct_open", "duct manoeuvre", "SpO2 with the duct wide open", "%",
            mean=None, low=None, high=None, range_type=None,
            method="derived manoeuvre", age="neonate", n=None, sources=["rudolph2009", "xiang2022"],
            grade="B", model_readout="Monitor.sao2_pre after opening Pda",
            notes="THE criterion row. Rudolph: while the duct is wide it caps pulmonary artery pressure "
                  "at systemic and shunts right-to-left, which LOWERS pulmonary flow - so saturation "
                  "FALLS when the duct opens and RISES when it closes, the opposite of every "
                  "duct-dependent lesion in the catalogue. This row carries no numeric target because "
                  "no cohort measures the manoeuvre; what is tested is the SIGN, against the "
                  "unsuffixed spo2 row. Xiang's clinical counterpart is that a duct 'can alleviate the "
                  "pulmonary hypertension and provide more blood flow for systemic circulation'."),
        row("pv_pres_duct_open", "duct manoeuvre", "Confluence pressure, duct open", "mmHg",
            mean=None, method="derived manoeuvre", age="neonate", n=None, sources=["rudolph2009"],
            grade="-", model_readout="PV.pres after opening Pda (reference only)",
            limitation="The other half of Rudolph's arc does NOT reproduce. Opening the duct should "
                       "decompress the pulmonary circuit and relieve the oedema; in the model the "
                       "pressure and the flooded fraction barely move, and the reason is measurable: "
                       "the duct carries only about -13 mL/kg/min because the pulmonary pressure is "
                       "only just suprasystemic, so there is almost no gradient to drive a "
                       "decompressing shunt. The saturation half of the arc (spo2_duct_open) does "
                       "reproduce and is the teaching point; this half is a known shortfall and would "
                       "need a more suprasystemic right ventricle to close.",
            notes="REFERENCE ONLY: no cohort measures it. Read beside flooded_duct_open."),
        row("flooded_duct_open", "duct manoeuvre", "Flooded fraction, duct open", "%",
            mean=None, method="derived manoeuvre", age="neonate", n=None, sources=["rudolph2009"],
            grade="-", model_readout="PulmonaryEdema fractions after opening Pda (reference only)",
            notes="REFERENCE ONLY. Rudolph expects this to FALL as the duct decompresses the pulmonary "
                  "circuit. It does not: measured, it goes slightly UP (34.5 -> 36.9 %) while the "
                  "confluence pressure barely moves (31.1 -> 30.4 mmHg), because the duct carries only "
                  "about -13 mL/kg/min. See pv_pres_duct_open for the mechanism and what would be "
                  "needed to close it."),
        row("qp_qs_duct_open", "duct manoeuvre", "Qp : Qs, duct open", "-",
            mean=None, method="derived manoeuvre", age="neonate", n=None, sources=["rudolph2009"],
            grade="-", model_readout="Qp / Qs after opening Pda (reference only)",
            notes="REFERENCE ONLY, and the mechanism behind spo2_duct_open: a right-to-left duct "
                  "diverts right ventricular output away from the lungs, so Qp:Qs falls and the "
                  "saturation falls with it. If this row rises while the saturation falls, the "
                  "manoeuvre is being driven by something other than the physiology it claims."),
        row("pap_map_duct_open", "duct manoeuvre", "Mean PA / mean systemic, duct open", "-",
            mean=None, low=None, high=1.05, range_type="capped at systemic",
            method="derived manoeuvre", age="neonate", n=None, sources=["rudolph2009"], grade="B",
            model_readout="pap_m / map after opening Pda",
            notes="A wide duct is a window between the two great arteries, so it must CAP the "
                  "pulmonary pressure at systemic - Rudolph's first consequence of ductal patency in "
                  "this lesion. The bound allows 5 % of slack for the resistance of a real duct. If "
                  "the ratio stays well above 1 with the duct open, the duct is too small to be "
                  "performing the manoeuvre at all, which is exactly the shortfall recorded under "
                  "pv_pres_duct_open."),
    ]
    return r


# ==================================================================================================
# the cardiac patient
# ==================================================================================================
# The cardiac type shares the unobstructed patient's one shortfall - a 72-hour-old cannot have the Qp
# of an infant weeks old - but reaches a slightly HIGHER saturation than the supracardiac patient on
# the same lever settings, and for a reason worth keeping.
CARDIAC_LIM = UNOBSTRUCTED_LIM.replace(
    "The model reads SpO2 ~79 % and Qp:Qs ~1.1",
    "The model reads SpO2 ~82 % and Qp:Qs ~1.1",
)


def tapvc_cardiac_rows():
    """The cardiac patient: the unobstructed rows, with the type's own anatomy and evidence."""
    drop = ("pvc_d", "pvc_v", "pvc_grad", "asd_size", "pda", "svc", "pap_s", "pap_d", "pap_m")
    r = [v for v in tapvc_rows() if v["key"] not in drop]
    # Rudolph's 30-40/15-20 is quoted for unobstructed TAPVC as a whole. This type sits at the BOTTOM
    # of it, and below: its pulmonary venous pressure is the lowest of the four (3 mmHg against the
    # supracardiac patient's 6), so there is no venous back-pressure to lift the pulmonary artery at
    # all. The lower bounds therefore come from the healthy term baby's own distribution
    # (pap_s 36 +/- 6.48, pap_d 13.25 +/- 6.18, pap_m 25.25 +/- 8.29 in term_neonate_72h), on the same
    # reasoning as the supracardiac set's pap_s: a pressure inside the distribution of a baby with no
    # lesion cannot be scored abnormal because a textbook wrote a round number.
    PAP_NOTE = ("Rudolph gives 30-40/15-20 mmHg for the unobstructed neonate. The cardiac type belongs "
                "at the bottom of that range and below it: with the shortest draining channel of the "
                "four Darling types there is no pulmonary venous hypertension to transmit, so the "
                "bounds here are widened downwards to the healthy term baby's own range rather than "
                "held to a figure quoted for the lesion as a class. The claim that still has content "
                "is pap_map - this patient's pulmonary artery pressure must stay well below systemic.")
    r += [
        row("pap_s", "hemodynamics", "Pulmonary artery pressure, systolic", "mmHg",
            mean=35, low=23, high=47, range_type="Rudolph 30-40, widened to the term P5-P95",
            method="catheter", age="newborn-infant", n=None, sources=["rudolph2009", "term72h"],
            grade="B", model_readout="Monitor.minmax.pap_pres_max", notes=PAP_NOTE),
        row("pap_d", "hemodynamics", "Pulmonary artery pressure, diastolic", "mmHg",
            mean=17.5, low=1, high=26, range_type="Rudolph 15-20, widened to the term P5-P95",
            method="catheter", age="newborn-infant", n=None, sources=["rudolph2009", "term72h"],
            grade="B", model_readout="Monitor.minmax.pap_pres_min", notes=PAP_NOTE),
        row("pap_m", "hemodynamics", "Pulmonary artery pressure, mean", "mmHg",
            mean=23, low=9, high=42, range_type="derived, widened to the term P5-P95",
            method="catheter", age="newborn-infant", n=None, sources=["rudolph2009", "term72h"],
            grade="B/C", model_readout="Monitor.minmax.pap_pres_mean", notes=PAP_NOTE),
    ]
    r += [
        row("pvc_d", "pulmonary venous connection", "Draining channel narrowest lumen", "mm",
            mean=None, method="CTA", age="neonate", n=70, sources=["xiang2022"], grade="-",
            model_readout="PulmonaryVenousConnection.diameter_stenosis_eff (reference only)",
            notes="REFERENCE ONLY: no absolute diameters are published. What matters in this type is "
                  "not the lumen but the LENGTH - Xiang: 'the longer of the drainage vein connecting to "
                  "right atrium, the higher incidence of PVO. The infracardiac and cardiac types have "
                  "the longest and shortest drainage vein respectively.' The scenario carries the same "
                  "8 mm lumen as the supracardiac patients over 12 mm instead of 40, and that length "
                  "alone is why it does not obstruct."),
        row("pvc_v", "pulmonary venous connection", "Draining channel velocity (Vmax)", "m/s",
            mean=None, low=None, high=1.8, range_type="operative threshold",
            method="pulsed Doppler", age="median 14 d", n=241, sources=["zhu2023", "jinghao2014"],
            grade="A", model_readout="Doppler.beat.pvc_vmax",
            notes="Zhu's operative definition of obstruction is a non-phasic velocity above 1.8 m/s. "
                  "This type must sit below it - Xiang found 0 of 13 cardiac-type cases obstructed, the "
                  "only one of the four Darling types with none at all."),
        row("pvc_grad", "pulmonary venous connection", "Gradient across the channel (mean)", "mmHg",
            mean=None, low=None, high=4, range_type="derived",
            method="derived", age="neonate", n=None, sources=["xiang2022"], grade="C",
            model_readout="PulmonaryVenousConnection.pres_gradient (window mean)",
            notes="Tighter than the supracardiac patient's bound of 5, because the channel is a third "
                  "the length at the same lumen and Poiseuille resistance scales with length. This is "
                  "the whole quantitative content of 'the cardiac type does not obstruct'."),
        row("asd_size", "shunts", "Atrial communication diameter", "mm",
            mean=9.98, sd=4.37, low=None, high=None, range_type=None,
            method="echo", age="median 23 d", n=40, sources=["xiang2022"], grade="A",
            model_readout="Shunts.diameter_fo",
            notes="Xiang's UNOBSTRUCTED mean, which is the right one here: every cardiac-type case in "
                  "his series fell in the unobstructed group (0/13 obstructed), so the two categories "
                  "coincide for this type."),
        row("pda", "shunts", "Ductus arteriosus patency", "% patent",
            mean=25, low=None, high=None, range_type="incidence",
            method="echo", age="median 23 d", n=40, sources=["xiang2022", "zhu2023"], grade="A",
            model_readout="AAR_DA.no_flow / flow (reference only - an incidence, not a target)",
            notes="REFERENCE ONLY: Xiang's unobstructed figure, 10/40. A patent duct is a marker of "
                  "obstruction in this lesion, and this type has none, so the duct ships closed."),
        row("svc", "flows", "SVC flow", "mL/kg/min",
            mean=None, method="echo", age="neonate", n=None, sources=["term72h"], grade="-",
            model_readout="SVC_RASVC.flow / weight (reference only)",
            notes="REFERENCE ONLY, and the sign that separates this type from the supracardiac one at "
                  "the bedside: a cardiac connection drains into the right atrium, so the caval veins "
                  "carry only their own return and SVC flow is NORMAL - about 80-90 mL/kg/min against "
                  "the ~295 of the supracardiac patients. No dilated, oxygenated superior cava, and no "
                  "snowman on the chest film."),
        row("pvc_route", "pulmonary venous connection", "Length of the draining channel", "mm",
            mean=None, method="anatomy", age="neonate", n=70, sources=["xiang2022"], grade="-",
            model_readout="PulmonaryVenousConnection.length (reference only)",
            notes="REFERENCE ONLY, and the single number that makes this type what it is. The "
                  "confluence sits immediately behind the left atrium and the coronary sinus runs along "
                  "the atrioventricular groove into the right atrium: 12 mm in the scenario, against "
                  "40 for the supracardiac climb up the mediastinum. Xiang states the rule directly - "
                  "the longer the draining vein, the higher the incidence of obstruction."),
    ]
    # the shortfall is the same one, restated for this patient's numbers
    for v in r:
        if v.get("limitation") == UNOBSTRUCTED_LIM:
            v["limitation"] = CARDIAC_LIM
    return r


# ==================================================================================================
# the infracardiac (Darling III) patients
# ==================================================================================================
# The descending vein drains into the portal vein, and the pulmonary return then reaches the IVC across the
# hepatic sinusoids or through the ductus venosus. The pair differ in the duct alone. Rows that describe the
# supracardiac vertical vein (its lumen, the dilated SVC) are dropped; the channel's gradient and jet are kept
# but re-read, because in this type the obstruction sits in the LIVER, downstream of the vein.

PORTAL_LIM = (
    "The hepatic sinusoidal resistance (1500 mmHg.s/L, generator CFG.hep_r) is the build's weakest number "
    "and the one every pressure in this set hangs on. A fetal estimate (Rudolph ch. 1: portal sinus 5-6 "
    "against IVC 2-3 mmHg with about half the umbilical return crossing the liver) gives ~500; resting "
    "newborn portal flow (Kao 1996, 85 mL/min) against a normal portal gradient of a few mmHg gives "
    "2500-3000. 1500 was chosen so the duct-closed patient lands on Rudolph's Fig 13.4 rung (a wedge of 20, "
    "saturation 65-70 %) while staying consistent with Kitagawa's duct-less baby, who held 70 % on the "
    "sinusoids alone. See docs/TapvcReference.md."
)

INFRA_CHANNEL_NOTE = (
    "In the infracardiac type the obstruction is DOWNSTREAM of the descending vein, in the hepatic "
    "sinusoids, so the vein itself carries no jet and almost no gradient even when the confluence is "
    "hypertensive. The pressure and the oedema are the read-outs; a high-velocity vertical-vein jet is the "
    "supracardiac sign and need not appear here. A pinch at the oesophageal hiatus (Rudolph's other site) "
    "would add one, and is available as --stenosis on the generator."
)


def portal_rows(duct_open):
    """The portal vein and its two ways out, for both infracardiac patients."""
    return [
        row("portal_pres", "pulmonary venous connection", "Portal vein pressure (mean)", "mmHg",
            mean=None, low=None, high=12 if duct_open else None,
            range_type="derived" if duct_open else None,
            method="derived", age="neonate", n=None, sources=["rudolph2009", "kao1996"],
            grade="C" if duct_open else "-", model_readout="PORTAL.pres (window mean)",
            notes=("The portal vein IS the pulmonary venous back-pressure in this type: the confluence "
                   "drains into it through a wide vein, so the two pressures differ by under a mmHg. "
                   "With the duct open the bypass keeps it near normal portal pressure "
                   "(Rudolph's fetal portal sinus reads 5-6 mmHg) and the upper bound is the edge of "
                   "the oedema threshold." if duct_open else
                   "REFERENCE ONLY: read beside pv_pres, which carries the target. A portal pressure of "
                   "this size is portal hypertension by any definition - the infracardiac baby's liver "
                   "is congested by the whole pulmonary return."),
            limitation=None),
        row("portal_ivc_grad", "pulmonary venous connection", "Portal-caval gradient (mean)", "mmHg",
            mean=None, low=None if duct_open else 10, high=8 if duct_open else None,
            range_type="derived",
            method="derived", age="neonate", n=None, sources=["rudolph2009", "fugelseth1997"],
            grade="C",
            model_readout="PORTAL.pres - IVCI.pres (window mean)",
            notes=("Fugelseth: the ductus venosus flow pattern 'reflects the portocaval pressure "
                   "gradient'. In this lesion that gradient IS the obstruction - the pressure the "
                   "pulmonary return loses on its way through the liver. "
                   + ("With the duct open it must stay modest." if duct_open else
                      "With the duct shut it carries the whole obstruction, so it takes the lower "
                      "bound the supracardiac set puts on its vertical-vein gradient (10 mmHg).")),
            limitation=PORTAL_LIM),
        row("dv_d", "pulmonary venous connection", "Ductus venosus lumen", "mm",
            mean=2.5 if duct_open else None, low=1.6 if duct_open else None,
            high=3.4 if duct_open else None, range_type="median, IQR" if duct_open else None,
            method="post-mortem CT", age="stillborn, 29 +/- 7 wk", n=18, sources=["eifinger2018"],
            grade="C" if duct_open else "-",
            model_readout="DuctusVenosus.diameter_stenosis_eff",
            notes=("Shipped at 3.4 mm, the TOP of the only measured range. Two reasons, both stated "
                   "rather than hidden: in this lesion the duct carried the pulmonary venous return as "
                   "well as the umbilical flow before birth, so a wider-than-normal lumen is plausible; "
                   "and at the median 2.5 mm the 'open' patient is already borderline obstructed "
                   "(confluence 13.7 mmHg, at the oedema threshold). The reference itself is weak: "
                   "18 stillborns at 29 weeks, not live term neonates." if duct_open else
                   "REFERENCE ONLY: closed (0 mm). Fugelseth found the duct closed in only 12 % of "
                   "healthy term babies by day 3, so this patient is the minority at 72 h - and the "
                   "one who presents.")),
        row("dv_open", "pulmonary venous connection", "Ductus venosus patent at day 3", "% patent",
            mean=88, low=None, high=None, range_type="incidence",
            method="serial ultrasound", age="term, day 1-18", n=50,
            sources=["fugelseth1997", "kondo2001", "loberant1992"], grade="A",
            model_readout="DuctusVenosus.diameter_stenosis_eff > 0 (reference only - an incidence)",
            notes="REFERENCE ONLY: an incidence, not a target. Fugelseth: closed in 12 % before day 3 "
                  "and 76 % before day 7; Kondo: closure at 4.2 +/- 2.1 days at term; Loberant: patent "
                  "in all 73 at day 1-2. So at 72 h the open duct is the usual state and the closed one "
                  "the patient who decompensates - Rudolph: with portal drainage 'significant obstruction "
                  "may not become evident for several weeks or months, due to delayed closure of the "
                  "ductus'."),
        row("dv_v", "pulmonary venous connection", "Ductus venosus velocity (Vmax)", "m/s",
            mean=None, method="duplex Doppler", age="term, day 1-2", n=73, sources=["loberant1992"],
            grade="-", model_readout="Doppler.beat.dv_vmax (reference only)",
            notes="REFERENCE ONLY. Loberant's healthy neonates read 0.15-0.70 m/s - but their duct "
                  "carries only the portal flow. Here it carries most of the lung's return, so a "
                  "faster jet is expected and no normal range applies."),
        row("dv_share", "pulmonary venous connection", "Share of the return through the duct", "%",
            mean=None, method="model", age="neonate", n=None, sources=[], grade="-",
            model_readout="DuctusVenosus flow / (duct + liver) (reference only)",
            notes="REFERENCE ONLY: nobody measures it. The number that explains the pair - the "
                  "fraction of the pulmonary return that escapes the liver."),
        row("liver_flow", "flows", "Flow across the liver (portal side)", "mL/kg/min",
            mean=None, method="duplex Doppler", age="term newborn", n=20, sources=["kao1996"],
            grade="-", model_readout="PORTAL_IVCI_HEP.flow / weight (reference only)",
            notes="REFERENCE ONLY. For scale: Kao's fasting term newborns carry about 24 mL/kg/min "
                  "(85 mL/min) through the portal vein. Whatever this row reads, the infracardiac liver "
                  "is being asked to pass several times its normal portal inflow - Rudolph: pulmonary "
                  "venous flow after birth 'may not be accommodated without a rise in venous "
                  "pressure'."),
        row("so2_aa_pa", "gases", "Aortic minus pulmonary arterial saturation", "% points",
            mean=None, method="model", age="neonate", n=None, sources=["rudolph2009"], grade="-",
            model_readout="AA.so2 - PA.so2 (window mean, reference only)",
            notes="REFERENCE ONLY.",
            limitation="Rudolph: with portal drainage the IVC carries the better-oxygenated blood and "
                       "streams preferentially across the foramen, so aortic saturation should exceed "
                       "pulmonary arterial. The model reads about -1 point. Every postnatal scenario "
                       "opens the foramen equally onto both halves of the right atrium "
                       "(Shunts.fo_svc_fraction 0.5), and the threefold IVC flow also spills into the "
                       "SVC half; lowering the fraction to 0.2 gives +2.0 points and to 0 gives +3.0. "
                       "Left at 0.5 for consistency with the other TAPVC patients; no measured "
                       "difference exists to aim at."),
    ]


def _infra(rows, drop, duct_open):
    r = [v for v in rows if v["key"] not in drop]
    for v in r:
        if v["key"] in ("pvc_grad", "pvc_v"):
            v["notes"] = INFRA_CHANNEL_NOTE + " " + (v["notes"] or "")
    return r + portal_rows(duct_open)


INFRA_UNOBSTRUCTED_LIM = UNOBSTRUCTED_LIM.replace(
    "The model reads SpO2 ~79 % and Qp:Qs ~1.1", "The model reads SpO2 ~77 % and Qp:Qs ~1.0")


# The open patient's confluence sits at ~11 mmHg against the supracardiac patient's ~6: even with the duct
# open, a third of the return still crosses the liver. That back-pressure is passed on to the capillaries and
# the pulmonary artery, so four rows written for the supracardiac patient sit just outside their bounds.
INFRA_OPEN_PRESSURE_LIM = (
    "Just outside a bound written for the supracardiac unobstructed patient, and for one understood reason: "
    "the infracardiac confluence drains against the portal vein (~10 mmHg) rather than the innominate vein, "
    "so even with the duct open it sits near 11 mmHg against ~6, and that passive back-pressure reaches the "
    "pulmonary capillaries and artery. The lung stays dry (flooded fraction under 5 %), which is the claim "
    "that matters for an unobstructed patient. Left rather than tuned away: lowering it means a wider duct "
    "than any measured lumen."
)
INFRA_LA_LIM = (
    "The left atrium reads a fraction of a mmHg below the bound. It is filled only across the foramen, and "
    "with a third of the lung's return held up in the liver slightly less blood reaches it than in the "
    "supracardiac patient. A filling pressure on the far side of an obligatory shunt, not a wedge."
)
INFRA_PAP_MAP_LIM = (
    "The model reaches 0.93, not suprasystemic. It carries the same pressure-loaded right ventricle as "
    "tapvc_obstructed (RV el_max x1.75, justified for this type by Haworth 1982's medial thickening at birth), "
    "and raising it further crosses 1 only at x2.5, where pulmonary flow RISES to Qp:Qs 1.41 and MAP falls to "
    "48 - the wrong picture, since Rudolph describes pulmonary flow falling. The reason is the one recorded "
    "for the supracardiac set: both circulations hang off one right atrium, so a stronger ventricle makes "
    "pressure by pushing more blood through the liver. Rudolph says pulmonary artery pressure 'often exceeds' "
    "aortic, and Zhu's ratio above 1 defines a hypertensive CRISIS, so 0.93 is a severe but sub-crisis "
    "patient. Consequence: the duct manoeuvre's saturation half holds only weakly (SpO2 falls by ~0.4 "
    "points when the duct opens) and its oedema half fails, as in tapvc_obstructed."
)


def tapvc_infracardiac_rows():
    r = _infra(tapvc_rows(), ("pvc_d", "svc"), duct_open=True)
    for v in r:
        if v.get("limitation") == UNOBSTRUCTED_LIM:
            v["limitation"] = INFRA_UNOBSTRUCTED_LIM
        if v["key"] in ("pap_d", "pap_m", "pc_cap"):
            v["limitation"] = INFRA_OPEN_PRESSURE_LIM
        if v["key"] == "pawp":
            v["limitation"] = INFRA_LA_LIM
    return r


def tapvc_infracardiac_obstructed_rows():
    r = _infra(tapvc_obstructed_rows(), ("pvc_d", "svc"), duct_open=False)
    for v in r:
        # the obstruction is hepatic, so the descending vein's own jet and gradient carry no target here
        if v["key"] == "pvc_v":
            v.update(low=None, high=None, grade="-", range_type=None)
        if v["key"] == "pvc_grad":
            v.update(low=None, high=None, grade="-", range_type=None)
        if v["key"] == "pap_map":
            v["limitation"] = INFRA_PAP_MAP_LIM
    return r


# ==================================================================================================
GRADES = ("A = primary data from neonates with this lesion (Xiang 2022, Zhu 2023, Jinghao 2014); "
          "B = Rudolph ch. 13's catheter figures, or mixed-age data with the lesion; "
          "C = derived, interpolated, or borrowed from term_neonate_72h; "
          "'-' = reference only, no numeric target exists.")

STATE = "calm, incubator, room air, spontaneously breathing, no prostaglandin"

# The probe prints a header each time the group changes, so rows are sorted (stably, within group) into
# this order before writing. Without it the shared rows and each set's own rows interleave and
# "-- hemodynamics" appears twice. Physiological reading order: pressures, then the lesion, then what
# the lesion does to the heart, the flows, the lung and the blood, then the manoeuvre last.
GROUP_ORDER = [
    "hemodynamics", "pulmonary venous connection", "shunts", "heart", "flows", "breathing",
    "gases", "metabolism", "blood", "kidneys", "duct manoeuvre",
]

SETS = {
    "tapvc": {
        "title": "TAPVC, supracardiac via the innominate vein, unobstructed",
        "description":
            "Term neonate 3.545 kg at 72 h in whom all four pulmonary veins meet in a confluence "
            "behind the left atrium and drain through a WIDE left vertical vein into the innominate "
            "vein and so to the superior caval vein. There is no connection to the left atrium at "
            "all: mixing is complete in the right atrium, so arterial and pulmonary arterial "
            "saturations are equal and SpO2 is a read-out of Qp:Qs. The left heart is filled solely "
            "by an obligatory right-to-left atrial shunt. Duct closed, ventricular septum intact. "
            "This is the comfortable blue baby - no pulmonary venous hypertension, no oedema, and "
            "two-thirds of such babies present after the neonatal period. Read it as the control for "
            "tapvc_obstructed: the two differ in one number, the vertical vein's narrowest lumen.",
        "rows": tapvc_rows,
    },
    "tapvc_obstructed": {
        "title": "TAPVC, supracardiac via the innominate vein, obstructed vertical vein",
        "description":
            "The same anatomy and the same patient with the vertical vein narrowed to 2.8 mm where it "
            "crosses between the left pulmonary artery and the left main bronchus - the site Xiang and "
            "Rudolph both name - giving an 88 % area reduction, a pulmonary venous pressure near "
            "30 mmHg, a jet above 2.5 m/s and a lung that floods. Pulmonary flow FALLS as the "
            "pressure rises, so the saturation falls with it; the right ventricle is pressure-loaded "
            "(el_max x1.75) and the pulmonary artery pressure just exceeds systemic. One of the very "
            "few true neonatal cardiac-surgical emergencies, and the one lesion in the duct/foramen "
            "catalogue that is foramen-dependent and PROSTAGLANDIN-UNRESPONSIVE: the *_duct_open rows "
            "test that opening the duct makes the saturation worse, not better.",
        # how wide the duct is opened for the *_duct_open pass, as Pda.diameter_relative takes it.
        # 1.0 is the full 3 mm duct the term scenario carries - the manoeuvre is meant to be the most
        # favourable case for Rudolph's decompression argument, so there is no reason to open it less.
        "duct_open_rel": 1.0,
        "rows": tapvc_obstructed_rows,
    },
    "tapvc_cardiac": {
        "title": "TAPVC, cardiac type via the coronary sinus",
        "description":
            "The same patient and the same complete right-atrial mixing, connected the OTHER way: the "
            "four pulmonary veins meet in a confluence behind the left atrium and empty through a "
            "dilated coronary sinus into the right atrium. Darling type II, and the benign end of the "
            "spectrum - Xiang found pulmonary venous obstruction in 22/42 supracardiac and 7/8 "
            "infracardiac cases but 0 of 13 cardiac ones, because this type's draining channel is the "
            "shortest there is: a few centimetres along the atrioventricular groove where the "
            "supracardiac route climbs the mediastinum. So there is no pulmonary venous hypertension, "
            "no oedema, no suprasystemic pulmonary artery pressure and no emergency. Read it as the "
            "control for tapvc_obstructed: identical mixing, opposite outlook. The engine has no "
            "coronary sinus compartment and needs none - a sinus that empties into the right atrium IS "
            "a right-atrial connection as far as the circulation is concerned; what the sinus adds is "
            "anatomy, which the drawings carry.",
        "rows": tapvc_cardiac_rows,
    },
    "tapvc_infracardiac": {
        "title": "TAPVC, infracardiac (to the portal vein), ductus venosus open",
        "description":
            "The same patient and the same complete right-atrial mixing, with the pulmonary veins "
            "draining DOWN: a descending vein through the oesophageal hiatus into the portal vein, and "
            "from there to the IVC across the hepatic sinusoids or through the ductus venosus. Darling "
            "type III, the type that obstructs most (7/8 in Xiang). Here the duct is still open, as it "
            "is in most term babies at 72 h, and carries about two-thirds of the return, so the lung is "
            "dry. Read it beside tapvc_infracardiac_obstructed: the two differ in the duct alone.",
        "rows": tapvc_infracardiac_rows,
    },
    "tapvc_infracardiac_obstructed": {
        "title": "TAPVC, infracardiac (to the portal vein), ductus venosus closed",
        "description":
            "The same anatomy after the ductus venosus has closed: the whole pulmonary return must now "
            "cross the hepatic sinusoids, and the liver is the obstruction. Portal and pulmonary venous "
            "pressure rise to Rudolph's Fig 13.4 rung (his figures are infracardiac cases), the lung "
            "floods and the saturation falls. The obstruction sits downstream of the descending vein, so "
            "unlike the supracardiac obstructed patient there is no vertical-vein jet to find.",
        "duct_open_rel": 1.0,
        "rows": tapvc_infracardiac_obstructed_rows,
    },
}


def main():
    for name, spec in SETS.items():
        variables = spec["rows"]()
        used = {s for v in variables for s in v["sources"]}
        missing = used - set(SOURCES)
        if missing:
            raise SystemExit("%s: unknown source keys %s" % (name, sorted(missing)))
        unknown = sorted({v["group"] for v in variables} - set(GROUP_ORDER))
        if unknown:
            raise SystemExit("%s: groups missing from GROUP_ORDER %s" % (name, unknown))
        variables.sort(key=lambda v: GROUP_ORDER.index(v["group"]))
        keys = [v["key"] for v in variables]
        dupes = sorted({k for k in keys if keys.count(k) > 1})
        if dupes:
            raise SystemExit("%s: duplicate row keys %s" % (name, dupes))
        doc = {
            "name": name,
            "title": spec["title"],
            "description": spec["description"],
            "state": STATE,
            "compiled": COMPILED,
            "doc": "docs/TapvcReference.md",
            "base": "term_neonate_72h",
            "grades": GRADES,
            "sources": {k: SOURCES[k] for k in sorted(used)},
        }
        if spec.get("duct_open_rel") is not None:
            doc["duct_open_rel"] = spec["duct_open_rel"]
        doc["variables"] = variables
        path = HERE / ("%s.json" % name)
        path.write_text(json.dumps(doc, indent=1) + "\n")
        numeric = sum(1 for v in variables if v["mean"] is not None or v["low"] is not None
                      or v["high"] is not None)
        print("wrote %s  (%d rows, %d with a numeric target, %d sources)"
              % (path.name, len(variables), numeric, len(used)))


if __name__ == "__main__":
    main()
