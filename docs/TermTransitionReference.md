# Term neonate in transition: reference values at 1 h, 12 h and 24 h

Reference values for `term_neonate_1h`, `term_neonate_12h` and `term_neonate_24h`: the **same baby as
`term_neonate_72h`, 71, 60 and 48 h younger**. It is a
healthy term neonate of about 3.5 kg after an uncomplicated vaginal birth, breathing room air, dressed at
room temperature, with breastfeeding started. The machine-readable sets are
[`term_neonate_1h.json`](../scripts/reference/term_neonate_1h.json),
[`term_neonate_12h.json`](../scripts/reference/term_neonate_12h.json) and
[`term_neonate_24h.json`](../scripts/reference/term_neonate_24h.json). Check a scenario with
`node scripts/probe_term_reference.mjs term_neonate_24h --ref scripts/reference/term_neonate_24h.json`.
Compiled 2026-11-05 from PubMed, the engine's `reference-value-papers` and NeoCardioLab.

## How the targets are made

**The rule (user decision, 2026-11-05):** a 1 h, 12 h or 24 h target is the 72 h target times the change between that age
and ~72 h measured *within one longitudinal study*, in the same cohort with the same method. The 72 h baby is
calibrated to its own sources (Groves MRI output, van Zadelhoff BP, ...). Absolute 12 h values from other cohorts
and methods would mix their offsets into the change: echo LV output 290 against MRI 196 looks like +48 %, while
within Agata the change is +13 %. So:
- **within-study pair → 72 h × ratio** (the "× change" column; grade A, or B with interpolation, an age proxy
  such as 48 or 96 h, or two studies that disagree);
- **no pair → the 72 h value is kept** ("kept", grade C), with other cohorts' 12 h values as cross-checks in the
  JSON notes;
- **absolute values only where the 72 h baby has no counterpart**: the open duct.

**The longitudinal studies used:**
- Taiwo 2022 (BP at birth, 6, 12, 24, 36, 48 h; arm, oscillometric)
- Kang 2016 (duct and ductal-gradient PA pressure at 2, 6, 12, 24, 48, 72 h)
- Agata 1994 (HR, stroke volume, LV output, MCA, coeliac, SMA and renal flow at 1, 4–8, 24, 96 h; values at
  12 h interpolated between 4–8 and 24 h)
- Ha 2018 (duct, BP, HR, SVC flow, LV output, EF in 12-hour bins from 0 to 72 h)
- Smeets 2022 (GFR on days 1 and 3), GLOW 2021 (lactate), Lee 1999 (FRC at 4–6 and 24 h)
- Zoppi 1998 (RQ at 6 and 30 h), Nelle 1993 (Hct at 2 h, 24 h, day 5)

**Groves 2011**, the 72 h output source, scanned at a median of 11 days, with ranges by corrected gestational
age, so it gives no 12 h change. **Jhaveri 2023** (MRI at 31.8 ± 14 h, LV output 177 mL/kg/min) is a
same-method cross-check: by MRI, the output on day 1–2 is not clearly above Groves' term values.

**Two exceptions at 1 h (user decisions, 2026-11-06, as on 2026-10-25):**
- **PA pressure:** PAP:SAP ~0.9 (Skinner 1991: bidirectional ductal flow goes with ratios of 0.88–1.22), not Kang's
  2 h ratio. Kang's absolute ductal-gradient PA values rest on his own arm BP, which sat above other cohorts, and are
  suprasystemic against Taiwo's 1 h BP.
- **Blood gases:** textbook pH 7.32, pCO2 36, BE −5 (grade C). The longitudinal source, Koch & Wendel 1968 (arterial
  gases in the same normal newborns through the first week, [doi](https://doi.org/10.1159/000240100)), has no
  abstract or full text available. Replace these rows when its numbers are read.

**Methods behind the 72 h base, and what that means for the 12 h changes.** The 72 h baby is MRI-based
for its heart and central flows; the rest comes from other methods, because MRI does not measure it.

| Part of the 72 h base | Method | Source | The 12 h change from |
|---|---|---|---|
| LV and RV volumes, stroke volume, EF; LV and RV output; SVC and descending aorta flow | MRI (cine and phase contrast) | Groves 2011, Jhaveri 2023 | echo (Agata, Ha): **different method, the weakest link** |
| Cerebral blood flow | phase-contrast MRA (carotids + basilar) | Kooi 2019, Liu 2014 | Agata Doppler (MCA): different method |
| Gut, kidney and liver flow | Doppler volume flow | Agata 1994, van Bel 1990 | Agata Doppler: same method and study |
| Blood pressure, heart rate | oscillometric cuff, monitor pulse | van Zadelhoff 2023, Satoh 2016 | Taiwo cuff; Agata, Ha: same kind of method |
| PA pressure | echo, ductal gradient + arm BP | Kang 2016 | Kang: same study |
| GFR | measured clearance | Smeets 2022 | Smeets: same study |
| Coronary flow | echo (LAD), scaled | Aburawi 2012 | none (kept) |
| Breathing, lung volumes | pneumotachography, helium dilution, occlusion | Schmalisch, Yüksel, Katier | Lee 1999 (FRC); otherwise none (kept) |
| Gases, glucose, lactate, Hb | capillary / heel-prick samples | Cousineau 2005, GLOW, Jopling | GLOW (lactate), Nelle (Hct); otherwise none (kept) |
| SvO2, VO2, blood volume, CVP, temperature | catheter data in preterms, derived, textbook | grade C | none (kept), Nelle (blood volume) |

Absolute echo outputs scatter around MRI in both directions (Agata ~30 % above, Ha ~10 % below; Groves: repeated
echo LV output agrees only within ±109 mL/kg/min, MRI within ±50). Each echo study's own 12 h / 72 h ratio
cancels most of its offset, but the size of the change is still uncertain. So the LV output change takes the low
end (×1.13, Agata 1994; user decision 2026-11-05), and the ductal shunt derived from it inherits that uncertainty.
There is no MRI at 12 h. Jhaveri's MRI at ~32 h (stroke volume 1.75 vs 1.6 mL/kg) is compatible with the small
excess Agata predicts at that age (~+5 %). Jhaveri's mean birth weight, 3545 g, is the model's weight.

**Gaps (72 h kept for now):** blood gases (no longitudinal 12 h and ~72 h study found), CVP, RV volumes,
breathing pattern, compliance (direction only: lower on day 0), SpO2, temperature, glucose (GLOW and the 72 h
Cousineau value are different methods), urine (direction only), VO2 and SvO2. The earlier 12 h rows for VO2 and
SvO2 came from the brown-fat derivation of 2026-10-27, not from a within-study pair. Mixed venous
saturation is judged at the right heart, as the 72 h source measured it: with the duct open the pulmonary
artery also carries oxygenated aortic blood and reads ~4 points higher at a shunt of ~45 mL/kg/min.

**Grades**
- **A**: within-study pair, healthy term babies, at the two ages
- **B**: within-study pair with interpolation, an age proxy, or two studies that disagree
- **C**: no pair (72 h kept), derived, or carried

## The duct at 1 h

- **Size:** Agata 1994: 5.1 ± 0.9 mm at 1 h; Kang 2016: 4.60 ± 0.59 at 2 h. The pulmonary-end protrusion has started
  in only 30 % at 1 h (Hiraishi 1987), so the duct is wide and unrestrictive.
- **Direction:** bidirectional in every baby at 1–2 h (Agata 1994, Kang 2016), left-to-right dominant. The
  right-to-left part comes in early systole (Rudolph). Target: right-to-left for 5–30 % of the cycle (van Laere 2018:
  under 30 % = bidirectional / growing). The model meets the 5–30 %, but its right-to-left part comes in late systole
  (see [The 1 h scenario](#the-1-h-scenario)).
- **Velocity:** low in a wide duct. Mandorla 1990: 1.5 ± 0.7 m/s at the first exam; Ha 2018: 1.43 (1.07–1.78) over
  0–12 h.
- **Shunt volume:** net left-to-right 70 (60–80) mL/kg/min (user decision, 2026-11-06). Drayton 1987 measured 62
  (43–82) shortly after birth; the within-study LV output excess gives ~65 (Agata 1991) to ~81 (Agata 1994).

## The duct at 12 h

The duct is the main feature of this scenario. At 12 h it is still open in every baby and is
constricting fast:
- **Diameter:** Kang 2016 measured 4.6 mm at 2 h, 3.4 at 6 h, 2.47 ± 0.49 at 12 h and 1.9 at 24 h. Other
  cohorts are a little smaller: 2.1 ± 0.6 at 12 h (Tohoku 2002), and medians of 2.24 over 0–12 h and
  1.34 over 12–24 h (Ha 2018).
- **Where it narrows:** narrowing starts as a focal intraluminal protrusion at the pulmonary end
  (30 % of babies within 1 h, 96 % by 8 h, all by 24 h), with a high-velocity jet in and beyond it. It
  then spreads along the duct (Hiraishi 1987). The ampulla at the aortic end stays (Rudolph). In
  the model, `Pda.constriction_length` is the short pulmonary-end cone.
- **Direction:** flow is left-to-right only in 88 % of babies at 12 h; 12 % are still bidirectional,
  against 100 % at 2 h and 55 % at 6 h (Kang 2016). Bidirectional flow turns into continuous
  left-to-right flow before closure, and only 3 of 19 babies were still bidirectional at 12–24 h
  (Shiraishi 1991). Where right-to-left flow persists, it is systolic: RV ejection carries blood
  through the duct while PVR is still raised (Rudolph).
- **Velocity:** the peak left-to-right velocity is 1.43 (1.07–1.78) m/s over 0–12 h and
  2.02 (1.49–2.26) m/s over 12–24 h (Ha 2018). It rises from 1.5 ± 0.7 m/s at the first exam to
  2.3 ± 0.6 m/s just before closure (Mandorla 1990). The spectrum is continuous or diastolic, and either
  flat or with a protosystolic or protodiastolic peak.
- **Pressures behind it:** Kang's ductal-gradient PA pressure at 12 h is 52.5/23.4 (mean 40.9) mmHg. With
  Taiwo's BP of 69.8/40.4, both the systolic and the end-diastolic aorta-to-PA gradients are
  ~17 mmHg (~2.1 m/s). That is a flat, "closing" spectrum; it is derived, so grade C.
- **Pattern class** (van Laere 2018, after Su): closing means peak / end-diastolic velocity < 2;
  pulsatile means ≥ 2; growing means right-to-left for < 30 % of the cycle.
- **Shunt volume:** no study measures it at 12 h. The target, ~35 (25–47) mL/kg/min, is the extra LV
  output at 12 h over the closed-duct output, measured within one study, times the 72 h LV output (196). It
  assumes the systemic flow is the same at both ages, which Ha's unchanged SVC flow supports. Agata 1994:
  ~291 at 12 h vs 258 at 96 h (+12.8 %, i.e. 25). Ha 2018: 205.5 vs 165–175 (+17–24 %, i.e. 34–47). Drayton
  1987 (62 shortly after birth, "decreased rapidly over the first 12 h") gives the direction. Two earlier
  targets were dropped: 5–40, scaled from Drayton by duct area alone, and 60–100, which subtracted an MRI
  output (~200) from an echo output (290). **Open conflict:** at the 12 h pressures, the model's 2.47 mm
  pulmonary end (Kang) carries ~90–106 mL/kg/min, two to three times this target.
- **Not found:** NeoCardioLab has no page on the healthy term transition, and no study reports a
  measured end-diastolic velocity at 12 h.

The expected 12 h picture is therefore a constricting duct of ~2.2–2.5 mm with continuous
left-to-right flow. The peak is ~1.5–2 m/s, the end-diastolic velocity is high, and peak/ED sits at
the closing/pulsatile border. A short systolic right-to-left component is a minority finding.

**Early-systolic dip (cross-check, not a target).** The dip in a restrictive duct is parked for the
preterm rebuild ([Pda.md](./Pda.md)). At 12 h the aorta-PA gradient (~17 mmHg) is about the size of
NeoCardioLab's restrictive example. But on day 0 (2–12 h) the aortic valve opens before the pulmonary
valve (Shiraishi 1987: RPEP 94 > LPEP 77 ms), which argues against a dip. The probe reports the beat
minimum as `pda_v_ed`, so a dip would show there.

## The duct at 24 h

- **Open or closed:** Kang 2016: 1.89 ± 0.41 mm at 24 h, closed in 38 %; Shiraishi 1991: 44 % closed by 24 h; Lim 1992:
  20 % on day 1. Ha 2018: still open in all at 12–24 h (median 1.34 mm), in 22 % at 24–36 h. The typical baby at 24 h
  still has a **small open duct**, flowing left-to-right only (user decision, 2026-11-06).
- **Velocity:** Ha 2018: 2.02 (1.49–2.26) m/s over 12–24 h, 2.27 (2.04–2.54) over 24–36 h; Mandorla 1990: 2.3 ± 0.6 m/s
  just before closure. A closing spectrum, with a faster jet than at 12 h.
- **Shunt volume:** 20 (10–35) mL/kg/min (user decision, 2026-11-06), from the extra LV output within each study:
  Agata 1994 +5.4 % (~11), Ha 2018 +14–21 % (28–41), Agata 1991 0.
- **Model starting point:** the 12 h effective lumen (1.6 mm) times Kang's own 12 → 24 h narrowing (×0.765), ~1.2 mm.

## Blood volume and haematocrit

The 12 h baby is the same baby as the 72 h scenario (user decision, 2026-11-05). Its red cell mass (~42 mL/kg) is held. After a placental transfusion, plasma leaves within ~2 h and Hct peaks. Plasma then slowly returns, and Hct drifts down: 58 → 56 → 54 % at 2 h, 24 h and day 5 (Nelle 1993, 3-min clamping), and 63 → 59 % at 2 h and 24 h (Linderkamp 1992). Interpolated, Hct is ~57.1 % at 12 h and ~55.0 % at 72 h, a ratio of 1.038. The 12 h targets are the 72 h ones scaled by it: Hct 51.4 %, Hb 17.6 g/dL, blood volume ~82 mL/kg. Blood volume is lowest in the first hours and rises slightly by day 3, by ~4 mL/kg, not 8. An earlier derivation (1-min delayed clamping, Hct 57 %, 77 mL/kg) compared two clamping strategies, not one baby at two ages, and was dropped.

## The 1 h scenario

`model_definitions/term_neonate_1h.json`, generated by `node scripts/_make_term_transition.mjs --age 1 --write` from
`term_neonate_72h` (built 2026-11-09, recalibrated 2026-12-18 on the dynamic heart valves, then given its [septum](./Septum.md) with `node scripts/_add_septum.mjs`), with the same generator and re-anchoring as the 12 h and 24 h scenarios, and
five levers more.

| Lever | 1 h | Why |
|---|---|---|
| Duct | 4.85 mm (aortic end 5.3 mm) | Agata 5.1 at 1 h, Kang 4.6 at 2 h: wide and unrestrictive |
| Pulmonary resistance (and `Shunts.ips_res` alike) | ×1.5 (was ×1.6) | net left-to-right shunt and PA pressure: with the dynamic valves and the ventricular source resistance, ×1.6 put the PA pressures above their reference means and the shunt below 60 |
| `Heart.rv_delay` | 0 (was −35 ms; user decision, 2026-12-17) | not a lever any more: on day 1 the aortic valve normally opens first (Yoshida 1983, Riggs 1977, Miyazaki 1992; see [Heart](./Heart.md)). The −35 ms gave early-systolic right-to-left flow, but by shifting the whole ventricle, with a reversed A2–P2 split of −33 ms |
| RV contractility (`el_max`) | ×1.7 (was ×1.5) | RV EF ~48 against the near-systemic PA, now that the source resistance also loads the RV |
| Heart rate reference | ×1.13 | HR 133 (Agata ×1.225, Tveiten ×1.04) |
| Blood volume / haemoglobin | ×1.039 / ÷1.039 | the same red cell mass in the plasma of the placental transfusion (Nelle) |
| Lactate / unmeasured anions | 2.2 / +1.8 mmol/L | the acidosis of birth: BE −5 (textbook exception), lactate GLOW |
| Chemoreflex pCO2 while settling / minute volume reference | 36 / ×1.08 | the 1 h pCO2 (textbook exception) |
| Alveolar unstressed volume | ×0.85 | lung liquid not yet cleared (Lee 1999); compliance unchanged |
| `Kidneys.kf` / `resp_q` | ×0.6 / 0.908 | GFR (Smeets, nearest), RQ (Zoppi 6 h) |
| Baroreflex target while settling | MAP 52.1 | Taiwo ×0.898 |
| RV source resistance | 33.5 % of its pressure at peak outflow (was 25 %) | ×1.5, with the valve timing, as at 72 h |

**Valve timing** (2026-12-18, user decision): the same `Heart` settings as term_neonate_72h (`em_delay` 0.035 s, `act_rise` 0.75, `act_peak` 0.7735, `act_peak_rv` 0.7905) and RV `sr_ks` ×1.5, written by `scripts/_fix_term_valve_timing.mjs`; the generator takes the settings over from 72 h. Nothing was measured at 1 h, so the last column is only a guide.

| ms | Before | Now | Measured, older babies |
|---|---|---|---|
| Aortic / pulmonary valve opens after the QRS onset | 54 / 70 | 65 / 78 | 74 ± 11 / 80 ± 9 (Lindner 1985, 4–8 h, [doi](https://doi.org/10.1007/BF02336549)) |
| LV / RV ejection | 173 / 162 | 177 / 176 | 186 ± 16 / 190 ± 13 (Lindner) |
| LV / RV isovolumic contraction | 63 / 70 | 41 / 46 | 45 ± 11 / 37 ± 9 (Bokiniec 2013, day 3, [doi](https://doi.org/10.5603/KP.2013.0296)) |

**The duct at 1 h in the model:**
- Net 76.5 mL/kg/min left-to-right, right-to-left for 17 % of the beat.
- One beat, timed from the QRS onset: left-to-right through early systole with a peak of 1.17 m/s at
  ~120 ms, right-to-left (to −0.37 m/s) in **late systole** from ~175 to ~255 ms, then slow left-to-right flow
  (~0.2 m/s) through diastole.
- Cause: the aortic valve opens ~13 ms before the pulmonary valve (65 against 78 ms), so aortic
  pressure rises first and PA pressure exceeds it only late in ejection.
- `probe_pda`: "bidirectional", but its signature (systolic right-to-left / diastolic left-to-right) is **not met**,
  because the systolic peak is left-to-right. **Known limitation:** the early-systolic right-to-left flow in the
  literature (Rudolph) is not reproduced.
- Across the three ages the duct goes from wide and bidirectional (1 h) to a closing left-to-right jet of 2.1 m/s
  (12 h) and 2.6 m/s (24 h).

**Result (2026-12-18, `probe_term_reference`, settle 180 s).** 53 of the 57 numeric targets are in range:
- **Accepted** (user, 2026-11-09; notes in the JSON): LV EF 70.3 (volume load of the shunt), urine 0.98 (before the diuresis), coronary flow 33.5 (both ventricles working harder). The fourth, the left-to-right peak velocity, is now in range (1.17 m/s; it was 0.64).
- **New with the valve timing:** LV stroke volume 2.02 mL/kg (1.56–2.12 by range, but just over 2 SD above the mean).
- HR 135.0, BP 69.1/42.4 (MAP 51.3), PA 68.7/41.8 (mean 50.8), CVP 1.58 (Siassi 1980, exception)
- LV output 266, RV output 203, RV EF 46.8, SVC 77.4, descending aorta 103
- pH 7.33, pCO2 38.3, BE -5.04, lactate 2.19, SpO2 97.2, right-heart SvO2 76.7
- Hct 47.4, blood volume 87.1, FRC 27.1, GFR 21.8

**Checks (2026-12-18):**
- **Drift:** loaded, it holds for 15 min (time-averaged MAP 56.9, HR 135.3, PA mean 55.3, pH 7.331), without the first-minute HR transient of the earlier version.
- **Respiratory battery:** 24/24, class `term_1h`: the term targets with the 1 h gases (pH 7.27–7.37, pCO2 31–41).
- **`probe_vitals`:** clean. Its age row below 6 h holds this page's 1 h PAP, CVP and gas ranges.

## The 12 h scenario

`model_definitions/term_neonate_12h.json`, generated by `node scripts/_make_term_transition.mjs --age 12 --write` from
`term_neonate_72h` (built 2026-11-05, recalibrated 2026-12-18 on the dynamic heart valves, then given its [septum](./Septum.md) with `node scripts/_add_septum.mjs`). The generator applies the levers to the live 72 h baby, lets it settle,
re-anchors every controller to the new resting state, bakes the scaling layer and saves at a heartbeat, so the
scenario holds its state when loaded (see the generator's header for the controller inventory). The brain's
CO2/O2 references, the coronary extraction and the renal autoregulation set-points keep their 72 h values
(user decisions).

| Lever | Value | Why |
|---|---|---|
| Duct | effective pulmonary end 1.6 mm (aortic ampulla 3 mm, constriction 2 mm, Cd 0.9) | the shunt target (25–47) and a closing spectrum; at Kang's 2.47 mm the model carried ~106 |
| Pulmonary resistance (and `Shunts.ips_res` alike) | ×1.5 | PA pressure (Kang ×1.62 on the mean) |
| RV contractility (`el_max`) | ×1.4 (was ×1.3) | the transitional RV still ejects against the raised PVR (the 72 h RV fell to EF ~40 % and output ~173), and now also against its source resistance; LV unchanged (Ha 2018: EF flat) |
| `Kidneys.kf` | ×0.6 | GFR on day 1 (Smeets ×0.653) |
| `Metabolism.resp_q` | 0.889 | RQ before milk (Zoppi ×1.045) |
| Baroreflex target while settling | MAP 55.4 (time-averaged equivalent) | Taiwo ×0.955 |
| RV source resistance | 34 % of its pressure at peak outflow (was 25 %) | ×1.5, with the valve timing, as at 72 h |

**Valve timing** (2026-12-18, user decision): the same `Heart` settings as term_neonate_72h (`em_delay` 0.035 s, `act_rise` 0.75, `act_peak` 0.7735, `act_peak_rv` 0.7905) and RV `sr_ks` ×1.5, written by `scripts/_fix_term_valve_timing.mjs`; the generator takes the settings over from 72 h.

| ms | Before | Now | Measured |
|---|---|---|---|
| Aortic / pulmonary valve opens after the QRS onset | 57 / 68 | 67 / 75 | 74 ± 11 / 80 ± 9 (Lindner 1985, 4–8 h, [doi](https://doi.org/10.1007/BF02336549)) |
| LV / RV ejection | 182 / 176 | 186 / 188 | 186 ± 16 / 190 ± 13 (Lindner) |
| LV / RV isovolumic contraction | 69 / 77 | 44 / 50 | 45 ± 11 / 37 ± 9 (Bokiniec 2013, day 3, [doi](https://doi.org/10.5603/KP.2013.0296)) |

A 40 ms delay fits these opening times better still, but Lindner's babies were younger and one set of settings for all ages was preferred.

**Lessons from the build:**
- A longer constriction segment has no effect on the shunt: the jet at the narrowest point limits it.
- More global contractility fixes MAP and SVC flow but pushes the LV EF to 71–73 %, against Ha's flat EF.
- Raising PVR to ×2.0 brings PA diastolic pressure close to aortic, so the spectrum turns pulsatile.

**Result (2026-12-18, `probe_term_reference`, settle 180 s).** 56 of the 60 numeric targets are in range:
- **Out of range:** coronary flow 29.7 (18–28; accepted, see the JSON note), LV EF 69.6 (55.4–68.7), RV end-systolic volume 1.93 mL/kg (1.1–1.9) and LV stroke volume 1.99 mL/kg (1.50–2.03 by range, but more than 2 SD above the mean). The stroke volume is EDV − ESV, which includes the closing backflow of the aortic valve; from the output it is 1.90.
- HR 121.2, BP 74.4/43.1 (MAP 53.5), PA 62.8/35.2 (mean 44.4)
- LV output 231, RV output 195, RV EF 47.0
- SVC 79.0, descending aorta 101
- duct 44.2 mL/kg/min left-to-right, peak 2.13 / end-diastolic 1.11 m/s (ratio 1.93, closing), right-to-left 0.0 % of the beat
- foramen ovale 7.9 left-to-right
- SpO2 96.9, right-heart SvO2 77.2, pH 7.35, pCO2 40.7, BE -2.78
- GFR 22.6, urine 1.02

**Checks (2026-12-18):**
- **Drift:** loaded, it holds for 15 min (time-averaged MAP 58.8, HR 121.5, PA mean 48.4, pH 7.353 → 7.348), without the first-minute HR transient of the earlier version.
- **Respiratory battery:** 23/24 (`validate_respiratory`, class `term`: its breathing and gas targets are the 72 h ones). The one miss is the resting pH, 7.349 against a floor of 7.35.
- **`probe_vitals`:** clean. Its neonate PAP ranges follow the scenario's age, with a 12 h row from Kang (`NEONATE_PAP_BY_AGE` in `scripts/_probe.mjs`). With the duct open it judges SvO2 at the right heart (77.1); the PA value (80.4) is printed unflagged.

## The 24 h scenario

`model_definitions/term_neonate_24h.json`, generated by `node scripts/_make_term_transition.mjs --age 24 --write` from
`term_neonate_72h` (built 2026-11-06, recalibrated 2026-12-18 on the dynamic heart valves, then given its [septum](./Septum.md) with `node scripts/_add_septum.mjs`), with the same generator, re-anchoring and kept 72 h references as the 12 h
scenario.

| Lever | 24 h | 12 h | Why |
|---|---|---|---|
| Duct (effective pulmonary end) | 1.1 mm | 1.6 mm | shunt in range (32; target 20, 10–35) inside Kang's range (1.89 ± 0.41) |
| Pulmonary resistance (and `Shunts.ips_res` alike) | ×1.3 (was ×1.2) | ×1.5 | keeps the duct peak velocity under 2.55 m/s with the dynamic valves; PA mean 35.6, Kang 34.4 at 24 h |
| RV contractility (`el_max`) | ×1.15 | ×1.4 | between 72 h and 12 h: RV output ~194, RV EF ~48 |
| `Kidneys.kf` | ×0.6 | ×0.6 | GFR on day 1 (Smeets 19.6 at 24 h) |
| `Metabolism.resp_q` | 0.864 | 0.889 | Zoppi ×1.017 |
| Baroreflex target while settling | MAP 56.5 | 55.4 | Taiwo ×0.974 |
| RV source resistance | 33.5 % of its pressure at peak outflow | 34 % | ×1.5, with the valve timing, as at 72 h |

**Valve timing** (2026-12-18, user decision): the same `Heart` settings as term_neonate_72h (`em_delay` 0.035 s, `act_rise` 0.75, `act_peak` 0.7735, `act_peak_rv` 0.7905) and RV `sr_ks` ×1.5, written by `scripts/_fix_term_valve_timing.mjs`; the generator takes the settings over from 72 h.

| ms | Before | Now | Measured |
|---|---|---|---|
| Aortic / pulmonary valve opens after the QRS onset | 60 / 63 | 69 / 71 | 72 ± 9 / 68 ± 9 (Lindner 1985, 24–30 h, [doi](https://doi.org/10.1007/BF02336549)) |
| LV / RV ejection | 181 / 183 | 185 / 194 | 184 ± 16 / 201 ± 16 (Lindner) |
| LV / RV isovolumic contraction | 70 / 74 | 45 / 48 | 45 ± 11 / 37 ± 9 (Bokiniec 2013, day 3, [doi](https://doi.org/10.5603/KP.2013.0296)) |

A stronger RV (×1.12), a weaker LV (×0.92) and ×1.1 pulmonary resistance on top brought the duct peak back to 2.42 m/s, but raised the mean PA pressure to 38.7 mmHg (Kang 34.4) and were not used.

**How the duct was chosen** (user decision 2026-11-06): a grid of 0.9–1.22 mm × PVR 1.2/1.3 put every
combination's Doppler in range. 0.9 mm / ×1.3 hit the shunt target (22) but lies below Kang's range (it matches
Ha's 24–36 h median, 0.92 mm). 1.1 mm / ×1.2 left no row out of range. The dynamic valves raised the peak velocity,
so PVR went to ×1.3 at the same 1.1 mm (user decision 2026-12-17).

**Result (2026-12-18, `probe_term_reference`, settle 180 s).** 57 of the 60 numeric targets are in range. The others are just outside: duct peak velocity 2.63 m/s (1.5–2.55), RV end-systolic volume 1.98 mL/kg (1.1–1.9) and LV stroke volume 1.91 mL/kg (mean + 2 SD 1.90).
- HR 120.1, BP 74.6/44.0 (MAP 54.2), PA 51.9/27.2 (mean 35.4)
- LV output 221, RV output 194, LV EF 68.6, RV EF 46.2
- SVC 79.4, descending aorta 103
- duct 31.0 mL/kg/min left-to-right, peak 2.63 / end-diastolic 1.92 m/s (ratio 1.37, restrictive / closing), no right-to-left flow
- foramen ovale 4.0 left-to-right
- SpO2 96.8, right-heart SvO2 77.0, pH 7.35, pCO2 40.2, BE -2.74
- GFR 22.8, urine 1.03

From 12 to 24 h the jet speeds up (2.13 → 2.63 m/s) and the end-diastolic velocity rises (1.11 → 1.92 m/s) as the duct
closes. That is the course Ha 2018 (2.02 → 2.27 m/s) and Mandorla 1990 (2.3 m/s before closure) describe. The 24 h peak
sits just above its range (1.5–2.55). Off the mean but in range: PA systolic/diastolic (52/27 vs 44/20), LV output
(221 vs 207), SVC (80 vs 86), MAP (54.2 vs 56.5).

**Checks (2026-12-18):**
- **Drift:** loaded, it holds for 15 min (time-averaged MAP 59.4 → 59.3, HR 120.5, PA mean 39.1, pH 7.353 → 7.352), without the first-minute HR transient of the earlier version.
- **Respiratory battery:** 24/24, class `term_24h`: the term targets with a static compliance floor of 0.95 (user decision 2026-11-06). The lung, unchanged from 72 h, read 1.005 at 72 and 12 h and 0.998 at 24 h when the floor was set (1.014 at 12 h and 1.009 at 24 h on 2026-12-18); compliance is lower on day 0–1 (Lødrup Carlsen 1993, direction).
- **`probe_vitals`:** clean (PAP row 18–36 h, right-heart SvO2 77.0).

## Reference values

### Hemodynamics

| Variable | Unit | 1 h | × | 12 h | × | 24 h | × | Grade 1 / 12 / 24 h | 72 h |
|---|---|---|---|---|---|---|---|---|---|
| Heart rate | bpm | 133.3 ± 18.76 (102.83–163.85) | ×1.13 | 121.5 ± 17.1 (93.73–149.35) | ×1.03 | 118.5 ± 16.67 (91.36–145.58) | ×1 | B / B / B | 118 ± 16.6 (91–145) |
| Systolic BP | mmHg | 69.2 (56.13–83.26) | ×0.935 | 71.7 (58.13–86.22) | ×0.969 | 73.2 (59.38–88.07) | ×0.99 | A / A / A | 74 (60–89) |
| Diastolic BP | mmHg | 39.9 (26.9–52.94) | ×0.868 | 43.5 (29.3–57.65) | ×0.945 | 44.3 (29.88–58.79) | ×0.964 | A / A / A | 46 (31–61) |
| Mean arterial pressure | mmHg | 52.1 (40.42–64.67) | ×0.898 | 55.4 (42.99–68.78) | ×0.955 | 56.5 (43.84–70.15) | ×0.974 | A / A / A | 58 (45–72) |
| Pulse pressure | mmHg | 29 | ×1.03 | 28.1 | ×1 | 28.8 | ×1.03 | B / B / B | 28 |
| Central venous pressure | mmHg | 1.6 (-3–4) | kept | 2–8 | kept | 2–8 | kept | C / C / C | 2–8 |
| Pulmonary artery pressure, systolic | mmHg | 62.3 (60.9–76.6) | exception | 52.51 ± 9.07 (34.4–70.7) | ×1.46 | 43.83 ± 7.9 (28–59.6) | ×1.22 | B / A / A | 36 ± 6.48 |
| Pulmonary artery pressure, mean | mmHg | 46.9 (45.8–63.6) | exception | 40.94 ± 9.32 (22.3–59.6) | ×1.62 | 34.39 ± 9.89 (14.6–54.2) | ×1.36 | B / A / A | 25.25 ± 8.29 |
| Pulmonary artery pressure, diastolic | mmHg | ref. only | derived | 23.43 ± 7.37 (8.7–38.2) | ×1.77 | 19.7 ± 8.51 (2.7–36.7) | ×1.49 | C / A / A | 13.25 ± 6.18 |

### Heart

| Variable | Unit | 1 h | × | 12 h | × | 24 h | × | Grade 1 / 12 / 24 h | 72 h |
|---|---|---|---|---|---|---|---|---|---|
| LV end-diastolic volume | mL/kg | 2.5 ± 0.3 (1.9–3.1) | kept | 2.5 ± 0.3 (1.9–3.1) | kept | 2.5 ± 0.3 (1.9–3.1) | kept | C / C / C | 2.5 ± 0.3 (1.9–3.1) |
| LV end-systolic volume | mL/kg | 0.9 ± 0.2 (0.5–1.3) | kept | 0.9 ± 0.2 (0.5–1.3) | kept | 0.9 ± 0.2 (0.5–1.3) | kept | C / C / C | 0.9 ± 0.2 (0.5–1.3) |
| LV stroke volume | mL/kg | 1.782 ± 0.11 (1.56–2.12) | ×1.11 | 1.712 ± 0.11 (1.5–2.03) | ×1.07 | 1.68 ± 0.11 (1.47–1.99) | ×1.05 | B / B / B | 1.6 ± 0.1 (1.4–1.9) |
| LV ejection fraction | % | 61.6 ± 3.31 (54.97–68.13) | ×0.975 | 62.1 ± 3.34 (55.44–68.71) | ×0.983 | 62.7 ± 3.37 (55.92–69.31) | ×0.992 | B / A / A | 63.2 ± 3.4 (56.4–69.9) |
| RV end-diastolic volume | mL/kg | 3.1 ± 0.3 (2.5–3.7) | kept | 3.1 ± 0.3 (2.5–3.7) | kept | 3.1 ± 0.3 (2.5–3.7) | kept | C / C / C | 3.1 ± 0.3 (2.5–3.7) |
| RV end-systolic volume | mL/kg | 1.5 ± 0.2 (1.1–1.9) | kept | 1.5 ± 0.2 (1.1–1.9) | kept | 1.5 ± 0.2 (1.1–1.9) | kept | C / C / C | 1.5 ± 0.2 (1.1–1.9) |
| RV stroke volume | mL/kg | 1.6 ± 0.2 (1.2–2) | kept | 1.6 ± 0.2 (1.2–2) | kept | 1.6 ± 0.2 (1.2–2) | kept | C / C / C | 1.6 ± 0.2 (1.2–2) |
| RV ejection fraction | % | 52.5 ± 3.3 (45.9–59.1) | kept | 52.5 ± 3.3 (45.9–59.1) | kept | 52.5 ± 3.3 (45.9–59.1) | kept | C / C / C | 52.5 ± 3.3 (45.9–59.1) |

### Regional and coronary flows

| Variable | Unit | 1 h | × | 12 h | × | 24 h | × | Grade 1 / 12 / 24 h | 72 h |
|---|---|---|---|---|---|---|---|---|---|
| Left ventricular output | mL/kg/min | 261.6 (144.15–379.05) | ×1.33 | 221.5 (122–320.9) | ×1.13 | 206.6 (113.86–299.41) | ×1.05 | B / B / B | 196 (108–284) |
| Right ventricular output | mL/kg/min | 199 (100–298) | kept | 199 (100–298) | kept | 199 (100–298) | kept | C / C / C | 199 (100–298) |
| SVC flow | mL/kg/min | 79.5 (26.82–132.19) | ×0.958 | 84.7 (28.56–140.76) | ×1.02 | 85.6 (28.88–142.36) | ×1.03 | B / B / B | 83 (28–138) |
| Descending aorta flow | mL/kg/min | 99 (57–141) | kept | 99 (57–141) | kept | 99 (57–141) | kept | C / C / C | 99 (57–141) |
| Cerebral blood flow | mL/kg/min | 20.6 (7.09–68) | ×0.723 | 21.8 (7.51–72) | ×0.766 | 27.9 (9.59–92) | ×0.979 | B / B / B | 28.5 (9.8–94) |
| Intestinal (SMA) flow | mL/kg/min | 29.6 ± 8.94 | ×0.688 | 29.9 ± 9.03 | ×0.694 | 39.4 ± 11.92 | ×0.917 | B / B / B | 43 ± 13 |
| Renal blood flow | mL/kg/min | 25.1 | ×0.892 | 23.8 | ×0.847 | 24.3 | ×0.865 | B / B / B | ref. only |
| Hepatic arterial / coeliac flow | mL/kg/min | 22.1 | ×0.817 | 24.4 | ×0.901 | 28.2 | ×1.04 | B / B / B | ref. only |
| Coronary flow (whole heart) | mL/min | 22 (18–28) | kept | 22 (18–28) | kept | 22 (18–28) | kept | C / C / C | 22 (18–28) |
| Myocardial O2 use | mL/100 g/min | 14 (10–19) | kept | 14 (10–19) | kept | 14 (10–19) | kept | C / C / C | 14 (10–19) |

### Lungs and breathing

| Variable | Unit | 1 h | × | 12 h | × | 24 h | × | Grade 1 / 12 / 24 h | 72 h |
|---|---|---|---|---|---|---|---|---|---|
| Respiratory rate | /min | 44 (32–57) | kept | 44 (32–57) | kept | 44 (32–57) | kept | C / C / C | 44 (32–57) |
| Tidal volume | mL/kg | 5.57 ± 1.06 | kept | 5.57 ± 1.06 | kept | 5.57 ± 1.06 | kept | C / C / C | 5.57 ± 1.06 |
| Minute ventilation | mL/kg/min | 215 ± 51.7 | kept | 215 ± 51.7 | kept | 215 ± 51.7 | kept | C / C / C | 215 ± 51.7 |
| Inspiratory time fraction (Ti/Ttot) | - | 0.4 | kept | 0.4 | kept | 0.4 | kept | C / C / C | 0.4 |
| Peak tidal inspiratory flow | L/min/kg | 0.83 ± 0.2 | kept | 0.83 ± 0.2 | kept | 0.83 ± 0.2 | kept | C / C / C | 0.83 ± 0.2 |
| Peak tidal expiratory flow | L/min/kg | 0.64 ± 0.19 | kept | 0.64 ± 0.19 | kept | 0.64 ± 0.19 | kept | C / C / C | 0.64 ± 0.19 |
| Respiratory system compliance | mL/cmH2O | 3.6 (3.2–4) | kept | 3.6 (3.2–4) | kept | 3.6 (3.2–4) | kept | C / C / C | 3.6 (3.2–4) |
| Respiratory system resistance | cmH2O/L/s | 52 ± 5.6 | kept | 52 ± 5.6 | kept | 52 ± 5.6 | kept | C / C / C | 52 ± 5.6 |
| Functional residual capacity | mL/kg | 25.1 (22.08–29.69) | ×0.928 | 25.9 (22.71–30.54) | ×0.954 | 27.1 (23.8–32) | ×1 | B / B / B | 27.1 (23.8–32) |
| Anatomic dead space | mL/kg | 2.2 | kept | 2.2 | kept | 2.2 | kept | C / C / C | 2.2 |
| Pleural (oesophageal) pressure swing | cmH2O | 7.3 ± 1.4 | kept | 7.3 ± 1.4 | kept | 7.3 ± 1.4 | kept | C / C / C | 7.3 ± 1.4 |
| Ventilatory response to CO2 | mL/kg/min per mmHg | 38.7 (12–67) | kept | 38.7 (12–67) | kept | 38.7 (12–67) | kept | C / C / C | 38.7 (12–67) |

### Gases

| Variable | Unit | 1 h | × | 12 h | × | 24 h | × | Grade 1 / 12 / 24 h | 72 h |
|---|---|---|---|---|---|---|---|---|---|
| SpO2 (pre-ductal) | % | 97.3 ± 1.4 | kept | 97.3 ± 1.4 | kept | 97.3 ± 1.4 | kept | C / C / C | 97.3 ± 1.4 |
| pH | - | 7.32 (7.27–7.37) | exception | 7.395 ± 0.037 (7.312–7.473) | kept | 7.395 ± 0.037 (7.312–7.473) | kept | C / C / C | 7.395 ± 0.037 (7.312–7.473) |
| pCO2 | mmHg | 36 (31–41) | exception | 38.7 ± 5.1 (28.5–48.7) | kept | 38.7 ± 5.1 (28.5–48.7) | kept | C / C / C | 38.7 ± 5.1 (28.5–48.7) |
| HCO3 | mmol/L | 18 (16–20) | exception | 23.4 | kept | 23.4 | kept | C / C / C | 23.4 |
| Base excess | mmol/L | -5 (-7–-3) | exception | -4–2 | kept | -4–2 | kept | C / C / C | -4–2 |
| PaO2 | mmHg | 60–90 | kept | 60–90 | kept | 60–90 | kept | C / C / C | 60–90 |
| End-tidal CO2 | mmHg | ref. only | kept | ref. only | kept | ref. only | kept | C / C / C | ref. only |
| Mixed venous O2 saturation (right heart, before the duct) | % | 76 (70–80) | kept | 76 (70–80) | kept | 76 (70–80) | kept | C / C / C | – |
| Pulmonary artery O2 saturation (includes the ductal admixture) | % | ref. only | kept | ref. only | kept | ref. only | kept | C / C / C | 76 (70–80) |
| SpO2 post-ductal | % | ref. only | kept | ref. only | kept | ref. only | kept | C / C / C | – |

### Metabolism

| Variable | Unit | 1 h | × | 12 h | × | 24 h | × | Grade 1 / 12 / 24 h | 72 h |
|---|---|---|---|---|---|---|---|---|---|
| Oxygen consumption | mL/kg/min | 8.4 ± 1.51 (6.3–9.5) | kept | 8.4 ± 1.51 (6.3–9.5) | kept | 8.4 ± 1.51 (6.3–9.5) | kept | C / C / C | 8.4 ± 1.51 (6.3–9.5) |
| Core temperature | degC | 37 (36.5–37.5) | kept | 37 (36.5–37.5) | kept | 37 (36.5–37.5) | kept | C / C / C | 37 (36.5–37.5) |
| Plasma glucose | mmol/L | 4 ± 0.7 | kept | 4 ± 0.7 | kept | 4 ± 0.7 | kept | C / C / C | 4 ± 0.7 |
| Lactate | mmol/L | 2.2 (1.26–5.19) | ×1.57 | 2 (1.14–4.71) | ×1.43 | 1.8 (1.03–4.24) | ×1.29 | B / B / B | 1.4 (0.8–3.3) |
| Respiratory quotient | - | 0.908 (0.85–0.96) | ×1.07 | 0.889 (0.84–0.94) | ×1.05 | 0.864 (0.81–0.92) | ×1.02 | B / B / B | 0.85 (0.8–0.9) |

### Blood

| Variable | Unit | 1 h | × | 12 h | × | 24 h | × | Grade 1 / 12 / 24 h | 72 h |
|---|---|---|---|---|---|---|---|---|---|
| Hemoglobin | g/dL | 16.4 (12.33–20.43) | ×0.964 | 17.6 (13.3–22) | ×1.04 | 17.3 (13.03–21.59) | ×1.02 | B / B / B | 17 (12.8–21.2) |
| Hematocrit | % | 47.7 (35.65–60.23) | ×0.964 | 51.4 (38.4–64.9) | ×1.04 | 50.4 (37.67–63.64) | ×1.02 | B / B / B | 49.5 (37–62.5) |
| Blood volume | mL/kg | 88.2 (83.02–93.4) | ×1.04 | 82 (77–87) | ×0.963 | 83.5 (78.57–88.39) | ×0.982 | B / B / B | 80–90 |

### Kidneys

| Variable | Unit | 1 h | × | 12 h | × | 24 h | × | Grade 1 / 12 / 24 h | 72 h |
|---|---|---|---|---|---|---|---|---|---|
| GFR | mL/min/1.73m2 | 19.6 (13.07–26.13) | ×0.653 | 19.6 (13.07–26.13) | ×0.653 | 19.6 (13.07–26.13) | ×0.653 | C / A / A | 30 (20–40) |
| Urine output | mL/kg/h | 1–3 | kept | 1–3 | kept | 1–3 | kept | C / C / C | 1–3 |

### Shunts

| Variable | Unit | 1 h | × | 12 h | × | 24 h | × | Grade 1 / 12 / 24 h | 72 h |
|---|---|---|---|---|---|---|---|---|---|
| Ductal net left-to-right flow | mL/kg/min | 70 (60–80) | derived | 35 (25–47) | derived | 20 (10–35) | derived | B / B / B | 4 |
| Foramen ovale | mL/kg/min | ref. only | kept | ref. only | kept | ref. only | kept | C / C / C | ref. only |
| Ductal diameter | mm | 4.85 (3.4–6.9) |  | 2.47 ± 0.49 (1.49–3.45) |  | 1.89 ± 0.41 (1.07–2.71) |  | A/B / A / A | – |
| Ductal right-to-left time | % of steps | 5–30 |  | 0–10 |  | 0–5 |  | A/B / A / A | – |
| Ductal peak L->R velocity | m/s | 1.4 (0.8–2.2) |  | 1.7 (1.1–2.3) |  | 2.15 (1.5–2.55) |  | B / A/B / A/B | – |
| Ductal end-diastolic L->R velocity | m/s | ref. only |  | 0.8–2 |  | 0.8–2.3 |  | C / C / C | – |
| Ductal peak / end-diastolic velocity | - | ref. only |  | 1–2.2 |  | 1–2.2 |  | C / C / C | – |

## Sources

- `aburawi2012`: Aburawi EH et al. Coronary flow in neonates with impaired intrauterine growth. J Am Soc Echocardiogr 2012;25:313-8 ([doi](https://doi.org/10.1016/j.echo.2011.11.019))
- `agata1991`: Agata Y, Hiraishi S, Oguchi K et al. Changes in left ventricular output from fetal to early neonatal life. J Pediatr 1991;119:441-5 (34 term, fetal, 1, 24, 96 h) ([doi](https://doi.org/10.1016/s0022-3476(05)82060-8))
- `agata1994`: Agata Y, Hiraishi S, Misawa H et al. Regional blood flow distribution and left ventricular output during early neonatal life: a quantitative ultrasonographic assessment. Pediatr Res 1994;36:805-10 (23 term, pulsed Doppler at 1, 4-8, 24, 96 h; PDF in reference-value-papers) ([doi](https://doi.org/10.1203/00006450-199412000-00022))
- `bailey2013`: Bailey SM et al. Am J Perinatol 2014;31:339-44 ([doi](https://doi.org/10.1055/s-0033-1349894))
- `brockmann2011`: Brockmann PE et al. Arch Dis Child Fetal Neonatal Ed 2011;96:F335-8 ([doi](https://doi.org/10.1136/adc.2010.196758))
- `carmichael2025`: Carmichael TG et al. The application of magnetic susceptibility separation for measuring cerebral oxygenation in preterm neonates. Pediatr Res 2025;98:715-22 ([doi](https://doi.org/10.1038/s41390-025-03966-6))
- `cohen1991`: Cohen G, Xu C, Henderson-Smart D. Ventilatory response of the sleeping newborn to CO2 during normoxic rebreathing. J Appl Physiol 1991;71:168-74 ([doi](https://doi.org/10.1152/jappl.1991.71.1.168))
- `cousineau2005`: Cousineau J et al. Clin Biochem 2005;38:905-7 ([doi](https://doi.org/10.1016/j.clinbiochem.2005.07.006))
- `drayton1987`: Drayton MR, Skidmore R. Ductus arteriosus blood flow during first 48 hours of life. Arch Dis Child 1987;62:1030-4 ([doi](https://doi.org/10.1136/adc.62.10.1030))
- `dudenhausen1997`: Dudenhausen JW et al. cord blood gases ([doi](https://doi.org/10.1016/s0020-7292(97)02890-7))
- `fleming2011`: Fleming S et al. Lancet 2011;377:1011-8 ([doi](https://doi.org/10.1016/S0140-6736(10)62226-X))
- `gerhardt1987`: Gerhardt T, Reifenberg L, Hehre D, Feller R, Bancalari E. Pulmonary mechanics in normal infants and young children during first 5 years of life. Pediatr Pulmonol 1987;3:309-16 ([doi](https://doi.org/10.1002/ppul.1950030506))
- `glow2020`: Harris DL et al. Glucose profiles in healthy term infants in the first 5 days (GLOW). J Pediatr 2020;223:34-41 ([doi](https://doi.org/10.1016/j.jpeds.2020.02.079))
- `glow2021`: Harris DL et al. Lactate, ketones and glucose in healthy term infants (GLOW). J Pediatr 2021 ([doi](https://doi.org/10.1016/j.jpeds.2020.12.063))
- `groves2011`: Groves AM et al. Arch Dis Child Fetal Neonatal Ed 2011;96:F86-91 ([doi](https://doi.org/10.1136/adc.2010.189142))
- `ha2018`: Ha KS et al. J Korean Med Sci 2018;33:e155 ([doi](https://doi.org/10.3346/jkms.2018.33.e155))
- `hannover2018`: Healthy term neonates during quiet sleep, Hannover. Acta Paediatr 2019;108:231-8 ([doi](https://doi.org/10.1111/apa.14470))
- `he2011`: He SR et al. Chin Med J 2011;124:2284-9, PMID 21933558
- `hiraishi1987`: Hiraishi S et al. Two-dimensional Doppler echocardiographic assessment of closure of the ductus arteriosus in normal newborn infants. J Pediatr 1987;111:755 ([doi](https://doi.org/10.1016/s0022-3476(87)80263-9))
- `hiraishi1991`: Hiraishi S et al. Interatrial shunt flow profiles in newborn infants. Br Heart J 1991;65:41-5 ([doi](https://doi.org/10.1136/hrt.65.1.41))
- `jhaveri2023`: Jhaveri S et al. J Cardiovasc Magn Reson 2023;25:26 ([doi](https://doi.org/10.1186/s12968-023-00932-1))
- `kang2016`: Kang C et al. Pulmonary artery pressure and ductus arteriosus closure in term neonates. Medicine 2016;95:e2599 ([doi](https://doi.org/10.1097/MD.0000000000002599))
- `katier2006`: Katier N et al. Pediatr Pulmonol 2006;41:1058-64 ([doi](https://doi.org/10.1002/ppul.20492))
- `koch1968`: Koch G, Wendel H. Adjustment of arterial blood gases and acid base balance in the normal newborn infant during the first week of life. Biol Neonat 1968;12:136-61 (not read: no abstract or full text available) ([doi](https://doi.org/10.1159/000240100))
- `lee1999`: Lee S et al. Functional residual capacity after vaginal and caesarean delivery. Pediatr Pulmonol 1999;27:318-21 ([doi](https://doi.org/10.1002/(sici)1099-0496(199905)27:5<318::aid-ppul4>3.0.co;2-e))
- `lee2009`: Lee A et al. Superior vena cava flow in healthy term infants. Arch Dis Child Fetal Neonatal Ed 2010 ([doi](https://doi.org/10.1136/adc.2009.176883))
- `linderkamp1992`: Linderkamp O et al. The effect of early and late cord-clamping on blood viscosity and other hemorheological parameters in full-term neonates. Acta Paediatr 1992;81:745-50 ([doi](https://doi.org/10.1111/j.1651-2227.1992.tb12095.x))
- `liu2014`: Liu P et al. NMR Biomed 2014;27:332 ([doi](https://doi.org/10.1002/nbm.3067))
- `lopez2011`: Lopez E et al. Pediatr Pulmonol 2011;46:896-902 ([doi](https://doi.org/10.1002/ppul.21445))
- `mandorla1990`: Mandorla S et al. The ductus arteriosus in healthy newborn infants studied by continuous Doppler. G Ital Cardiol 1990 (abstract), PMID 2272416
- `migdal1987`: Migdal M et al. Pediatr Pulmonol 1987;3:214-8 ([doi](https://doi.org/10.1002/ppul.1950030404))
- `moriette1985`: Moriette G, Van Reempts P, Moore M, Cates D, Rigatto H. The effect of rebreathing CO2 on ventilation and diaphragmatic electromyography in newborn infants. Respir Physiol 1985;62:387-97 ([doi](https://doi.org/10.1016/0034-5687(85)90093-3))
- `mortola1996`: Mortola JP, Lanthier C. The ventilatory and metabolic response to hypercapnia in newborn mammalian species. Respir Physiol 1996;103:263-70 ([doi](https://doi.org/10.1016/0034-5687(95)00093-3))
- `nelle1993`: Nelle M et al. The effect of Leboyer delivery on blood viscosity and other hemorheologic parameters in term neonates. Am J Obstet Gynecol 1993;169:189-93 ([doi](https://doi.org/10.1016/0002-9378(93)90161-b))
- `nowotny1998`: Nowotny T et al. Pediatr Pulmonol 1998;26:138-44 (9 term controls) ([doi](https://doi.org/10.1002/(sici)1099-0496(199808)26:2<138::aid-ppul12>3.0.co;2-2))
- `papastamelos1995`: Papastamelos C, Panitch HB, England SE, Allen JL. Developmental changes in chest wall compliance in infancy and early childhood. J Appl Physiol 1995;78:179-84 ([doi](https://doi.org/10.1152/jappl.1995.78.1.179))
- `photo2001`: Oxygen consumption during phototherapy, Arch Dis Child Fetal Neonatal Ed 2001;85:F49-52 ([doi](https://doi.org/10.1136/fn.85.1.f49))
- `poets1996`: Poets CF et al. Eur J Pediatr 1996;155:219-23 ([doi](https://doi.org/10.1007/BF01953942))
- `rigatto1991`: Rigatto H, Kwiatkowski KA, Hasan SU, Cates DB. The ventilatory response to endogenous CO2 in preterm infants. Am Rev Respir Dis 1991;143:101-4 ([doi](https://doi.org/10.1164/ajrccm/143.1.101))
- `schmalisch2001`: Schmalisch G et al. Eur Respir J 2001;17:108-14 ([doi](https://doi.org/10.1183/09031936.01.17101080))
- `schmalisch2005`: Schmalisch G et al. BMC Pediatr 2005;5:36 ([doi](https://doi.org/10.1186/1471-2431-5-36))
- `shiraishi1991`: Shiraishi H, Yanagisawa M. Bidirectional flow through the ductus arteriosus in normal newborns. Pediatr Cardiol 1991;12:201 ([doi](https://doi.org/10.1007/BF02310566))
- `siassi1980`: Siassi B et al. Central venous pressure in preterm infants. Biol Neonate 1980;37:285-90 ([doi](https://doi.org/10.1159/000241288))
- `skinner1991`: Skinner JR et al. Doppler echocardiographic estimates of pulmonary artery pressure in the first days of life. Arch Dis Child 1991;66:386-90 ([doi](https://doi.org/10.1136/adc.66.4_spec_no.386))
- `smeets2022`: Smeets NJL et al. J Am Soc Nephrol 2022;33:1277-92 ([doi](https://doi.org/10.1681/ASN.2021101326))
- `smolich1996`: Smolich JJ, Berger PJ, Walker AM. Interrelation between ventricular function, myocardial blood flow, and O2 consumption changes at birth in lambs. Am J Physiol 1996;270:H741-9 ([doi](https://doi.org/10.1152/ajpheart.1996.270.2.H741))
- `stocks1994`: Stocks J et al. Eur Respir J 1994;7:11-6 ([doi](https://doi.org/10.1183/09031936.94.07010011))
- `stokes1986`: Stokes GM et al. Pediatr Pulmonol 1986;2:89-93 ([doi](https://doi.org/10.1002/ppul.1950020206))
- `taiwo2022`: Taiwo AB et al. Blood pressure profile and trends in the neonatal transitioning period. Glob Pediatr Health 2022;9:2333794X221099263 ([doi](https://doi.org/10.1177/2333794X221099263))
- `textbook`: General neonatal textbook range; no healthy-term primary source found
- `tohoku2002`: Left ventricular systolic and diastolic function during early neonatal period. Tohoku J Exp Med 2002;197:151 ([doi](https://doi.org/10.1620/tjem.197.151))
- `tveiten2021`: Tveiten L et al. Heart rate during the first 24 hours in term-born infants. Arch Dis Child Fetal Neonatal Ed 2021 ([doi](https://doi.org/10.1136/archdischild-2020-320761))
- `vanderhoeven1996`: van der Hoeven MA, Maertzdorf WJ, Blanco CE. Continuous central venous oxygen saturation (ScvO2) measurement using a fibre optic catheter in newborn infants. Arch Dis Child Fetal Neonatal Ed 1996;74:F177-81 ([doi](https://doi.org/10.1136/fn.74.3.f177))
- `vanlaere2018`: van Laere D et al. Application of NPE in the assessment of a patent ductus arteriosus. Pediatr Res 2018;84:S46 ([doi](https://doi.org/10.1038/s41390-018-0077-x))
- `walther1993`: Walther FJ, Benders MJ, Leighton JO. Early changes in the neonatal circulatory transition. J Pediatr 1993;123:625 ([doi](https://doi.org/10.1016/s0022-3476(05)80966-7))
- `wolfsberger2023`: Wolfsberger CH et al. Peripheral muscle fractional tissue oxygen extraction in stable term and preterm neonates during the first 24 h after birth. Front Pediatr 2023;11:1276769 ([doi](https://doi.org/10.3389/fped.2023.1276769))
- `yasuoka2002`: Yasuoka K et al. Left anterior descending coronary artery flow and its relation to age in children. J Am Soc Echocardiogr 2002;15:69-75 ([doi](https://doi.org/10.1067/mje.2002.115537))
- `yau1994`: Yau KI, Fang LJ. Pulmonary mechanics and the energetics of breathing in healthy infants. J Formos Med Assoc 1994;93:110-6, PMID 7912580
- `zoppi1998`: Zoppi G et al. Respiratory quotient changes in full term newborn infants within 30 hours from birth before start of milk feeding. Eur J Clin Nutr 1998;52:360-2 ([doi](https://doi.org/10.1038/sj.ejcn.1600564))
