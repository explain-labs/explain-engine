"""Builds scripts/reference/fetus_24wk.json and docs/Fetus24wkReference.md (a human fetus in utero at 24+0 weeks, 0.65 kg).
Usage: python3 scripts/reference/_build_fetus_24wk_reference.py
Values agreed with the author 2026-11-30 (steps 1-2 of the fetus_24wk build), one group at a time.

Route of each target (column "route" in the doc, prefix of the notes):
  H  hybrid: the term-fetus anchor (the author-agreed fetus_term values of 2026-10-19) x the 24-vs-40 wk change measured
     within ONE study (docs/TermTransitionReference.md, the derived-scenario rule);
  A  absolute 24 wk value, where no study covers both ages (or the term anchor came from the same study);
  I  identity: fixed by the model's flow balance (LV = FO + lungs, DA = RV - lungs, UV = placental share x CVO);
  D  derived from other targets.
Grades: A = human fetal data at ~24 wk; B = human fetal data from a wider GA band, a synthesis or a short interpolation;
B/C = extrapolated; C = derived, carried over, method-dependent or ovine ('C ovine')."""
import json, os

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")
W = 0.65  # kg

S = {
 # --- carried over from the 2026-10 fetal reference sets (fetus_25wk / fetus_term, git 9386764) ---
 "acharya2005": ("Acharya G et al. Reference ranges for umbilical vein blood flow in the second half of pregnancy based on longitudinal data. Prenat Diagn 2005;25:99-111", "10.1002/pd.1091", "15712315"),
 "amorimcosta2016": ("Amorim-Costa C et al. Gender-specific reference charts for cardiotocographic parameters throughout normal pregnancy (9701 fetuses). Eur J Obstet Gynecol Reprod Biol 2016;199:102-7", "10.1016/j.ejogrb.2016.01.036", "26921476"),
 "asakura2004": ("Asakura H. Fetal and neonatal thermoregulation. J Nippon Med Sch 2004;71:360-70", None, None),
 "bokenkamp2001": ("Bökenkamp A et al. Fetal serum concentrations of cystatin C and beta2-microglobulin as predictors of postnatal kidney function. Am J Obstet Gynecol 2001;185:468-75", "10.1067/mob.2001.115283", "11518911"),
 "economides1989": ("Economides DL, Nicolaides KH. Blood glucose and oxygen tension levels in small-for-gestational-age fetuses. Am J Obstet Gynecol 1989;160:385-9", "10.1016/0002-9378(89)90453-5", "2916623"),
 "eshbroder2004": ("Esh-Broder E et al. Free-hand 3D echocardiography in the evaluation of fetal cardiac ejection fraction. Ultrasound Obstet Gynecol 2004;23:546-51", "10.1002/uog.1059", "15170793"),
 "hamill2011": ("Hamill N et al. Fetal cardiac ventricular volume, cardiac output, and ejection fraction determined with 4D ultrasound (STIC/VOCAL). Am J Obstet Gynecol 2011;205:76.e1-10", "10.1016/j.ajog.2011.02.028", "21531373"),
 "johnson2000": ("Johnson P, Maxwell DJ, Tynan MJ, Allan LD. Intracardiac pressures in the human fetus (39 fetuses, 16-29 wk). Heart 2000;84:59-63", "10.1136/heart.84.1.59", "10862590"),
 "kiserud2006": ("Kiserud T et al. Fetal cardiac output, distribution to the placenta and impact of placental compromise. Ultrasound Obstet Gynecol 2006;28:126-36", "10.1002/uog.2832", "16826560"),
 "kiserud2006dv": ("Kiserud T et al. Ductus venosus shunting in growth-restricted fetuses and the effect of umbilical circulatory compromise. Ultrasound Obstet Gynecol 2006;28:143-9", "10.1002/uog.2784", "16770753"),
 "macgregor1988": ("MacGregor SN et al. Prediction of fetoplacental blood volume in isoimmunized pregnancy. Am J Obstet Gynecol 1988;159:1493-7", "10.1016/0002-9378(88)90581-9", "3207128"),
 "marconi1996": ("Marconi AM et al. The impact of gestational age and fetal growth on the maternal-fetal glucose concentration difference. Obstet Gynecol 1996;87:937-42", "10.1016/0029-7844(96)00048-8", "8649702"),
 "messing2013": ("Messing B et al. Fetal tricuspid annular plane systolic excursion (f-TAPSE). Ultrasound Obstet Gynecol 2013;42:182-8", "10.1002/uog.12375", "23288668"),
 "mielke2001": ("Mielke G, Benda N. Cardiac output and central distribution of blood flow in the human fetus (222 fetuses, 13-41 wk). Circulation 2001;103:1662-8", "10.1161/01.cir.103.12.1662", "11273994"),
 "moniz1985": ("Moniz CF et al. Normal reference ranges for biochemical substances relating to renal, hepatic, and bone function in fetal and maternal plasma throughout pregnancy. J Clin Pathol 1985;38:468-72", None, None),
 "nicolaides1988": ("Nicolaides KH et al. Fetal haemoglobin by gestational age (mean and -2 SD table, 18-34 wk), as reproduced in clinical-trial protocol NCT03842189", None, None),
 "nicolaides1989": ("Nicolaides KH, Economides DL, Soothill PW. Blood gases, pH, and lactate in appropriate- and small-for-gestational-age fetuses. Am J Obstet Gynecol 1989;161:996-1001", "10.1016/0002-9378(89)90770-9", "2801852"),
 "phillipos1994": ("Phillipos EZ et al. The echocardiographic assessment of the human fetal foramen ovale. J Am Soc Echocardiogr 1994;7:257-63", "10.1016/s0894-7317(14)80396-9", "8060642"),
 "prsa2014": ("Prsa M et al. Reference ranges of blood flow in the major vessels of the normal human fetal circulation at term by phase-contrast MRI. Circ Cardiovasc Imaging 2014;7:663-70", "10.1161/CIRCIMAGING.113.001859", "24874055"),
 "rabinowitz1989": ("Rabinowitz R et al. Measurement of fetal urine production in normal pregnancy by real-time ultrasonography. Am J Obstet Gynecol 1989;161:1264-6", "10.1016/0002-9378(89)90679-0", "2686448"),
 "rasanen1996": ("Rasanen J et al. Role of the pulmonary circulation in the distribution of human fetal cardiac output during the second half of pregnancy (63 fetuses). Circulation 1996;94:1068-73", "10.1161/01.cir.94.5.1068", "8790048"),
 "segar2002": ("Segar JL et al. Effects of fetal ovine adrenalectomy on sympathetic and baroreflex responses at birth (fetal sheep 140-141 d). Am J Physiol Regul Integr Comp Physiol 2002;283:R460-7 (ovine)", "10.1152/ajpregu.00056.2002", "12121859"),
 "siggaard1995": ("Siggaard-Andersen O, Huch R. The oxygen status of fetal blood. Acta Anaesthesiol Scand 1995;39 Suppl 107:129-35 (synthesis of cordocentesis data, weeks 30 and 40; http://www.siggaard-andersen.dk/FetalBlood.pdf)", None, None),
 "simioni2012": ("Simioni C et al. Fetal cardiac output and ejection fraction by STIC: male vs female fetuses. Rev Bras Cir Cardiovasc 2012;27:275-82", "10.5935/1678-9741.20120058", "22996979"),
 "soothill1986": ("Soothill PW et al. Effect of gestational age on fetal and intervillous blood gas and acid-base values in human pregnancy. Fetal Ther 1986;1:168-75", "10.1159/000262264", "3454532"),
 "sun2015": ("Sun L et al. Reduced fetal cerebral oxygen consumption is associated with smaller brain size in fetuses with congenital heart disease (30 normal controls at 36 wk). Circulation 2015;131:1313-23", "10.1161/CIRCULATIONAHA.114.013051", "25762062"),
 "szpinda": ("Szpinda M, ductus arteriosus morphometry regression (diameter 0.2072 + 0.0935 x GA mm), as quoted in component_models/Pda.js", None, None),
 "touboul2008": ("Touboul C et al. Normal fetal urine production rate estimated with 3D ultrasonography (VOCAL). Am J Obstet Gynecol 2008;199:57.e1-5", "10.1016/j.ajog.2007.12.012", "18295175"),
 "vo2review": ("Human fetal VO2 estimates as quoted in Cetin I et al., 'The hypoxic fetus as a patient: adaptations to the intrauterine environment' (Univ. Milan): Bonds 1986 calorimetry 6.8 mL/min/kg; Acharya & Sitras umbilical uptake 0.29 mmol/min/kg; Radaelli 0.24 mmol/min/kg; fetal lamb (Philipps) 8.1 mL/min/kg", None, None),
 "wassink2014": ("Wassink G et al. Does maturity affect cephalic perfusion and T/QRS ratio during prolonged umbilical cord occlusion in fetal sheep? Obstet Gynecol Int 2014:314159 (ovine)", "10.1155/2014/314159", "24693290"),
 "zhang2016": ("Zhang J et al. Evaluation of right ventricular function in fetal hypoplastic left heart syndrome using STIC (151 normal controls, mean 30.2 wk). Cardiovasc Ultrasound 2016;14:12", "10.1186/s12947-016-0056-5", "27066831"),
 # --- new for fetus_24wk ---
 "fetus_term": ("Term-fetus anchor: the author-agreed fetus_term reference values (40+0 wk, 3.545 kg), 2026-10-19 (scripts/reference/term_fetus.json at git 9386764, removed 2026-10-25)", None, None),
 "rudolph": ("Rudolph AM. Congenital Diseases of the Heart: Clinical-Physiological Considerations, 3rd ed. Wiley-Blackwell 2009, ch. 1 (fetal lamb pressures, gases, saturations)", None, None),
 "fenton2013": ("Fenton TR, Kim JH. A systematic review and meta-analysis to revise the Fenton growth chart for preterm infants. BMC Pediatr 2013;13:59", "10.1186/1471-2431-13-59", "23601190"),
 "vanzadelhoff2023": ("van Zadelhoff AC et al. Age-dependent changes in arterial blood pressure in neonates during the first week of life: reference values and development of a model. Br J Anaesth 2023;130:585-94", "10.1016/j.bja.2023.01.024", "36858885"),
 "chabaneix2014": ("Chabaneix J et al. Profiling left and right ventricular proportional output during fetal life with a novel systolic index in the aortic isthmus (260 fetuses, 18-37 wk). Ultrasound Obstet Gynecol 2014;44:176-81", "10.1002/uog.13345", "24585706"),
 "mielke2000": ("Mielke G, Benda N. Blood flow velocity waveforms of the fetal pulmonary artery and the ductus arteriosus: reference ranges from 13 weeks to term. Ultrasound Obstet Gynecol 2000;15:213-8", "10.1046/j.1469-0705.2000.00082.x", "10846777"),
 "radaelli2012": ("Radaelli T et al. Estimation of fetal oxygen uptake in human term pregnancies (26 term pregnancies, umbilical flow x uv-ua O2 content). J Matern Fetal Neonatal Med 2012;25:174-9", "10.3109/14767058.2011.566948", "21473676"),
 "carter2015": ("Carter AM. Placental gas exchange and the oxygen supply to the fetus. Compr Physiol 2015;5:1381-403", "10.1002/cphy.c140073", "26140722"),
 "dehalleux2002": ("De Halleux V et al. The effect of blood transfusion on the hemoglobin oxygen dissociation curve of very early preterm infants during the first week of life (11 infants, 25.1 +/- 1 wk). Semin Perinatol 2002;26:411-5", "10.1053/sper.2002.37313", "12537312"),
 "pregnant24": ("Maternal side: the calibrated adult_female_pregnant_24wk scenario (docs/PregnancyReference.md), intervillous outflow PL_IVS after a 30 s run", None, None),
}

AGE = "24+0 wk in utero"
V = []
def v(key, group, label, unit, mean, low=None, high=None, route="", sources=(), grade="C", readout="", notes="", method="", sd=None):
    for s in sources: assert s in S, f"unknown source {s}"
    V.append(dict(key=key, group=group, label=label, unit=unit, mean=mean, sd=sd, low=low, high=high, range_type="range",
                  method=method, age=AGE, n=None, sources=list(sources), grade=grade, model_readout=readout,
                  notes=(f"[{route}] " if route else "") + notes))
REF = "none (reference only)"

# ---------------- hemodynamics ----------------
v("hr", "hemodynamics", "Heart rate (CTG baseline)", "bpm", 145, 130, 160, "H", ["fetus_term", "amorimcosta2016"], "A/B", "Monitor.heart_rate",
  "Term 136 + the 9 bpm fall from 24 to 40 wk within Amorim-Costa 2016 (9701 CTGs).", "cardiotocography")
v("map", "hemodynamics", "Mean arterial pressure", "mmHg", 33, 28, 38, "H", ["fetus_term", "rudolph", "wassink2014", "vanzadelhoff2023", "segar2002"], "C ovine", "Monitor.minmax.abp_pre_pres_mean",
  "Term 50 x 0.65: fetal lamb MAP rises linearly from 25-30 mmHg at ~60 d to 55-60 near term (Rudolph ch. 1); 24/40 = 0.6 of gestation = lamb ~88 d -> 37.4/57.5. "
  "Cross-checks: Wassink 2014 ovine 0.6 GA ~36; born at 24 wk MAP ~34 at 24 h (van Zadelhoff 2023), and birth raises MAP (lambs +13 in the first hour, Segar 2002). "
  "No human fetal arterial pressure exists.", "chronic catheter, fetal sheep")
v("sbp", "hemodynamics", "Systolic arterial pressure", "mmHg", 42, None, None, "H", ["fetus_term", "rudolph"], "C ovine", "Monitor.minmax.abp_pre_pres_max", "MAP 33 + 2/3 of PP 13.")
v("dbp", "hemodynamics", "Diastolic arterial pressure", "mmHg", 29, None, None, "H", ["fetus_term", "rudolph"], "C ovine", "Monitor.minmax.abp_pre_pres_min", "MAP 33 - PP 13 / 3.")
v("pp", "hemodynamics", "Pulse pressure", "mmHg", 13, None, None, "H", ["fetus_term", "rudolph"], "C ovine", "derived sbp - dbp", "Term 20 x 0.65 (same lamb ratio as MAP).")
v("pa_ao", "hemodynamics", "PA minus aorta, mean pressure", "mmHg", 0, 0, 2, "A", ["johnson2000", "rudolph"], "B", "Monitor PAP mean - ABP mean",
  "Wide-open duct: no LV-RV pressure difference in direct human measurements 16-29 wk (Johnson 2000); aorta = PA in fetal lambs from ~60 d to near term (Rudolph).", "direct intracardiac")
v("cvp", "hemodynamics", "Atrial (central venous) pressure", "mmHg", 3, 1, 5, "A", ["johnson2000", "rudolph"], "C", "Monitor.minmax.cvp_pres_mean",
  "Johnson 2000: atrial pressures equal and constant 16-29 wk (value in the full text only); fetal lamb RA 2-3, LA 1-2 lower (Rudolph). Relative to amniotic pressure.", "direct intracardiac")

# ---------------- heart ----------------
LVSV, RVSV = 1.27, 1.80  # 450 x 0.41 / 145, 450 x 0.58 / 145
v("lv_sv", "heart", "LV stroke volume", "mL/kg", LVSV, 1.02, 1.52, "D", ["mielke2001"], "C", "LVO / HR", "CVO 450 x LV 41 % / HR 145.")
v("rv_sv", "heart", "RV stroke volume", "mL/kg", RVSV, 1.44, 2.16, "D", ["mielke2001"], "C", "RVO / HR", "CVO 450 x RV 58 % / HR 145.")
v("lv_ef", "heart", "LV ejection fraction", "%", 70, 60, 78, "H", ["fetus_term", "hamill2011", "simioni2012", "eshbroder2004"], "C", "derived",
  "As term (ratio 1.0): 4D-echo shows no clear GA trend; method-dependent and the LV/RV order differs between studies.")
v("rv_ef", "heart", "RV ejection fraction", "%", 62, 55, 70, "H", ["fetus_term", "zhang2016", "hamill2011"], "C", "derived", "As term (ratio 1.0).")
v("lv_edv", "heart", "LV end-diastolic volume", "mL/kg", 1.81, 1.36, 2.26, "D", ["hamill2011"], "C", "LV.vol max", "LV SV / EF 0.70 (+/-25 %).")
v("lv_esv", "heart", "LV end-systolic volume", "mL/kg", 0.54, 0.41, 0.68, "D", ["hamill2011"], "C", "LV.vol min", "EDV - SV (+/-25 %).")
v("rv_edv", "heart", "RV end-diastolic volume", "mL/kg", 2.90, 2.18, 3.63, "D", ["zhang2016"], "C", "RV.vol max", "RV SV / EF 0.62 (+/-25 %).")
v("rv_esv", "heart", "RV end-systolic volume", "mL/kg", 1.10, 0.83, 1.38, "D", ["zhang2016"], "C", "RV.vol min", "EDV - SV (+/-25 %).")
v("rv_tapse", "heart", "TAPSE", "mm", 4.4, 3.0, 6.0, "A", ["messing2013"], "B", "none (reference only; no read-out)", "Messing 2013: 3.6 mm at 21 wk + 0.28 mm/wk (the term anchor 8.7 is from the same study).")
for k, lab in [("mv_ea", "Mitral E/A ratio"), ("tv_ea", "Tricuspid E/A ratio"), ("lv_mpi", "LV myocardial performance (Tei) index"),
               ("av_vpeak", "Aortic valve peak velocity"), ("pv_vpeak", "Pulmonary valve peak velocity")]:
    v(k, "heart", lab, "-" if "ratio" in lab or "index" in lab else "m/s", None, None, None, "A", [], "-", REF,
      "Reference only (step 1): value still to be sourced from a fetal GA series; fetal filling is A-wave dominant (E/A < 1).")

# ---------------- flows ----------------
v("cvo", "flows", "Combined ventricular output", "mL/kg/min", 450, 350, 550, "H", ["fetus_term", "mielke2001", "kiserud2006"], "A/B", "LVO + RVO",
  "Term 450 x 1.0: CVO per kg flat with GA (Mielke 2001 425, 13-41 wk; Kiserud 2006 400, 18-41 wk).")
v("rv_share", "flows", "RV share of combined output", "%", 58, 55, 62, "H", ["fetus_term", "mielke2001", "rasanen1996"], "A", "RVO / CVO",
  "Term 58 x 1.0: RV/LV 1.42, not GA-dependent (Mielke 2001).")
v("lung_share", "flows", "Pulmonary blood flow, share of CVO", "%", 13, 8, 20, "H", ["fetus_term", "rasanen1996", "mielke2001"], "B", "(PAAL_LL_ART + PAAR_RL_ART) / CVO",
  "Term 18 x 0.71: Rasanen 1996 lungs 13 % at 20 wk -> 25 % at 30 wk, flat after -> ~18 at 24 / 25 at term. Mielke 11 % (all GA).")
v("fo_share", "flows", "Foramen ovale flow (R->L), share of CVO", "%", 29, 22, 37, "I", ["mielke2001", "rasanen1996"], "B", "Shunts.flow_fo / CVO",
  "Identity LV 42 - lungs 13. Rasanen's own 24/40 ratio would give ~37 (inconsistent with the LV share); Mielke 33 %.")
v("da_share", "flows", "Ductus arteriosus flow (PA->Ao), share of CVO", "%", 45, 38, 52, "I", ["mielke2001", "rasanen1996"], "B", "Pda.flow_pa / CVO",
  "Identity RV 58 - lungs 13; Mielke 46 %, Rasanen: DA share unchanged with GA.")
v("placental_share", "flows", "Placental (umbilical) share of CVO", "%", 38, 30, 45, "H", ["fetus_term", "kiserud2006", "prsa2014"], "B", "umbilical flow / CVO",
  "Term 25 x 1.57: Kiserud 2006 one third of CVO through most of the second half, one fifth after 32 wk (33/21). Kiserud's absolute ~33 % is the cross-check. Author's choice 38.")
v("uv_flow", "flows", "Umbilical vein flow", "mL/kg/min", 170, 130, 210, "I", ["kiserud2006", "acharya2005"], "A/B", "PL_UMB_VEN_IVCI.flow",
  "38 % x 450. Acharya 2005 (longitudinal): UV flow per kg falls toward term.")
v("svc_share", "flows", "SVC flow, share of CVO", "%", 30, 20, 40, "H", ["fetus_term", "sun2015", "prsa2014"], "C", "SVC return / CVO",
  "As term (ratio 1.0, no within-study series): fetal MRI exists only after 30 wk.")
v("dao_share", "flows", "Descending aorta flow, share of CVO", "%", 68, 55, 78, "D", ["prsa2014"], "C", "AD flow / CVO",
  "Lower-body share as at term (55 - 25 = 30 %) + placenta 38 %; includes the umbilical arteries.")
v("cbf", "flows", "Cerebral blood flow", "mL/kg/min", 100, 75, 125, "D", ["sun2015"], "C", "Brain inflow", "~75 % of SVC flow (0.75 x 0.30 x 450), as at term.")
v("dv_share", "flows", "Ductus venosus shunt fraction of UV flow", "%", 30, None, None, "A", ["kiserud2006dv"], "B", "none (no ductus venosus in the model)",
  "Reference only: DV shunting is higher at mid-gestation and falls toward 28-32 wk.")

# ---------------- shunts ----------------
v("da_rtl", "shunts", "Duct flow PA->Ao, share of the duct's flow volume", "%", 100, 95, 100, "A", ["rudolph", "mielke2000"], "B", "share of |AAR_DA flow| volume going PA->Ao",
  "Fetal duct: right-to-left (PA -> descending aorta) through the whole cycle. Measured by volume (revised 2026-11-30; was the share of time steps, which counts the sign chatter of a near-zero flow).")
v("fo_rtl", "shunts", "Foramen flow R->L, share of the foramen's flow volume", "%", 100, 95, 100, "A", ["rudolph"], "B", "share of |LA_RAIVCI + LA_RASVC flow| volume going R->L",
  "Fetal foramen: right-to-left only; the flap (septum primum) closes against the septum secundum when LA pressure rises, and in the fetal lamb RA pressure stays slightly above LA in all phases (Rudolph ch. 1). Measured by volume, i.e. left-to-right < 5 % of the foramen volume (revised 2026-11-30; the share of time steps counted the sign chatter of the flap resistor near zero gradient).")
v("isthmus_forward", "shunts", "Aortic isthmus: forward flow through systole", "-", None, None, None, "A", ["chabaneix2014"], "B", REF,
  "Reference only (qualitative): isthmic systolic index ~0.2 up to 22-23 wk; the end-systolic reversal from RV dominance appears only from ~28 wk (0 at 30-31 wk).")
v("pda_v_peak", "shunts", "Duct peak systolic velocity", "m/s", None, None, None, "A", ["mielke2000"], "-", REF,
  "Reference only: Mielke & Benda 2000 has GA tables (not in the abstract); value still to be added.")
v("pda_diam", "shunts", "Ductus arteriosus diameter (anatomy)", "mm", 2.45, 2.0, 2.9, "A", ["szpinda"], "B", "none (Pda.diameter_ao_max is a calibration lever)",
  "Reference only: Szpinda 0.2072 + 0.0935 x 24. In the model the duct size is the lever for PA = Ao.")
v("fo_diam", "shunts", "Foramen ovale diameter", "mm", None, None, None, "A", ["phillipos1994"], "C", REF, "Reference only: grows linearly with GA (numbers not in the abstract).")

# ---------------- gases ----------------
G = "Siggaard-Andersen week-30 -> week-40 trend extended back to 24 wk (no week-24 table; Soothill 1986 / Nicolaides 1989 give regressions only in figures)."
v("uv_po2", "gases", "Umbilical vein pO2", "mmHg", 45, 38, 51, "H", ["siggaard1995", "soothill1986", "nicolaides1989", "pregnant24"], "B/C", "PL_UMB_VEN po2",
  "Term 31.5 + the within-synthesis change (-0.85 mmHg/wk). " + G + " Must stay below the maternal pool (51): near-equilibrium before 30 wk.")
v("uv_so2", "gases", "Umbilical vein SO2", "%", 89, 82, 94, "D", ["siggaard1995"], "B/C", "PL_UMB_VEN so2", "From pO2 45 at P50 18.5 (the ratio route overshoots the 100 % ceiling).")
v("uv_pco2", "gases", "Umbilical vein pCO2", "mmHg", 35, 31, 39, "H", ["siggaard1995", "nicolaides1989", "pregnant24"], "B/C", "PL_UMB_VEN pco2", "Term 38 - 0.21 mmHg/wk x 16. " + G + " = maternal pool 35.")
v("uv_ph", "gases", "Umbilical vein pH", "-", 7.41, 7.37, 7.45, "H", ["siggaard1995", "nicolaides1989"], "B/C", "PL_UMB_VEN ph", G)
v("uv_be", "gases", "Umbilical vein base excess", "mmol/L", -2.5, -5, 0, "A", ["siggaard1995", "soothill1986"], "B/C", "PL_UMB_VEN be", "As the earlier fetal sets.")
v("ua_so2", "gases", "Umbilical artery SO2", "%", 70, 62, 80, "H", ["siggaard1995", "nicolaides1989", "radaelli2012"], "B/C", "PL_UMB_ART so2",
  "Siggaard trend gives ~72; set to 70 so the Fick balance closes with VO2 5.6 (UV flow 170, Hb 12.4: gap ~20 points).")
v("ua_po2", "gases", "Umbilical artery pO2", "mmHg", 29.5, 24, 35, "H", ["siggaard1995", "nicolaides1989"], "B/C", "PL_UMB_ART po2", "Term 23 + 0.41 mmHg/wk x 16. " + G)
v("ua_pco2", "gases", "Umbilical artery pCO2", "mmHg", 40, 36, 45, "H", ["siggaard1995", "nicolaides1989"], "B/C", "PL_UMB_ART pco2", G)
v("ua_ph", "gases", "Umbilical artery pH", "-", 7.38, 7.34, 7.42, "H", ["siggaard1995", "nicolaides1989"], "B/C", "PL_UMB_ART ph", G)
v("uv_ua_pco2", "gases", "UA minus UV pCO2", "mmHg", 5, 3, 9, "A", ["siggaard1995"], "B", "derived", "~5 mmHg at every GA (Siggaard-Andersen).")
v("aa_so2", "gases", "Ascending aorta (pre-ductal) SO2", "%", 72, 64, 80, "D", ["rudolph", "siggaard1995"], "C", "AA so2",
  "UV 89 - ~17 (term UV - AA 15; better streaming at 24 wk with the larger foramen share). Fetal lamb AA 65 at UV 80-85 (Rudolph).")
v("svc_so2", "gases", "SVC SO2", "%", 60, 52, 66, "D", ["rudolph", "siggaard1995", "sun2015"], "C", "SVC so2", "Fick from the agreed targets (revised 2026-11-30; was AA - 24 = 48): head and arms take ~65 % of VO2 5.6 (Sun 2015 brain share) from an SVC flow of ~30 % of CVO 450 (~135 mL/kg/min) at Hb 12.4 -> AA - SVC ~12-14 points. The term/lamb gap of 20-25 cannot coexist with the 24 wk SVC flow share: it would need the whole-fetus VO2 in the upper body.")
v("ivc_so2", "gases", "Thoracic IVC SO2", "%", 76, 68, 84, "D", ["rudolph"], "C", "IVCI so2", "Mix of umbilical vein (38 % of CVO, 89 %) and lower-body venous return (30 %, ~60 %).")
v("dao_so2", "gases", "Descending aorta SO2", "%", 70, 62, 80, "D", ["siggaard1995"], "B/C", "AD so2", "= umbilical artery.")
v("p50", "gases", "Hb-O2 P50 (standard)", "mmHg", 18.5, 17.5, 19.5, "A", ["dehalleux2002"], "B", "Blood.P50_0", "De Halleux 2002: 18.5 +/- 0.8 at 25.1 +/- 1 wk (Hemox, pH 7.4, 37 degC).")

# ---------------- maternal pool (inputs) ----------------
for k, lab, unit, val, note in [
    ("mat_po2", "Maternal pool pO2", "mmHg", 51.2, "Intervillous outflow (maternal artery 101)."),
    ("mat_pco2", "Maternal pool pCO2", "mmHg", 34.9, "Maternal artery 31.4."),
    ("mat_ph", "Maternal pool pH", "-", 7.40, "Maternal artery 7.44."),
    ("mat_so2", "Maternal pool SO2", "%", 85.8, ""),
    ("mat_to2", "Maternal pool O2 content (Placenta.mat_to2)", "mmol/L", 6.32, "Model input."),
    ("mat_tco2", "Maternal pool CO2 content (Placenta.mat_tco2)", "mmol/L", 22.75, "Model input."),
    ("mat_hb", "Maternal Hb", "g/dL", 12.0, "PL_MAT haemoglobin 7.45 mmol/L."),
    ("mat_p50", "Maternal P50", "mmHg", 26.8, "PL_MAT P50."),
]:
    v(k, "maternal", lab, unit, val, None, None, "A", ["pregnant24"], "C", "none (model input, PL_MAT)",
      "Input, not a target: the fixed maternal pool is the blood leaving the intervillous space of adult_female_pregnant_24wk "
      "(a venous equilibrator: the umbilical vein approaches it). " + note)

# ---------------- blood ----------------
v("hb", "blood", "Hemoglobin", "g/dL", 12.4, 10.4, 14.4, "A", ["nicolaides1988", "siggaard1995"], "B", "Blood hemoglobin", "Nicolaides 1988 table: 12.6 at 25 wk, ~0.2 g/dL per week.")
v("hct", "blood", "Hematocrit", "%", 37, 31, 43, "D", ["nicolaides1988"], "C", "derived", "Hb / MCHC ~33.5.")
v("hbf", "blood", "Fetal haemoglobin fraction", "%", 95, 90, 98, "A", ["siggaard1995", "dehalleux2002"], "B", "Blood (via P50)", "Siggaard 0.93 at 30 wk, higher earlier; De Halleux 92.9 +/- 1.1 at 25 wk.")
v("bv_fetoplacental", "blood", "Fetoplacental blood volume", "mL/kg", 120, 100, 140, "A", ["macgregor1988"], "C", "sum of fetal + PL_* blood volumes / weight", "Per kg falls with GA (MacGregor 1988).")
v("bv_body", "blood", "Fetal body blood volume", "mL/kg", 84, None, None, "D", ["macgregor1988"], "C", "fetal compartments / weight", "70 % of 120.")
v("bv_placental_fraction", "blood", "Placental share of fetoplacental blood", "%", 30, 22, 40, "D", ["macgregor1988"], "C", "PL_* volume / total", "Placenta:fetus mass ratio ~0.26 at 24 wk.")

# ---------------- metabolism ----------------
v("vo2", "metabolism", "Oxygen consumption (umbilical uptake)", "mL/kg/min", 5.6, 4.5, 7.0, "H", ["radaelli2012", "carter2015", "vo2review"], "B/C", "umbilical Fick VO2",
  "Human term umbilical uptake 0.25 +/- 0.12 mmol/kg/min (Radaelli 2012) x 1.0: per kg constant with fetal mass/GA in sheep (Carter 2015). "
  "Ties to UV flow 170, Hb 12.4 and the UV-UA gap (UA ~70 %). The earlier fetuses used 6.0-6.5 (review estimates).")
v("rq", "metabolism", "Respiratory quotient", "-", 0.95, 0.85, 1.0, "A", ["vo2review"], "C ovine", "Metabolism.resp_q", "Fetal lamb: glucose + lactate + amino-acid oxidation.")
v("glucose", "metabolism", "Plasma glucose (UV)", "mmol/L", 4.2, 3.6, 4.8, "H", ["marconi1996", "economides1989", "pregnant24"], "B/C", "Blood glucose",
  "Mother 4.7 - gradient ~0.5. Marconi 1996: fetal glucose falls and the maternal-fetal gradient rises with GA (term fetus 3.7, gradient ~1.0).")
v("lactate", "metabolism", "Lactate", "mmol/L", 1.0, 0.6, 1.6, "A", ["nicolaides1989", "soothill1986"], "C", "Blood lactate", "Stable across GA in AGA fetuses; cord lactate at birth is a labour value.")
v("temp", "metabolism", "Core temperature", "degC", 37.3, 37.1, 37.6, "H", ["asakura2004", "pregnant24"], "B", "Thermoregulation core temp", "Mother (36.8 reference, ~37.0 in her model) + ~0.4 degC.")
v("temp_gradient", "metabolism", "Fetal minus maternal temperature", "degC", 0.4, 0.3, 0.6, "A", ["asakura2004"], "B", "core temp - maternal temp",
  "Human ~0.3-0.5, ovine ~0.5. MODEL LIMITATION: the placenta carries no heat (PL_MAT is fixed composition), so all heat leaves through the skin.")
v("heat_placenta", "metabolism", "Heat loss via the placenta", "% of total", 85, None, None, "A", ["asakura2004"], "C ovine", REF, "Reference only: ~85 % via umbilical blood, ~15 % via skin to amniotic fluid (lamb).")

# ---------------- kidneys ----------------
v("urine", "kidneys", "Fetal urine production", "mL/kg/h", 11, 5, 18, "A", ["touboul2008", "rabinowitz1989"], "B", REF,
  "Reference only (~7 mL/h at 0.65 kg); goes into the amniotic fluid. Touboul 2008 7.5 mL/h at 25 wk; Rabinowitz ~5 mL/h at 20 wk.", "3D / 2D bladder ultrasound")
v("creatinine", "kidneys", "Plasma creatinine", "umol/L", 45, 35, 60, "A", ["moniz1985"], "C", REF, "Reference only: equilibrates with the mother across the placenta.")
v("gfr", "kidneys", "GFR", "mL/min/1.73m2", None, None, None, "A", [], "-", REF, "Reference only: not measurable in the fetus.")
v("cystatin_c", "kidneys", "Cystatin C", "mg/L", 1.66, 1.26, 2.06, "A", ["bokenkamp2001"], "B", REF, "Reference only; GA-independent, does not cross the placenta.")

# ---------------- body ----------------
v("weight", "body", "Weight", "kg", W, None, None, "A", ["fenton2013"], "A", "model.weight", "Author's choice; Fenton 2013 at 24 wk 651 g (~50th centile).")
v("length", "body", "Crown-heel length", "cm", 30.9, None, None, "A", ["fenton2013"], "B", REF, "Fenton 2013.")
v("head_circ", "body", "Head circumference", "cm", 21.7, None, None, "A", ["fenton2013"], "B", REF, "Fenton 2013.")
v("placenta_weight", "body", "Placental weight", "g", 170, 140, 220, "D", [], "C", REF, "Placenta:fetus ~0.26 at 24 wk.")
v("lung_liquid", "body", "Lung liquid volume", "mL/kg", 20, None, None, "A", [], "C ovine", REF,
  "Reference only: the model's alveoli stay gas compartments without exchange or motion; the effect of lung liquid (high PVR) is set by the pulmonary resistance lever.")

assert len({x["key"] for x in V}) == len(V), "duplicate keys"
out = dict(
  name="fetus_24wk",
  description="Literature reference values for a human fetus in utero at 24+0 weeks (0.65 kg): healthy, appropriate for gestational age, singleton, "
              "mother at rest (adult_female_pregnant_24wk), not in labour. Hybrid route: term-fetus value x the within-study 24-vs-40 wk change where one study "
              "covers both ages, absolute 24 wk values otherwise. Grades: A human fetal data at ~24 wk; B wider GA band, synthesis or short interpolation; "
              "B/C extrapolated; C derived, carried over, method-dependent or ovine ('C ovine').",
  state="fetus in utero, 24+0 wk, 0.65 kg; placenta is the gas exchanger against a fixed maternal pool (intervillous outflow of adult_female_pregnant_24wk); "
        "fluid-filled lungs, no fetal breathing; wide-open ductus arteriosus and foramen ovale (right-to-left); fetal haemoglobin; amniotic environment",
  compiled="2026-11-30", doc="docs/Fetus24wkReference.md", base="term_neonate_72h",
  sources={k: dict(cite=c, doi=d, pmid=p) for k, (c, d, p) in sorted(S.items())},
  variables=V,
)
with open(os.path.join(ROOT, "scripts/reference/fetus_24wk.json"), "w") as f:
    json.dump(out, f, indent=1, ensure_ascii=False); f.write("\n")

# ---------------- the doc ----------------
def fmt(x):
    if x is None: return ""
    return f"{x:g}" if isinstance(x, (int, float)) else str(x)
def rng(x):
    if x["low"] is None and x["high"] is None: return ""
    return f"{fmt(x['low']) or '—'}–{fmt(x['high']) or '—'}"
def cite(k):
    c, d, p = S[k]
    short = c.split(".")[0]
    return f"[{short}](https://doi.org/{d})" if d else short
TITLES = [("hemodynamics", "Haemodynamics"), ("heart", "Heart"), ("flows", "Flows and their distribution"), ("shunts", "Shunts"),
          ("gases", "Gases and saturations"), ("maternal", "Maternal pool (model inputs, not targets)"), ("blood", "Blood"),
          ("metabolism", "Metabolism and temperature"), ("kidneys", "Kidneys"), ("body", "Body")]
assert {x["group"] for x in V} <= {g for g, _ in TITLES}
doc = ["""# Fetus at 24 weeks: reference values

Reference values for validating `fetus_24wk`: a healthy human fetus **in utero at 24+0 weeks, 0.65 kg**, appropriate for
gestational age, singleton, not in labour, the mother at rest. Compiled 2026-11-30 with the author, one group at a time.

The machine-readable version is [`scripts/reference/fetus_24wk.json`](../scripts/reference/fetus_24wk.json), built (with this
page) by `scripts/reference/_build_fetus_24wk_reference.py` and read by
`scripts/probe_term_reference.mjs fetus_24wk --ref scripts/reference/fetus_24wk.json`. Per-kg values use 0.65 kg.
How the scenario is built and where it lands against these values: [fetal_circulation](./fetal_circulation.md).

## Rule: the hybrid route

Each target records its route in the notes:

- **H (hybrid):** the term-fetus value (the author-agreed `fetus_term` reference of 2026-10-19) × the change between 24 and
  40 weeks measured **within one study** (the derived-scenario rule of [TermTransitionReference](./TermTransitionReference.md)).
  Examples: heart rate (Amorim-Costa CTG series), lung share (Rasanen), placental share (Kiserud), the cordocentesis gases
  (Siggaard-Andersen synthesis), the lamb blood pressure series (Rudolph).
- **A (absolute):** a 24-week value where no study covers both ages, or where the term anchor came from the same study.
- **I (identity):** fixed by the model's flow balance: LV output = foramen + lungs, duct = RV output − lungs, umbilical
  flow = placental share × combined output.
- **D (derived):** computed from other targets (stroke volumes, ventricular volumes, saturations by mixing).

Sheep data are allowed where no human value exists (grade "C ovine"): no arterial pressure has ever been measured in a
human fetus.

## Decisions (author, 2026-11-30)

- **Weight 0.65 kg** (Fenton 2013: 651 g at 24 weeks).
- **Base:** built from `term_neonate_72h` (the validated baseline) by a fetal transform.
- **The mother is a fixed blood pool** (`Placenta` → `PL_MAT`) whose composition is the blood leaving the intervillous space of
  the calibrated `adult_female_pregnant_24wk` (pO2 51, pCO2 35, pH 7.40, SO2 86 %, Hb 12.0 g/dL, P50 26.8). The human
  placenta behaves as a venous equilibrator, so the umbilical vein approaches this blood. The pool does not respond to the fetus.
- **Mean arterial pressure 33 mmHg** (term 50 × the lamb ratio 0.65).
- **Placental share 38 %** of combined output (term 25 × Kiserud's 33/21), umbilical flow 170 mL/kg/min.
- **VO2 5.6 mL/kg/min** (human term umbilical uptake, per kg constant with gestation); the umbilical artery target follows from
  the Fick balance (~70 %).
- **Reference only:** heart Doppler indices (E/A, Tei index, valve and duct peak velocities), ductus venosus shunting, fetal
  urine, creatinine, GFR, cystatin C, lung liquid, the placental heat-loss share. No fetal breathing movements.

## Fetal features and how the model represents them

- **Shunts:** the duct wide open (`Pda.diameter_relative` 1, the pulmonary-end constriction off), right-to-left through the
  whole cycle; the foramen ovale right-to-left, only IVC blood crossing (`Shunts.fo_svc_fraction` 0), split right atrium;
  intrapulmonary shunts closed.
- **Lungs without air:** breathing and ventilator off, alveolar gas exchange zero. The alveoli remain gas compartments that
  never move; lung liquid itself is not modelled, its effect on the circulation (high pulmonary resistance) is a lever.
- **Temperature:** amniotic environment (no evaporation, no respiratory heat loss, no brown fat). **Limitation:** in the fetus
  ~85 % of the heat leaves through the placenta; in the model the placenta carries no heat, so all of it leaves through the
  skin. The core temperature and the fetal–maternal gradient (+0.4 °C) can still be met.
- **No ductus venosus:** the umbilical vein drains straight into the IVC.

## Known tensions

- **Aorta vs umbilical artery:** by mixing (descending aorta = isthmus flow + duct flow), AA 72 % with RV blood ~64 % gives a
  descending aorta ~65–66 %, while the Fick balance gives the umbilical artery ~70 %. The ranges overlap (AA 64–80,
  UA 62–80); the first model run shows where the balance lands.
- **Foramen share:** Rasanen's own 24/40 ratio gives ~37 %, the LV identity 29 %. The identity wins.
"""]
for g, t in TITLES:
    rows = [x for x in V if x["group"] == g]
    doc.append(f"\n## {t}\n\n| Variable | Unit | Reference | Range | Grade | Sources | Notes |\n|---|---|---|---|---|---|---|")
    for x in rows:
        srcs = "; ".join(cite(k) for k in x["sources"])
        doc.append(f"| {x['label']} (`{x['key']}`) | {x['unit']} | {fmt(x['mean'])} | {rng(x)} | {x['grade']} | {srcs} | {x['notes']} |")
doc.append("\n## Sources\n")
for k in sorted(S):
    c, d, p = S[k]
    doc.append(f"- `{k}`: {c}" + (f". DOI [{d}](https://doi.org/{d})" if d else "") + (f", PMID {p}" if p else ""))
with open(os.path.join(ROOT, "docs/Fetus24wkReference.md"), "w") as f:
    f.write("\n".join(doc) + "\n")
print(f"wrote fetus_24wk.json ({len(V)} variables, {sum(1 for x in V if not x['model_readout'].startswith('none'))} with a model read-out) and docs/Fetus24wkReference.md")
