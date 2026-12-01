# Fetus at 30 weeks: reference values

Reference values for validating `fetus_30wk`: a healthy human fetus **in utero at 30+0 weeks, 1.35 kg**, appropriate for
gestational age, singleton, not in labour, the mother at rest. Compiled 2026-12-01 with the author, one group at a time, on the
same route as [Fetus24wkReference](./Fetus24wkReference.md).

The machine-readable version is [`scripts/reference/fetus_30wk.json`](../scripts/reference/fetus_30wk.json), built (with this
page) by `scripts/reference/_build_fetus_reference.py` and read by
`scripts/probe_term_reference.mjs fetus_30wk --ref scripts/reference/fetus_30wk.json`. Per-kg values use 1.35 kg.
How the fetal scenarios are built: [fetal_circulation](./fetal_circulation.md).

## Rule: the hybrid route

Each target records its route in the notes:

- **H (hybrid):** the term-fetus value (the author-agreed `fetus_term` reference of 2026-10-19) × the change between 30 and
  40 weeks measured **within one study** (the derived-scenario rule of [TermTransitionReference](./TermTransitionReference.md)).
  The cordocentesis gases come from Siggaard-Andersen's synthesis, whose Table 1 lists week 30 and week 40 (the term anchors are
  its week-40 column) — at 30 weeks the hybrid route returns its week-30 values directly.
- **A (absolute):** a 30-week value where no study covers both ages, or where the term anchor came from the same study.
- **I (identity):** fixed by the model's flow balance: LV output = foramen + lungs, duct = RV output − lungs, umbilical
  flow = placental share × combined output.
- **D (derived):** computed from other targets (stroke volumes, ventricular volumes, saturations by mixing or by Fick).

Sheep data are allowed where no human value exists (grade "C ovine"): no arterial pressure has ever been measured in a
human fetus.

## Decisions (author, 2026-12-01)

- **Weight 1.35 kg** (the Fenton 2013 50th centile, estimated from the 10th–90th table; see the weight row).
- **Base:** built from `term_neonate_72h` (the validated baseline) by the same fetal transform as `fetus_24wk`.
- **The mother is a fixed blood pool** (`Placenta` → `PL_MAT`) whose composition is the blood leaving the intervillous space of
  the calibrated `adult_female_pregnant_30wk` (pO2 43, pCO2 36, pH 7.39, SO2 79 %, Hb 11.9 g/dL, P50 26.8). The pool does not respond to the fetus.
- **Mean arterial pressure 39 mmHg** (term 50 × the lamb ratio 0.78).
- **Placental share 38 %** of combined output (Kiserud's one third before 32 weeks, the plateau rule of 24 weeks), umbilical flow 170 mL/kg/min.
- **VO2 5.6 mL/kg/min** (per kg constant with gestation); the umbilical artery target follows from the Fick balance (~70 %).
- **Reference only:** heart Doppler indices (E/A, Tei index, valve and duct peak velocities), ductus venosus shunting, fetal
  urine, creatinine, GFR, cystatin C, length, head circumference, placental weight, lung liquid, the placental heat-loss share.
  No fetal breathing movements.

## Fetal features and how the model represents them

As at 24 weeks ([Fetus24wkReference](./Fetus24wkReference.md#fetal-features-and-how-the-model-represents-them)): duct and
foramen right-to-left with only IVC blood crossing, split right atrium, intrapulmonary shunts closed, lungs without air, amniotic
environment with all heat leaving through the skin (the placenta carries no heat), no ductus venosus.

## Known tensions

- **Umbilical artery: Fick against Siggaard-Andersen.** Siggaard's week-30 umbilical artery is 64 % (veno-arterial O2 difference 1.8 mmol/L);
  with VO2 5.6 and umbilical flow 170 mL/kg/min the Fick balance closes at ~70 %. The Fick value is the target (as at 24 weeks); Siggaard's lies
  inside the range.
- **P50.** The SO2 targets are computed at P50 18.6 (term 20 × Siggaard's within-study ratio), not at Siggaard's own 20.3, so the umbilical
  vein reads 88 % at his pO2 of 40 (his table: 85 %).
- **Placental share.** Kiserud's fraction steps from one third to one fifth at 32 weeks; 30 weeks sits just before the step.


## Haemodynamics

| Variable | Unit | Reference | Range | Grade | Sources | Notes |
|---|---|---|---|---|---|---|
| Heart rate (CTG baseline) (`hr`) | bpm | 142 | 130–155 | B | Term-fetus anchor: the author-agreed fetus_term reference values (40+0 wk, 3; [Amorim-Costa C et al](https://doi.org/10.1016/j.ejogrb.2016.01.036) | [H] Term 136 + the within-study fall: Amorim-Costa 2016 (9701 CTGs) baseline falls 9 bpm from 24 to 40 wk; 30 wk interpolated linearly on that fall (the abstract gives the total only). |
| Mean arterial pressure (`map`) | mmHg | 39 | 33–45 | C ovine | Term-fetus anchor: the author-agreed fetus_term reference values (40+0 wk, 3; Rudolph AM | [H] Term 50 x 0.78: fetal lamb MAP rises linearly from 25-30 mmHg at ~60 d to 55-60 near term (Rudolph ch. 1); 30/40 = 0.75 of gestation = lamb ~110 d -> 45.1/57.5. The same route as 24 wk. No human fetal arterial pressure exists. |
| Systolic arterial pressure (`sbp`) | mmHg | 49 |  | C ovine | Term-fetus anchor: the author-agreed fetus_term reference values (40+0 wk, 3; Rudolph AM | [H] MAP 39 + 2/3 of PP 16. |
| Diastolic arterial pressure (`dbp`) | mmHg | 34 |  | C ovine | Term-fetus anchor: the author-agreed fetus_term reference values (40+0 wk, 3; Rudolph AM | [H] MAP 39 - PP 16 / 3. |
| Pulse pressure (`pp`) | mmHg | 16 |  | C ovine | Term-fetus anchor: the author-agreed fetus_term reference values (40+0 wk, 3; Rudolph AM | [H] Term 20 x 0.78 (same lamb ratio as MAP). |
| PA minus aorta, mean pressure (`pa_ao`) | mmHg | 0 | 0–2 | B | [Johnson P, Maxwell DJ, Tynan MJ, Allan LD](https://doi.org/10.1136/heart.84.1.59); Rudolph AM | [A] Wide-open duct: no LV-RV pressure difference in direct human measurements 16-29 wk (Johnson 2000); aorta = PA in fetal lambs from ~60 d to near term (Rudolph). |
| Atrial (central venous) pressure (`cvp`) | mmHg | 3 | 1–5 | C | [Johnson P, Maxwell DJ, Tynan MJ, Allan LD](https://doi.org/10.1136/heart.84.1.59); Rudolph AM | [A] As 24 wk: Johnson 2000 atrial pressures equal and constant 16-29 wk; fetal lamb RA 2-3, LA 1-2 lower through gestation (Rudolph). Relative to amniotic pressure. |

## Heart

| Variable | Unit | Reference | Range | Grade | Sources | Notes |
|---|---|---|---|---|---|---|
| LV stroke volume (`lv_sv`) | mL/kg | 1.3 | 1.04–1.56 | C | [Mielke G, Benda N](https://doi.org/10.1161/01.cir.103.12.1662) | [D] CVO 450 x LV 41 % / HR 142. |
| RV stroke volume (`rv_sv`) | mL/kg | 1.84 | 1.47–2.21 | C | [Mielke G, Benda N](https://doi.org/10.1161/01.cir.103.12.1662) | [D] CVO 450 x RV 58 % / HR 142. |
| LV ejection fraction (`lv_ef`) | % | 70 | 60–78 | C | Term-fetus anchor: the author-agreed fetus_term reference values (40+0 wk, 3; [Hamill N et al](https://doi.org/10.1016/j.ajog.2011.02.028); [Simioni C et al](https://doi.org/10.5935/1678-9741.20120058); [Esh-Broder E et al](https://doi.org/10.1002/uog.1059) | [H] As term (ratio 1.0): 4D-echo shows no clear GA trend; method-dependent and the LV/RV order differs between studies. |
| RV ejection fraction (`rv_ef`) | % | 62 | 55–70 | C | Term-fetus anchor: the author-agreed fetus_term reference values (40+0 wk, 3; [Zhang J et al](https://doi.org/10.1186/s12947-016-0056-5); [Hamill N et al](https://doi.org/10.1016/j.ajog.2011.02.028) | [H] As term (ratio 1.0). Zhang 2016 controls at a mean of 30.2 wk. |
| LV end-diastolic volume (`lv_edv`) | mL/kg | 1.86 | 1.39–2.32 | C | [Hamill N et al](https://doi.org/10.1016/j.ajog.2011.02.028) | [D] LV SV / EF 0.70 (+/-25 %). |
| LV end-systolic volume (`lv_esv`) | mL/kg | 0.56 | 0.42–0.7 | C | [Hamill N et al](https://doi.org/10.1016/j.ajog.2011.02.028) | [D] EDV - SV (+/-25 %). |
| RV end-diastolic volume (`rv_edv`) | mL/kg | 2.97 | 2.23–3.71 | C | [Zhang J et al](https://doi.org/10.1186/s12947-016-0056-5) | [D] RV SV / EF 0.62 (+/-25 %). |
| RV end-systolic volume (`rv_esv`) | mL/kg | 1.13 | 0.85–1.41 | C | [Zhang J et al](https://doi.org/10.1186/s12947-016-0056-5) | [D] EDV - SV (+/-25 %). |
| TAPSE (`rv_tapse`) | mm | 6.1 | 4.5–7.7 | B | [Messing B et al](https://doi.org/10.1002/uog.12375) | [A] Messing 2013: 3.6 mm at 21 wk + 0.28 mm/wk (the term anchor 8.7 is from the same study). |
| Mitral E/A ratio (`mv_ea`) | - |  |  | - |  | [A] Reference only: value still to be sourced from a fetal GA series; fetal filling is A-wave dominant (E/A < 1). |
| Tricuspid E/A ratio (`tv_ea`) | - |  |  | - |  | [A] Reference only: value still to be sourced from a fetal GA series; fetal filling is A-wave dominant (E/A < 1). |
| LV myocardial performance (Tei) index (`lv_mpi`) | - |  |  | - |  | [A] Reference only: value still to be sourced from a fetal GA series; fetal filling is A-wave dominant (E/A < 1). |
| Aortic valve peak velocity (`av_vpeak`) | m/s |  |  | - |  | [A] Reference only: value still to be sourced from a fetal GA series; fetal filling is A-wave dominant (E/A < 1). |
| Pulmonary valve peak velocity (`pv_vpeak`) | m/s |  |  | - |  | [A] Reference only: value still to be sourced from a fetal GA series; fetal filling is A-wave dominant (E/A < 1). |

## Flows and their distribution

| Variable | Unit | Reference | Range | Grade | Sources | Notes |
|---|---|---|---|---|---|---|
| Combined ventricular output (`cvo`) | mL/kg/min | 450 | 350–550 | A/B | Term-fetus anchor: the author-agreed fetus_term reference values (40+0 wk, 3; [Mielke G, Benda N](https://doi.org/10.1161/01.cir.103.12.1662); [Kiserud T et al](https://doi.org/10.1002/uog.2832) | [H] Term 450 x 1.0: CVO per kg flat with GA (Mielke 2001 425, 13-41 wk; Kiserud 2006 400, 18-41 wk). |
| RV share of combined output (`rv_share`) | % | 58 | 55–62 | A | Term-fetus anchor: the author-agreed fetus_term reference values (40+0 wk, 3; [Mielke G, Benda N](https://doi.org/10.1161/01.cir.103.12.1662); [Rasanen J et al](https://doi.org/10.1161/01.cir.94.5.1068) | [H] Term 58 x 1.0: RV/LV 1.42, not GA-dependent (Mielke 2001). |
| Pulmonary blood flow, share of CVO (`lung_share`) | % | 18 | 11–25 | B | Term-fetus anchor: the author-agreed fetus_term reference values (40+0 wk, 3; [Rasanen J et al](https://doi.org/10.1161/01.cir.94.5.1068); [Mielke G, Benda N](https://doi.org/10.1161/01.cir.103.12.1662) | [H] Term 18 x 1.0: Rasanen 1996 lungs 13 % at 20 wk -> 25 % at 30 wk and unchanged after 30 wk, so the within-study ratio to term is 1. The range spans Mielke 11 % (all GA) to Rasanen 25 %. |
| Foramen ovale flow (R->L), share of CVO (`fo_share`) | % | 24 | 18–30 | B | [Mielke G, Benda N](https://doi.org/10.1161/01.cir.103.12.1662); [Rasanen J et al](https://doi.org/10.1161/01.cir.94.5.1068) | [I] Identity LV 42 - lungs 18. Rasanen: foramen 18 % after 30 wk (with lungs 25 %) sets the lower edge; Mielke 33 %. |
| Ductus arteriosus flow (PA->Ao), share of CVO (`da_share`) | % | 40 | 34–46 | B | [Mielke G, Benda N](https://doi.org/10.1161/01.cir.103.12.1662); [Rasanen J et al](https://doi.org/10.1161/01.cir.94.5.1068) | [I] Identity RV 58 - lungs 18; Mielke 46 %, Rasanen: DA share unchanged with GA. |
| Placental (umbilical) share of CVO (`placental_share`) | % | 38 | 30–45 | B | Term-fetus anchor: the author-agreed fetus_term reference values (40+0 wk, 3; [Kiserud T et al](https://doi.org/10.1002/uog.2832); [Prsa M et al](https://doi.org/10.1161/CIRCIMAGING.113.001859) | [H] Term 25 x 1.57: Kiserud 2006 one third of CVO through most of the second half (before 32 wk), one fifth after 32 wk (33/21): the plateau rule of 24 wk (author's choice 2026-12-01). |
| Umbilical vein flow (`uv_flow`) | mL/kg/min | 170 | 130–210 | A/B | [Kiserud T et al](https://doi.org/10.1002/uog.2832); [Acharya G et al](https://doi.org/10.1002/pd.1091) | [I] 38 % x 450. Acharya 2005 (longitudinal): UV flow per kg falls toward term. |
| SVC flow, share of CVO (`svc_share`) | % | 30 | 20–40 | C | Term-fetus anchor: the author-agreed fetus_term reference values (40+0 wk, 3; [Sun L et al](https://doi.org/10.1161/CIRCULATIONAHA.114.013051); [Prsa M et al](https://doi.org/10.1161/CIRCIMAGING.113.001859) | [H] As term (ratio 1.0, no within-study series): fetal MRI exists only after 30 wk. |
| Descending aorta flow, share of CVO (`dao_share`) | % | 49 | 40–58 | C | [Prsa M et al](https://doi.org/10.1161/CIRCIMAGING.113.001859); [Mielke G, Benda N](https://doi.org/10.1161/01.cir.103.12.1662) | [I] Identity (author 2026-12-01): CVO - lungs 18 - upper body (SVC) 30 - coronary ~3. Includes the umbilical arteries; Prsa 2014 term MRI: about half of CVO. |
| Cerebral blood flow (`cbf`) | mL/kg/min | 100 | 75–125 | C | [Sun L et al](https://doi.org/10.1161/CIRCULATIONAHA.114.013051) | [D] ~75 % of SVC flow (0.75 x 0.30 x 450), as at term. |
| Ductus venosus shunt fraction of UV flow (`dv_share`) | % |  |  | B | [Kiserud T et al](https://doi.org/10.1002/uog.2784) | [A] Reference only: DV shunting is higher at mid-gestation and falls after 28-32 wk; value not sourced. |

## Shunts

| Variable | Unit | Reference | Range | Grade | Sources | Notes |
|---|---|---|---|---|---|---|
| Duct flow PA->Ao, share of the duct's flow volume (`da_rtl`) | % | 100 | 95–100 | B | Rudolph AM; [Mielke G, Benda N](https://doi.org/10.1046/j.1469-0705.2000.00082.x) | [A] Fetal duct: right-to-left (PA -> descending aorta) through the whole cycle, measured by volume. |
| Foramen flow R->L, share of the foramen's flow volume (`fo_rtl`) | % | 100 | 95–100 | B | Rudolph AM | [A] Fetal foramen: right-to-left only; the flap (septum primum) closes against the septum secundum when LA pressure rises (Rudolph ch. 1). Measured by volume: left-to-right < 5 % of the foramen volume. |
| Aortic isthmus: forward flow through systole (`isthmus_forward`) | - |  |  | B | [Chabaneix J et al](https://doi.org/10.1002/uog.13345) | [A] Reference only (qualitative): from ~28 wk the end-systolic reversal from RV dominance appears in the isthmus (isthmic systolic index ~0 at 30-31 wk, Chabaneix 2014). |
| Duct peak systolic velocity (`pda_v_peak`) | m/s |  |  | - | [Mielke G, Benda N](https://doi.org/10.1046/j.1469-0705.2000.00082.x) | [A] Reference only: Mielke & Benda 2000 has GA tables (not in the abstract); value still to be added. |
| Ductus arteriosus diameter (anatomy) (`pda_diam`) | mm | 3 | 2.6–3.5 | B | Szpinda M, ductus arteriosus morphometry regression (diameter 0 | [A] Reference only: Szpinda 0.2072 + 0.0935 x 30. In the model the duct size is the lever for PA = Ao. |
| Foramen ovale diameter (`fo_diam`) | mm |  |  | C | [Phillipos EZ et al](https://doi.org/10.1016/s0894-7317(14)80396-9) | [A] Reference only: grows linearly with GA (numbers not in the abstract). |

## Gases and saturations

| Variable | Unit | Reference | Range | Grade | Sources | Notes |
|---|---|---|---|---|---|---|
| Umbilical vein pO2 (`uv_po2`) | mmHg | 40 | 34–46 | B | Siggaard-Andersen O, Huch R; [Soothill PW et al](https://doi.org/10.1159/000262264); [Nicolaides KH, Economides DL, Soothill PW](https://doi.org/10.1016/0002-9378(89)90770-9); Maternal side: the calibrated adult_female_pregnant_30wk scenario (docs/PregnancyReference | [H] 5.30 kPa (39.8 mmHg). Siggaard-Andersen 1995 Table 1, week 30 (cordocentesis synthesis); the term anchors are its week-40 column, so the hybrid route returns the week-30 value. Below the maternal pool (43): near-equilibrium at 30 wk (Siggaard placental venous 40.5). |
| Umbilical vein SO2 (`uv_so2`) | % | 88 | 82–93 | B | Siggaard-Andersen O, Huch R | [D] From pO2 40 at P50 18.6 (Siggaard's 85.3 is at his P50 20.3; revised with group 5, author 2026-12-01). |
| Umbilical vein pCO2 (`uv_pco2`) | mmHg | 35.6 | 32–40 | B | Siggaard-Andersen O, Huch R; [Nicolaides KH, Economides DL, Soothill PW](https://doi.org/10.1016/0002-9378(89)90770-9); Maternal side: the calibrated adult_female_pregnant_30wk scenario (docs/PregnancyReference | [H] 4.75 kPa. Siggaard-Andersen 1995 Table 1, week 30 (cordocentesis synthesis); the term anchors are its week-40 column, so the hybrid route returns the week-30 value. = maternal pool 36.0. |
| Umbilical vein pH (`uv_ph`) | - | 7.4 | 7.36–7.44 | B | Siggaard-Andersen O, Huch R; [Nicolaides KH, Economides DL, Soothill PW](https://doi.org/10.1016/0002-9378(89)90770-9) | [H] Siggaard-Andersen 1995 Table 1, week 30 (cordocentesis synthesis); the term anchors are its week-40 column, so the hybrid route returns the week-30 value. |
| Umbilical vein base excess (`uv_be`) | mmol/L | -2.4 | -5–0 | B | Siggaard-Andersen O, Huch R; [Soothill PW et al](https://doi.org/10.1159/000262264) | [A] Siggaard-Andersen Table 1 (-2.4 at week 30, -2.3 at week 40). |
| Umbilical artery SO2 (`ua_so2`) | % | 70 | 62–78 | B/C | Siggaard-Andersen O, Huch R; [Nicolaides KH, Economides DL, Soothill PW](https://doi.org/10.1016/0002-9378(89)90770-9); [Radaelli T et al](https://doi.org/10.3109/14767058.2011.566948) | [H] Fick closure (author's choice 2026-12-01, as at 24 wk): VO2 5.6 mL/kg/min = 0.25 mmol/kg/min over UV flow 170 mL/kg/min at Hb 13.7 g/dL -> UV-UA gap ~17.5 points from UV 88. Siggaard week 30: 64 (his veno-arterial O2 difference of 1.8 mmol/L would need VO2 ~6.9 at this flow). |
| Umbilical artery pO2 (`ua_po2`) | mmHg | 26.6 | 22–32 | B/C | Siggaard-Andersen O, Huch R; [Nicolaides KH, Economides DL, Soothill PW](https://doi.org/10.1016/0002-9378(89)90770-9) | [H] 3.55 kPa. Siggaard-Andersen 1995 Table 1, week 30 (cordocentesis synthesis); the term anchors are its week-40 column, so the hybrid route returns the week-30 value. |
| Umbilical artery pCO2 (`ua_pco2`) | mmHg | 41 | 37–46 | B/C | Siggaard-Andersen O, Huch R; [Nicolaides KH, Economides DL, Soothill PW](https://doi.org/10.1016/0002-9378(89)90770-9) | [H] 5.46 kPa. Siggaard-Andersen 1995 Table 1, week 30 (cordocentesis synthesis); the term anchors are its week-40 column, so the hybrid route returns the week-30 value. |
| Umbilical artery pH (`ua_ph`) | - | 7.37 | 7.33–7.41 | B/C | Siggaard-Andersen O, Huch R; [Nicolaides KH, Economides DL, Soothill PW](https://doi.org/10.1016/0002-9378(89)90770-9) | [H] Siggaard-Andersen 1995 Table 1, week 30 (cordocentesis synthesis); the term anchors are its week-40 column, so the hybrid route returns the week-30 value. |
| UA minus UV pCO2 (`uv_ua_pco2`) | mmHg | 5.4 | 3–9 | B | Siggaard-Andersen O, Huch R | [A] Siggaard-Andersen: ~5 mmHg at every GA. |
| Ascending aorta (pre-ductal) SO2 (`aa_so2`) | % | 74 | 66–82 | C | Rudolph AM; Siggaard-Andersen O, Huch R | [D] Umbilical artery + 4: pre-ductal above post-ductal (the duct carries SVC-rich RV blood); fetal lamb AA 65 against DAo ~60 (Rudolph). |
| SVC SO2 (`svc_so2`) | % | 61 | 53–68 | C | Rudolph AM; Siggaard-Andersen O, Huch R; [Sun L et al](https://doi.org/10.1161/CIRCULATIONAHA.114.013051) | [D] Fick, as at 24 wk: head and arms take ~65 % of VO2 5.6 (Sun 2015) from an SVC flow of ~30 % of CVO 450 at Hb 13.7 -> AA - SVC ~13. |
| Thoracic IVC SO2 (`ivc_so2`) | % | 76 | 68–84 | C | Rudolph AM | [D] Mix of umbilical vein (38 % of CVO, 88 %) and lower-body venous return (30 %, ~60 %). |
| Descending aorta SO2 (`dao_so2`) | % | 70 | 62–78 | B/C | Siggaard-Andersen O, Huch R | [D] = umbilical artery. |
| Hb-O2 P50 (standard) (`p50`) | mmHg | 18.6 | 17.6–19.6 | B | Siggaard-Andersen O, Huch R; [De Halleux V et al](https://doi.org/10.1053/sper.2002.37313) | [H] Term 20 x Siggaard ratio 2.7/2.9 kPa (week 30/40); continues from 18.5 at 25 wk (De Halleux 2002). |

## Maternal pool (model inputs, not targets)

| Variable | Unit | Reference | Range | Grade | Sources | Notes |
|---|---|---|---|---|---|---|
| Maternal pool pO2 (`mat_po2`) | mmHg | 43.1 |  | C | Maternal side: the calibrated adult_female_pregnant_30wk scenario (docs/PregnancyReference | [A] Input, not a target: the fixed maternal pool is the blood leaving the intervillous space of adult_female_pregnant_30wk (a venous equilibrator: the umbilical vein approaches it). Intervillous outflow (maternal artery 101 / 31.5 / 7.44 for pO2 / pCO2 / pH). |
| Maternal pool pCO2 (`mat_pco2`) | mmHg | 36 |  | C | Maternal side: the calibrated adult_female_pregnant_30wk scenario (docs/PregnancyReference | [A] Input, not a target: the fixed maternal pool is the blood leaving the intervillous space of adult_female_pregnant_30wk (a venous equilibrator: the umbilical vein approaches it).  |
| Maternal pool pH (`mat_ph`) | - | 7.39 |  | C | Maternal side: the calibrated adult_female_pregnant_30wk scenario (docs/PregnancyReference | [A] Input, not a target: the fixed maternal pool is the blood leaving the intervillous space of adult_female_pregnant_30wk (a venous equilibrator: the umbilical vein approaches it).  |
| Maternal pool SO2 (`mat_so2`) | % | 78.7 |  | C | Maternal side: the calibrated adult_female_pregnant_30wk scenario (docs/PregnancyReference | [A] Input, not a target: the fixed maternal pool is the blood leaving the intervillous space of adult_female_pregnant_30wk (a venous equilibrator: the umbilical vein approaches it).  |
| Maternal pool O2 content (Placenta.mat_to2) (`mat_to2`) | mmol/L | 5.72 |  | C | Maternal side: the calibrated adult_female_pregnant_30wk scenario (docs/PregnancyReference | [A] Input, not a target: the fixed maternal pool is the blood leaving the intervillous space of adult_female_pregnant_30wk (a venous equilibrator: the umbilical vein approaches it). Model input. |
| Maternal pool CO2 content (Placenta.mat_tco2) (`mat_tco2`) | mmol/L | 23.29 |  | C | Maternal side: the calibrated adult_female_pregnant_30wk scenario (docs/PregnancyReference | [A] Input, not a target: the fixed maternal pool is the blood leaving the intervillous space of adult_female_pregnant_30wk (a venous equilibrator: the umbilical vein approaches it). Model input. |
| Maternal Hb (`mat_hb`) | g/dL | 11.9 |  | C | Maternal side: the calibrated adult_female_pregnant_30wk scenario (docs/PregnancyReference | [A] Input, not a target: the fixed maternal pool is the blood leaving the intervillous space of adult_female_pregnant_30wk (a venous equilibrator: the umbilical vein approaches it). PL_MAT haemoglobin 7.36 mmol/L. |
| Maternal P50 (`mat_p50`) | mmHg | 26.8 |  | C | Maternal side: the calibrated adult_female_pregnant_30wk scenario (docs/PregnancyReference | [A] Input, not a target: the fixed maternal pool is the blood leaving the intervillous space of adult_female_pregnant_30wk (a venous equilibrator: the umbilical vein approaches it). PL_MAT P50. |

## Blood

| Variable | Unit | Reference | Range | Grade | Sources | Notes |
|---|---|---|---|---|---|---|
| Hemoglobin (`hb`) | g/dL | 13.7 | 11.7–15.7 | B | Term-fetus anchor: the author-agreed fetus_term reference values (40+0 wk, 3; Siggaard-Andersen O, Huch R; Nicolaides KH et al | [H] Term 15 x Siggaard ratio 8.4/9.2 mmol/L (week 30/40); Nicolaides 1988 ~13.6 at 30 wk. |
| Hematocrit (`hct`) | % | 41 | 35–47 | C | Nicolaides KH et al | [D] Hb / MCHC ~33.5. |
| Fetal haemoglobin fraction (`hbf`) | % | 93 | 88–97 | B | Term-fetus anchor: the author-agreed fetus_term reference values (40+0 wk, 3; Siggaard-Andersen O, Huch R | [H] Term 80 x Siggaard ratio 0.93/0.80 (week 30/40). |
| Fetoplacental blood volume (`bv_fetoplacental`) | mL/kg | 114 | 95–135 | C | [MacGregor SN et al](https://doi.org/10.1016/0002-9378(88)90581-9); Term-fetus anchor: the author-agreed fetus_term reference values (40+0 wk, 3 | [D] Between 24 wk (120) and the term anchor (105): per kg falls with GA (MacGregor 1988; the abstract gives only the mean 94). |
| Fetal body blood volume (`bv_body`) | mL/kg | 83 |  | C | [MacGregor SN et al](https://doi.org/10.1016/0002-9378(88)90581-9) | [D] 73 % of 114. |
| Placental share of fetoplacental blood (`bv_placental_fraction`) | % | 27 | 20–35 | C | [MacGregor SN et al](https://doi.org/10.1016/0002-9378(88)90581-9); Term-fetus anchor: the author-agreed fetus_term reference values (40+0 wk, 3 | [D] Between 24 wk (30) and the term anchor (22). |

## Metabolism and temperature

| Variable | Unit | Reference | Range | Grade | Sources | Notes |
|---|---|---|---|---|---|---|
| Oxygen consumption (umbilical uptake) (`vo2`) | mL/kg/min | 5.6 | 4.5–7 | B/C | [Radaelli T et al](https://doi.org/10.3109/14767058.2011.566948); [Carter AM](https://doi.org/10.1002/cphy.c140073); Human fetal VO2 estimates as quoted in Cetin I et al | [H] Human term umbilical uptake 0.25 +/- 0.12 mmol/kg/min (Radaelli 2012) x 1.0: per kg constant with fetal mass/GA (Carter 2015). The VO2 of the Fick closures (UA, SVC). |
| Respiratory quotient (`rq`) | - | 0.95 | 0.85–1 | C ovine | Human fetal VO2 estimates as quoted in Cetin I et al | [A] Fetal lamb: glucose + lactate + amino-acid oxidation. |
| Plasma glucose (UV) (`glucose`) | mmol/L | 4.1 | 3.5–4.7 | B/C | [Marconi AM et al](https://doi.org/10.1016/0029-7844(96)00048-8); [Economides DL, Nicolaides KH](https://doi.org/10.1016/0002-9378(89)90453-5); Maternal side: the calibrated adult_female_pregnant_30wk scenario (docs/PregnancyReference | [H] Mother 4.8 - gradient ~0.7: Marconi 1996, fetal glucose falls and the maternal-fetal gradient rises with GA (0.5 at 24 wk, ~1.0 at term), interpolated. |
| Lactate (`lactate`) | mmol/L | 1 | 0.6–1.6 | C | [Nicolaides KH, Economides DL, Soothill PW](https://doi.org/10.1016/0002-9378(89)90770-9); [Soothill PW et al](https://doi.org/10.1159/000262264) | [A] Stable across GA in AGA fetuses; cord lactate at birth is a labour value. |
| Core temperature (`temp`) | degC | 37.3 | 37.1–37.6 | B | Asakura H; Maternal side: the calibrated adult_female_pregnant_30wk scenario (docs/PregnancyReference | [H] Mother (~37.0 in her model) + ~0.4 degC. |
| Fetal minus maternal temperature (`temp_gradient`) | degC | 0.4 | 0.3–0.6 | B | Asakura H | [A] Human ~0.3-0.5, ovine ~0.5. MODEL LIMITATION: the placenta carries no heat (PL_MAT is fixed composition), so all heat leaves through the skin. |
| Heat loss via the placenta (`heat_placenta`) | % of total | 85 |  | C ovine | Asakura H | [A] Reference only: ~85 % via umbilical blood, ~15 % via skin to amniotic fluid (lamb). |

## Kidneys

| Variable | Unit | Reference | Range | Grade | Sources | Notes |
|---|---|---|---|---|---|---|
| Fetal urine production (`urine`) | mL/kg/h | 15 | 9–22 | B | [Touboul C et al](https://doi.org/10.1016/j.ajog.2007.12.012); [Rabinowitz R et al](https://doi.org/10.1016/0002-9378(89)90679-0) | [A] Reference only. Touboul 2008 22.2 mL/h at 30 wk = 16.4 mL/kg/h; Rabinowitz 1989 about half of Touboul near term (5 -> 51 mL/h, 20-40 wk). |
| Plasma creatinine (`creatinine`) | umol/L | 45 | 35–60 | C | Moniz CF et al | [A] Reference only: equilibrates with the mother across the placenta. |
| GFR (`gfr`) | mL/min/1.73m2 |  |  | - |  | [A] Reference only: not measurable in the fetus. |
| Cystatin C (`cystatin_c`) | mg/L | 1.66 | 1.26–2.06 | B | [Bökenkamp A et al](https://doi.org/10.1067/mob.2001.115283) | [A] Reference only; GA-independent, does not cross the placenta. |

## Body

| Variable | Unit | Reference | Range | Grade | Sources | Notes |
|---|---|---|---|---|---|---|
| Weight (`weight`) | kg | 1.35 |  | B | [Fenton TR, Kim JH](https://doi.org/10.1186/1471-2431-13-59); Fenton TR | [A] Author's choice 2026-12-01: the Fenton 2013 50th centile estimated from the 10th-90th table (geometric mean of the 10th and 90th, girls and boys averaged, corrected by the factor that gives the published 651 g at 24 wk): ~1.33 kg (10th-90th girls 977-1772 g, boys 1044-1846 g). |
| Crown-heel length (`length`) | cm |  |  | B | [Fenton TR, Kim JH](https://doi.org/10.1186/1471-2431-13-59) | [A] Reference only: the exact Fenton 50th was not available (only the 3rd/10th/90th weight table). |
| Head circumference (`head_circ`) | cm |  |  | B | [Fenton TR, Kim JH](https://doi.org/10.1186/1471-2431-13-59) | [A] Reference only: the exact Fenton 50th was not available. |
| Placental weight (`placenta_weight`) | g | 290 |  | C | Term-fetus anchor: the author-agreed fetus_term reference values (40+0 wk, 3 | [D] Placenta:fetus ratio between 0.26 at 24 wk and 0.14 at term (500 g / 3.545 kg). |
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
- `fentontable`: Fenton TR. Table for the assignment of size for gestational age at birth (3rd, 10th and 90th centiles by week, girls and boys, from the 2013 Fenton preterm growth chart), University of Calgary (TableForTheAssignmentOfSizeForGestationalAgeAtBirth_v3a)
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
- `pregnant30`: Maternal side: the calibrated adult_female_pregnant_30wk scenario (docs/PregnancyReference.md), intervillous outflow PL_IVS after a 30 s run
- `prsa2014`: Prsa M et al. Reference ranges of blood flow in the major vessels of the normal human fetal circulation at term by phase-contrast MRI. Circ Cardiovasc Imaging 2014;7:663-70. DOI [10.1161/CIRCIMAGING.113.001859](https://doi.org/10.1161/CIRCIMAGING.113.001859), PMID 24874055
- `rabinowitz1989`: Rabinowitz R et al. Measurement of fetal urine production in normal pregnancy by real-time ultrasonography. Am J Obstet Gynecol 1989;161:1264-6. DOI [10.1016/0002-9378(89)90679-0](https://doi.org/10.1016/0002-9378(89)90679-0), PMID 2686448
- `radaelli2012`: Radaelli T et al. Estimation of fetal oxygen uptake in human term pregnancies (26 term pregnancies, umbilical flow x uv-ua O2 content). J Matern Fetal Neonatal Med 2012;25:174-9. DOI [10.3109/14767058.2011.566948](https://doi.org/10.3109/14767058.2011.566948), PMID 21473676
- `rasanen1996`: Rasanen J et al. Role of the pulmonary circulation in the distribution of human fetal cardiac output during the second half of pregnancy (63 fetuses). Circulation 1996;94:1068-73. DOI [10.1161/01.cir.94.5.1068](https://doi.org/10.1161/01.cir.94.5.1068), PMID 8790048
- `rudolph`: Rudolph AM. Congenital Diseases of the Heart: Clinical-Physiological Considerations, 3rd ed. Wiley-Blackwell 2009, ch. 1 (fetal lamb pressures, gases, saturations)
- `siggaard1995`: Siggaard-Andersen O, Huch R. The oxygen status of fetal blood. Acta Anaesthesiol Scand 1995;39 Suppl 107:129-35 (synthesis of cordocentesis data, weeks 30 and 40; http://www.siggaard-andersen.dk/FetalBlood.pdf)
- `simioni2012`: Simioni C et al. Fetal cardiac output and ejection fraction by STIC: male vs female fetuses. Rev Bras Cir Cardiovasc 2012;27:275-82. DOI [10.5935/1678-9741.20120058](https://doi.org/10.5935/1678-9741.20120058), PMID 22996979
- `soothill1986`: Soothill PW et al. Effect of gestational age on fetal and intervillous blood gas and acid-base values in human pregnancy. Fetal Ther 1986;1:168-75. DOI [10.1159/000262264](https://doi.org/10.1159/000262264), PMID 3454532
- `sun2015`: Sun L et al. Reduced fetal cerebral oxygen consumption is associated with smaller brain size in fetuses with congenital heart disease (30 normal controls at 36 wk). Circulation 2015;131:1313-23. DOI [10.1161/CIRCULATIONAHA.114.013051](https://doi.org/10.1161/CIRCULATIONAHA.114.013051), PMID 25762062
- `szpinda`: Szpinda M, ductus arteriosus morphometry regression (diameter 0.2072 + 0.0935 x GA mm), as quoted in component_models/Pda.js
- `touboul2008`: Touboul C et al. Normal fetal urine production rate estimated with 3D ultrasonography (VOCAL). Am J Obstet Gynecol 2008;199:57.e1-5. DOI [10.1016/j.ajog.2007.12.012](https://doi.org/10.1016/j.ajog.2007.12.012), PMID 18295175
- `vo2review`: Human fetal VO2 estimates as quoted in Cetin I et al., 'The hypoxic fetus as a patient: adaptations to the intrauterine environment' (Univ. Milan): Bonds 1986 calorimetry 6.8 mL/min/kg; Acharya & Sitras umbilical uptake 0.29 mmol/min/kg; Radaelli 0.24 mmol/min/kg; fetal lamb (Philipps) 8.1 mL/min/kg
- `zhang2016`: Zhang J et al. Evaluation of right ventricular function in fetal hypoplastic left heart syndrome using STIC (151 normal controls, mean 30.2 wk). Cardiovasc Ultrasound 2016;14:12. DOI [10.1186/s12947-016-0056-5](https://doi.org/10.1186/s12947-016-0056-5), PMID 27066831
