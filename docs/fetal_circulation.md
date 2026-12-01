# Fetal circulation: `fetus_24wk`

`fetus_24wk` is a healthy human fetus **in utero at 24+0 weeks, 0.65 kg**, not in labour. The placenta exchanges gas with a
fixed maternal blood pool, the lungs are fluid-filled, the ductus arteriosus and foramen ovale are wide open and carry
right-to-left flow, the blood is fetal haemoglobin, and the fetus lies in amniotic fluid. Built 2026-11-30 / 12-01 with the
author, one lever at a time.

- **Reference values:** [Fetus24wkReference](./Fetus24wkReference.md) and `scripts/reference/fetus_24wk.json`.
- **Generator:** `node scripts/_make_fetus.mjs --ga 24 [--write | --out FILE] [--set LEVER=value ...]` (about 2.5 min).
- **Check:** `node scripts/probe_term_reference.mjs fetus_24wk --ref scripts/reference/fetus_24wk.json [--file FILE]`.

The earlier fetal scenarios (`fetus_25wk`, `fetus_30wk`, `fetus_term`, 2026-10-19) were removed on 2026-10-25 so they could
be rebuilt on the final term baseline. Their design record is this page at git `5e0c5c1^`. This page replaces it; their
traps are kept below.

## Route

`term_neonate_72h` (the validated baseline) → scale to 0.65 kg → size and maturity levers → **fetal transform** (placenta
with a fixed maternal pool, open shunts, inert lungs, HbF, amniotic environment) → settle with the baroreflex held at the
target pressure → **re-anchor every controller at the fetal resting state** (`scripts/_reanchor.mjs`, as in the transition,
adult and pregnancy generators) → check the fetal invariants → save at a sinus-node firing with the scaling baked
(`incorporate`).

The maternal pool `PL_MAT` holds the blood leaving the intervillous space of the calibrated `adult_female_pregnant_24wk`
(pO₂ 51, pCO₂ 35, pH 7.40, SO₂ 86 %, P50 26.8). The human placenta behaves as a venous equilibrator, so the umbilical vein
approaches this blood. The pool is `fixed_composition`: it does not respond to the fetus.

## What makes a scenario fetal

The generator refuses to save when any of these is broken. Each one silently destroys the fetal circulation while the model
still builds and prints a plausible-looking panel.

| Invariant | Why |
|---|---|
| `Placenta.placenta_running === true`, `umb_clamped === false` | the placenta is the gas-exchange organ and the cord is patent (the probe's `isFetal()` reads these two) |
| `Shunts.ips_res >= 1e7` | intrapulmonary shunts closed: an open shunt adds a low-resistance path that inflates lung flow |
| `Pda.diameter_relative === 1`, `diameter_ao_max === diameter_pa_max`, `AAR_DA` flowing | the duct fully relaxed, with no pulmonary-end constriction |
| `Breathing` off, `GASEX_LL/RL.dif_o2 = dif_co2 = 0` | the fluid-filled lung exchanges no gas; zeroing the constants is what sticks (a diffusor's `is_enabled` does not survive the build) |
| `RAIVCI_RASVC` closed, `Shunts.fo_svc_fraction` 0 | split right atrium: only IVC blood crosses the foramen (preferential streaming) |

## Traps

The first three come from the 2026-10 fetal builds. The others were found during this build.

1. **The placenta is outside every scaler group.** No `PL_*` compartment is in `scaler_config`, so weight scaling leaves a
   term placenta. The generator sizes it by hand from the reference blood volumes (`PL_BV` 36 mL/kg = 30 % of 120 mL/kg).
2. **The placenta is a large low-resistance path in parallel**, so systemic resistance alone is a weak pressure lever: the
   flow goes to the placenta. `R_BODY_PL` scales the body and the placenta together, which raises pressure and keeps the
   split.
3. **Duct and foramen sizes are absolute millimetres** (`DA_DIAM`, `FO_DIAM`), not scaled by weight.
4. **Term set-points read the normal fetus as sick.** Hormones (volume set-point 0.30 L against ~0.05 L → catecholamines, HR
   ~205), the chemoreflex (pO₂ set 72 against ~34), the brain (O₂ reference 9.6 against ~6.2) and the kidney all start from
   term values. Settled under that drive, the later baroreflex re-anchor caught the wrong pressure. The generator anchors
   them at the fetal state **before** the settle and again at rest.
5. **The term reflex windows do not fit fetal pressures.** A window left at its term edges around a fetal set-point is
   lopsided, so pulsatile input reads "too low" on average and the re-anchor folds a standing push into the base values.
   The baroreflex (`BR_MAP` 25/60.6/100 → 13.6/33/54.5, then following its set-point) and the kidney's myogenic window
   (25/40.9/65, re-ranged at every kidney anchor) keep their term shape scaled to the fetal set-point. The apnoeic
   bradycardia reflex (`CR_PO2_HR`) is anchored at the resting aortic pO₂ (set = resting pO₂, min = set/2).
6. **The fetal RV is not a thinned postnatal RV.** The term base carries an RV with el_max 0.32 and el_k 0.57 × LV. The
   fetal walls are about equal (RV thins only after birth), so the RV gets `RV_EL_RATIO` 0.8 and `RV_ELK_RATIO` 0.52 × LV
   rather than a contractility boost (`CONT_RIGHT` 1.0).
7. **`HEART_DIAST` goes on one layer.** `el_min` is 0 in every chamber of the term base, so the diastolic curve is `el_k`
   alone. The `el_min` scaling layer scales `el_k` through the chamber's diastolic modulation. Writing the same factor to
   both the `el_min` and `el_k` layers made the generator run at 7× and save at 16×, because `incorporate` did not bake the
   `el_k` layer (engine PR #150). Every end anchor was then made on a different heart than the one saved: AAR dropped
   39.9 → 35.3 mmHg at the bake. `HEART_DIAST` 16 now sits on the `el_min` layer alone, and the bake is state-preserving.
8. **The kidney sits at the Starling threshold.** With term Bowman (8) and oncotic (18.5) pressures against a glomerular
   pressure of 26.6 mmHg, net filtration was 0.4 mmHg. There was no filtration for 44 % of each beat and GFR was
   0.22 mL/min/kg. The tubuloglomerular feedback then pinned the afferent arteriole at its 0.5 floor, and the urine
   (~2 mL/kg/h) never met the intake. Fix: fetal oncotic pressure (`ONCOTIC` 14), Bowman's pressure 5 (`P_BOWMAN`) and `kf`
   fitted to `GFR_KG` 1.2 mL/min/kg. With the saved heart the glomerular pressure is 23.6 mmHg; Bowman 8 would leave a
   filtration pressure of 1.3 mmHg (GFR −75 % per mmHg, `kf` 7.7e-6). With 5 it is 4.3 mmHg and `kf` is 2.8e-6.
9. **The maternal pool is not blood the fetus clears.** `Lactate` cleared the fixed pool like any other compartment, so the
   pool drifted to fetal lactate and the umbilical pCO₂ followed (engine fix: fixed-composition compartments are left out).
10. **Start the core at the set-point.** The term base is a saved state with a core of ~37.0 °C. The thermal trim would
    balance there and not at the fetal set-point of 37.37 °C, so the core and the blood are set to it before the re-seed.
11. **The interstitium does not follow the weight.** `Interstitium.isf_volume` keeps the volume it was seeded with (term
    1.276 L = 1963 mL/kg at 0.65 kg). It is re-seeded at 0.36 L/kg × 0.65 kg.
12. **The urine bladder is not blood.** `URINE` has solutes and is not `fixed_composition`. A blood-volume sum must exclude
    `blood_pool === false`, or collected urine reads as rising blood volume.

## Levers

Set in `PROFILES[24].L` of the generator. Every value was agreed with the author; "start" values come from the 2026-10
fetus_25wk profile and were left unchanged.

| Lever | Value | What it sets, and why |
|---|---|---|
| `WEIGHT`, `HEIGHT` | 0.65 kg, 0.309 m | Fenton 2013 |
| `HR_REF`, `MAP` | 145, 33 | targets: CTG baseline; term 50 × lamb ratio 0.65 (ovine) |
| `PL_BV` | 36 mL/kg | placental blood: 30 % of the 120 mL/kg fetoplacental volume |
| `SVR` | 2.0 | systemic resistance scaling (start) |
| `R_BODY_PL` | 1.4 | body and placenta resistances together: raises pressure, keeps the placental share |
| `FETAL_PVR`, `PVR` | 9.5, 4.2 | fluid-filled lungs (raw), then the pulmonary scaling: lung share ~12 % |
| `HEART_EL_MAX` | 4.86 | contractility scaling (start) |
| `HEART_DIAST` | 16 | diastolic stiffness (el_min layer = whole curve); the 2026-11-30 sweep gave CVO 482 and EDV 2.0/3.1 mL/kg |
| `RV_EL_RATIO`, `RV_ELK_RATIO`, `RV_UVOL_RATIO` | 0.8, 0.52, 1.64 × LV | fetal RV walls (trap 6); RV share 55 % |
| `CONT_LEFT/RIGHT`, `RELAX` | 1.0, 1.0, 1.12 | no RV contractility boost |
| `ART_EL`, `VEN_UVOL` | 7.14, 0.85 | large-artery stiffness, venous unstressed volume (start) |
| `DA_DIAM`, `DA_LEN` | 3.76, 7.7 mm | duct (absolute mm) |
| `FO_DIAM`, `FO_SEPTUM`, `FO_SVC_FRACTION` | 3.3 mm, 1.66, 0 | foramen; only IVC blood crosses |
| `FO_LR` | 100 | a competent flap (`Shunts.fo_lr_factor`): the engine default 10 let 8.7 % of the foramen volume flow L→R at atrial contraction, 100 leaves ~1 % |
| `BRAIN_R` | 0.20 | brain bed: at 0.35 the autoregulation rested near its floor (0.22); 0.20 rests ~1.0 with CBF unchanged |
| `COR_R`, `UB_R`, `INT_R`, `LS_R`, `KID_R` | 2.99, 2.34, 1.64, 1.8, 1.0 | other beds (start; kidney neutral) |
| `CBF_SET` | 0.065 L/min | 100 mL/kg/min |
| `UMB_ART_RES`, `PLF_RES`, `UMB_VEN_RES`, `PL_R` | 1800, 3990, 265, × 0.8 | placental resistances; `PL_R` sets the umbilical flow and the placental share (38 %) |
| `DIF_O2`, `DIF_CO2` | 0.0003, 0.016 | placental diffusion: at 0.012 the umbilical vein fully equilibrated with the pool; 0.0003 leaves the human UV gap (pO₂ 42 against 51) |
| `VO2_METABOLISM`, `BRAIN_VO2_FRAC`, `RESP_Q` | 3.95, 0.65, 0.95 | whole-fetus VO₂ 5.6 mL/kg/min with the myocardium added by Mob; the brain uses most of it (Sun 2015) |
| `GLUCOSE`, `HB_GDL`, `P50` | 4.2, 12.4, 18.5 | reference |
| `REABS_WATER`, `REABS_NACL` | 0.833, 0.90 | urine ≈ 17 % of GFR (fetal sheep ~14 %) |
| `ONCOTIC`, `GFR_KG` | 14 mmHg, 1.2 mL/min/kg | fetal kidney (trap 8): term cord oncotic pressure is ~19–21 and rises with gestational age (24 wk extrapolated, grade C); fetal sheep GFR is 1.1–1.6 |
| `P_BOWMAN` | 5 mmHg | Bowman's capsule pressure (term 8): a model assumption (grade C, no fetal measurement) that gives the kidney a working filtration margin (trap 8) |
| `AMNIOTIC_TEMP`, `SETPOINT_TEMP`, `H_FLUID` | 37.12, 37.37 °C, 44 W/m²/K | mother + 0.15 and + 0.4; `H_FLUID` sized so the auto-seeded heat trim is ~0 (at 60 the trim became a hidden heater) |

The generator also fits `Kidneys.kf` to `GFR_KG` (before the settle and at the end) and sets the maintenance intake to the
resting urine as the stand-in for the placental water supply (~11 mL/kg/h).

## Operating point (2026-12-01)

The probe reads after a 180 s settle with a 20 s window. **54 of 54 graded rows are in range.** The other 28 rows are
reference only.

| | Model | Reference |
|---|---|---|
| HR / MAP / CVP | 143 / 32.4 / 1.5 | 145 / 33 (ovine) / 3 |
| Combined output | 471 mL/kg/min | 450 (350–550) |
| RV share | 55.1 % | 58 (55–62) |
| Lungs / foramen / duct / placenta (% of CVO) | 12 / 32 / 43 / 38 | 13 / 29 / 45 / 38 |
| Umbilical vein flow | 180 mL/kg/min | 170 (130–210) |
| Foramen R→L / duct PA→Ao (% of volume) | 98.9 / 100 | 100 / 100 |
| SO₂ UV / IVC / AA / UA / SVC | 90 / 82 / 76 / 72 / 62 % | 89 / 76 / 72 / 70 / 60 |
| UV pO₂ / pCO₂ / pH | 41.9 / 35.0 / 7.41 | 45 / 35 / 7.41 |
| UA pO₂ / pCO₂ / pH | 28.3 / 41.0 / 7.35 | 29.5 / 40 / 7.38 |
| VO₂ (umbilical Fick) | 5.8 mL/kg/min | 5.6 |
| Fetoplacental blood / placental share | 119 mL/kg / 31 % | 120 / 30 |
| Core / fetal − maternal | 37.4 °C / +0.41 | 37.3 / +0.4 |
| Urine / GFR (reference only) | 11.1 mL/kg/h / 1.1 mL/min/kg | 11 (5–18) / fetal sheep 1.1–1.6 |

**Stability.** After a reload the controllers rest at neutral: baroreflex HR effector 1.00, brain autoregulation 1.03,
kidney afferent 0.95. Blood volume, Na, interstitium and temperature are flat over 10 minutes, and urine equals intake.

## Behaviour checks beyond the panel

- **Afterload sensitivity.** Raising systemic + placental resistance lowers RV stroke volume by 0.016 mL/kg per mmHg, the
  value Thornburg & Morton (1983, fetal lamb) measured. The LV slope is −0.009: the RV is the more afterload-sensitive
  ventricle, as in the fetus.
- **Post-ductal aortic occlusion is not reproduced.** Reller 1987 (fetal lamb) found RV output −48 % and LV −9 %; the model
  gives LV −20 % and RV −11 %. The isthmus is already fetal-sized (Achiron 3.1 mm), and widening it ×100 changes nothing.
  The LV loses preload as the atrial pressures fall. Part of the difference is the ovine flow distribution. The author's
  decision (2026-12-01) was to keep the model and document the deviation.

## Known limitations

- **No ductus venosus and no liver route.** All umbilical blood drains straight into the IVC, with none of it going
  through the liver (in the human fetus ~30 % passes through the ductus venosus and the rest through the liver). The
  thoracic IVC is one mixed stream, more saturated than the reference (82 % against 76). The foramen share runs a little
  high (32 % against 29).
- **RV share sits near the lower edge** (55.1 against 55–62). With the RV transform it plateaus at ~56 %.
- **No placental heat path.** In the fetus ~85 % of the heat leaves through the placenta; here all of it leaves through the
  skin into the amniotic fluid (`H_FLUID`). The core and the fetal–maternal gradient are met.
- **Ovine and extrapolated values:** arterial pressure, RQ and the occlusion response are from lambs; the 24-week oncotic
  pressure is extrapolated, and Bowman's pressure is assumed.
- **The Monitor reads HR ~590 in the first half second after a load** (all scenarios, a Monitor start-up artefact). It
  settles within seconds.
