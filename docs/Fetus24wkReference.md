# Fetus at 24 weeks: reference values

Reference values for validating `fetus_24wk`: a healthy human fetus **in utero at 24+0 weeks, 0.65 kg**, appropriate for
gestational age, singleton, not in labour, the mother at rest. Compiled 2026-11-30 with the author, one group at a time.

The machine-readable version is [`scripts/reference/fetus_24wk.json`](../scripts/reference/fetus_24wk.json), built (with this
page) by `scripts/reference/_build_fetus_reference.py` and read by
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


## Haemodynamics

| Variable | Unit | Reference | Range | Grade | Sources | Notes |
|---|---|---|---|---|---|---|
| Heart rate (CTG baseline) (`hr`) | bpm | 145 | 130–160 | A/B | Term-fetus anchor: the author-agreed fetus_term reference values (40+0 wk, 3; [Amorim-Costa C et al](https://doi.org/10.1016/j.ejogrb.2016.01.036) | [H] Term 136 + the 9 bpm fall from 24 to 40 wk within Amorim-Costa 2016 (9701 CTGs). |
| Mean arterial pressure (`map`) | mmHg | 33 | 28–38 | C ovine | Term-fetus anchor: the author-agreed fetus_term reference values (40+0 wk, 3; Rudolph AM; [Wassink G et al](https://doi.org/10.1155/2014/314159); [van Zadelhoff AC et al](https://doi.org/10.1016/j.bja.2023.01.024); [Segar JL et al](https://doi.org/10.1152/ajpregu.00056.2002) | [H] Term 50 x 0.65: fetal lamb MAP rises linearly from 25-30 mmHg at ~60 d to 55-60 near term (Rudolph ch. 1); 24/40 = 0.6 of gestation = lamb ~88 d -> 37.4/57.5. Cross-checks: Wassink 2014 ovine 0.6 GA ~36; born at 24 wk MAP ~34 at 24 h (van Zadelhoff 2023), and birth raises MAP (lambs +13 in the first hour, Segar 2002). No human fetal arterial pressure exists. |
| Systolic arterial pressure (`sbp`) | mmHg | 42 |  | C ovine | Term-fetus anchor: the author-agreed fetus_term reference values (40+0 wk, 3; Rudolph AM | [H] MAP 33 + 2/3 of PP 13. |
| Diastolic arterial pressure (`dbp`) | mmHg | 29 |  | C ovine | Term-fetus anchor: the author-agreed fetus_term reference values (40+0 wk, 3; Rudolph AM | [H] MAP 33 - PP 13 / 3. |
| Pulse pressure (`pp`) | mmHg | 13 |  | C ovine | Term-fetus anchor: the author-agreed fetus_term reference values (40+0 wk, 3; Rudolph AM | [H] Term 20 x 0.65 (same lamb ratio as MAP). |
| PA minus aorta, mean pressure (`pa_ao`) | mmHg | 0 | 0–2 | B | [Johnson P, Maxwell DJ, Tynan MJ, Allan LD](https://doi.org/10.1136/heart.84.1.59); Rudolph AM | [A] Wide-open duct: no LV-RV pressure difference in direct human measurements 16-29 wk (Johnson 2000); aorta = PA in fetal lambs from ~60 d to near term (Rudolph). |
| Atrial (central venous) pressure (`cvp`) | mmHg | 3 | 1–5 | C | [Johnson P, Maxwell DJ, Tynan MJ, Allan LD](https://doi.org/10.1136/heart.84.1.59); Rudolph AM | [A] Johnson 2000: atrial pressures equal and constant 16-29 wk (value in the full text only); fetal lamb RA 2-3, LA 1-2 lower (Rudolph). Relative to amniotic pressure. |

## Heart

| Variable | Unit | Reference | Range | Grade | Sources | Notes |
|---|---|---|---|---|---|---|
| LV stroke volume (`lv_sv`) | mL/kg | 1.27 | 1.02–1.52 | C | [Mielke G, Benda N](https://doi.org/10.1161/01.cir.103.12.1662) | [D] CVO 450 x LV 41 % / HR 145. |
| RV stroke volume (`rv_sv`) | mL/kg | 1.8 | 1.44–2.16 | C | [Mielke G, Benda N](https://doi.org/10.1161/01.cir.103.12.1662) | [D] CVO 450 x RV 58 % / HR 145. |
| LV ejection fraction (`lv_ef`) | % | 70 | 60–78 | C | Term-fetus anchor: the author-agreed fetus_term reference values (40+0 wk, 3; [Hamill N et al](https://doi.org/10.1016/j.ajog.2011.02.028); [Simioni C et al](https://doi.org/10.5935/1678-9741.20120058); [Esh-Broder E et al](https://doi.org/10.1002/uog.1059) | [H] As term (ratio 1.0): 4D-echo shows no clear GA trend; method-dependent and the LV/RV order differs between studies. |
| RV ejection fraction (`rv_ef`) | % | 62 | 55–70 | C | Term-fetus anchor: the author-agreed fetus_term reference values (40+0 wk, 3; [Zhang J et al](https://doi.org/10.1186/s12947-016-0056-5); [Hamill N et al](https://doi.org/10.1016/j.ajog.2011.02.028) | [H] As term (ratio 1.0). |
| LV end-diastolic volume (`lv_edv`) | mL/kg | 1.81 | 1.36–2.26 | C | [Hamill N et al](https://doi.org/10.1016/j.ajog.2011.02.028) | [D] LV SV / EF 0.70 (+/-25 %). |
| LV end-systolic volume (`lv_esv`) | mL/kg | 0.54 | 0.41–0.68 | C | [Hamill N et al](https://doi.org/10.1016/j.ajog.2011.02.028) | [D] EDV - SV (+/-25 %). |
| RV end-diastolic volume (`rv_edv`) | mL/kg | 2.9 | 2.18–3.63 | C | [Zhang J et al](https://doi.org/10.1186/s12947-016-0056-5) | [D] RV SV / EF 0.62 (+/-25 %). |
| RV end-systolic volume (`rv_esv`) | mL/kg | 1.1 | 0.83–1.38 | C | [Zhang J et al](https://doi.org/10.1186/s12947-016-0056-5) | [D] EDV - SV (+/-25 %). |
| TAPSE (`rv_tapse`) | mm | 4.4 | 3–6 | B | [Messing B et al](https://doi.org/10.1002/uog.12375) | [A] Messing 2013: 3.6 mm at 21 wk + 0.28 mm/wk (the term anchor 8.7 is from the same study). |
| Mitral E/A ratio (`mv_ea`) | - |  |  | - |  | [A] Reference only (step 1): value still to be sourced from a fetal GA series; fetal filling is A-wave dominant (E/A < 1). |
| Tricuspid E/A ratio (`tv_ea`) | - |  |  | - |  | [A] Reference only (step 1): value still to be sourced from a fetal GA series; fetal filling is A-wave dominant (E/A < 1). |
| LV myocardial performance (Tei) index (`lv_mpi`) | - |  |  | - |  | [A] Reference only (step 1): value still to be sourced from a fetal GA series; fetal filling is A-wave dominant (E/A < 1). |
| Aortic valve peak velocity (`av_vpeak`) | m/s |  |  | - |  | [A] Reference only (step 1): value still to be sourced from a fetal GA series; fetal filling is A-wave dominant (E/A < 1). |
| Pulmonary valve peak velocity (`pv_vpeak`) | m/s |  |  | - |  | [A] Reference only (step 1): value still to be sourced from a fetal GA series; fetal filling is A-wave dominant (E/A < 1). |

## Flows and their distribution

| Variable | Unit | Reference | Range | Grade | Sources | Notes |
|---|---|---|---|---|---|---|
| Combined ventricular output (`cvo`) | mL/kg/min | 450 | 350–550 | A/B | Term-fetus anchor: the author-agreed fetus_term reference values (40+0 wk, 3; [Mielke G, Benda N](https://doi.org/10.1161/01.cir.103.12.1662); [Kiserud T et al](https://doi.org/10.1002/uog.2832) | [H] Term 450 x 1.0: CVO per kg flat with GA (Mielke 2001 425, 13-41 wk; Kiserud 2006 400, 18-41 wk). |
| RV share of combined output (`rv_share`) | % | 58 | 55–62 | A | Term-fetus anchor: the author-agreed fetus_term reference values (40+0 wk, 3; [Mielke G, Benda N](https://doi.org/10.1161/01.cir.103.12.1662); [Rasanen J et al](https://doi.org/10.1161/01.cir.94.5.1068) | [H] Term 58 x 1.0: RV/LV 1.42, not GA-dependent (Mielke 2001). |
| Pulmonary blood flow, share of CVO (`lung_share`) | % | 13 | 8–20 | B | Term-fetus anchor: the author-agreed fetus_term reference values (40+0 wk, 3; [Rasanen J et al](https://doi.org/10.1161/01.cir.94.5.1068); [Mielke G, Benda N](https://doi.org/10.1161/01.cir.103.12.1662) | [H] Term 18 x 0.71: Rasanen 1996 lungs 13 % at 20 wk -> 25 % at 30 wk, flat after -> ~18 at 24 / 25 at term. Mielke 11 % (all GA). |
| Foramen ovale flow (R->L), share of CVO (`fo_share`) | % | 29 | 22–37 | B | [Mielke G, Benda N](https://doi.org/10.1161/01.cir.103.12.1662); [Rasanen J et al](https://doi.org/10.1161/01.cir.94.5.1068) | [I] Identity LV 42 - lungs 13. Rasanen's own 24/40 ratio would give ~37 (inconsistent with the LV share); Mielke 33 %. |
| Ductus arteriosus flow (PA->Ao), share of CVO (`da_share`) | % | 45 | 38–52 | B | [Mielke G, Benda N](https://doi.org/10.1161/01.cir.103.12.1662); [Rasanen J et al](https://doi.org/10.1161/01.cir.94.5.1068) | [I] Identity RV 58 - lungs 13; Mielke 46 %, Rasanen: DA share unchanged with GA. |
| Placental (umbilical) share of CVO (`placental_share`) | % | 38 | 30–45 | B | Term-fetus anchor: the author-agreed fetus_term reference values (40+0 wk, 3; [Kiserud T et al](https://doi.org/10.1002/uog.2832); [Prsa M et al](https://doi.org/10.1161/CIRCIMAGING.113.001859) | [H] Term 25 x 1.57: Kiserud 2006 one third of CVO through most of the second half, one fifth after 32 wk (33/21). Kiserud's absolute ~33 % is the cross-check. Author's choice 38. |
| Umbilical vein flow (`uv_flow`) | mL/kg/min | 170 | 130–210 | A/B | [Kiserud T et al](https://doi.org/10.1002/uog.2832); [Acharya G et al](https://doi.org/10.1002/pd.1091) | [I] 38 % x 450. Acharya 2005 (longitudinal): UV flow per kg falls toward term. |
| SVC flow, share of CVO (`svc_share`) | % | 30 | 20–40 | C | Term-fetus anchor: the author-agreed fetus_term reference values (40+0 wk, 3; [Sun L et al](https://doi.org/10.1161/CIRCULATIONAHA.114.013051); [Prsa M et al](https://doi.org/10.1161/CIRCIMAGING.113.001859) | [H] As term (ratio 1.0, no within-study series): fetal MRI exists only after 30 wk. |
| Descending aorta flow, share of CVO (`dao_share`) | % | 54 | 45–63 | C | [Prsa M et al](https://doi.org/10.1161/CIRCIMAGING.113.001859); [Mielke G, Benda N](https://doi.org/10.1161/01.cir.103.12.1662) | [I] Identity (revised 2026-12-01): CVO - lungs 13 - upper body (SVC) 30 - coronary ~3. Was 'lower body 30 + placenta 38' = 68, which forgot that the lung flow never reaches the aorta. Includes the umbilical arteries; Prsa 2014 term MRI: about half of CVO. |
| Cerebral blood flow (`cbf`) | mL/kg/min | 100 | 75–125 | C | [Sun L et al](https://doi.org/10.1161/CIRCULATIONAHA.114.013051) | [D] ~75 % of SVC flow (0.75 x 0.30 x 450), as at term. |
| Ductus venosus shunt fraction of UV flow (`dv_share`) | % | 30 |  | B | [Kiserud T et al](https://doi.org/10.1002/uog.2784) | [A] Reference only: DV shunting is higher at mid-gestation and falls toward 28-32 wk. |

## Shunts

| Variable | Unit | Reference | Range | Grade | Sources | Notes |
|---|---|---|---|---|---|---|
| Duct flow PA->Ao, share of the duct's flow volume (`da_rtl`) | % | 100 | 95–100 | B | Rudolph AM; [Mielke G, Benda N](https://doi.org/10.1046/j.1469-0705.2000.00082.x) | [A] Fetal duct: right-to-left (PA -> descending aorta) through the whole cycle. Measured by volume (revised 2026-11-30; was the share of time steps, which counts the sign chatter of a near-zero flow). |
| Foramen flow R->L, share of the foramen's flow volume (`fo_rtl`) | % | 100 | 95–100 | B | Rudolph AM | [A] Fetal foramen: right-to-left only; the flap (septum primum) closes against the septum secundum when LA pressure rises, and in the fetal lamb RA pressure stays slightly above LA in all phases (Rudolph ch. 1). Measured by volume, i.e. left-to-right < 5 % of the foramen volume (revised 2026-11-30; the share of time steps counted the sign chatter of the flap resistor near zero gradient). |
| Aortic isthmus: forward flow through systole (`isthmus_forward`) | - |  |  | B | [Chabaneix J et al](https://doi.org/10.1002/uog.13345) | [A] Reference only (qualitative): isthmic systolic index ~0.2 up to 22-23 wk; the end-systolic reversal from RV dominance appears only from ~28 wk (0 at 30-31 wk). |
| Duct peak systolic velocity (`pda_v_peak`) | m/s |  |  | - | [Mielke G, Benda N](https://doi.org/10.1046/j.1469-0705.2000.00082.x) | [A] Reference only: Mielke & Benda 2000 has GA tables (not in the abstract); value still to be added. |
| Ductus arteriosus diameter (anatomy) (`pda_diam`) | mm | 2.45 | 2–2.9 | B | Szpinda M, ductus arteriosus morphometry regression (diameter 0 | [A] Reference only: Szpinda 0.2072 + 0.0935 x 24. In the model the duct size is the lever for PA = Ao. |
| Foramen ovale diameter (`fo_diam`) | mm |  |  | C | [Phillipos EZ et al](https://doi.org/10.1016/s0894-7317(14)80396-9) | [A] Reference only: grows linearly with GA (numbers not in the abstract). |

## Gases and saturations

| Variable | Unit | Reference | Range | Grade | Sources | Notes |
|---|---|---|---|---|---|---|
| Umbilical vein pO2 (`uv_po2`) | mmHg | 45 | 38–51 | B/C | Siggaard-Andersen O, Huch R; [Soothill PW et al](https://doi.org/10.1159/000262264); [Nicolaides KH, Economides DL, Soothill PW](https://doi.org/10.1016/0002-9378(89)90770-9); Maternal side: the calibrated adult_female_pregnant_24wk scenario (docs/PregnancyReference | [H] Term 31.5 + the within-synthesis change (-0.85 mmHg/wk). Siggaard-Andersen week-30 -> week-40 trend extended back to 24 wk (no week-24 table; Soothill 1986 / Nicolaides 1989 give regressions only in figures). Must stay below the maternal pool (51): near-equilibrium before 30 wk. |
| Umbilical vein SO2 (`uv_so2`) | % | 89 | 82–94 | B/C | Siggaard-Andersen O, Huch R | [D] From pO2 45 at P50 18.5 (the ratio route overshoots the 100 % ceiling). |
| Umbilical vein pCO2 (`uv_pco2`) | mmHg | 35 | 31–39 | B/C | Siggaard-Andersen O, Huch R; [Nicolaides KH, Economides DL, Soothill PW](https://doi.org/10.1016/0002-9378(89)90770-9); Maternal side: the calibrated adult_female_pregnant_24wk scenario (docs/PregnancyReference | [H] Term 38 - 0.21 mmHg/wk x 16. Siggaard-Andersen week-30 -> week-40 trend extended back to 24 wk (no week-24 table; Soothill 1986 / Nicolaides 1989 give regressions only in figures). = maternal pool 35. |
| Umbilical vein pH (`uv_ph`) | - | 7.41 | 7.37–7.45 | B/C | Siggaard-Andersen O, Huch R; [Nicolaides KH, Economides DL, Soothill PW](https://doi.org/10.1016/0002-9378(89)90770-9) | [H] Siggaard-Andersen week-30 -> week-40 trend extended back to 24 wk (no week-24 table; Soothill 1986 / Nicolaides 1989 give regressions only in figures). |
| Umbilical vein base excess (`uv_be`) | mmol/L | -2.5 | -5–0 | B/C | Siggaard-Andersen O, Huch R; [Soothill PW et al](https://doi.org/10.1159/000262264) | [A] As the earlier fetal sets. |
| Umbilical artery SO2 (`ua_so2`) | % | 70 | 62–80 | B/C | Siggaard-Andersen O, Huch R; [Nicolaides KH, Economides DL, Soothill PW](https://doi.org/10.1016/0002-9378(89)90770-9); [Radaelli T et al](https://doi.org/10.3109/14767058.2011.566948) | [H] Siggaard trend gives ~72; set to 70 so the Fick balance closes with VO2 5.6 (UV flow 170, Hb 12.4: gap ~20 points). |
| Umbilical artery pO2 (`ua_po2`) | mmHg | 29.5 | 24–35 | B/C | Siggaard-Andersen O, Huch R; [Nicolaides KH, Economides DL, Soothill PW](https://doi.org/10.1016/0002-9378(89)90770-9) | [H] Term 23 + 0.41 mmHg/wk x 16. Siggaard-Andersen week-30 -> week-40 trend extended back to 24 wk (no week-24 table; Soothill 1986 / Nicolaides 1989 give regressions only in figures). |
| Umbilical artery pCO2 (`ua_pco2`) | mmHg | 40 | 36–45 | B/C | Siggaard-Andersen O, Huch R; [Nicolaides KH, Economides DL, Soothill PW](https://doi.org/10.1016/0002-9378(89)90770-9) | [H] Siggaard-Andersen week-30 -> week-40 trend extended back to 24 wk (no week-24 table; Soothill 1986 / Nicolaides 1989 give regressions only in figures). |
| Umbilical artery pH (`ua_ph`) | - | 7.38 | 7.34–7.42 | B/C | Siggaard-Andersen O, Huch R; [Nicolaides KH, Economides DL, Soothill PW](https://doi.org/10.1016/0002-9378(89)90770-9) | [H] Siggaard-Andersen week-30 -> week-40 trend extended back to 24 wk (no week-24 table; Soothill 1986 / Nicolaides 1989 give regressions only in figures). |
| UA minus UV pCO2 (`uv_ua_pco2`) | mmHg | 5 | 3–9 | B | Siggaard-Andersen O, Huch R | [A] ~5 mmHg at every GA (Siggaard-Andersen). |
| Ascending aorta (pre-ductal) SO2 (`aa_so2`) | % | 72 | 64–80 | C | Rudolph AM; Siggaard-Andersen O, Huch R | [D] UV 89 - ~17 (term UV - AA 15; better streaming at 24 wk with the larger foramen share). Fetal lamb AA 65 at UV 80-85 (Rudolph). |
| SVC SO2 (`svc_so2`) | % | 60 | 52–66 | C | Rudolph AM; Siggaard-Andersen O, Huch R; [Sun L et al](https://doi.org/10.1161/CIRCULATIONAHA.114.013051) | [D] Fick from the agreed targets (revised 2026-11-30; was AA - 24 = 48): head and arms take ~65 % of VO2 5.6 (Sun 2015 brain share) from an SVC flow of ~30 % of CVO 450 (~135 mL/kg/min) at Hb 12.4 -> AA - SVC ~12-14 points. The term/lamb gap of 20-25 cannot coexist with the 24 wk SVC flow share: it would need the whole-fetus VO2 in the upper body. |
| Thoracic IVC SO2 (`ivc_so2`) | % | 76 | 68–84 | C | Rudolph AM | [D] Mix of umbilical vein (38 % of CVO, 89 %) and lower-body venous return (30 %, ~60 %). |
| Descending aorta SO2 (`dao_so2`) | % | 70 | 62–80 | B/C | Siggaard-Andersen O, Huch R | [D] = umbilical artery. |
| Hb-O2 P50 (standard) (`p50`) | mmHg | 18.5 | 17.5–19.5 | B | [De Halleux V et al](https://doi.org/10.1053/sper.2002.37313) | [A] De Halleux 2002: 18.5 +/- 0.8 at 25.1 +/- 1 wk (Hemox, pH 7.4, 37 degC). |

## Maternal pool (model inputs, not targets)

| Variable | Unit | Reference | Range | Grade | Sources | Notes |
|---|---|---|---|---|---|---|
| Maternal pool pO2 (`mat_po2`) | mmHg | 51.2 |  | C | Maternal side: the calibrated adult_female_pregnant_24wk scenario (docs/PregnancyReference | [A] Input, not a target: the fixed maternal pool is the blood leaving the intervillous space of adult_female_pregnant_24wk (a venous equilibrator: the umbilical vein approaches it). Intervillous outflow (maternal artery 101). |
| Maternal pool pCO2 (`mat_pco2`) | mmHg | 34.9 |  | C | Maternal side: the calibrated adult_female_pregnant_24wk scenario (docs/PregnancyReference | [A] Input, not a target: the fixed maternal pool is the blood leaving the intervillous space of adult_female_pregnant_24wk (a venous equilibrator: the umbilical vein approaches it). Maternal artery 31.4. |
| Maternal pool pH (`mat_ph`) | - | 7.4 |  | C | Maternal side: the calibrated adult_female_pregnant_24wk scenario (docs/PregnancyReference | [A] Input, not a target: the fixed maternal pool is the blood leaving the intervillous space of adult_female_pregnant_24wk (a venous equilibrator: the umbilical vein approaches it). Maternal artery 7.44. |
| Maternal pool SO2 (`mat_so2`) | % | 85.8 |  | C | Maternal side: the calibrated adult_female_pregnant_24wk scenario (docs/PregnancyReference | [A] Input, not a target: the fixed maternal pool is the blood leaving the intervillous space of adult_female_pregnant_24wk (a venous equilibrator: the umbilical vein approaches it).  |
| Maternal pool O2 content (Placenta.mat_to2) (`mat_to2`) | mmol/L | 6.32 |  | C | Maternal side: the calibrated adult_female_pregnant_24wk scenario (docs/PregnancyReference | [A] Input, not a target: the fixed maternal pool is the blood leaving the intervillous space of adult_female_pregnant_24wk (a venous equilibrator: the umbilical vein approaches it). Model input. |
| Maternal pool CO2 content (Placenta.mat_tco2) (`mat_tco2`) | mmol/L | 22.75 |  | C | Maternal side: the calibrated adult_female_pregnant_24wk scenario (docs/PregnancyReference | [A] Input, not a target: the fixed maternal pool is the blood leaving the intervillous space of adult_female_pregnant_24wk (a venous equilibrator: the umbilical vein approaches it). Model input. |
| Maternal Hb (`mat_hb`) | g/dL | 12 |  | C | Maternal side: the calibrated adult_female_pregnant_24wk scenario (docs/PregnancyReference | [A] Input, not a target: the fixed maternal pool is the blood leaving the intervillous space of adult_female_pregnant_24wk (a venous equilibrator: the umbilical vein approaches it). PL_MAT haemoglobin 7.45 mmol/L. |
| Maternal P50 (`mat_p50`) | mmHg | 26.8 |  | C | Maternal side: the calibrated adult_female_pregnant_24wk scenario (docs/PregnancyReference | [A] Input, not a target: the fixed maternal pool is the blood leaving the intervillous space of adult_female_pregnant_24wk (a venous equilibrator: the umbilical vein approaches it). PL_MAT P50. |

## Blood

| Variable | Unit | Reference | Range | Grade | Sources | Notes |
|---|---|---|---|---|---|---|
| Hemoglobin (`hb`) | g/dL | 12.4 | 10.4–14.4 | B | Nicolaides KH et al; Siggaard-Andersen O, Huch R | [A] Nicolaides 1988 table: 12.6 at 25 wk, ~0.2 g/dL per week. |
| Hematocrit (`hct`) | % | 37 | 31–43 | C | Nicolaides KH et al | [D] Hb / MCHC ~33.5. |
| Fetal haemoglobin fraction (`hbf`) | % | 95 | 90–98 | B | Siggaard-Andersen O, Huch R; [De Halleux V et al](https://doi.org/10.1053/sper.2002.37313) | [A] Siggaard 0.93 at 30 wk, higher earlier; De Halleux 92.9 +/- 1.1 at 25 wk. |
| Fetoplacental blood volume (`bv_fetoplacental`) | mL/kg | 120 | 100–140 | C | [MacGregor SN et al](https://doi.org/10.1016/0002-9378(88)90581-9) | [A] Per kg falls with GA (MacGregor 1988). |
| Fetal body blood volume (`bv_body`) | mL/kg | 84 |  | C | [MacGregor SN et al](https://doi.org/10.1016/0002-9378(88)90581-9) | [D] 70 % of 120. |
| Placental share of fetoplacental blood (`bv_placental_fraction`) | % | 30 | 22–40 | C | [MacGregor SN et al](https://doi.org/10.1016/0002-9378(88)90581-9) | [D] Placenta:fetus mass ratio ~0.26 at 24 wk. |

## Metabolism and temperature

| Variable | Unit | Reference | Range | Grade | Sources | Notes |
|---|---|---|---|---|---|---|
| Oxygen consumption (umbilical uptake) (`vo2`) | mL/kg/min | 5.6 | 4.5–7 | B/C | [Radaelli T et al](https://doi.org/10.3109/14767058.2011.566948); [Carter AM](https://doi.org/10.1002/cphy.c140073); Human fetal VO2 estimates as quoted in Cetin I et al | [H] Human term umbilical uptake 0.25 +/- 0.12 mmol/kg/min (Radaelli 2012) x 1.0: per kg constant with fetal mass/GA in sheep (Carter 2015). Ties to UV flow 170, Hb 12.4 and the UV-UA gap (UA ~70 %). The earlier fetuses used 6.0-6.5 (review estimates). |
| Respiratory quotient (`rq`) | - | 0.95 | 0.85–1 | C ovine | Human fetal VO2 estimates as quoted in Cetin I et al | [A] Fetal lamb: glucose + lactate + amino-acid oxidation. |
| Plasma glucose (UV) (`glucose`) | mmol/L | 4.2 | 3.6–4.8 | B/C | [Marconi AM et al](https://doi.org/10.1016/0029-7844(96)00048-8); [Economides DL, Nicolaides KH](https://doi.org/10.1016/0002-9378(89)90453-5); Maternal side: the calibrated adult_female_pregnant_24wk scenario (docs/PregnancyReference | [H] Mother 4.7 - gradient ~0.5. Marconi 1996: fetal glucose falls and the maternal-fetal gradient rises with GA (term fetus 3.7, gradient ~1.0). |
| Lactate (`lactate`) | mmol/L | 1 | 0.6–1.6 | C | [Nicolaides KH, Economides DL, Soothill PW](https://doi.org/10.1016/0002-9378(89)90770-9); [Soothill PW et al](https://doi.org/10.1159/000262264) | [A] Stable across GA in AGA fetuses; cord lactate at birth is a labour value. |
| Core temperature (`temp`) | degC | 37.3 | 37.1–37.6 | B | Asakura H; Maternal side: the calibrated adult_female_pregnant_24wk scenario (docs/PregnancyReference | [H] Mother (36.8 reference, ~37.0 in her model) + ~0.4 degC. |
| Fetal minus maternal temperature (`temp_gradient`) | degC | 0.4 | 0.3–0.6 | B | Asakura H | [A] Human ~0.3-0.5, ovine ~0.5. MODEL LIMITATION: the placenta carries no heat (PL_MAT is fixed composition), so all heat leaves through the skin. |
| Heat loss via the placenta (`heat_placenta`) | % of total | 85 |  | C ovine | Asakura H | [A] Reference only: ~85 % via umbilical blood, ~15 % via skin to amniotic fluid (lamb). |

## Kidneys

| Variable | Unit | Reference | Range | Grade | Sources | Notes |
|---|---|---|---|---|---|---|
| Fetal urine production (`urine`) | mL/kg/h | 11 | 5–18 | B | [Touboul C et al](https://doi.org/10.1016/j.ajog.2007.12.012); [Rabinowitz R et al](https://doi.org/10.1016/0002-9378(89)90679-0) | [A] Reference only (~7 mL/h at 0.65 kg); goes into the amniotic fluid. Touboul 2008 7.5 mL/h at 25 wk; Rabinowitz ~5 mL/h at 20 wk. |
| Plasma creatinine (`creatinine`) | umol/L | 45 | 35–60 | C | Moniz CF et al | [A] Reference only: equilibrates with the mother across the placenta. |
| GFR (`gfr`) | mL/min/1.73m2 |  |  | - |  | [A] Reference only: not measurable in the fetus. |
| Cystatin C (`cystatin_c`) | mg/L | 1.66 | 1.26–2.06 | B | [Bökenkamp A et al](https://doi.org/10.1067/mob.2001.115283) | [A] Reference only; GA-independent, does not cross the placenta. |

## Body

| Variable | Unit | Reference | Range | Grade | Sources | Notes |
|---|---|---|---|---|---|---|
| Weight (`weight`) | kg | 0.65 |  | A | [Fenton TR, Kim JH](https://doi.org/10.1186/1471-2431-13-59) | [A] Author's choice; Fenton 2013 at 24 wk 651 g (~50th centile). |
| Crown-heel length (`length`) | cm | 30.9 |  | B | [Fenton TR, Kim JH](https://doi.org/10.1186/1471-2431-13-59) | [A] Fenton 2013. |
| Head circumference (`head_circ`) | cm | 21.7 |  | B | [Fenton TR, Kim JH](https://doi.org/10.1186/1471-2431-13-59) | [A] Fenton 2013. |
| Placental weight (`placenta_weight`) | g | 170 | 140–220 | C |  | [D] Placenta:fetus ~0.26 at 24 wk. |
| Lung liquid volume (`lung_liquid`) | mL/kg | 20 |  | C ovine |  | [A] Reference only: the model's alveoli stay gas compartments without exchange or motion; the effect of lung liquid (high PVR) is set by the pulmonary resistance lever. |

## Sources

- `acharya2005`: Acharya G et al. Reference ranges for umbilical vein blood flow in the second half of pregnancy based on longitudinal data. Prenat Diagn 2005;25:99-111. DOI [10.1002/pd.1091](https://doi.org/10.1002/pd.1091), PMID 15712315
- `amorimcosta2016`: Amorim-Costa C et al. Gender-specific reference charts for cardiotocographic parameters throughout normal pregnancy (9701 fetuses). Eur J Obstet Gynecol Reprod Biol 2016;199:102-7. DOI [10.1016/j.ejogrb.2016.01.036](https://doi.org/10.1016/j.ejogrb.2016.01.036), PMID 26921476
- `asakura2004`: Asakura H. Fetal and neonatal thermoregulation. J Nippon Med Sch 2004;71:360-70
- `bokenkamp2001`: Bökenkamp A et al. Fetal serum concentrations of cystatin C and beta2-microglobulin as predictors of postnatal kidney function. Am J Obstet Gynecol 2001;185:468-75. DOI [10.1067/mob.2001.115283](https://doi.org/10.1067/mob.2001.115283), PMID 11518911
- `carter2015`: Carter AM. Placental gas exchange and the oxygen supply to the fetus. Compr Physiol 2015;5:1381-403. DOI [10.1002/cphy.c140073](https://doi.org/10.1002/cphy.c140073), PMID 26140722
- `chabaneix2014`: Chabaneix J et al. Profiling left and right ventricular proportional output during fetal life with a novel systolic index in the aortic isthmus (260 fetuses, 18-37 wk). Ultrasound Obstet Gynecol 2014;44:176-81. DOI [10.1002/uog.13345](https://doi.org/10.1002/uog.13345), PMID 24585706
- `dehalleux2002`: De Halleux V et al. The effect of blood transfusion on the hemoglobin oxygen dissociation curve of very early preterm infants during the first week of life (11 infants, 25.1 +/- 1 wk). Semin Perinatol 2002;26:411-5. DOI [10.1053/sper.2002.37313](https://doi.org/10.1053/sper.2002.37313), PMID 12537312
- `economides1989`: Economides DL, Nicolaides KH. Blood glucose and oxygen tension levels in small-for-gestational-age fetuses. Am J Obstet Gynecol 1989;160:385-9. DOI [10.1016/0002-9378(89)90453-5](https://doi.org/10.1016/0002-9378(89)90453-5), PMID 2916623
- `eshbroder2004`: Esh-Broder E et al. Free-hand 3D echocardiography in the evaluation of fetal cardiac ejection fraction. Ultrasound Obstet Gynecol 2004;23:546-51. DOI [10.1002/uog.1059](https://doi.org/10.1002/uog.1059), PMID 15170793
- `fenton2013`: Fenton TR, Kim JH. A systematic review and meta-analysis to revise the Fenton growth chart for preterm infants. BMC Pediatr 2013;13:59. DOI [10.1186/1471-2431-13-59](https://doi.org/10.1186/1471-2431-13-59), PMID 23601190
- `fetus_term`: Term-fetus anchor: the author-agreed fetus_term reference values (40+0 wk, 3.545 kg), 2026-10-19 (scripts/reference/term_fetus.json at git 9386764, removed 2026-10-25)
- `hamill2011`: Hamill N et al. Fetal cardiac ventricular volume, cardiac output, and ejection fraction determined with 4D ultrasound (STIC/VOCAL). Am J Obstet Gynecol 2011;205:76.e1-10. DOI [10.1016/j.ajog.2011.02.028](https://doi.org/10.1016/j.ajog.2011.02.028), PMID 21531373
- `johnson2000`: Johnson P, Maxwell DJ, Tynan MJ, Allan LD. Intracardiac pressures in the human fetus (39 fetuses, 16-29 wk). Heart 2000;84:59-63. DOI [10.1136/heart.84.1.59](https://doi.org/10.1136/heart.84.1.59), PMID 10862590
- `kiserud2006`: Kiserud T et al. Fetal cardiac output, distribution to the placenta and impact of placental compromise. Ultrasound Obstet Gynecol 2006;28:126-36. DOI [10.1002/uog.2832](https://doi.org/10.1002/uog.2832), PMID 16826560
- `kiserud2006dv`: Kiserud T et al. Ductus venosus shunting in growth-restricted fetuses and the effect of umbilical circulatory compromise. Ultrasound Obstet Gynecol 2006;28:143-9. DOI [10.1002/uog.2784](https://doi.org/10.1002/uog.2784), PMID 16770753
- `macgregor1988`: MacGregor SN et al. Prediction of fetoplacental blood volume in isoimmunized pregnancy. Am J Obstet Gynecol 1988;159:1493-7. DOI [10.1016/0002-9378(88)90581-9](https://doi.org/10.1016/0002-9378(88)90581-9), PMID 3207128
- `marconi1996`: Marconi AM et al. The impact of gestational age and fetal growth on the maternal-fetal glucose concentration difference. Obstet Gynecol 1996;87:937-42. DOI [10.1016/0029-7844(96)00048-8](https://doi.org/10.1016/0029-7844(96)00048-8), PMID 8649702
- `messing2013`: Messing B et al. Fetal tricuspid annular plane systolic excursion (f-TAPSE). Ultrasound Obstet Gynecol 2013;42:182-8. DOI [10.1002/uog.12375](https://doi.org/10.1002/uog.12375), PMID 23288668
- `mielke2000`: Mielke G, Benda N. Blood flow velocity waveforms of the fetal pulmonary artery and the ductus arteriosus: reference ranges from 13 weeks to term. Ultrasound Obstet Gynecol 2000;15:213-8. DOI [10.1046/j.1469-0705.2000.00082.x](https://doi.org/10.1046/j.1469-0705.2000.00082.x), PMID 10846777
- `mielke2001`: Mielke G, Benda N. Cardiac output and central distribution of blood flow in the human fetus (222 fetuses, 13-41 wk). Circulation 2001;103:1662-8. DOI [10.1161/01.cir.103.12.1662](https://doi.org/10.1161/01.cir.103.12.1662), PMID 11273994
- `moniz1985`: Moniz CF et al. Normal reference ranges for biochemical substances relating to renal, hepatic, and bone function in fetal and maternal plasma throughout pregnancy. J Clin Pathol 1985;38:468-72
- `nicolaides1988`: Nicolaides KH et al. Fetal haemoglobin by gestational age (mean and -2 SD table, 18-34 wk), as reproduced in clinical-trial protocol NCT03842189
- `nicolaides1989`: Nicolaides KH, Economides DL, Soothill PW. Blood gases, pH, and lactate in appropriate- and small-for-gestational-age fetuses. Am J Obstet Gynecol 1989;161:996-1001. DOI [10.1016/0002-9378(89)90770-9](https://doi.org/10.1016/0002-9378(89)90770-9), PMID 2801852
- `phillipos1994`: Phillipos EZ et al. The echocardiographic assessment of the human fetal foramen ovale. J Am Soc Echocardiogr 1994;7:257-63. DOI [10.1016/s0894-7317(14)80396-9](https://doi.org/10.1016/s0894-7317(14)80396-9), PMID 8060642
- `pregnant24`: Maternal side: the calibrated adult_female_pregnant_24wk scenario (docs/PregnancyReference.md), intervillous outflow PL_IVS after a 30 s run
- `prsa2014`: Prsa M et al. Reference ranges of blood flow in the major vessels of the normal human fetal circulation at term by phase-contrast MRI. Circ Cardiovasc Imaging 2014;7:663-70. DOI [10.1161/CIRCIMAGING.113.001859](https://doi.org/10.1161/CIRCIMAGING.113.001859), PMID 24874055
- `rabinowitz1989`: Rabinowitz R et al. Measurement of fetal urine production in normal pregnancy by real-time ultrasonography. Am J Obstet Gynecol 1989;161:1264-6. DOI [10.1016/0002-9378(89)90679-0](https://doi.org/10.1016/0002-9378(89)90679-0), PMID 2686448
- `radaelli2012`: Radaelli T et al. Estimation of fetal oxygen uptake in human term pregnancies (26 term pregnancies, umbilical flow x uv-ua O2 content). J Matern Fetal Neonatal Med 2012;25:174-9. DOI [10.3109/14767058.2011.566948](https://doi.org/10.3109/14767058.2011.566948), PMID 21473676
- `rasanen1996`: Rasanen J et al. Role of the pulmonary circulation in the distribution of human fetal cardiac output during the second half of pregnancy (63 fetuses). Circulation 1996;94:1068-73. DOI [10.1161/01.cir.94.5.1068](https://doi.org/10.1161/01.cir.94.5.1068), PMID 8790048
- `rudolph`: Rudolph AM. Congenital Diseases of the Heart: Clinical-Physiological Considerations, 3rd ed. Wiley-Blackwell 2009, ch. 1 (fetal lamb pressures, gases, saturations)
- `segar2002`: Segar JL et al. Effects of fetal ovine adrenalectomy on sympathetic and baroreflex responses at birth (fetal sheep 140-141 d). Am J Physiol Regul Integr Comp Physiol 2002;283:R460-7 (ovine). DOI [10.1152/ajpregu.00056.2002](https://doi.org/10.1152/ajpregu.00056.2002), PMID 12121859
- `siggaard1995`: Siggaard-Andersen O, Huch R. The oxygen status of fetal blood. Acta Anaesthesiol Scand 1995;39 Suppl 107:129-35 (synthesis of cordocentesis data, weeks 30 and 40; http://www.siggaard-andersen.dk/FetalBlood.pdf)
- `simioni2012`: Simioni C et al. Fetal cardiac output and ejection fraction by STIC: male vs female fetuses. Rev Bras Cir Cardiovasc 2012;27:275-82. DOI [10.5935/1678-9741.20120058](https://doi.org/10.5935/1678-9741.20120058), PMID 22996979
- `soothill1986`: Soothill PW et al. Effect of gestational age on fetal and intervillous blood gas and acid-base values in human pregnancy. Fetal Ther 1986;1:168-75. DOI [10.1159/000262264](https://doi.org/10.1159/000262264), PMID 3454532
- `sun2015`: Sun L et al. Reduced fetal cerebral oxygen consumption is associated with smaller brain size in fetuses with congenital heart disease (30 normal controls at 36 wk). Circulation 2015;131:1313-23. DOI [10.1161/CIRCULATIONAHA.114.013051](https://doi.org/10.1161/CIRCULATIONAHA.114.013051), PMID 25762062
- `szpinda`: Szpinda M, ductus arteriosus morphometry regression (diameter 0.2072 + 0.0935 x GA mm), as quoted in component_models/Pda.js
- `touboul2008`: Touboul C et al. Normal fetal urine production rate estimated with 3D ultrasonography (VOCAL). Am J Obstet Gynecol 2008;199:57.e1-5. DOI [10.1016/j.ajog.2007.12.012](https://doi.org/10.1016/j.ajog.2007.12.012), PMID 18295175
- `vanzadelhoff2023`: van Zadelhoff AC et al. Age-dependent changes in arterial blood pressure in neonates during the first week of life: reference values and development of a model. Br J Anaesth 2023;130:585-94. DOI [10.1016/j.bja.2023.01.024](https://doi.org/10.1016/j.bja.2023.01.024), PMID 36858885
- `vo2review`: Human fetal VO2 estimates as quoted in Cetin I et al., 'The hypoxic fetus as a patient: adaptations to the intrauterine environment' (Univ. Milan): Bonds 1986 calorimetry 6.8 mL/min/kg; Acharya & Sitras umbilical uptake 0.29 mmol/min/kg; Radaelli 0.24 mmol/min/kg; fetal lamb (Philipps) 8.1 mL/min/kg
- `wassink2014`: Wassink G et al. Does maturity affect cephalic perfusion and T/QRS ratio during prolonged umbilical cord occlusion in fetal sheep? Obstet Gynecol Int 2014:314159 (ovine). DOI [10.1155/2014/314159](https://doi.org/10.1155/2014/314159), PMID 24693290
- `zhang2016`: Zhang J et al. Evaluation of right ventricular function in fetal hypoplastic left heart syndrome using STIC (151 normal controls, mean 30.2 wk). Cardiovasc Ultrasound 2016;14:12. DOI [10.1186/s12947-016-0056-5](https://doi.org/10.1186/s12947-016-0056-5), PMID 27066831
