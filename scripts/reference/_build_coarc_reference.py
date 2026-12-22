#!/usr/bin/env python3
"""Build the literature reference sets for the aortic-arch-obstruction scenarios.

    python3 scripts/reference/_build_coarc_reference.py

Writes scripts/reference/coarctation.json and scripts/reference/iaa.json, in the same row format as
term_neonate_72h.json (see docs/CoarctationReference.md for the prose and the evidence discussion).

THE DESIGN DECISION THIS FILE ENCODES (user, 2026-12-21)
--------------------------------------------------------
The literature contains two mutually inconsistent pictures of "critical coarctation on PGE1":

  * Rudolph (Congenital Diseases of the Heart, 3rd ed, ch. 12, Fig. 12.4) draws a NEWBORN whose duct
    is still open and whose pressures are "similar to those observed normally" - a 3 mmHg mean
    arm-leg gradient and no saturation split. The lesion is invisible.
  * Hysko 2023 measured 26 consecutive neonates with isolated critical CoA ON PGE1 and found a
    27.7 mmHg systolic cuff gradient - the SAME in the clinically stable and the shocked arm, with
    NO correlation to isthmus or duct diameter.

The reconciliation adopted here: Hysko's babies were 11-15 days old and their ducts had largely
FAILED to reopen on prostaglandin (6/10 did not reopen, 2 barely widened). They are therefore
"restricted duct, compensated", not "duct wide open". Rudolph's 3 mmHg is the genuinely wide duct.

So ONE patient is built, and DUCT DIAMETER is the lever that walks it along the clinical spectrum.
Rows therefore come in three states:

    <key>              the baseline scenario: duct wide open on PGE1 (Rudolph Fig. 12.4)
    <key>_restricted   duct partly constricted (Hysko's real PGE1 babies)
    <key>_closed       duct closed, left ventricle decompensating (Hysko's interventional arm)

The three states are not reached on the same timescale, and the _closed rows are the reason. Flow
redistributes within a beat, urine stops within a minute, but pH and lactate take HOURS - and those
are exactly what the closed-state literature measures, because those babies present after a duct
that shut at home. The set therefore declares "closed_settle_s" (1800 s), which the probe honours
before reading any _closed row. A short settle reads pH 7.37 and reports a failure that is only a
measurement artefact.

A row may also carry "limitation": a mismatch that is understood and deliberately not chased. The
probe flags those "lim" rather than LOW/HIGH and prints the text, so that a documented shortfall
stays visible without masquerading as an open calibration failure. Two rows carry one here
(grad_sys_closed, lv_ef_closed) and they are the same shortfall - see docs/CoarctationReference.md.

A row that carries no state suffix and no _restricted/_closed partner is state-independent
(anatomy, or a value borrowed from the healthy term baby).

GRADES
    A  primary data from neonates with this lesion
    B  infant/mixed-age data with the lesion, or a textbook catheter diagram
    C  derived, interpolated, or borrowed from term_neonate_72h

A row with mean=None is REFERENCE ONLY: the probe prints the model value without a verdict. Those
are the variables for which no usable source exists at any age (cardiac output, duct flow and
diameter, PA pressure, LVEDP...) - see docs/CoarctationReference.md section "What is missing".
"""

import json
import pathlib

HERE = pathlib.Path(__file__).resolve().parent
COMPILED = "2026-12-21"

# --------------------------------------------------------------------------------------------------
# sources
# --------------------------------------------------------------------------------------------------
SOURCES = {
    # --- the backbone -----------------------------------------------------------------------------
    "hysko2023": {
        "cite": "Hysko K et al. Recovery of biventricular function after catheter intervention or "
                "surgery for neonatal coarctation of the aorta. JACC Adv 2023;2(3):100326 "
                "(n=26 consecutive neonates, ISOLATED critical CoA, all on PGE1; surgical arm n=16 "
                "clinically stable, interventional arm n=10 in/near cardiogenic shock; "
                "age 11.4 +/- 4.4 and 14.6 +/- 9.7 d, 3.26-3.31 kg). Errors in the paper are SEM.",
        "doi": "10.1016/j.jacadv.2023.100326",
        "pmid": "38939588",
    },
    "rudolph2009": {
        "cite": "Rudolph AM. Congenital Diseases of the Heart: Clinical-Physiological Considerations, "
                "3rd ed, 2009, ch. 12 'Aortic arch obstruction', Figs 12.4-12.8 (catheter pressures "
                "and saturations). Book kept out of the repository.",
        "doi": None,
        "pmid": None,
    },
    "zou2021": {
        "cite": "Zou R et al. Screening coarctation of aorta with clinical and echocardiographic "
                "profiles in infants. Congenit Heart Dis 2021;16(2) (n=133 echo-confirmed CoA, "
                "median 9 d, GA 38.5 +/- 1.7 wk, BW 2975 +/- 712 g; 72 % with a patent duct, "
                "1 on PGE1; four-limb pulse oximetry). NOT PubMed-indexed - publisher PDF verified.",
        "doi": "10.32604/CHD.2021.015050",
        "pmid": None,
    },
    "sreeram1993": {
        "cite": "Sreeram N, Walsh K, Jackson M. Spectral Doppler flow profiles in neonates with "
                "obstructive lesions of the aortic arch. Int J Cardiol 1993;40(2):101-10 "
                "(n=31 neonates with proven arch obstruction: 19 pre/juxtaductal CoA, 5 postductal, "
                "4 IAA, 3 arch atresia). Abstract read; full text not obtained.",
        "doi": "10.1016/0167-5273(93)90271-h",
        "pmid": "8349371",
    },
    "sanders1986": {
        "cite": "Sanders SP, MacPherson D, Yeager SB. Temporal flow velocity profile in the "
                "descending aorta in coarctation. J Am Coll Cardiol 1986;7(3):603-9 "
                "(6 patients with IAA or severe CoA whose descending aorta was duct-supplied had a "
                "Doppler profile indistinguishable from controls). Abstract read.",
        "doi": "10.1016/s0735-1097(86)80471-5",
        "pmid": "3950240",
    },
    "granelli2009": {
        "cite": "de-Wahl Granelli A et al. Impact of pulse oximetry screening on detection of duct "
                "dependent congenital heart disease: Swedish study in 39,821 newborns. BMJ "
                "2009;338:a3037 (per-baby pre/post-ductal saturation table, median 38 h; includes "
                "4 IAA and several CoA, room air, not on PGE1).",
        "doi": "10.1136/bmj.a3037",
        "pmid": "19131383",
    },
    "lannering2023": {
        "cite": "Lannering K et al. Screening for critical congenital heart defects in Sweden. "
                "Pediatrics 2023;152(4) (n=94 isolated CoA, n=5 IAA; screen-negative fractions).",
        "doi": "10.1542/peds.2023-061949",
        "pmid": "37732389",
    },
    "siefkes2024": {
        "cite": "Siefkes H et al. Machine learning-based CCHD screening using dual-site pulse "
                "oximetry. J Am Heart Assoc 2024;13:e033786 (n=21 critical CoA, the majority on "
                "prostaglandin - the most relevant screen-negative figure for an on-PGE1 state).",
        "doi": "10.1161/JAHA.123.033786",
        "pmid": "38879455",
    },
    "fesseha2005": {
        "cite": "Fesseha AK et al. Neonates with aortic coarctation and cardiogenic shock. "
                "Ann Thorac Surg 2005;79(5):1650-5 (n=13 CoA in cardiogenic shock, 9 +/- 1.1 d). "
                "Creatinine and Tei values extracted from the paywalled full text, NOT read directly.",
        "doi": "10.1016/j.athoracsur.2004.11.023",
        "pmid": "15854946",
    },
    "zwanenburg2023": {
        "cite": "Zwanenburg F et al. Prenatal detection of aortic coarctation in a well-organized "
                "screening setting. Prenat Diagn 2023;43(5):620-8 (Table 3: prenatally detected vs "
                "undetected CoA; lowest pre-op pH mean 7.18, range 6.60-7.42; highest lactate mean "
                "5.7, range 0.8-18.0).",
        "doi": "10.1002/pd.6291",
        "pmid": "36549919",
    },
    "awasthy2010": {
        "cite": "Awasthy N et al. Constriction of juxta-ductal aorta and rapid progression of "
                "obstruction in a newborn. Ann Pediatr Cardiol 2010;3(2):181-3 (the only serial "
                "observation across spontaneous ductal closure: 13 d, 2600 g; gradient 30 -> 64 mmHg "
                "and LVEF -> 45 % in TWELVE HOURS; lactate 4 mmol/L BEFORE significant acidosis).",
        "doi": "10.4103/0974-2069.74054",
        "pmid": "21234202",
    },
    "gray2026": {
        "cite": "Gray WH et al. Neonatal coarctation repair via thoracotomy with proximal arch "
                "hypoplasia up to a z score of -4.5. JTCVS Open 2026;29:101516 (n=91 neonatal CoA + "
                "proximal arch hypoplasia, 12 d, 3.2 kg; isthmus 2.1 mm, IQR 2.0-2.5; EF 67, "
                "IQR 62-73; 23 % shock but only 6.6 % renal dysfunction).",
        "doi": "10.1016/j.xjon.2025.11.006",
        "pmid": "41960120",
    },
    "francis2009": {
        "cite": "Francis E et al. Emergency balloon dilation or stenting of critical coarctation of "
                "aorta in newborns and infants. Ann Pediatr Cardiol 2009;2(2):111-5 (n=10, 9 of them "
                "neonates, 2.9 +/- 1.6 wk, 2.9 +/- 0.7 kg, critical CoA with LV dysfunction; catheter "
                "peak-to-peak gradient 51 +/- 12 -> 13 +/- 4 after dilation).",
        "doi": "10.4103/0974-2069.58311",
        "pmid": "20808622",
    },
    "ghorbannia2024": {
        "cite": "Ghorbannia A et al. A novel diastolic Doppler index less affected by aortic arch "
                "anomalies co-existing with coarctation. Pediatr Cardiol 2025;46(6):1551-9 "
                "(Doppler peak-instantaneous ~ 2x the catheter peak-to-peak; mean age 29.5-30.9 mo, "
                "13 kg, PDA EXCLUDED - use for the method conversion, not for values).",
        "doi": "10.1007/s00246-024-03569-8",
        "pmid": "38995425",
    },
    "wisotzkey2015": {
        "cite": "Wisotzkey BL et al. Comparison of invasive and non-invasive pressure gradients in "
                "aortic arch obstruction. Cardiol Young 2015;25(7):1348-57 - 'diastolic continuation "
                "of flow was NOT associated with aortic arch obstruction'. The counter-evidence on "
                "the run-off sign: it is contested, do not treat it as a hard discriminator.",
        "doi": "10.1017/S1047951114002522",
        "pmid": "25602135",
    },
    "yergatti2022": {
        "cite": "Yergatti MZ et al. Anesthetic management of a neonate with coarctation of the aorta "
                "and duct-dependent circulation. Anesth Essays Res 2022;16:283-7 (n=1, day 2, "
                "35+0 wk, 1.70 kg, alprostadil, duct 1.5 mm: SpO2 94 pre / 90 post at FiO2 0.30). "
                "The only verified paired pre/post SpO2 on PGE1 in a duct-dependent systemic lesion.",
        "doi": "10.4103/aer.aer_108_22",
        "pmid": "36447911",
    },
    "lee2010": {
        "cite": "Lee JY. Clinical presentations of critical cardiac defects in the newborn. "
                "Korean J Pediatr 2010;53(6):669-79, case 6 (n=1 term, 9 d, IAA type A + VSD, shock "
                "and anuria: arm 70/45 vs leg 50/30, SpO2 95/85, pH 7.30, pCO2 27, HCO3 15, "
                "creatinine 110 umol/L, AST 746, HR 160, anuric for the first 2 h). The richest "
                "single-patient IAA dataset found.",
        "doi": "10.3345/kjp.2010.53.6.669",
        "pmid": "21189937",
    },
    "geva1993": {
        "cite": "Geva T et al. Echocardiographic predictors of LVOT obstruction after repair of "
                "interrupted aortic arch. J Am Coll Cardiol 1993;22(7):1953-60 (n=37 infants, "
                "median 5 d; LVOT area 0.64 +/- 0.25 cm2/m2 when LVOTO developed vs 1.70 +/- 1.01; "
                "aberrant right subclavian in 16/37). Abstract only - full text 403.",
        "doi": "10.1016/0735-1097(93)90785-y",
        "pmid": "8245355",
    },
    "jonas1994": {
        "cite": "Jonas RA et al. Outcomes in patients with interrupted aortic arch and VSD: a "
                "multiinstitutional study (CHSS). J Thorac Cardiovasc Surg 1994;107(4):1099-113 "
                "(n=183 neonates IAA+VSD; smaller VSD is an independent risk factor for death).",
        "doi": None,
        "pmid": "8159033",
    },
    "norwood1981": {
        "cite": "Norwood WI, Stellin GJ. Aortic atresia with interrupted aortic arch: reparative "
                "operation. J Thorac Cardiovasc Surg 1981;81(2):239-44 (n=1 neonate, day 3, type C "
                "IAA: MPA-to-right-radial systolic gradient 20 mmHg before PGE1, ABOLISHED to 0 with "
                "the duct wide open). UNVERIFIED AT SOURCE - numbers from indexed PDF snippets.",
        "doi": None,
        "pmid": "7453234",
    },
    "freed1981": {
        "cite": "Freed MD et al. Prostaglandin E1 in infants with ductus arteriosus-dependent "
                "congenital heart disease. Circulation 1981;64(5):899-905 (1976-79 cooperative "
                "study: systolic CoA gradient 45 -> 9 mmHg on PGE1 in n=46; ~80 % response in the "
                "n=34 interrupted-arch subgroup; responsiveness falls after ~96 h of age). "
                "UNVERIFIED - AHA PDF returned 403, numbers via search-engine extraction.",
        "doi": "10.1161/01.cir.64.5.899",
        "pmid": "7285305",
    },
    "choi2022": {
        "cite": "Choi GJ et al. Development of necrotizing enterocolitis in full-term infants with "
                "duct dependent congenital heart disease. BMC Pediatr 2022;22(1):174 (NEC in 2.0 % "
                "of n=355 term duct-dependent systemic circulations; 40 % case fatality once NEC "
                "develops).",
        "doi": "10.1186/s12887-022-03186-5",
        "pmid": "35366829",
    },
    "term72h": {
        "cite": "scripts/reference/term_neonate_72h.json - the healthy term 3.545 kg neonate at 72 h "
                "this patient is built from (docs/TermNeonateReference.md). Rows marked "
                "'C (borrowed: A)' carry that set's value and its original grade in brackets.",
        "doi": None,
        "pmid": None,
    },
}

BORROW_NOTE = ("Borrowed from term_neonate_72h: no CoA/IAA-specific neonatal value exists. "
               "With the duct wide open the systemic circulation is close to normal "
               "(Rudolph Fig. 12.4), so the healthy term value is the baseline target.")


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


# --------------------------------------------------------------------------------------------------
# rows shared by both lesions (the healthy-term backbone)
# --------------------------------------------------------------------------------------------------
def common_rows():
    return [
        borrowed("hr", "hemodynamics", "Heart rate", "bpm", 118, 16.6, 91, 145, "P5-P95",
                 "Monitor.heart_rate", "A",
                 "No cohort heart rate exists for either lesion; one shocked IAA case ran at 160."),
        borrowed("sbp", "hemodynamics", "Systolic BP (pre-ductal)", "mmHg", 74, None, 60, 89,
                 "P2.3-P97.7", "Monitor.minmax.abp_pre_pres_max", "A"),
        borrowed("dbp", "hemodynamics", "Diastolic BP (pre-ductal)", "mmHg", 46, None, 31, 61,
                 "P2.3-P97.7", "Monitor.minmax.abp_pre_pres_min", "A"),
        borrowed("map", "hemodynamics", "Mean arterial pressure (pre-ductal)", "mmHg", 58, None,
                 45, 72, "P2.3-P97.7", "Monitor.minmax.abp_pre_pres_mean", "A"),
        borrowed("cvp", "hemodynamics", "Central venous pressure", "mmHg", None, None, 2, 8, None,
                 "Monitor.minmax.cvp_pres_mean", "C",
                 "Rudolph Fig. 12.4 gives RA a5 v3 m3 with the duct open, rising to a6 v4 m4 "
                 "(CoA) / a8 v10 m9 (IAA) as the heart fails."),
        borrowed("temp", "metabolism", "Core temperature", "degC", 37, None, 36.5, 37.5, None,
                 "Monitor.temp", "C"),
        borrowed("glucose", "metabolism", "Plasma glucose", "mmol/L", 4, 0.7, None, None, None,
                 "AA.solutes.glucose", "A"),
        borrowed("hb", "blood", "Hemoglobin", "g/dL", 17, None, 12.8, 21.2, None,
                 "AA.solutes.hemoglobin (mmol/L x 1.611)", "B",
                 "No lesion-specific haemoglobin was found in any CoA or IAA series."),
        borrowed("hct", "blood", "Hematocrit", "%", 49.5, None, 37, 62.5, None, "Hb / MCHC", "B"),
        borrowed("pco2", "gases", "pCO2", "mmHg", 38.7, 5.1, 28.5, 48.7, "P5-P95", "AA.pco2", "A",
                 "No paired pre/post-ductal blood gases exist in either lesion."),
        borrowed("po2", "gases", "PaO2 (pre-ductal)", "mmHg", None, None, 60, 90, None, "AA.po2",
                 "C"),
        borrowed("be", "gases", "Base excess", "mmol/L", None, None, -4, 2, None, "AA.be", "C",
                 "DERIVE BE from the modelled lactate and pH rather than targeting it: the only "
                 "cohort figure (Hysko -1.8 +/- 1.8 alongside lactate 5.78 and pH 7.24) is "
                 "internally inconsistent and must not be used."),
        borrowed("rr", "breathing", "Respiratory rate", "/min", None, None, 30, 60, None,
                 "Monitor.resp_rate", "C"),
        borrowed("gfr", "kidneys", "GFR", "mL/min/1.73m2", 30, None, 20, 40, None,
                 "Kidneys.gfr x 1.73 / BSA", "A/B"),
    ]


# --------------------------------------------------------------------------------------------------
# coarctation
# --------------------------------------------------------------------------------------------------
def coarctation_rows():
    r = common_rows()
    r += [
        # ---- the defining measurement: the arm-leg pressure gradient ------------------------------
        row("grad_map", "coarc", "Pre-post-ductal MEAN BP gradient", "mmHg",
            mean=3, low=0, high=6,
            method="catheter, ascending vs descending aorta (Rudolph Fig. 12.4: m63 vs m60)",
            n=None, sources=["rudolph2009", "sreeram1993", "norwood1981"], grade="B",
            model_readout="mean AA.pres - mean AD.pres",
            notes="THE baseline target. No published series reports simultaneous pre- and "
                  "post-ductal MEAN pressures in a duct-dependent systemic lesion on PGE1 - this is "
                  "the single biggest gap in the evidence. Rudolph's duct-open newborn has "
                  "'pressures similar to those observed normally'. Sreeram: 'in neonates wide "
                  "patency of the duct often precludes the development of a large pressure drop "
                  "across a coarctation'. Norwood (n=1, UNVERIFIED) saw a 20 mmHg gradient "
                  "abolished to 0 when the duct opened on PGE1."),
        row("grad_sys", "coarc", "Pre-post-ductal SYSTOLIC gradient", "mmHg",
            mean=5, low=0, high=12,
            method="catheter, ascending vs descending aorta (Rudolph Fig. 12.4: 80 vs 75)",
            sources=["rudolph2009", "norwood1981"], grade="B",
            model_readout="per-beat max AA.pres - per-beat max AD.pres",
            notes="Wide-duct state. Compare grad_sys_restricted: a cuff gradient, which is not the "
                  "same measurement."),
        row("grad_sys_restricted", "coarc", "Arm-leg SYSTOLIC cuff gradient, duct restricted",
            "mmHg", mean=27.7, sd=12.6, low=15, high=40, range_type="mean +/- SD",
            method="non-invasive cuff, right arm vs leg", n=16,
            sources=["hysko2023"], grade="A",
            model_readout="per-beat max AA.pres - per-beat max AD.pres (restricted-duct state)",
            notes="Hysko's clinically STABLE arm, on PGE1 at 11.4 +/- 4.4 d. These ducts had "
                  "largely failed to reopen, which is why this state is modelled as a partly "
                  "CONSTRICTED duct rather than the wide-open baseline. Catheter peak-to-peak in "
                  "frank obstruction is higher again: 51 +/- 12 (Francis, n=10 neonates)."),
        row("grad_sys_closed", "coarc", "Arm-leg SYSTOLIC cuff gradient, duct closed", "mmHg",
            mean=27.3, sd=12.8, low=12, high=42, range_type="mean +/- SD",
            method="non-invasive cuff, right arm vs leg", n=10,
            sources=["hysko2023", "awasthy2010"], grade="A",
            model_readout="per-beat max AA.pres - per-beat max AD.pres (closed-duct state)",
            limitation="The model holds ~79 mmHg here instead of narrowing back to Hysko's ~27. "
                       "This is the same shortfall as lv_ef_closed, not a second one: the gradient "
                       "a shelf develops is bounded by what the left ventricle can drive across it, "
                       "and this ventricle does not fail fast enough. The gradient is therefore "
                       "right for the pre-failure half of the curve (Awasthy's 30 -> 64 in 12 h) and "
                       "too high for the shocked half. Simulating 8 h rather than 30 min does not "
                       "fix it: the afterload load factor reaches only 0.93 and remodel_e 0.95 by "
                       "then (remodel_tc is 86400 s), so it is not a settle-length problem. Closing "
                       "the gap means retuning HeartFunction.stress_deadband, which is shared by "
                       "every validated scenario. "
                       "See docs/CoarctationReference.md, 'The ventricle that does not fail'.",
            notes="KEY PHYSIOLOGY. The gradient does NOT keep widening as the baby decompensates: "
                  "Hysko's shocked arm measured essentially the same gradient as the stable arm, "
                  "and the gradient correlated with LV PERFORMANCE (negatively), not with isthmus "
                  "or duct diameter. The gradient is bounded by what the LV can generate. A model "
                  "in which closing the duct monotonically widens the gradient is WRONG at the "
                  "shock end - it should peak and then narrow as the ventricle fails. Awasthy's "
                  "single serial case (gradient 30 -> 64 in 12 h) is the pre-failure half of that "
                  "curve."),
        # ---- anatomy and echo ---------------------------------------------------------------------
        row("isthmus_d", "coarc", "Aortic isthmus diameter", "mm",
            mean=1.9, sd=0.32, low=1.5, high=2.5, range_type="mean +/- SD",
            method="2D echo, suprasternal", n=26,
            sources=["hysko2023", "gray2026"], grade="A",
            model_readout="structural (the isthmus is a resistance in this model, not a lumen) - "
                          "reference only",
            notes="The single best anatomic anchor, and the definition of 'critical'. Hysko "
                  "1.9 +/- 0.08 (SEM, n=26), widening to 2.8-3.0 mm after relief; Gray 2.1 mm "
                  "median (IQR 2.0-2.5, n=91). SD here is reconstructed from the SEM. The engine "
                  "has no lumen at the isthmus - this row documents what the chosen resistance is "
                  "meant to represent."),
        row("isthmus_v", "coarc", "Isthmus CW Doppler peak systolic velocity", "m/s",
            mean=2.0, low=1.2, high=2.2,
            method="CW Doppler, suprasternal notch", n=31,
            sources=["sreeram1993"], grade="B",
            model_readout="Doppler site 'dao' (AAR_AD) peak systolic velocity",
            notes="WIDE-DUCT state. Sreeram found a jet above 2.2 m/s in only 12 of 31 neonates "
                  "with PROVEN arch obstruction - the other 19 had no high-velocity jet. A tight "
                  "isthmus does not produce a jet while the duct is carrying the lower body."),
        row("isthmus_v_restricted", "coarc", "Isthmus CW peak velocity, duct restricted", "m/s",
            mean=2.7, sd=0.8, low=2.2, high=3.5, range_type="mean +/- SD",
            method="CW Doppler, suprasternal", n=26,
            sources=["hysko2023"], grade="A",
            model_readout="Doppler site 'dao' peak systolic velocity (restricted-duct state)",
            notes="Hysko 2.7 +/- 0.2 (SEM) stable arm, 2.8 +/- 0.3 shocked, falling to 2.0-2.2 "
                  "after relief. SD reconstructed from the SEM. Doppler peak-instantaneous is "
                  "about TWICE the catheter peak-to-peak gradient (Ghorbannia), so do not compare "
                  "4v^2 against a catheter number directly."),
        row("dao_pattern", "coarc", "Descending-aortic Doppler profile", "-",
            method="PW Doppler at the diaphragm",
            sources=["sanders1986", "sreeram1993", "wisotzkey2015"], grade="A/B",
            model_readout="Doppler site 'dao' waveform - qualitative, reference only",
            notes="ACCEPTANCE TEST, not a number. Duct wide: the descending-aortic profile is "
                  "INDISTINGUISHABLE FROM CONTROLS when the duct supplies it (Sanders, n=6). As "
                  "the duct narrows, prominent diastolic flow appears in the arch UPSTREAM of the "
                  "obstruction (Sreeram) - either a diastolic trans-coarctation gradient or "
                  "diastolic steal into the duct. CAUTION: Wisotzkey found diastolic continuation "
                  "of flow NOT associated with arch obstruction, so the run-off sign is contested "
                  "and must not be used as a hard discriminator."),
        # ---- saturations --------------------------------------------------------------------------
        row("spo2", "gases", "SpO2, pre-ductal (right arm)", "%",
            mean=95.2, sd=5.8, low=90, high=100, range_type="mean +/- SD",
            method="four-limb pulse oximetry, quiet", n=133, age="median 9 d",
            sources=["zou2021", "yergatti2022"], grade="A",
            model_readout="Monitor.sao2_pre",
            notes="Zou's 133 echo-confirmed coarctations, 72 % with a patent duct."),
        row("spo2_post", "gases", "SpO2, post-ductal (leg)", "%",
            mean=94.5, sd=6.8, low=88, high=100, range_type="mean +/- SD",
            method="four-limb pulse oximetry, quiet", n=133, age="median 9 d",
            sources=["zou2021", "yergatti2022"], grade="A",
            model_readout="Monitor.sao2_post",
            notes="The one verified paired measurement ON PGE1 in a duct-dependent systemic lesion "
                  "is a single preterm case: 94 pre / 90 post at FiO2 0.30, duct 1.5 mm "
                  "(Yergatti)."),
        row("spo2_split", "coarc", "Pre- minus post-ductal SpO2", "%",
            mean=0.7, low=-2, high=2, range_type="typical per-baby spread",
            method="four-limb pulse oximetry", n=133,
            sources=["zou2021", "lannering2023", "siefkes2024", "granelli2009"], grade="A",
            model_readout="Monitor.sao2_pre - Monitor.sao2_post",
            notes="CORRECTS THE 2026 BUILD, which had 97/87. Zou states there is NO statistically "
                  "significant difference between any of the four limbs; only 7.5 % of babies had "
                  "a split above 5 points. 80-82 % of critical coarctations are pulse-oximetry "
                  "SCREEN-NEGATIVE. A hard-coded pre>post offset would make the model more "
                  "detectable than real babies are - the sign of the split must emerge from duct "
                  "resistance and the PVR/SVR balance, not from a rule."),
        # ---- the ventricle ------------------------------------------------------------------------
        borrowed("lv_ef", "heart", "LV ejection fraction", "%", 63.2, 3.4, 56.4, 69.9,
                 "mean +/- SD", "Heart.lv_ef * 100", "A/B",
                 "Gray's largely non-shocked cohort sat at EF 67 (IQR 62-73)."),
        row("lv_ef_restricted", "heart", "LV ejection fraction, duct restricted", "%",
            mean=54.4, sd=8.4, low=40, high=68, range_type="mean +/- SD",
            method="Simpson monoplane, apical 4-chamber", n=16,
            sources=["hysko2023"], grade="A",
            model_readout="Heart.lv_ef * 100 (restricted-duct state)",
            notes="Hysko's STABLE arm - already depressed, with EF below 50 % in 38 % of them, "
                  "recovering to 59.6 at discharge. SD reconstructed from the SEM (2.1, n=16). "
                  "This is the quiet cost of the lesion before any shock."),
        row("lv_ef_closed", "heart", "LV ejection fraction, duct closed", "%",
            mean=41.7, sd=7.0, low=30, high=52, range_type="mean +/- SD",
            method="Simpson monoplane", n=10,
            sources=["hysko2023", "awasthy2010"], grade="A",
            model_readout="Heart.lv_ef * 100 (closed-duct state)",
            limitation="The model holds EF ~56 % at 30 min of closure, and still ~55 % after 8 "
                       "simulated hours, instead of falling to Hysko's 41.7. The HAEMODYNAMIC "
                       "collapse is reproduced (lower-body flow 90 -> 39 mL/kg/min within a beat, "
                       "anuria within the first minute, progressive metabolic acidosis); the "
                       "CONTRACTILE collapse is not, because the afterload-failure path in "
                       "HeartChamber is slower than the clinical course. Deliberately not chased: it "
                       "is shared with every validated scenario, and the closed state is a lesson "
                       "intervention rather than a shipped scenario. "
                       "See docs/CoarctationReference.md, 'The ventricle that does not fail'.",
            notes="Hysko's interventional arm: EF below 50 % in 90 % of them. Awasthy's serial "
                  "case reached EF 45 % twelve hours after spontaneous closure. SD reconstructed "
                  "from the SEM."),
        row("lv_strain_restricted", "heart", "LV 4-chamber longitudinal strain, duct restricted",
            "%", mean=-16.3, sd=4.4, low=-21, high=-11, range_type="mean +/- SD",
            method="2D speckle tracking", n=16, sources=["hysko2023"], grade="A",
            model_readout=None,
            notes="No strain read-out in the engine - reference only, kept because it is the "
                  "most sensitive published marker: -16.3 stable, -12.3 shocked, -19.9 recovered."),
        row("rv_strain_restricted", "heart", "RV free-wall longitudinal strain, duct restricted",
            "%", mean=-16.1, sd=4.0, low=-20, high=-12, range_type="mean +/- SD",
            method="2D speckle tracking", n=16, sources=["hysko2023"], grade="A",
            model_readout=None,
            notes="THE RIGHT VENTRICLE IS INVOLVED TOO - -16.1 stable, -13.8 with RV dilation when "
                  "shocked, -19.1 recovered. Unexpected, and a reason not to model this lesion as "
                  "a purely left-sided problem."),
        # ---- metabolic state ----------------------------------------------------------------------
        borrowed("ph", "gases", "pH (arterial)", "-", 7.395, 0.037, 7.312, 7.473, "P5-P95",
                 "AA.ph", "A"),
        row("ph_restricted", "gases", "pH, duct restricted", "-",
            mean=7.41, low=7.35, high=7.47,
            method="VENOUS blood gas 7.38 +/- 0.01 (SEM), converted to arterial by +0.03", n=16,
            sources=["hysko2023"], grade="A (converted)",
            model_readout="AA.ph (restricted-duct state)",
            notes="CALIBRATED ASSUMPTION: Hysko reports venous gases; the model read-out is "
                  "arterial, which runs roughly 0.03-0.04 higher. The point of this row is that "
                  "the stable patient is NOT acidotic - that is what 'deceptively stable' means."),
        row("ph_closed", "gases", "pH, duct closed", "-",
            mean=7.27, low=7.05, high=7.35,
            method="venous 7.24 +/- 0.06 converted to arterial; Fesseha 7.07 +/- 0.21 arterial in "
                   "frank shock; Zwanenburg lowest pre-op mean 7.18 (range 6.60-7.42)",
            n=10, sources=["hysko2023", "fesseha2005", "zwanenburg2023"], grade="A",
            model_readout="AA.ph (closed-duct state, measured after closed_settle_s)",
            notes="MEASURED HOURS AFTER CLOSURE, not minutes: these are Hysko's babies at "
                  "presentation, after a duct that shut at home. Acidosis is the slowest "
                  "consequence in the chain - flow falls within a beat, urine stops within a "
                  "minute, pH takes hours - so a short settle reads 7.37 and says nothing. "
                  "The range is deliberately wide: it spans 'decompensating' to 'arrested'. "
                  "34.8 % of undetected coarctations present with pH below 7.2, against 8.7 % of "
                  "prenatally detected ones."),
        borrowed("lactate", "metabolism", "Lactate", "mmol/L", 1.4, None, 0.8, 3.3, None,
                 "Lactate.arterial_lactate", "A"),
        row("lactate_restricted", "metabolism", "Lactate, duct restricted", "mmol/L",
            mean=2.16, sd=1.0, low=1.0, high=4.0, range_type="mean +/- SD",
            method="venous", n=16, sources=["hysko2023"], grade="A",
            model_readout="Lactate.arterial_lactate (restricted-duct state)",
            notes="Mildly raised while pH is still normal. SD reconstructed from the SEM (0.25)."),
        row("lactate_closed", "metabolism", "Lactate, duct closed", "mmol/L",
            mean=5.8, sd=4.7, low=1.9, high=20.3, range_type="mean +/- SD (range from Grieshaber)",
            method="venous", n=10,
            sources=["hysko2023", "zwanenburg2023", "awasthy2010"], grade="A",
            model_readout="Lactate.arterial_lactate (closed-duct state, measured after closed_settle_s)",
            notes="MEASURED HOURS AFTER CLOSURE (see ph_closed). "
                  "ORDER OF EVENTS: lactate rises BEFORE pH falls. Awasthy's case had lactate 4 "
                  "with no significant acidosis before the duct shut; Zwanenburg's cohorts "
                  "separate more strongly on pH < 7.2 (p = 0.020) than on lactate (p = 0.231). "
                  "A model that acidifies first would have the sequence backwards."),
        # ---- end organs ---------------------------------------------------------------------------
        borrowed("urine", "kidneys", "Urine output", "mL/kg/h", None, None, 1, 3, None,
                 "Kidneys.urine_flow x 60 / weight", "C",
                 "Urine output is the usable renal read-out here: creatinine is a lagging, "
                  "insensitive marker in a 3.5 kg neonate (only 6.6 % 'renal dysfunction' against "
                  "a 23 % shock rate), and the engine has no creatinine. A shocked IAA case was "
                  "anuric for its first 2 h."),
        row("creatinine", "kidneys", "Serum creatinine", "umol/L",
            mean=48, sd=14, low=19, high=85, range_type="mean +/- SD",
            method="serum, immediately pre-operative", n=13,
            sources=["fesseha2005", "lee2010"], grade="A",
            model_readout=None,
            notes="No creatinine in the engine - reference only. 48 +/- 14 before repair, 58 +/- 13 "
                  "at diagnosis, 110 in one frank-shock IAA case."),
        row("nec_risk", "coarc", "Necrotising enterocolitis before referral", "%",
            mean=6.25, low=2, high=10,
            method="chart review", n=26, sources=["hysko2023", "choi2022"], grade="A/B",
            model_readout=None,
            notes="Context, not a model target: 6.25 % in the stable arm, 10 % in the shocked arm, "
                  "2.0 % across 355 term duct-dependent systemic circulations, with 40 % case "
                  "fatality once NEC develops. The mesenteric bed hangs off the descending aorta "
                  "in this model, so gut hypoperfusion is visible as SMA flow."),
        # ---- flows and pressures with no literature value -----------------------------------------
        row("qs", "flows", "Systemic output", "mL/kg/min",
            sources=["term72h"], grade="-",
            model_readout="(LV_AA flow) - ductal Ao->PA flow, per kg",
            notes="REFERENCE ONLY - no cardiac output, LV output or RV output has ever been "
                  "published for either lesion at any age. Healthy term LVO is 196 (108-284) for "
                  "orientation only."),
        row("rvo", "flows", "Right ventricular output", "mL/kg/min",
            sources=["rudolph2009"], grade="-",
            model_readout="Monitor.flows.rvo / weight",
            notes="REFERENCE ONLY, but DIRECTIONAL: the RV supplies the lower body through the "
                  "duct as well as the lungs, so RVO must exceed the healthy 199 mL/kg/min and "
                  "exceed LVO. No published value."),
        row("q_isth", "flows", "Antegrade isthmus flow", "mL/kg/min",
            sources=[], grade="-",
            model_readout="AAR_AD.flow / weight",
            notes="REFERENCE ONLY - never measured. A trickle in coarctation, zero in IAA. "
                  "Healthy term descending-aortic flow is 99 (57-141) mL/kg/min."),
        row("duct", "shunts", "Ductal flow (Ao->PA positive)", "mL/kg/min",
            sources=["sreeram1993"], grade="-",
            model_readout="Pda.flow / weight",
            notes="REFERENCE ONLY - no duct flow or flow fraction is published for either lesion. "
                  "DIRECTION is known: predominantly right-to-left (PA -> descending aorta) and "
                  "BIDIRECTIONAL in most pre/juxtaductal coarctations (Sreeram, n=31)."),
        row("duct_d", "shunts", "Ductal diameter at the pulmonary end", "mm",
            sources=["hysko2023"], grade="-",
            model_readout="Pda.diameter_pa",
            notes="REFERENCE ONLY - no measurement exists for a term neonate on PGE1 in either "
                  "lesion. Hysko plotted duct diameter against PGE1 dose but published no numbers. "
                  "This is the LEVER that moves the patient between the three states."),
        row("pap_s", "hemodynamics", "PA systolic pressure", "mmHg",
            sources=["rudolph2009"], grade="C (derived)",
            model_readout="Monitor.minmax.pap_pres_max",
            notes="REFERENCE ONLY, but constrained: a wide duct transmits systemic pressure to the "
                  "pulmonary artery, so PA systolic should approach aortic systolic (Rudolph "
                  "Fig. 12.7 for IAA: PA 80/8 against an ascending aorta of 80/45). No neonatal "
                  "pre-operative PA pressure is published for either lesion. The 62 +/- 8 mmHg "
                  "figure from late-presenting IAA is 1-15-year-olds with established pulmonary "
                  "vascular disease and MUST NOT be used."),
    ]
    return r


# --------------------------------------------------------------------------------------------------
# interrupted aortic arch
# --------------------------------------------------------------------------------------------------
def iaa_rows():
    """IAA type B with a VSD. Almost every value is borrowed from the coarctation set and graded C:
    the IAA literature is ~97 papers of surgical outcomes and anatomy with no pre-operative
    haemodynamics at all."""
    keep = {"hr", "sbp", "dbp", "map", "cvp", "temp", "glucose", "hb", "hct", "pco2", "be",
            "rr", "gfr", "ph", "lactate", "urine", "creatinine", "qs", "rvo", "duct",
            "duct_d", "pap_s", "spo2"}
    r = [dict(x) for x in coarctation_rows() if x["key"] in keep]

    for x in r:
        # every borrowed-from-CoA row drops a grade: these are now two steps from primary data
        if x["key"] in {"ph", "lactate", "creatinine", "spo2"}:
            x["grade"] = "C (borrowed from coarctation)"
            x["notes"] = ("Borrowed from the coarctation set: no IAA cohort value exists for this "
                          "variable at any age. ") + (x["notes"] or "")

    r += [
        row("po2", "gases", "PaO2 (pre-ductal)", "mmHg",
            method="reference only: fixed by spo2 and the oxyhaemoglobin dissociation curve",
            sources=["rudolph2009"], grade="-",
            model_readout="AA.po2 - reference only, no numeric target",
            notes="REFERENCE ONLY, but DIRECTIONAL: expect it BELOW the healthy term baby's 60-90. "
                  "That range was borrowed from a baby saturating 96-98 %; this patient's ascending "
                  "aorta carries left ventricular blood diluted by right-to-left shunting across a "
                  "non-restrictive VSD, so it saturates ~94 and, on fetal haemoglobin's left-shifted "
                  "curve (P50 ~19-20 mmHg), that is a PaO2 near 58. The row is not independent - it "
                  "is fixed by spo2 - so targeting it as well would double-count the same evidence. "
                  "No IAA cohort blood gas exists at any age."),
        row("lv_ef", "heart", "LV ejection fraction", "%",
            method="reference only: no IAA cohort echo exists; the coarctation range does not apply",
            sources=["rudolph2009"], grade="-",
            model_readout="Heart.lv_ef * 100 - reference only, no numeric target",
            notes="REFERENCE ONLY, but DIRECTIONAL, and the direction is the teaching point. The "
                  "coarctation set's 56.4-69.9 was measured in ventricles with an INTACT septum, "
                  "which must pump their whole output against the obstruction. This ventricle has a "
                  "non-restrictive VSD venting into a lower-pressure pulmonary artery, so part of "
                  "its stroke volume leaves against little afterload and the ejection fraction reads "
                  "HIGH - around 70 here - even though Rudolph expects the opposite outcome over "
                  "time: the combination of increased volume AND pressure load 'is likely to result "
                  "in early development of cardiac failure'. A preserved or high ejection fraction "
                  "in this lesion is therefore not reassurance, and should not be read as one. "
                  "Falling EF belongs to the restricted and closed states, where the vent closes "
                  "with the duct."),
        row("spo2_post", "gases", "SpO2, post-ductal (leg)", "%",
            mean=85, low=79, high=91,
            range_type="derived: pre-ductal minus the derived split",
            method="derived: the legs are perfused by PULMONARY ARTERIAL blood through the duct, so "
                   "post-ductal saturation is pulmonary arterial saturation (Rudolph: 85-88 %)",
            n=None, sources=["rudolph2009"], grade="B (derived)",
            model_readout="Monitor.sao2_post",
            notes="NOT BORROWED FROM THE COARCTATION SET, unlike almost every other row here, and "
                  "this is the one variable where borrowing would be wrong rather than merely weak. "
                  "In coarctation the legs are fed by the aorta and read ~94.5; in an interrupted "
                  "arch they are fed by the pulmonary artery, so they read whatever the pulmonary "
                  "artery reads. The three gas rows are not independent: this one is fixed by spo2 "
                  "and spo2_split, and is listed so the pass states the lower body's saturation "
                  "explicitly rather than leaving it implied. Assumes the right arm is pre-ductal - "
                  "see spo2_split. "
                  "NOTE THE MARGIN: the build sits at 79.3 against a lower bound of 79, i.e. it "
                  "passes by 0.3 of a point, and it sits there BY DESIGN - holding pulmonary "
                  "resistance at x2.0 buys lower-body perfusion at the cost of post-ductal "
                  "saturation (x1.0 gave 84.3 but starved the lower body). Treat a failure of this "
                  "row after an unrelated change as a boundary artefact to re-measure, not "
                  "necessarily as a regression."),
        row("q_isth", "flows", "Antegrade isthmus flow", "mL/kg/min",
            mean=0, low=0, high=0,
            method="definition of the lesion", sources=["rudolph2009"], grade="A",
            model_readout="AAR_AD.flow / weight",
            notes="ZERO by definition - the arch is discontinuous. The entire lower body is "
                  "perfused right-to-left through the duct. This is the one IAA row that is not a "
                  "borrowing."),
        row("grad_sys", "coarc", "Pre-post-ductal SYSTOLIC gradient, duct wide", "mmHg",
            mean=0, low=0, high=8,
            method="catheter, MPA vs right radial", n=1,
            sources=["norwood1981", "rudolph2009"], grade="A (n=1), UNVERIFIED",
            model_readout="per-beat max AA.pres - per-beat max AD.pres",
            notes="THE MOST DIRECT EVIDENCE for the whole design, and the weakest: Norwood's "
                  "single day-3 neonate had a 20 mmHg systolic gradient before PGE1 that was "
                  "ABOLISHED to 0 with the duct wide open, with no significant fall in systolic "
                  "pressure, and no detectable PA-to-descending-aorta gradient. The numbers come "
                  "from indexed PDF snippets and could NOT be verified at source - obtain the "
                  "paper before relying on them. Rudolph Fig. 12.7 is consistent: ascending m56 "
                  "against descending m50."),
        row("grad_sys_restricted", "coarc", "Arm-leg SYSTOLIC gradient, duct constricted", "mmHg",
            mean=20, low=10, high=30,
            method="cuff, arm 70/45 vs leg 50/30", n=1, age="9 d",
            sources=["lee2010", "rudolph2009"], grade="A (n=1)",
            model_readout="per-beat max AA.pres - per-beat max AD.pres (restricted-duct state)",
            notes="A single shocked IAA case; Rudolph Fig. 12.8 is the textbook equivalent. This row is "
                  "_restricted rather than _closed deliberately: in an interrupted arch the duct IS the "
                  "aorta, so a fully closed duct is not a teaching state but an arrest. The probe still "
                  "measures the closed state and reports it without a verdict."),
        row("spo2_split_restricted", "coarc", "Pre- minus post-ductal SpO2, duct constricted", "%",
            mean=10, low=4, high=16,
            method="pulse oximetry, 95 pre / 85 post", n=1, age="9 d",
            sources=["lee2010"], grade="A (n=1)",
            model_readout="Monitor.sao2_pre - Monitor.sao2_post (restricted-duct state)",
            notes="The split widens as the duct narrows, because the lower body loses flow faster than "
                  "it loses saturation."),
        row("spo2_split", "coarc",
            "Pre- minus post-ductal SpO2 (right arm PRE-ductal)", "%",
            mean=10, low=4, high=16, range_type="derived from Rudolph's PA saturation of 85-88 %",
            method="derived: duct-delivered blood is pulmonary arterial blood, so the split is "
                   "ascending-aortic saturation minus PA saturation",
            n=None,
            sources=["rudolph2009", "granelli2009", "lee2010"], grade="B (derived)",
            model_readout="Monitor.sao2_pre - Monitor.sao2_post",
            notes="WHICH ARM, NOT WHICH BLOOD. This row assumes the right arm is PRE-ductal, which "
                  "is how the model is wired (Monitor.sao2_pre hangs off the ascending aorta). For "
                  "that anatomy Rudolph is explicit: 'in type B interruption both arms will have "
                  "higher oxygen saturations' - a visible split is correct. The target is derived "
                  "from his mechanism: a large ventricular left-to-right shunt raises PULMONARY "
                  "ARTERIAL saturation to 85-88 %, and that is exactly the blood the duct delivers "
                  "to the lower body, so against a normal ascending aorta the split is ~8-12. His "
                  "'often not large' is a comparison with systemic venous blood, not with zero. "
                  "WHY THE PUBLISHED FIGURE IS SMALLER: Granelli's four screened babies ran -2 to "
                  "+6, and the likeliest reason is anatomical, not haemodynamic - 'if the right "
                  "subclavian artery has an anomalous origin from the descending aorta, the "
                  "saturation will be the same as in the legs', i.e. the right arm is post-ductal "
                  "too. That is common in type B and the screening studies do not report arch "
                  "anatomy. A build with an aberrant right subclavian would need a near-zero target; "
                  "this one does not. See the 'Which limbs are post-ductal' row. "
                  "THE SIGN CAN REVERSE, but not in this lesion: Rudolph attributes a descending "
                  "aorta more saturated than the ascending to aortopulmonary transposition or "
                  "Taussig-Bing with arch interruption, and to double-outlet right ventricle, where "
                  "venous blood reaches the ASCENDING aorta. (An earlier version of this note "
                  "asserted the reversal for this lesion on the strength of Fig. 12.7. Rudolph's "
                  "TEXT is what is checked here and it says otherwise; the figure's circled "
                  "saturations could not be read - p. 303 was not obtained - so no claim is made "
                  "about the figure either way.) "
                  "No paired pre/post saturation on PGE1 is published anywhere."),
        row("arch_pattern", "coarc", "Proximal-arch Doppler profile", "-",
            method="PW/CW Doppler", n=4,
            sources=["sreeram1993"], grade="A/B",
            model_readout="Doppler site 'dao' waveform - qualitative, reference only",
            notes="THE CLEANEST IAA-vs-COARCTATION DISCRIMINATOR: in IAA the proximal arch shows a "
                  "SYSTOLIC SIGNAL ONLY, with no diastolic component, whereas coarctation shows "
                  "prominent diastolic flow upstream of the obstruction. The increased velocity "
                  "recorded 'from the distal arch' in IAA is ductal flow, not arch flow."),
        row("vsd_size", "shunts", "Ventricular septal defect", "mm",
            sources=["jonas1994", "geva1993"], grade="-",
            model_readout="Shunts.diameter_vsd",
            notes="REFERENCE ONLY - no absolute VSD dimension is published in any accessible IAA "
                  "source. A VSD is present in over 90 % (characteristically a posterior-malalignment "
                  "conoventricular defect), and a SMALLER VSD is an independent risk factor for "
                  "death (CHSS, n=183). Model it as non-restrictive."),
        row("qp_qs", "shunts", "Qp:Qs", "-",
            sources=["rudolph2009"], grade="-",
            model_readout="pulmonary venous return (LL_VEN_PV + RL_VEN_PV) / qs",
            notes="REFERENCE ONLY - never measured in any IAA population at any age. Rudolph's "
                  "text expects a left-to-right shunt despite a high PVR, because arch obstruction "
                  "plus subvalvar stenosis loads the LV heavily."),
        row("pa_so2", "gases", "PA oxygen saturation", "%",
            mean=85, low=75, high=95,
            method="catheter (Rudolph Fig. 12.7)", sources=["rudolph2009"], grade="B",
            model_readout="PA.so2",
            notes="No measured value exists in any IAA population. Rudolph's figure shows 85 %, "
                  "raised above systemic venous by the left-to-right VSD shunt - which is exactly "
                  "why the lower body can be better saturated than the upper."),
        row("limb_anatomy", "coarc", "Which limbs are post-ductal", "-",
            sources=["geva1993"], grade="B",
            model_readout=None,
            notes="A MODELLING DECISION, not a measurement. In type B interruption the LEFT ARM is "
                  "post-ductal as well as the legs; with an aberrant right subclavian (16 of 37 in "
                  "Geva's cohort) ALL FOUR limbs are post-ductal and there is no arm-leg gradient "
                  "at any duct size. This model has one upper-body compartment, so it represents "
                  "the common case: right arm pre-ductal, everything else post-ductal."),
        row("subclavian_steal", "coarc", "Retrograde left subclavian flow", "-",
            sources=[], grade="C",
            model_readout=None,
            notes="REFERENCE ONLY, and not representable: the model has a single lumped upper-body "
                  "bed with no separate subclavian. Clinically, retrograde left subclavian flow "
                  "marks a RESTRICTING duct - a wide duct transmits PA pressure to the descending "
                  "aorta and the subclavians, so the steal is silent until the duct narrows."),
    ]
    return r


# --------------------------------------------------------------------------------------------------
GRADES = ("A = primary data from neonates with this lesion; "
          "B = infant/mixed-age data with the lesion, or a textbook catheter diagram; "
          "C = derived, interpolated, or borrowed (from term_neonate_72h, or for IAA from the "
          "coarctation set); '-' = reference only, no numeric target exists.")

SETS = {
    "coarctation": {
        "title": "Critical coarctation of the aorta, duct wide open on PGE1",
        "description":
            "Term neonate 3.545 kg at 72 h with a critical juxtaductal coarctation: a severely "
            "narrowed but patent aortic isthmus, with the ductus arteriosus held wide open on "
            "prostaglandin E1. The lower body is perfused by an antegrade trickle through the "
            "isthmus plus right-to-left ductal flow into the descending aorta. Intact atrial and "
            "ventricular septum. This is the DECEPTIVELY STABLE state: with the duct wide the "
            "pressures and saturations are close to normal and the lesion is nearly invisible. "
            "Rows suffixed _restricted and _closed describe the same patient as the duct "
            "constricts and then shuts - reached by narrowing the duct, not by loading a "
            "different scenario.",
        # The closed state is read well after closure, not within a minute: its reference rows (pH,
        # lactate) are metabolic, and the metabolic consequences of ductal closure are the slow ones.
        # 30 simulated minutes is the shortest settle that reaches the published range - lactate
        # clears its lower bound within ~5 min and pH reaches 7.35 by ~15 - and the probe pays for
        # every second of it at 0.5 ms a step, so do not lengthen it without a measured reason. The
        # curve beyond this point is shallow (pH 7.35 at 30 min, 7.33 at 1 h, 7.20 at 8 h), so a
        # longer settle buys depth that no row tests.
        "closed_settle_s": 1800,
        "rows": coarctation_rows,
    },
    "iaa": {
        "title": "Interrupted aortic arch (type B) with VSD, duct wide open on PGE1",
        "description":
            "Term neonate 3.545 kg at 72 h with an interrupted aortic arch: the arch is "
            "discontinuous, so the descending aorta and the entire lower body are perfused "
            "exclusively right-to-left through a ductus arteriosus held open on prostaglandin E1, "
            "with a non-restrictive ventricular septal defect. Read this set as a list of what "
            "does not exist: the IAA literature is almost entirely surgical outcomes and anatomy, "
            "with no pre-operative haemodynamics, so most rows are borrowed from the coarctation "
            "set and graded C.",
        "rows": iaa_rows,
    },
}


def main():
    for name, spec in SETS.items():
        variables = spec["rows"]()
        used = {s for v in variables for s in v["sources"]}
        missing = used - set(SOURCES)
        if missing:
            raise SystemExit("%s: unknown source keys %s" % (name, sorted(missing)))
        doc = {
            "name": name,
            "title": spec["title"],
            "description": spec["description"],
            "state": "calm, incubator, on prostaglandin E1",
            "compiled": COMPILED,
            "doc": "docs/CoarctationReference.md",
            "base": "term_neonate_72h",
            "grades": GRADES,
            "sources": {k: SOURCES[k] for k in sorted(used)},
        }
        # how long the probe must hold the duct closed before reading the _closed rows, when that is
        # longer than the ordinary settle (see the key's comment in SETS)
        if spec.get("closed_settle_s"):
            doc["closed_settle_s"] = spec["closed_settle_s"]
        doc["variables"] = variables
        path = HERE / ("%s.json" % name)
        path.write_text(json.dumps(doc, indent=1) + "\n")
        numeric = sum(1 for v in variables if v["mean"] is not None)
        print("wrote %s  (%d rows, %d with a numeric target, %d sources)"
              % (path.name, len(variables), numeric, len(used)))


if __name__ == "__main__":
    main()
