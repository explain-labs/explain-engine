# PA-IVS reference (paivs, paivs_small_rv, 72 h, PGE1)

Two term neonates (3.545 kg, 72 h) with **pulmonary atresia and an intact ventricular septum**, the duct held open on PGE1, before right-ventricular decompression. Both are generated from `term_neonate_72h` by `scripts/_make_paivs.mjs` (lever table in its header), given the interventricular septum with `scripts/_add_septum.mjs`, and validated against literature reference sets:

```
python3 scripts/reference/_build_paivs_reference.py .
node scripts/probe_term_reference.mjs paivs          --ref scripts/reference/paivs.json
node scripts/probe_term_reference.mjs paivs_small_rv --ref scripts/reference/paivs_small_rv.json
```

| Scenario | Type | Tricuspid valve | RV | TR | Basel figure |
|---|---|---|---|---|---|
| `paivs` | tripartite RV | TV/MV 0.95 (11.6 mm) | contractility ×1.5 | 10 % leak: large volume | `077_1` |
| `paivs_small_rv` | small, hypertrophied RV (the RV-dependent-coronary type) | TV/MV 0.55 (6.7 mm) | cavity ×0.4, stiffness ×3, contractility ×2 | 3 % leak: small volume | `077_3` |

Shared: pulmonary valve atretic (`RV_PA` disabled), no VSD, RV free wall as thick as the LV's (`HeartFunction.wall_frac_rv`), foramen 6 mm, duct 3.5 mm on PGE1, hypoxic ventilatory depression re-anchored to the resting PaO₂ (as in the ToF family).

## The physiology

The RV is a blind chamber: it fills from the right atrium in diastole and, with no outflow, empties **only backwards** through the tricuspid valve in systole. All systemic venous return crosses the foramen right-to-left and mixes in the left atrium, so the LV is the only pump and carries Qp + Qs; the lungs are fed only by the duct (aorta → PA). With complete mixing, SpO₂ is set by Qp:Qs alone (Rudolph ch 15).

**Both RVs are suprasystemic** (user decision 2026-12-23). Rudolph writes that a large RV with free TR "does not usually exceed systemic" pressure, but the catheter data say otherwise: RV/LV 1.43–2.33 in tripartite RVs with severe TR (Lee 2009), RV/aorta 1.6 ± 0.4 (Giordano 2022). Rudolph's description fits the dilated, Ebstein-like variant. The two types therefore differ in **size and valve**, not in pressure ranking:

- `paivs`: a large regurgitant volume (363 mL/kg/min) at a 4.6 m/s jet, RV/LV 1.38, septum about flat;
- `paivs_small_rv`: little regurgitation (47 mL/kg/min) at a 5.5 m/s jet, RV/LV 1.90, septum pushed into the LV in systole (eccentricity index 1.85, a D-shaped LV).

**The leak decides whether the RV can be suprasystemic at all.** A 30 % leak (a ~6 mm hole) emptied the RV so easily that its peak stayed at 38 mmHg at any contractility; a suprasystemic RV with severe TR needs a smaller orifice and a fast jet. The tricuspid annuli match Manhem 2025's *measured* diameters, not just its ratios (11.5–12.0 mm decompressed group, 6.7–7.5 mm not decompressed).

**Duct size sets the saturation, not the pressure.** Duct 2 → 2.5 → 3 → 3.5 mm: SpO₂ ~60 → 70 → 75 → 77 (`paivs`), MAP ~45 throughout. 3.5 mm chosen (Rudolph's ~80 %).

## Results (probe_term_reference, 180 s settle, 20 s window)

25 ok, 3 documented limitations, 4 report-only rows, 0 off in each set.

| Row | `paivs` | `paivs_small_rv` | Reference | Source |
|---|---|---|---|---|
| RV peak | 95 | 128 | 77–140 / 90–140 | Giordano 2022, Lee 2009 / Rudolph Fig 15.4 |
| RV / LV peak | 1.38 | 1.90 | 1.3–1.5 / 1.5–2.0 | user decision on Lee, Giordano, Rudolph, Akagi |
| TR volume, mL/kg/min | 363 | 47 | ≥ 150 / ≤ 100 | rule (Rudolph) |
| TR jet, m/s | 4.59 | 5.51 | 3.9–5.3 / 4.6–5.9 | derived from Giordano's echo RVSP / Rudolph's RV |
| TV / MV | 0.95 | 0.55 | 0.78–1.09 / 0.41–0.82 | Manhem 2025 |
| SpO₂, % | 76.9 | 78.8 | 70–90 | Rudolph, Giordano |
| Systemic venous so₂, % | 50.1 | 47.9 | 45–60 | Rudolph Fig 15.4 |
| Qp:Qs | 1.57 | 1.75 | 1.2–2.2 | derived (complete mixing, Fig 15.4) |
| Qs, mL/kg/min | 125 | 116 | 108–284 | term LVO (borrowed) |
| RA / LA mean, mmHg | 8.4 / 7.1 | 6.9 / 5.8 | 4–10 / 3–8 | Rudolph Fig 15.4 |
| Lactate, pH | 2.5, 7.42 | 2.3, 7.43 | term (borrowed) | |
| SpO₂ after duct closure | 2 % | 1 % | ≤ 40 (collapse) | rule |
| **MAP** | 42.5 lim | 42.7 lim | 45–72 | term (borrowed) |
| **PaO₂** | 29.5 lim | 30.6 lim | 35–40 | Rudolph |
| **LVEF** | 77 lim | 78 lim | 60 ± 9 | Gentles 1993 |

## Limitations

- **MAP 42–43.** The 3.5 mm duct drains the aorta in diastole (diastolic ~31 mmHg), as in `tof_pa` (46.7). The floor is borrowed from the healthy term baby; no measured PA-IVS neonatal pressure was found, so systemic resistance was not raised to meet it.
- **PaO₂ ~30 against Rudolph's 35–40.** His SaO₂ ~80 % and PaO₂ 35–40 fit together only on an adult dissociation curve. At 72 h, with mostly fetal haemoglobin, the model's SpO₂ of 77–79 % gives ~30 mmHg. The saturation is matched; the PaO₂ follows from it.
- **LVEF 77 %.** The volume-loaded LV carries Qp + Qs (~320 mL/kg/min, ~1.6× the term output). Gentles 1993 spans 2 d – 33 mo, mostly beyond the duct-dependent neonatal state.
- **No coronary sinusoids.** The engine has no coronary vessel network, so the RV-dependent coronary circulation of the small-RV type (~9 % severe, Hanley 1993; TV z ≤ −2.5 predicts it, Satou 2000) is described, not modelled. Decompressing that RV would be lethal in reality and harmless in the model.
- **Gaps with no PA-IVS-specific neonatal data:** heart rate, blood pressure, lactate, TR volume, foramen and duct diameters on PGE1, LV output. Graded C (borrowed or rule).
- **Read-outs:** `Monitor.svo2` reads the PA, which carries aortic blood here; the systemic venous saturation is the blood crossing the foramen. The tricuspid halves' own `velocity` read-out is blank while the leaflets are shut, so the TR jet is backward flow ÷ open area.

## Sources

Rudolph AM, *Congenital Diseases of the Heart*, 3rd ed., 2009, ch 15 (Fig 15.4). Lee 2009 [10.3349/ymj.2009.50.2.245](https://doi.org/10.3349/ymj.2009.50.2.245). Giordano 2022 [10.1111/echo.15358](https://doi.org/10.1111/echo.15358). Manhem 2025 [10.1007/s00246-024-03566-x](https://doi.org/10.1007/s00246-024-03566-x). Satou 2000 [10.1016/s0002-9149(00)00763-3](https://doi.org/10.1016/s0002-9149(00)00763-3). Akagi 1993 [10.1016/0002-9149(93)90356-h](https://doi.org/10.1016/0002-9149(93)90356-h). Gentles 1993 (PMID 8222152). Matter 2013 [10.1007/s00246-012-0608-x](https://doi.org/10.1007/s00246-012-0608-x). Hanley 1993 (PMID 8445920).
