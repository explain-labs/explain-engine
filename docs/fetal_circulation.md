# Fetal circulation: `fetus_24wk`, `fetus_30wk`, `fetus_36wk`

`fetus_24wk` is a healthy human fetus **in utero at 24+0 weeks, 0.65 kg**, not in labour. The placenta exchanges gas with a
fixed maternal blood pool, the lungs are fluid-filled, the ductus arteriosus and foramen ovale are wide open and carry
right-to-left flow, the blood is fetal haemoglobin, and the fetus lies in amniotic fluid. Built 2026-11-30 / 12-01 with the
author, one lever at a time. `fetus_30wk` (1.35 kg) and `fetus_36wk` (2.7 kg) were derived from it on 2026-12-01
([30 and 36 weeks](#30-and-36-weeks)); everything above that section is written for 24 weeks and holds for all three
unless that section says otherwise.

- **Reference values:** [Fetus24wkReference](./Fetus24wkReference.md), [Fetus30wkReference](./Fetus30wkReference.md),
  [Fetus36wkReference](./Fetus36wkReference.md) and `scripts/reference/fetus_{24,30,36}wk.json`, all built by
  `scripts/reference/_build_fetus_reference.py [--ga 24|30|36]`.
- **Generator:** `node scripts/_make_fetus.mjs --ga 24|30|36 [--write | --out FILE] [--set LEVER=value ...]` (about 2.5 min
  at 24 weeks, longer for the heavier fetuses).
- **Septum:** the generator builds without an interventricular septum. Add it to every regenerated fetus with
  `node scripts/_add_septum.mjs fetus_24wk fetus_30wk fetus_36wk` (see [Septum](./Septum.md)).
- **Check:** `node scripts/probe_term_reference.mjs fetus_<ga>wk --ref scripts/reference/fetus_<ga>wk.json [--file FILE]`.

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

## 30 and 36 weeks

`fetus_30wk` and `fetus_36wk` are not separate builds. `lateProfile(ga, targets)` in the generator takes the 24-week levers,
scales them for size and pressure, and then applies the per-age targets and the agreed corrections. The route, the
invariants and the traps above are unchanged. The maternal pools come from `adult_female_pregnant_30wk` (pO₂ 43.1,
pCO₂ 36.0, pH 7.39, SO₂ 79 %) and `_36wk` (39.9 / 37.3 / 7.38 / 74 %). Re-running `--ga 24` after these changes reproduces
the released `fetus_24wk.json` byte for byte.

### Scaling rules

Weight scaling is volume-only and the placenta is in no scaler group (trap 1), so the 24-week resistances and elastances are
absolute values for a 0.65 kg body. With `kw` = 0.65 / W (flow grows with weight), `kp` = MAP / 33 and `kl` = (W / 0.65)^⅓:

| Lever | Rule | 30 wk | 36 wk |
|---|---|---|---|
| `SVR`, `ART_EL`, `HEART_EL_MAX` | × kp · kw (R ~ P / flow, E ~ P / V) | 1.14, 4.06, 2.77 | 0.67, 2.40, 1.63 |
| `PVR` | × kp · kw · 13 / 18 (lung share 13 → 18 %) | start 1.73 | 1.02 |
| `PL_R` | × kp · kw · 38 / placental share | start 0.455 | 0.41 (share 25 %) |
| `HEART_DIAST` | × kw (same filling pressures, larger volumes) | 7.7 | start 3.85 (see trap 13) |
| `DA_DIAM` | Szpinda: 0.2072 + 0.0935 · GA mm, ratio to 24 wk | 4.62 mm | 5.48 mm |
| `DA_LEN`, `FO_DIAM`, `FO_SEPTUM` | × kl | 9.8 mm, 4.2 mm | 12.4 mm, 5.3 mm |
| `DIF_O2`, `DIF_CO2` | ÷ kw (placental size) | start 0.00062, 0.033 | start 0.00125, 0.066 |
| `CBF_SET` | 0.1 L/min/kg | 0.135 | 0.27 |
| `H_FLUID` | × kl (trap 14) | 56 | start 71 |

Per-age targets: `WEIGHT` 1.35 / 2.7 kg, `HEIGHT` 0.40 / 0.47 m (approximate, used for body surface only), `HR_REF` 142 /
139, `MAP` 39 / 46, `PL_BV` 30.8 / 26.2 mL/kg, `HB_GDL` 13.7 / 14.5, `P50` 18.6 / 19.4, `GLUCOSE` 4.1 / 3.9,
`AMNIOTIC_TEMP` 37.10 / 37.12, `SETPOINT_TEMP` 37.35 / 37.37, `ONCOTIC` 16 / 18 mmHg (grade C, between 14 at 24 weeks and
the term cord's 19–21).

### Agreed corrections

| Lever | 30 wk | 36 wk | Why |
|---|---|---|---|
| `PL_R` | 0.42 (scaled 0.455) | as scaled | umbilical flow 157 → 166 mL/kg/min |
| `DIF_O2` | 0.00125 (2 × scaled) | 0.0025 (2 × scaled) | UV pO₂ 34.7 → 38.9 (pool 43) and 31.6 → 35.5 (pool 39.9): the near-equilibrium gap Siggaard-Andersen describes in the third trimester |
| `VO2_METABOLISM` | 4.21 | 4.31 | umbilical-Fick VO₂ to 5.5 mL/kg/min; 3.95 (the 24-week value) gave 5.25 / 5.13, because the myocardial share does not scale with body weight |
| `PVR` | 1.415 (× 0.82) | as scaled | lung share 15 → 18 %, foramen / duct 24 / 40 % |
| `BRAIN_R` | 0.135 | 0.20 | at 0.20 the 30-week brain autoregulation rested at 0.49; 0.135 rests ~1.0 with CBF unchanged |
| `RV_UVOL_RATIO` | 2.8 | 2.8 | RV end-systolic volume onto its reference (EF 68 → 62 %); a volume shift that leaves the outputs unchanged |
| `HEART_DIAST` | as scaled | 2.2 | trap 13 |
| `H_FLUID` | as scaled | 80 | trap 14 |

At 36 weeks `SVR` stays as scaled: a lower value raised HR toward the target but constricted the brain bed, and HR 131 is in
range.

### Traps found at 30 and 36 weeks

13. **Diastolic stiffness does not scale with 1 / size.** The diastolic curve is quadratic, P = el_k (V − V0)², so the
    linear rule (`HEART_DIAST` 16 · kw) left the 36-week ventricles too stiff (CVO 373 mL/kg/min, CVP 6.0). The quadratic
    rule (16 · kw²) overshot (CVO 525). 2.2 = 16 · kw^1.4 gives CVO 438, LV SV 1.34 mL/kg and CVP 4.5. At 30 weeks the linear
    rule was good enough (7.7).
14. **Heat transfer grows with weight^⅓.** Heat production scales with mass and skin area with mass^⅔, so the
    core–amniotic gradient stays the same only if `H_FLUID` grows as mass^⅓. Left at 44, the auto-seeded trim became a
    hidden cooler. At 36 weeks the stronger heart and the VO₂ correction add heat, so the rule's 71 still left a +0.43 W
    trim; 80 brings it to −0.006 W.
15. **The descending-aorta share is an identity.** With no ductus venosus or liver route the descending aorta carries
    exactly the umbilical-artery flow plus the lower body, so the reference for its share was replaced by that identity
    (49 % at 30 and 36 weeks, 54 % at 24 weeks instead of 68). This change also alters `Fetus24wkReference`.
16. **UA CO₂ at 36 weeks comes from a Fick closure.** The cordocentesis UA pCO₂ and the umbilical flow and VO₂ references
    do not close at 36 weeks. The UA targets (pCO₂ 45, 40–49; pH 7.33; UA−UV gap 7.7) are derived from the UV values, the
    umbilical flow and the CO₂ production, as the UA SO₂ is at 30 and 36 weeks.

### Operating point (2026-12-01)

The probe reads the saved scenarios after a 180 s settle with a 20 s window. **54 of 54 graded rows are in range** at both
ages.

| | 30 wk | ref | 36 wk | ref |
|---|---|---|---|---|
| HR / MAP / CVP | 145 / 36.3 / 3.6 | 142 / 39 / 3 | 131 / 48.3 / 4.4 | 139 / 46 / 3 |
| Combined output (mL/kg/min) | 442 | 450 | 430 | 450 |
| LV / RV SV (mL/kg) | 1.29 / 1.78 | 1.30 / 1.84 | 1.34 / 1.97 | 1.33 / 1.88 |
| RV share | 58.0 % | 58 | 59.6 % | 58 |
| Lungs / foramen / duct / placenta (% of CVO) | 18 / 24 / 40 / 37 | 18 / 24 / 40 / 38 | 19 / 22 / 41 / 27 | 18 / 24 / 40 / 25 |
| Umbilical vein flow (mL/kg/min) | 163 | 170 | 116 | 113 |
| SO₂ UV / IVC / AA / UA / SVC | 88 / 80 / 73 / 70 / 60 % | 88 / 76 / 74 / 70 / 61 | 82 / 69 / 62 / 59 / 50 % | 83 / 64 / 62 / 58 / 51 |
| UV pO₂ / pCO₂ / pH | 38.7 / 36.2 / 7.40 | 40 / 35.6 / 7.40 | 35.5 / 37.4 / 7.38 | 35 / 37 / 7.39 |
| UA pO₂ / pCO₂ / pH | 28.1 / 42.7 / 7.34 | 26.6 / 41 / 7.37 | 25.7 / 46.4 / 7.30 | 22 / 45 / 7.33 |
| VO₂ (umbilical Fick) | 5.5 | 5.6 | 5.5 | 5.6 |
| Fetoplacental blood / placental share | 114 mL/kg / 28 % | 114 / 27 | 109 mL/kg / 24 % | 109 / 24 |
| Core / fetal − maternal | 37.35 °C / +0.40 | 37.3 / +0.4 | 37.37 °C / +0.40 | 37.3 / +0.4 |
| Urine (reference only) | 11.1 mL/kg/h | 15 | 11.5 mL/kg/h | 20 |

**Stability.** Over 10 minutes after a reload both ages are flat: blood volume, Na, temperature and the heat trim
(~0 W) do not move, urine equals intake, and the baroreflex HR effector rests at 0.99. Brain autoregulation rests at 1.04
(30 wk) and settles from 1.18 to 1.11 (36 wk); the kidney afferent arteriole rests at 0.93 at 36 weeks.

## Known limitations

- **No ductus venosus and no liver route.** All umbilical blood drains straight into the IVC, with none of it going
  through the liver (in the human fetus ~30 % passes through the ductus venosus and the rest through the liver). The
  thoracic IVC is one mixed stream, more saturated than the reference (82 % against 76). The foramen share runs a little
  high (32 % against 29).
- **RV share sits near the lower edge at 24 weeks** (55.1 against 55–62). With the RV transform it plateaus at ~56 %. At
  30 and 36 weeks it is on the reference (58–60 %).
- **30 and 36 weeks, in range but off-centre:** MAP 36 against 39 at 30 weeks; HR 131 against 139 and pulse pressure 25
  against 18 at 36 weeks. The IVC stays more saturated than the reference at all ages (no ductus venosus, above).
- **Urine at 30 and 36 weeks stays near 11 mL/kg/h** (references 15 and 20, reference only): the kidney levers were not
  re-fitted beyond `ONCOTIC` and the `GFR_KG` fit.
- **No placental heat path.** In the fetus ~85 % of the heat leaves through the placenta; here all of it leaves through the
  skin into the amniotic fluid (`H_FLUID`). The core and the fetal–maternal gradient are met.
- **Ovine and extrapolated values:** arterial pressure, RQ and the occlusion response are from lambs; the 24-week oncotic
  pressure is extrapolated, and Bowman's pressure is assumed.
- **The Monitor reads HR ~590 in the first half second after a load** (all scenarios, a Monitor start-up artefact). It
  settles within seconds.
