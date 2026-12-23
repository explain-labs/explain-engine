# Duct- and Foramen-Ovale-Dependent Congenital Heart Disease

*A clinical reference and engine-mapping for the Explain neonatal simulator.*

This document catalogs the **congenital heart defects (CHD) that dominate the neonatal intensive care unit because they depend on the ductus arteriosus and/or the foramen ovale (atrial septum) for survival**. These are the lesions in which a neonate is stable in utero and for the first hours-to-days of life, then collapses — with profound cyanosis or cardiogenic shock — as the duct and/or foramen ovale physiologically close. That transition, and the way it is governed by the pulmonary-to-systemic flow ratio (Qp:Qs) and the PVR/SVR balance, is exactly the physiology a simulator can teach.

It is organized in four parts:

1. **[Physiological taxonomy](#1-physiological-taxonomy)** — the four dependency categories.
2. **[Lesion catalog](#2-lesion-catalog)** — the curated NICU-core set, each mapped to the engine's levers.
3. **[Engine-lever summary & limitations](#3-engine-lever-summary--limitations)** — what is buildable today, what needs rewiring, what the engine cannot represent.
4. **[Build roadmap](#4-build-roadmap)** and **[bibliography](#5-bibliography)**.

> Scope note: this is the *curated NICU-core set* (~14 lesions across all four categories), not an exhaustive enumeration of every duct/FO-dependent variant.

---

## 1. Physiological taxonomy

The clinical organizing principle is **what the patent channel is keeping alive**:

| Category | What the duct/FO supplies | Closure event → presentation |
|---|---|---|
| **A. Duct-dependent pulmonary blood flow** | Lungs (systemic→pulmonary flow via PDA) | Duct closes → profound, O₂-resistant **cyanosis** |
| **B. Duct-dependent systemic blood flow** | Body (right→left flow via PDA) | Duct closes → **cardiogenic shock** (mimics sepsis) |
| **C. Duct- *and* FO-dependent mixing** (d-TGA) | Inter-circulatory mixing (parallel circuits) | Inadequate mixing → cyanosis; needs PDA **and** atrial shunt |
| **D. FO / atrial-septum-dependent** | Obligatory atrial-level shunt | Restrictive/intact atrial septum → emergency |

The unifying teaching concept is the **balanced parallel circulation**. In a duct-dependent lesion the systemic and pulmonary circuits run in parallel (rather than in series), sharing output across the duct and/or a septal communication; the patient's stability is set by the Qp:Qs ratio, which is in turn governed by the relative resistances of the two beds (PVR vs SVR). Lowering PVR (extra O₂, hyperventilation, alkalosis) floods the lungs at the expense of systemic flow in duct-dependent *systemic* lesions, and conversely helps in duct-dependent *pulmonary* lesions. This PVR/SVR lever is precisely what the engine exposes, which is why these lesions are well-suited to simulation (Khalil/Schranz 2019 [#1]; Martins 2008 [#16]).

**Prostaglandin E1 (alprostadil, PGE1)** maintains or reopens ductal patency and is the shared pharmacological rescue across categories A, B, and C; the highest-tier evidence is the Cochrane review (Akkinapally 2018 [#4]). Category D lesions add a second rescue — **balloon atrial septostomy** (the Rashkind procedure, first described 1966 [#17]) — to enlarge the atrial communication. Pulse-oximetry screening for critical CHD (pre- and post-ductal SpO₂) is the population-level safety net (Mahle 2009 AHA/AAP statement [#6]).

---

## 2. Lesion catalog

For each lesion: the **dependency**, the **mechanism**, and the **engine levers** that reproduce it. All cited engine identifiers were verified against the current tree:

- Ductus → `Pda` model, resistor `AAR_DA` wired `AAR → PA`, levers `diameter_relative` / `length` / `discharge_coeff` (bidirectional; see [`Pda.js`](../component_models/Pda.js) and [`docs/Pda.md`](./Pda.md) if present).
- Foramen ovale → `Shunts.diameter_fo` (LA↔RA via the split resistors `LA_RAIVCI` / `LA_RASVC`, with flap-valve asymmetry `fo_lr_factor`); restrictive/intact = `diameter_fo → 0`. **`fo_lr_factor` is 1.0 in every shipped postnatal scenario.** Entries below written before 2026-11 describe it as "the baseline 25"; that was the old flap value and the number is stale wherever it appears — the lesions that need an easy R→L shunt get it from the pressure difference, not from the flap.
- VSD → `Shunts.diameter_vsd` (LV↔RV). Intrapulmonary shunt → `Shunts.ips_res`. See [`Shunts.js`](../component_models/Shunts.js).
- Valves are `HeartValve`s (a `Resistor` subclass) in `Heart.components`: `LA_LV` (mitral), `RV_PA` (pulmonary), `LV_AA` (aortic). The **tricuspid is split** into two resistors `RAIVCI_RV` + `RASVC_RV` (there is no single `RA_RV` valve model — `RA_RV` is only a diagram connector grouping the two). **Atresia** = `no_flow: true`; **stenosis** = narrow the opening, `open_frac` < 1 (set on both halves of the tricuspid), or a smaller `diameter` for a hypoplastic annulus; **regurgitation** = `a_min_frac` > 0. See [HeartValve](./HeartValve.md).
- **TGA outflow tracts are pre-wired but disabled** in `term_neonate_72h.json`: `RV_AA` (RV→AA, `is_enabled: false`) and `LV_PA` (LV→PA, `is_enabled: false`), alongside the normal `RV_PA` and `LV_AA`.

### A. Duct-dependent pulmonary blood flow

In these lesions the right-heart outflow to the lungs is obstructed or absent, so pulmonary blood flow arrives **backwards through the duct** (aorta → PDA → pulmonary artery). Ductal closure causes profound, oxygen-resistant cyanosis.

- **A1 — Pulmonary atresia with intact ventricular septum (PA-IVS).** *Also FO-dependent.* The RV outflow is blind; lungs are fed only by the PDA, and all systemic venous return must cross the foramen ovale right→left to reach the left heart. RV and tricuspid valve are hypoplastic; ~10% have an RV-dependent coronary circulation, the key risk modifier (Chikkabyrappa 2018 [#9]; Jaggers AATS consensus 2025 [#10]).
  *Engine:* `RV_PA.no_flow = true`; `Pda.diameter_relative > 0`; `Shunts.diameter_fo > 0` (R→L); RV hypoplasia via `Heart.components.RV` `el_min`↑ / `u_vol`. **Fully buildable.**
  **✅ BUILT** (rebuilt 2026-12-23 on the current engine) as `paivs` (tripartite RV, severe TR, RV/LV 1.38, TR 363 mL/kg/min, SpO₂ 77 %) and `paivs_small_rv` (small hypertrophied RV, TV/MV 0.55, RV/LV 1.90, TR 47 mL/kg/min, septum into the LV, SpO₂ 79 %), both 72 h on PGE1 with a 3.5 mm duct, generated by `scripts/_make_paivs.mjs` and validated against literature reference sets: see [PaivsReference](./PaivsReference.md). Both RVs are suprasystemic (catheter data); the tricuspid regurgitant leak, not the contractility, decides whether a blind RV can be. RV-dependent coronary circulation (sinusoids) still not modelled.

  <details><summary>Archived: the 2026-06 build on the old engine (superseded)</summary>

  Built as `pa_ivs` (validator `probe_paivs.mjs`). Calibrated: **zero antegrade flow** (atretic `RV_PA`), the **duct is the sole pulmonary supply** (≈ 590 mL/min, aorta→PA L→R), a **suprasystemic hypertensive blind RV** (peak ≈ 70 mmHg) that decompresses only through a restrictive **tricuspid-regurgitation jet** (≈ 500 mL/min — its single outlet), and an **obligate R→L FO** (≈ 500 mL/min = the whole systemic venous return) feeding the LV-only output → cyanosis (SpO₂ ≈ 74%, pO₂ ≈ 32 mmHg), MAP preserved at 50. Levers: `RV_PA.no_flow` (atresia, not stenosis — contrast `critical_ps`), `diameter_vsd: 0` (intact septum), RV hypoplasia (`el_min: 2500`, `u_vol: 0.002`), **tricuspid regurgitation** (`RAIVCI_RV`/`RASVC_RV` `no_back_flow: false`, `r_back: 5000` — a restrictive r_back lets the blind RV pressurize to suprasystemic levels yet stay volume-stable; free TR leaves it flaccid at ~12 mmHg, no TR traps volume), `diameter_fo: 6` (baseline `fo_lr_factor` — R→L easy), `Pda.diameter_relative: 1.0`. Left heart structurally normal → no engine change. RV-dependent coronary circulation (sinusoids, ~10% of cases) not modeled.

  </details>

- **A2 — Pulmonary atresia with VSD.** Lungs fed by the PDA and/or major aortopulmonary collateral arteries (MAPCAs). With a VSD the RV decompresses into the LV/aorta (Soquet 2019 [#11]; Presnell 2015 [#12]).
  *Engine:* `RV_PA` disabled; `Shunts.diameter_vsd > 0`; the aorta overriding (`RV_AA`); `Pda` open or closed; collaterals as [`Mapca`](./Mapca.md) models (descending aorta → lung artery).
  **✅ BUILT (rebuilt 2026-12-23 with MAPCAs)** as `pavsd_mapca_duct` (dual supply: hypoplastic central PAs on a 2.5 mm PGE1 duct + one 1.5 mm collateral per lung, Basel 079) and `pavsd_mapca` (four 1.7 mm collaterals, no central PAs, no duct, Basel 080), both balanced (SpO₂ ~80 %, Qp:Qs ~1.4). Needed one new component model, [`Mapca`](./Mapca.md). Closing the duct takes the dual-supply patient to 61 % instead of the duct-only `tof_pa`'s collapse. See [PavsdReference](./PavsdReference.md).

  <details><summary>Archived: the 2026-06 <code>pa_vsd</code> build on the old engine (superseded)</summary>

  *Engine (then):* `RV_PA.no_flow = true`; `Shunts.diameter_vsd > 0`; `Pda` open. **Buildable without MAPCAs** — collateral vessels are not modelable (see [limitations](#3-engine-lever-summary--limitations)).
  **✅ BUILT** as `pa_vsd` (validator `probe_pavsd.mjs`). Calibrated: **zero antegrade flow** (atretic `RV_PA`), a large VSD lets the **RV decompress into the LV/aorta** (`diameter_vsd: 5`, VSD flow RV→LV ≈ 450 mL/min, **RV/LV peaks equilibrated at 71/70 mmHg** — *not* a blind hypertensive RV, contrast PA-IVS), so the atrial septum stays intact (`diameter_fo: 0` — **not** FO-dependent); the **duct is the sole pulmonary supply** (`Pda.diameter_relative: 1.0`, fat 4 mm duct, ≈ 750 mL/min, no MAPCAs), mixed aortic blood → cyanosis (SpO₂ ≈ 78%, pO₂ ≈ 34), MAP 47. **Profoundly duct-dependent** — closing the duct crashes SpO₂ to ≈ 14% (the duct is the *only* pulmonary flow). *Calibration:* both ventricles eject into one aortic outlet, which the lumped model over-pumps, so `Heart.cont_factor_left/right: 0.6` normalizes the combined systemic output (a geometry compensation, not intrinsic weakness). Left heart normal → no engine change. **Limitation:** MAPCAs (a real alternative pulmonary supply) are not modelable — so duct closure here is more catastrophic than a MAPCA-supplied patient.

  </details>

- **A3 — Critical pulmonary stenosis.** Severe but not complete RVOT obstruction; duct-dependent when critical. A right→left atrial "pop-off" across the FO offloads the pressured RA (Latson 2001 [#13]; Aggarwal 2018 [#14]).
  *Engine:* `RV_PA.r_for`↑ (stenosis, keep some antegrade flow); `Pda` open; `Shunts.diameter_fo` for the atrial pop-off. **Fully buildable.**
  **✅ BUILT** as `critical_ps` (validator `probe_ps.mjs`). Calibrated: **suprasystemic, pressure-loaded RV** (peak ≈ 110 mmHg) with an 84 mmHg trans-valvular gradient and a low post-stenotic PA; antegrade flow is a trickle (≈ 180 mL/min) while the **duct supplies the majority of pulmonary flow** (≈ 310 mL/min, aorta→PA L→R — close it and pulmonary flow halves); a **right→left FO pop-off** (≈ 340 mL/min) drives cyanosis (SpO₂ ≈ 77%, pO₂ ≈ 33 mmHg), systemic MAP preserved. Levers: `RV_PA.r_for: 8000` (patent — not atretic), `Heart.cont_factor_right: 0.6` (the pressure-loaded RV beginning to fail — keeps the peak realistic and deepens the pop-off), `Pda.diameter_relative: 0.7`, `diameter_fo: 5`. *Note:* the FO is left at the baseline `fo_lr_factor` — R→L is the direction this lesion needs. Left heart structurally normal → no engine change. *Modeling caveat:* the linear-resistance valve + time-varying-elastance RV trade peak pressure against antegrade flow, so the realistic peak comes via a mildly failing RV rather than a 200 mmHg hypercontractile one.

- **A4 — Tricuspid atresia (with pulmonary stenosis/atresia).** *Also FO-dependent.* The tricuspid valve is absent, so **all** systemic venous return is obligated right→left across the FO into the LA; the functionally single LV then supplies the body, while pulmonary flow comes via a VSD and/or the duct (Sumal 2020 [#15]). A restrictive atrial septum is poorly tolerated.
  *Engine:* `RA_RV.no_flow = true`; `Shunts.diameter_fo` (obligate R→L); `Shunts.diameter_vsd`; RV hypoplasia; `Pda` if pulmonary atresia / severe PS. **Buildable** (functionally single LV).
  **✅ BUILT** as `tricuspid_atresia` (type Ib — normally related great arteries, restrictive VSD + pulmonary stenosis, the cyanotic reduced-pulmonary-flow form) (validator `probe_ta.mjs`). Calibrated: **obligate FO R→L** (≈ 500 mL/min = the whole systemic venous return), the **single LV** as the only pump (CO ≈ 0.78 L/min), pulmonary flow reaching the lungs only via the **VSD→RV→PA route** (≈ 465 mL/min — the hypoplastic RV acts as a conduit, so VSD flow ≈ antegrade Qp) **supplemented duct-dependently** (duct L→R ≈ 300 mL/min; closing the duct drops SpO₂ 80→74%), cyanosis (SpO₂ ≈ 80%, pO₂ ≈ 35 mmHg), MAP 49 / PAP 33. Levers: the split tricuspid `RAIVCI_RV` + `RASVC_RV` `no_flow` (atresia), RV hypoplasia (`el_min: 2200`, `u_vol: 0.0025`, VSD-fed), `diameter_fo: 6` (baseline `fo_lr_factor`), `diameter_vsd: 2` (restrictive) + `RV_PA.r_for: 800` (pulmonary stenosis) + `Pda.diameter_relative: 0.8`. Left heart normal → no engine change (single LV uses the normal cycle path). Cross-listed as a Category-D (FO-dependent) teaching case.

- **A5 — Tetralogy of Fallot with pulmonary atresia / severe RVOT obstruction.** Large VSD with an overriding aorta; in the pulmonary-atresia form, pulmonary flow is duct- (±MAPCA-) dependent (Miller AATS consensus 2022 [#18]; Bailliard 2009 [#19]).
  *Engine:* large `Shunts.diameter_vsd`; an RVOT orifice on `RV_PA` (`r_k`, or `no_flow` for atresia); `Pda`; the aortic override via the pre-wired `RV_AA` valve (RV→AA) enabled alongside `LV_AA`.
  **✅ BUILT (rebuilt 2026-10-30)** as a four-grade family from `term_neonate_72h` at **72 h, 3.545 kg** (no weight scaling) — `tof_pink`, `tof`, `tof_severe`, `tof_pa` — by `scripts/_make_tof.mjs`; reference values, sources and every calibration decision in [TofReference](./TofReference.md) (`scripts/reference/tof*.json`, validated with `probe_term_reference.mjs <key> --ref scripts/reference/<key>.json`, which also runs the duct-closure test). Shared levers: `diameter_vsd: 8` (non-restrictive: RV and LV peaks equal), `RV_AA` enabled with the aortic valve's resistance (override), **`HeartFunction.wall_frac_rv` = `wall_frac_lv`** (the ToF RV keeps an LV-like wall; with the term baby's thin postnatal wall HeartFunction read the systemic RV pressure as afterload mismatch and cut RV contractility to 0.2–0.6), contractility unchanged. The RVOT is an **orifice** on `RV_PA` (`r_k` = Bernoulli coefficient of an effective diameter, Cd 0.7). Operating points (ANS on, 120 s settle):

  | scenario | RVOT (eff. mm) | duct | SpO₂ | Qp:Qs | net ventricular shunt | PA s/mean | gradient / jet | MAP |
  |---|---|---|---|---|---|---|---|---|
  | `tof_pink` | 6 | closed | 90 % | 1.54 | L→R | 51/33 | 17 / 2.4 m/s | 52 |
  | `tof` | 4.5 | closed | 85 % | 1.10 | ≈ 0 (bidirectional) | 39/25 | 32 / 3.0 m/s | 54 |
  | `tof_severe` | 2 | 2.2 mm, PGE1 | 77 % | 1.04 | R→L | 29/24 | 48 / 3.5 m/s | 51 |
  | `tof_pa` | atretic | 2.5 mm, PGE1 (sole Qp) | 74 % | 1.01 | R→L (whole venous return) | 27/24 | – | 51 |

  Duct closure: `tof_severe` falls to SpO₂ ≈ 45 %, `tof_pa` collapses. *Modeling notes:* (1) the old 5 mm VSD stability ceiling is gone (the VSD has a semi-implicit Bernoulli term); (2) R→L blood reaches the aorta through `RV_AA`, not the VSD resistor, so the ventricular shunt is read as RV→PA output minus systemic venous inflow; (3) the lumped, well-mixed RV takes in the to-and-fro VSD flow, so its saturation reads ~11 % above venous in `tof`/`tof_severe` (real hearts stream it to the aorta); (4) PA pressure and gradient follow the 72 h PVR: at a given saturation the gradient is lower than in older infants; (5) each grade is a 72 h snapshot (no ductal closure or PVR fall); a tet spell can be shown by tweening `RV_PA.r_k_factor_ps` up; (6) parked: the hypoxic ventilatory cap lets pCO₂ drift to ~44 in the cyanotic grades, and `Heart.rv_ef` reads wrong with `RV_AA` on. The earlier build on the older engine (24 h, 3.3 kg, VSD 5 mm, linear RVOT, contractility 0.7) is superseded. Refs: Rudolph, *Congenital Diseases of the Heart* 3rd ed. ch 14; Bailliard 2009 [#19]; Vetten et al., *Prenat Diagn* 2025 (PMC12137033); see TofReference for the full list.

- **A6 — Severe (neonatal) Ebstein anomaly with functional pulmonary atresia.** Massive tricuspid regurgitation plus high PVR leaves the RV unable to open the pulmonary valve, so pulmonary flow becomes duct-dependent; much of the RV is "atrialized" (Luxford 2017 [#20]; Linnenbank 2025 [#21]).
  *Engine:* `RA_RV.r_back`↓ (tricuspid regurgitation), `Heart` RV contractility↓, `RV_PA` functionally closed, `Pda` open. **Partially buildable** — the *atrialized RV* cannot be represented as a separate chamber (fixed chamber set); approximate with TR + a weak RV.

### B. Duct-dependent systemic blood flow

Here the left-heart outflow to the body is obstructed or absent, so systemic perfusion arrives **right→left through the duct** (pulmonary artery → PDA → descending aorta). Ductal closure causes cardiogenic shock that mimics sepsis.

- **B1 — Hypoplastic left heart syndrome (HLHS).** *Also FO-dependent.* The LV cannot support the systemic circulation; the entire cardiac output is delivered by the RV → PDA → aorta, perfusing the arch and coronaries **retrograde**. Pulmonary venous return is obligated left→right across the FO. An intact or highly restrictive atrial septum is a lethal combination requiring emergent decompression (Connor 2007 [#22]; Schranz duct-stenting 2024 [#23]; Vlahos 2004 [#26]; Generali 2022 [#27]).
  *Engine:* `LV_AA.no_flow` or severe `r_for`↑ + LV hypoplasia (reuse the `cdh_lv_dysfunction` LV levers: `Heart.cont_factor_left`, LV `el_min` / `u_vol`); `LA_LV.no_flow` or high `r_for` (mitral atresia/stenosis); `Shunts.diameter_fo` L→R; `Pda` carrying R→L (PA→AAR; the `AAR_DA` resistor is bidirectional). The *restrictive/intact-septum* variant (`diameter_fo → 0`) is a high-value teaching toggle.
  **✅ BUILT** as `hlhs` (mitral + aortic atresia → LV fully excluded) (validator `probe_hlhs.mjs`). Calibrated single-RV parallel circulation: RV output ≈ 1.2 L/min split **Qp:Qs ≈ 1.7** (mild pulmonary over-circulation, the typical balance), systemic Qs ≈ 0.46 L/min via the duct (PA→aorta, R→L), **retrograde aortic-arch and coronary perfusion** (AAR→AA), obligate FO L→R ≈ 0.75 L/min, moderate cyanosis (SpO₂ ≈ 78%, pO₂ ≈ 34 mmHg), PAP > MAP (RV is the systemic pump). Levers: mitral+aortic atresia, `diameter_fo: 6` / `fo_lr_factor: 1`, `Pda.diameter_relative: 1.0` with a fat 4 mm duct, hypoplastic AA (`u_vol ×0.6`, `el_base ×1.4`), **pulmonary arteriolar resistance ×2 to balance Qp:Qs** (at baseline PVR the lungs steal the output → Qp:Qs ≈ 3.5, systemic hypoperfusion — itself a teaching failure mode). A second engine generalization was needed: `Heart.calc_model` now derives the cardiac cycle from the ventricular activation window when the LV has *no* outflow (aortic atresia → both `LV_AA` and `LV_PA` disabled), so the single-RV physiology keeps a valid cycle (and `HeartFunction` inputs); identity for any heart with a working LV outflow (normal, TGA, tricuspid atresia, PA-IVS).
  **2026-11-10: rebuilt on the current engine** as `hlhs` (48 h, PGE1, stable) by `scripts/_make_hlhs.mjs`; the archived build above was on the old engine. Changes: a 7 mm duct (4 mm was restrictive), the hypertrophied systemic RV (`el_max` ×3), PVR ×2.5. See [HlhsReference](./HlhsReference.md). `hlhs_restrictive` is not rebuilt yet.
  **✅ Restrictive/intact-septum variant BUILT** as `hlhs_restrictive` (same builder, only the atrial lever differs: `diameter_fo: 1`). The atrial communication is too small to pass the whole pulmonary venous return, so the LA cannot decompress: **LA pressure rises to ≈ 21 mmHg** (vs 4.5 open — a ≈ 19 mmHg trans-septal gradient = severe pulmonary venous hypertension), the obligate shunt is choked (≈ 420 vs 750 mL/min), single-RV preload/output fall (≈ 0.8 vs 1.2 L/min), and hypoxaemia is severe (**SpO₂ ≈ 64%, pO₂ ≈ 28 mmHg, pH ≈ 7.30**) — the lethal emergency needing immediate atrial decompression (balloon/blade septostomy or stenting). It remains a stable steady state because the septum is restrictive, not fully intact (`diameter_fo → 0` would trap the LA entirely and collapse). *Alveolar oedema is now modellable:* [PulmonaryEdema](./PulmonaryEdema.md), built for D1 (TAPVC) in 2026-12, floods a fraction of each lung whenever pulmonary capillary pressure crosses the plasma oncotic threshold, and `hlhs_restrictive` — with a left atrium at ≈ 21 mmHg — is the obvious second patient for it. **It is not yet added to this scenario**, so as it ships the hypoxaemia still arises only from the reduced pulmonary flow plus obligatory mixing; adding the model and re-validating would be a small, self-contained job.

- **B2 — Critical aortic stenosis.** The LV cannot eject across the valve, so systemic perfusion becomes duct-dependent; high LV wall stress impairs coronary perfusion and drives LV dysfunction (Affolter 2014 [#24]).
  *Engine:* `LV_AA.r_for`↑; LV strain via the existing `HeartFunction` load-induced contractility model; `Pda` open. **Fully buildable.**
  **✅ BUILT** as `critical_as` (validator `probe_as.mjs`). Calibrated (left-sided mirror of `critical_ps`): **pressure-loaded, failing LV** (peak ≈ 127 mmHg, 83 mmHg trans-valvular gradient — a low-flow/low-gradient state) with reduced antegrade aortic flow (≈ 190 mL/min) while the **duct supplies ~40% of systemic flow** (R→L ≈ 125 mL/min, PA→aorta — close it → systemic shock); **differential cyanosis** (pre-ductal SpO₂ ≈ 96% from the LV-fed upper body vs post-ductal ≈ 85% from the duct-fed lower body); mild LA congestion (≈ 7.5 mmHg) decompressing L→R across the FO; low MAP (≈ 39) with compensatory tachycardia — the decompensating low-output picture. Levers: `LV_AA.r_for: 8000` (patent — not atretic, contrast HLHS), `Heart.cont_factor_left: 0.4` (failing LV — keeps the peak realistic ~110–130 not ~190 and deepens duct-dependence + differential cyanosis), `Pda.diameter_relative: 1.0`, `diameter_fo: 2.5` / `fo_lr_factor: 4` (modest L→R LA decompression). Aortic valve patent → no engine change. *Same modeling caveat as critical PS:* the realistic LV peak comes via a failing LV rather than a 190 mmHg hypercontractile one.

- **B3 — Critical coarctation of the aorta.** A discrete narrowing at the isthmus; the lower body is perfused by right→left ductal flow into the descending aorta, and abrupt ductal closure causes shock (Ganigara 2019 [#25]; Egan 2009 [#28]).
  *Engine:* the isthmus via `Circulation` `AD.r_for`↑ (`no_flow` for near-atretic), `Pda` open and re-pointed to feed the lower body, plus the [`Coarctation`](./Coarctation.md) model so the shelf constricts with the duct. **Needed one new component model** — see B3/B4 in [§3](#3-engine-lever-summary--limitations).
  **✅ BUILT** as `coarctation` (validators `probe_coarc.mjs` and `probe_term_reference.mjs --ref coarctation.json`). **Rebuilt 2026-12-22 by `scripts/_make_coarc.mjs`; the archived 2026 build was on the old engine and its physiology was wrong — see the correction note below.** The patient is calibrated to the *deceptively stable* state: duct wide open on PGE1, upper body 78/39 (mean 58) against a lower body at mean 53, a **mean gradient of 4.9 mmHg and a systolic gradient of 10**, saturations 96.5 pre and 96.3 post — a **saturation split of 0.2** — isthmus jet velocity 1.9 m/s, LV EF 69, lower-body flow 91 mL/kg/min. Clinically near-invisible, which is the teaching point.

  **One patient, three states.** The derived states are reached by narrowing the duct in the running model, not by loading another scenario, so duct diameter is the single lever that walks the baby along the clinical spectrum: *restricted* (the state the published PGE1 cohorts were actually in, their ducts having largely failed to reopen) gives a systolic gradient of 37, jet 2.6 m/s, EF 63; *closed* gives a systolic gradient of 79, EF 56, and — measured after 30 simulated minutes, not seconds — pH 7.34, lactate 2.7, anuria, and lower-body flow down to 39 mL/kg/min.

  **⚠️ CORRECTION to the archived build described in earlier versions of this section.** It reported a 55 mmHg mean gradient *and* a 97/87 % saturation split *simultaneously*. Those two findings are **anti-correlated**, not concurrent: Rudolph's figures and Hysko's cohort both show that a wide duct gives a small gradient with equal saturations, while a gradient appears only as the duct restricts — and the split follows the duct's share of lower-body perfusion, not the severity of the shelf. A build showing both at once is describing a patient who cannot exist. See [CoarctationReference](./CoarctationReference.md).

  **Engine change required — this lesion is NOT JSON-only.** A fixed isthmus resistance reproduces the clinical arc **backwards**: closing the duct *lowered* the gradient, because an open duct adds a left-to-right steal through the isthmus. The resolution is anatomical — the shelf is ductal tissue, so the duct must drive the isthmus resistance — and it needed a new component model, [`Coarctation`](./Coarctation.md), which maps duct patency onto an isthmus lumen and charges both a Poiseuille and a Bernoulli term. With it the arc runs the right way: 6.6 → 25.8 → 56.5 mmHg as the duct shuts. The JSON-only parts still hold: the duct is re-pointed to the descending aorta with `Pda.components.AAR_DA.comp_from: "AD"`, and the isthmus lever is `Circulation.components.AD.r_for`, *not* `AAR_AD.r_for` — the `AD` BloodVessel adopts its same-named input resistor and overwrites `r_for` every step, so a direct edit to the resistor is wiped.

  **Known limitation:** the closed-duct gradient (79) and ejection fraction (56) overshoot their references (27 and 42). These are one shortfall, not two — Hysko's finding is that the gradient is bounded by what the ventricle can drive across the shelf, so a ventricle that does not fail keeps driving a large gradient. Deliberately not chased; see "The ventricle that does not fail" in [CoarctationReference](./CoarctationReference.md).

- **B4 — Interrupted aortic arch (IAA).** The aortic arch is discontinuous; the descending aorta is perfused entirely through the duct. Almost always with a VSD and a strong association with 22q11 deletion (DiGeorge). PGE1 "revolutionized" its management (Jonas 2015 [#29]; Burbano-Vera 2018 [#30]).
  *Engine:* `AD.no_flow = true` (the `AD` vessel propagates it to `AAR_AD`); `Shunts.diameter_vsd`; ductal lower-body path; pulmonary resistance as the lower body's perfusion lever. **JSON-only** — unlike B3 it needs no new model, because the arch is simply absent rather than ductally constricted.
  **✅ BUILT** as `iaa` (same builder as `coarctation`; validator `probe_term_reference.mjs --ref iaa.json`). The interruption is **`Circulation.components.AD.no_flow = true`** (the `AD` vessel propagates `no_flow` to the `AAR_AD` isthmus resistor), with the same duct re-point as B3 and a non-restrictive `Shunts.diameter_vsd: 6`. Subvalvar left ventricular outflow obstruction is included (`LV_AA.diameter_factor_ps: 0.6`) because it is characteristic of type B: the posterior-malalignment VSD pushes the outlet septum into the LV outflow tract. Antegrade isthmus flow is **zero by definition** and the lower body is perfused entirely right-to-left through the duct at 84 mL/kg/min; Qp:Qs 1.45, MAP 54, EF 71, saturations 94.4 pre and 79.3 post.

  **The arch obstruction makes two separate circulations, and that is the design constraint.** With the arch discontinuous the lower body is perfused at whatever pressure the *right* ventricle sustains, set by how much of its output runs off into the lungs in diastole — not by the duct, which drops only 0.7 mmHg at this flow (widening it to 8 or 10 mm changes nothing). **Pulmonary vascular resistance is therefore the lower body's lever, at ×2.0.** An earlier build left it at the term baby's ×1.0 and starved the lower body: 71 mL/kg/min against a healthy 110, descending aortic mean 44 against an ascending 56, and inferior caval blood returning 57 % saturated. That contradicts Rudolph, who says that while the duct is widely patent "no blood pressure difference is noted between the arms and legs". It is also his own mechanism — a large systemic-to-pulmonary communication impedes the normal decline of pulmonary vascular resistance — so this patient, with a 6 mm VSD *and* a wide duct, should hold PVR up **more** than the coarctation patient (×1.5), not less.

  **The saturation split is about which arm, not which blood.** This build reads 15 points pre-minus-post, and that is correct *for the anatomy it models*. Rudolph: "in type B interruption both arms will have higher oxygen saturations. However, if the right subclavian artery has an anomalous origin from the descending aorta, the saturation will be the same as in the legs." An aberrant right subclavian — common in type B, and unreported by the screening studies — makes the **right arm post-ductal too**, collapsing the measured split to near zero. `Monitor.sao2_pre` hangs off the ascending aorta, so this scenario is type B **without** an aberrant subclavian. A build with one would need a near-zero target. Note also the trade-off: holding PVR at ×2.0 buys lower-body perfusion at the cost of post-ductal saturation, which is why the split is at the wide end of its range.

  **The animated heart follows Basel's "Interrupted aortic arch Type II with ventricular septal defect"**
  (chd-diagrams.com id 86, `050_2`), which is the figure that matches this patient - type B with a VSD.
  It breaks between the left common carotid and the left subclavian, so the **left subclavian hangs off
  the duct-fed segment** and is drawn with descending-aortic blood rather than ascending. Note what that
  implies clinically and what the model cannot say: with the arch interrupted at type B, the LEFT ARM is
  post-ductal, so a left-arm saturation reads with the legs, not with the right arm. The model lumps the
  upper body, so it has no separate left-arm value - the drawing shows the anatomy, the numbers do not
  resolve it.

  22q11/DiGeorge association is clinical context only (not modelled).

### C. Duct- and FO-dependent mixing

- **C1 — d-Transposition of the great arteries (d-TGA).** The aorta arises from the RV and the pulmonary artery from the LV, creating **two circulations in parallel** rather than in series. Survival is impossible without mixing — at the atrial level (FO/ASD), through the duct, and/or via a VSD. Cyanosis is inversely proportional to the amount of mixing. The classic neonatal rescue is PGE1 plus balloon atrial septostomy (Rashkind), pending the arterial switch (Martins 2008 [#16]; Rashkind 1966 [#17]; Cucerea 2024 [#33]; Beitzke 1983 [#35]).
  *Engine:* enable `RV_AA` + `LV_PA` and disable `RV_PA` + `LV_AA` (**all four already pre-wired in `term_neonate_72h.json`**); mixing via `Shunts.diameter_fo` + `Pda` (+ optional `diameter_vsd`). A septostomy is demonstrable by ramping `diameter_fo` via the event scheduler.
  **✅ BUILT** as `dtga` (intact ventricular septum) (validator `probe_dtga.mjs`). Calibrated to a stable parallel circulation (Qp:Qs ≈ 1, balanced ~0.8 L/min outputs) with cyanosis (SpO₂ ≈ 59%, pO₂ ≈ 25 mmHg). Mixing levers: `diameter_fo: 6`, `fo_lr_factor: 1` (a true ASD/septostomy hole is symmetric — a high flap factor would throttle the LA→RA flow that oxygenates the systemic circuit), `Pda.diameter_relative: 1.0`, `diameter_vsd: 0`. *Note:* FO ≥ ~7 mm at `fo_lr_factor 1` makes the Hagen-Poiseuille atrial resistance so low the explicit solver oscillates — keep septostomy demos at/below 6 mm or raise `atrial_septal_width`. One small engine generalization was needed: `Heart.calc_model` now detects end-systole from whichever LV outflow valve is active (`LV_AA` if enabled, else `LV_PA`), so the cardiac-cycle analysis and `HeartFunction` wall-stress inputs stay valid with the great arteries transposed (identity for normal anatomy).

### D. Foramen-ovale / atrial-septum-dependent

These lesions depend on an **obligatory atrial-level shunt**; a restrictive or intact atrial septum turns them into an emergency.

- **D1 — Total anomalous pulmonary venous connection (TAPVC), especially obstructed.** The pulmonary veins drain to the systemic venous side instead of the LA, so an obligatory right→left atrial shunt across the FO is the only way to fill the left heart. The obstructed form presents with severe cyanosis and low output, is **unresponsive to prostaglandin**, and is one of the few true neonatal cardiac-surgical emergencies (Ross 2017 [#36]; Vanderlaan 2018 [#37]; Campbell 2022 [#38]).
  *Engine:* reroute the pulmonary venous return (`PV_LA`) so it enters the right side, and narrow the anomalous channel for the obstructed variant; `Shunts.diameter_fo` obligate R→L. **Buildable with a pulmonary-venous rewire.** (Originally written as "high `r_for`"; the lever is now a lumen in mm — see the rebuild below.)
  **✅ REBUILT 2026-12-22 on the current engine** as `tapvc` (supracardiac, unobstructed) + `tapvc_obstructed` + `tapvc_cardiac` (Darling type II, via the coronary sinus), by `scripts/_make_tapvc.mjs`, from the calibrated `term_neonate_72h` baseline (3.545 kg, 72 h, duct closed, room air, no PGE1). Validated against literature reference sets — see **[TapvcReference](./TapvcReference.md)** for the evidence, the obstruction ladder and the limitations; `probe_tapvc.mjs` remains a quick look. The archived 2026-10 build below is **superseded**: it predates dynamic valves, septal interaction, valve timing, the Doppler device, the animated heart and the reference-driven workflow, and its numbers are not trustworthy.

  *Anatomy — Darling type I supracardiac, via the innominate vein,* following the Basel figure `030_2` per the house rule that chd-diagrams.com is the only source for lesion anatomy: confluence behind the left atrium → left vertical vein → left innominate vein → right SVC. The reroute is still **JSON-only** (`PV_LA` is a free-standing Resistor; the `LA` HeartChamber does not adopt it), but the destination is now **`PV_LA.comp_to: "VUB"`**, the upper-body venous pool, *not* `SVC` — the innominate vein collects the head and arm return before reaching the cava, and mixing there is what makes the caval flow read abnormally (297 vs 86 mL/kg/min; saturations are identical either way). A dilated, high-flow, oxygenated SVC is the diagnostic sign of this anatomy.

  *Two new models,* because `r_for` is the wrong lever for a lesion whose whole clinical language is a lumen and a jet:
  - **[PulmonaryVenousConnection](./PulmonaryVenousConnection.md)** (`Tapvc` in the definitions) owns the re-pointed `PV_LA` and turns a **lumen in mm** into a Poiseuille + Bernoulli resistance plus a Doppler jet, as `Pda`/`Coarctation`/`Shunts` do. Unlike `Coarctation.diameter_open` it needs no effective-vs-anatomic fudge: the lumen it is given is the lumen CTA would measure. A `pvc` Doppler site reads its velocity.
  - **[PulmonaryEdema](./PulmonaryEdema.md)** closes the gap listed below for years: pulmonary capillary pressure above the plasma oncotic threshold floods a fraction of each lung, which it hands to `Respiration`'s atelectasis machinery (`atelectasis_recruitable: false`, so the recruiter does not fight it). Deliberately **general**, not part of the TAPVC class — mitral stenosis, cor triatriatum and restrictive-septum HLHS need the same thing.

  *Levers.* `Tapvc.diameter_stenosis` is the obstruction (8.0 mm = none, 2.8 mm shipped), `Shunts.diameter_fo` 8.0 / 7.0 mm (Xiang's measured ASD pair is 9.98 / 7.21), `fo_lr_factor: 1`, `diameter_vsd: 0`, duct closed in **both** (TAPVC is FO-dependent, not duct-dependent → PGE1-unresponsive). The obstructed patient additionally carries a pressure-loaded RV, `el_max` ×1.75. Rudolph's small left heart is available but **off**, behind `--small-left-heart`.

  | | unobstructed | obstructed |
  |---|---|---|
  | vertical vein lumen | 8.0 mm | **2.8 mm** (88 % area reduction) |
  | confluence (PV) pressure | 6.0 mmHg | **31.1** |
  | mean LA pressure | 1.2 | **−2.5** — the pathology is upstream, not in the atrium |
  | gradient / jet | 0.7 mmHg / 0.35 m/s | **29 mmHg / 2.6 m/s** |
  | SpO₂ | 79.3 % | **69.3 %** |
  | Qp:Qs | 1.15 | 1.08 |
  | flooded lung / intrapulmonary shunt | 0 % / 9 % | **34.5 % / 33 %** |
  | lung compliance | 3.41 mL/cmH₂O | **1.97** |
  | mean PA / mean systemic | 0.47 | **1.05** — suprasystemic |
  | atrial shunt (R→L) | 190 mL/kg/min | 195 — equals the whole LV output |

  *The cardiac type* (`tapvc_cardiac`, Basel `030_4`) is the same patient connected the other way: the confluence empties through a dilated **coronary sinus** into the right atrium, `PV_LA.comp_to: "RAIVCI"`, over **12 mm instead of 40**. Same complete mixing, same obligate atrial shunt, none of the dam — confluence pressure 3.3 mmHg, gradient 0.7, SpO₂ 82.0, PAP 20.5, no oedema. **Length, not lumen, is what makes it benign:** Poiseuille resistance scales with length, and Xiang's obstruction rates fall in exactly that order (7/8 infracardiac, 22/42 supracardiac, **0/13 cardiac** — he states the rule himself). So it ships with no obstructed variant, and the engine has no mechanism by which it could obstruct at a normal lumen, which is the right answer. There is no coronary sinus compartment and none is needed: a sinus emptying into the right atrium IS a right-atrial connection as far as the circulation is concerned. **Two bedside discriminators fall out of it.** The caval vein is NORMAL — SVC saturation 65 % against the supracardiac patients' 81 %, flow 83 against ~295 mL/kg/min: no dilated oxygenated cava, no snowman on the film. And draining into the atrium rather than a systemic vein puts the pulmonary blood *at* the foramen, so the obligatory shunt is nearly twice as efficient (293 against 160 mL/kg/min with everything else held identical) and the saturation is better for it. Both effects are the same quantity — distance from lung to foramen — which is the physiological content of the Darling classification. The channel model now declares its `outlet` for this reason: it is what makes one type rather than another, and a resolved object reference cannot tell the heart view where the blood goes.

  *The infracardiac type* (`tapvc_infracardiac` + `tapvc_infracardiac_obstructed`, Basel `030_5`, added 2026-12-23) drains DOWN through the oesophageal hiatus into a new `PORTAL` vein, which empties into the IVC across the hepatic sinusoids (`PORTAL_IVCI_HEP`, 1500 mmHg·s/L) or through the ductus venosus (`DuctusVenosus`, a second `PulmonaryVenousConnection`). The pair differ in the duct alone: open at 3.4 mm (confluence 11.1 mmHg, SpO₂ 77.3, lung dry) or closed (confluence 24.0, SpO₂ 74.0, 29 % flooded, RV el_max ×1.75). **The liver is the obstruction**, so there is no vertical-vein jet. Details, ladders and limitations in [TapvcReference](./TapvcReference.md#the-infracardiac-type-the-liver-is-the-obstruction).

  *Three findings worth carrying forward.* (1) **Suprasystemic PA pressure cannot be had from resistance here.** PVR ×2 left the pressure at 36.8 vs 36.4 mmHg and merely stole flow to the systemic side: the two circuits hang off a shared RA and are driven by separate pumps, so a tighter pulmonary bed makes the RV do *less* work. It took `el_max` ×1.75. (2) **The obstructed patient desaturates through the flooded lung, not through a fall in Qp** — pulmonary flow is set by what the atrial septum passes, not by the pulmonary bed, so Qp:Qs falls only 1.15 → 1.08 while the intrapulmonary shunt goes 9 % → 33 %. Both routes are real; this build travels the second. (3) **The duct manoeuvre half-passes.** Opening the duct drops SpO₂ 69.3 → 67.7 % and caps PA at systemic (1.05 → 1.01) — Rudolph's teaching point, and the reason PGE1 is wrong — but it does *not* relieve the oedema (34.5 → 36.9 %), because the duct carries only ≈ −13 mL/kg/min with PA pressure barely suprasystemic. The reference set runs this as a `*_duct_open` pass, the mirror of the arch sets' `_restricted`/`_closed`.

  *Known shortfalls,* all documented row-by-row rather than tuned away: the unobstructed baby reads SpO₂ 79 % against Rudolph's 85–88 % because at 72 h PVR has not fallen far enough for a large Qp (four rows move together — `spo2`, `qp_qs`, `pa_v` and the left-heart group); Xiang's three left-heart findings (smaller SV, higher EF, lower mitral E when obstructed) are flat, because the shipped ASD pair is 7.0/8.0 rather than his 7.21/9.98 and the small left heart is off; CVP runs ≈ 3 mmHg low because the dam sequesters ≈ 8 % of the circulating volume; and `SvO2` is **not mixed venous** in this anatomy — the PA carries the same fully mixed blood as the aorta, so it reads at or above SaO₂.

  *Diagram:* the `PV_LA` connector is re-pointed PV→VUB and labelled "VERTICAL VEIN". PV keeps its ring position; since VUB is off the ring the path renders as a chord across the diagram interior, with its caption moved to 0.22 along the path because the vertical-vein and foramen chords cross. The duct is hidden (closed in both).

  <details><summary>Archived: the 2026-10 build on the old engine (superseded)</summary>

  Reroute `PV_LA.comp_to: "SVC"`, the channel resistance set as a raw `r_for`, the FO at `diameter_fo: 8` with `fo_lr_factor` then believed to be 25. **Unobstructed** (`r_for: 335`): PV pressure ≈ 10 mmHg, CO ≈ 0.58 L/min, SpO₂ ≈ 85 %, pO₂ ≈ 40. **Obstructed** (`r_for: 4600`): PV pressure ≈ 36 mmHg, PAP ≈ 51 ≥ MAP, CO ≈ 0.43 L/min, MAP ≈ 44, SpO₂ ≈ 73 %, pO₂ ≈ 31. Alveolar oedema was not modelled at all, so that build's hypoxaemia came only from reduced pulmonary flow plus complete mixing. The scenario files went into the 2026-10-20 frozen-scenarios archive.

  </details>

> Cross-listed: **A1 (PA-IVS)**, **A4 (tricuspid atresia)**, and the **B1 (HLHS) restrictive-septum variant** are equally FO-dependent and double as Category-D teaching cases.

---

## 3. Engine-lever summary & limitations

**Directly available — JSON-only, no engine code change:**

| Defect feature | Lever |
|---|---|
| Ductus arteriosus | `Pda.diameter_relative` / `length` / `discharge_coeff` (AAR↔PA, bidirectional) |
| Foramen ovale | `Shunts.diameter_fo` (LA↔RA, flap-valve asymmetry via `fo_lr_factor`); restrictive/intact = `→0` |
| VSD | `Shunts.diameter_vsd` (LV↔RV) |
| Valve atresia | `RV_PA` / `LV_AA` / `LA_LV` (and tricuspid `RAIVCI_RV` + `RASVC_RV`) → `no_flow: true` |
| Valve stenosis | same valves → raise `r_for` |
| Valve regurgitation | lower `r_back` (e.g. tricuspid for Ebstein) |
| TGA outflow swap | enable `RV_AA` + `LV_PA`, disable `RV_PA` + `LV_AA` (pre-wired) |
| Chamber hypoplasia / dysfunction | `Heart.cont_factor_left/right`, `relax_factor_*`, chamber `el_min` / `u_vol`; `HeartFunction` load-induced contractility |
| Arch obstruction | `Circulation` `AD` / `AA_AAR` → `r_for`↑ or `no_flow` (the `AD` vessel owns the `AAR_AD` resistor). A *coarctation* additionally needs the `Coarctation` model so the shelf tracks the duct |
| Qp:Qs / PVR-SVR balance | pulmonary (`PAAL` / `PAAR` / `LL_ART` / `RL_ART`) and systemic bed resistances |

**Needs minor rewiring (JSON, possibly one small helper):**

- ~~**Descending-aorta ductal path (B3 coarctation, B4 IAA).**~~ **RESOLVED — the wiring is JSON-only.** Re-point the duct with `Pda.components.AAR_DA.comp_from: "AD"` (the `Pda` model drives whatever endpoints its resistor names). The isthmus lever is `Circulation.components.AD.r_for` (coarctation) / `AD.no_flow` (IAA), because the `AD` BloodVessel adopts its same-named input resistor `AAR_AD` and overwrites it each step. Both `coarctation` and `iaa` are built this way. **But the wiring was not the whole problem:** coarctation also needed a new component model, [`Coarctation`](./Coarctation.md), because a *fixed* isthmus resistance reproduces the clinical arc backwards — an open duct steals left-to-right through the isthmus, so closing it lowers the gradient. The shelf is ductal tissue and must be driven by the duct. IAA needs no such model (the arch is simply absent), but it does need pulmonary resistance as its lower-body lever (see B4).
- ~~**Anomalous pulmonary venous drainage (D1 TAPVC).**~~ **RESOLVED — JSON-only.** `PV_LA.comp_to` is set directly (free-standing resistor; the `LA` chamber doesn't adopt it). Built as `tapvc` / `tapvc_obstructed`, draining to **`VUB`** (the upper-body pool the innominate vein empties into), with the lumen — not `r_for` — as the obstruction lever via the `PulmonaryVenousConnection` model.

**Genuine engine limitations — document and scope separately:**

- ~~**MAPCAs** (A2, A5)~~ **RESOLVED** — the [`Mapca`](./Mapca.md) component model (a lumen in mm on an aorta → lung resistor). Built into `pavsd_mapca_duct` and `pavsd_mapca`.
- ~~**Aortic override** (A5 TOF)~~ **RESOLVED — JSON-only.** Enable the pre-wired `RV_AA` valve alongside `LV_AA` so both ventricles eject into the aorta; `RV_AA.r_for` sets the override share. Built as the `tof*` family.
- **Atrialized RV** (A6 Ebstein) — the chamber set is fixed at build time; approximate with severe TR (`RA_RV.r_back`↓) plus a weak RV.

---

## 4. Build roadmap

Each scenario follows the established workflow used for the CDH and PDA families: a `_make_*.mjs` deriver (load `term_neonate_72h.json`, apply a lever table, write JSON) → a `reseed_*.mjs` warm-to-steady-state pass → a `probe_*.mjs` validator. Tiering is by engine friction × clinical importance × reuse of existing assets.

**Tier 1 — build first (JSON-only, highest yield):**
- **d-TGA** (C1) — ✅ **built** (`dtga`); outflow swap pre-wired; flagship.
- **HLHS** (B1) — ✅ **built** (`hlhs`, mitral+aortic atresia) + ✅ **restrictive-septum variant** (`hlhs_restrictive`).
- **Critical pulmonary stenosis** (A3) — ✅ **built** (`critical_ps`).
- **PA-IVS** (A1) — ✅ **built** (`pa_ivs`).
- **Critical aortic stenosis** (B2) — ✅ **built** (`critical_as`).

**Tier 2 — build after a small rewire helper:**
- **Coarctation** (B3) + **IAA** (B4) — ✅ **built** (`coarctation`, `iaa`), rebuilt 2026-12-22 on the current engine with a literature reference set ([CoarctationReference](./CoarctationReference.md)). The descending-aorta ductal path turned out JSON-only (re-point `AAR_DA.comp_from` to `AD`), but coarctation needed one new component model, [`Coarctation`](./Coarctation.md), to make the shelf constrict with the duct.
- **TAPVC** (D1) — ✅ **rebuilt 2026-12-22** (`tapvc` + `tapvc_obstructed`, supracardiac type I via the innominate vein); the pulmonary-venous rewire is JSON-only (`PV_LA.comp_to: "VUB"`), with two new models for the channel and the oedema. See [TapvcReference](./TapvcReference.md).
- **Tricuspid atresia** (A4) — ✅ **built** (`tricuspid_atresia`).
- **PA + VSD** (A2) — ✅ **rebuilt 2026-12-23 with MAPCAs** (`pavsd_mapca_duct`, `pavsd_mapca`), one new component model ([`Mapca`](./Mapca.md)). See [PavsdReference](./PavsdReference.md).

**Tier 3 — needs an engine extension or accepts an approximation:**
- **Tetralogy of Fallot** (A5) — ✅ **built** (`tof_pink`, `tof`, `tof_severe`, `tof_pa`); override via `RV_AA`, no engine change.
- **Severe neonatal Ebstein** (A6) — atrialized-RV approximation.

**Shared tooling to add alongside Tier 1:**
- `probe_chd.mjs` — extend the `probe_cdh.mjs` pattern to report shunt directions and volumes (ductal, atrial), atrial pressures, the pre-/post-ductal SpO₂ split, and the Qp:Qs ratio.
- A **"close the duct" / "open the septum" event demo** using the existing event scheduler (`TaskScheduler`) to show decompensation as the duct closes and rescue as PGE1 reopens it or septostomy enlarges the FO.

---

## 5. Bibliography

All PMIDs were retrieved and confirmed via PubMed metadata; Rashkind 1966 [#17] and Martins 2008 [#16] were additionally confirmed to resolve. No single dedicated "parallel vs series circulation" paper exists — that concept is anchored to Martins 2008 [#16] and Khalil/Schranz 2019 [#1]. No standalone AHA/AAP PGE1 guideline surfaced; the Cochrane review [#4] is the highest-tier PGE1 source.

### Overarching — ductal-dependent circulation, PGE1, screening
1. Khalil M, … Schranz D. *Transl Pediatr* 2019. PMID 31161078 — classifies critical CHD into duct-dependent systemic / pulmonary / TGA; balanced parallel circulation and PVR/SVR management.
2. Strobel AM. *Emerg Med Clin North Am* 2015. PMID 26226862 — cyanosis-vs-shock presentation framework.
3. Barata IA. *Emerg Med Clin North Am* 2013. PMID 23915599 — early neonatal CHD = ductal-dependent presentations.
4. Akkinapally S, et al. *Cochrane Database Syst Rev* 2018. PMID 29486048 — **PGE1 for ductal patency** (top-tier evidence).
5. Gordon CM, et al. *J Pediatr Pharmacol Ther* 2024. PMID 38332962 — alprostadil dosing / effectiveness.
6. Mahle WT, et al. *Pediatrics* 2009. PMID 19581259 — **AHA/AAP pulse-ox CCHD screening statement**.
7. Mahle WT, et al. *Pediatrics* 2012. PMID 22201143 — AAP/AHA/ACC endorsement adopting CCHD pulse-ox screening.
8. Martin GR, et al. *Pediatrics* 2013. PMID 23776113 — implementation of the screening algorithm.

### Group A — duct-dependent pulmonary
9. Chikkabyrappa SM, et al. *Semin Cardiothorac Vasc Anesth* 2018. PMID 29411679 — PA-IVS preoperative physiology / imaging / management.
10. Jaggers J, et al. *J Thorac Cardiovasc Surg* 2025. PMID 40320005 — 2025 AATS consensus on PA-IVS.
11. Soquet J, Barron DJ, d'Udekem Y. *Ann Thorac Surg* 2019. PMID 30831109 — PA/VSD/MAPCAs management.
12. Presnell LB, et al. *World J Pediatr Congenit Heart Surg* 2015. PMID 26467877 — overview of PA and MAPCAs.
13. Latson LA. *J Interv Cardiol* 2001. PMID 12053395 — critical pulmonary stenosis.
14. Aggarwal V, et al. *Am J Cardiol* 2018. PMID 29681368 — balloon valvuloplasty outcomes in critical PS.
15. Sumal AS, et al. *J Card Surg* 2020. PMID 32484582 — tricuspid atresia review.
18. Miller JR, et al. *J Thorac Cardiovasc Surg* 2022. PMID 36522807 — AATS consensus on TOF in neonates/infants.
19. Bailliard F, Anderson RH. *Orphanet J Rare Dis* 2009. PMID 19144126 — Tetralogy of Fallot (open access).
20. Luxford JC, et al. *Semin Thorac Cardiovasc Surg* 2017. PMID 28823330 — neonatal Ebstein, 30-year review.
21. Linnenbank P, et al. *Children (Basel)* 2025. PMID 40564740 — Starnes→Cone strategy in severe Ebstein.

### Group B — duct-dependent systemic
22. Connor JA, Thiagarajan R. *Orphanet J Rare Dis* 2007. PMID 17498282 — HLHS (open access).
23. Schranz D. *Pediatr Cardiol* 2024. PMID 38664298 — duct stenting in duct-dependent systemic flow.
24. Affolter JT, Ghanayem NS. *Cardiol Young* 2014. PMID 25647388 — critical aortic stenosis, preoperative management.
25. Ganigara M, et al. *Semin Cardiothorac Vasc Anesth* 2019. PMID 31535945 — coarctation, preoperative physiology.
28. Egan M, Holzer RJ. *Expert Rev Cardiovasc Ther* 2009. PMID 19900023 — coarctation treatment comparison.
29. Jonas RA. *Semin Thorac Cardiovasc Surg* 2015. PMID 26686446 — management of interrupted aortic arch.
30. Burbano-Vera N, et al. *Semin Cardiothorac Vasc Anesth* 2018. PMID 29742969 — IAA perioperative considerations.

### Group C — duct/FO-dependent mixing (d-TGA)
16. Martins P, Castela E. *Orphanet J Rare Dis* 2008. PMID 18851735 — **parallel circulations, mixing** (open access).
17. Rashkind WJ, Miller WW. *JAMA* 1966;196(11):991-2. PMID 4160716 — **balloon atrial septostomy** (founding paper).
31. Séguéla PE, et al. *Arch Cardiovasc Dis* 2016. PMID 28024917 — tailored preoperative management of TGA.
32. Zaleski KL, et al. *Pediatr Cardiol* 2021. PMID 33492430 — selective/elective BAS does not eliminate PGE1 need.
33. Cucerea M, et al. *Biomedicines* 2024. PMID 39335532 — PGE1/BAS effects on cerebral oxygenation in d-TGA.
34. Gilg S, et al. *Pediatr Investig* 2024. PMID 38910849 — BAS and continued PGE1 to repair.
35. Beitzke A. *Br Heart J* 1983. PMID 6572529 — prostaglandin raises PaO₂ before septostomy in TGA.

### Group D — FO / atrial-septum-dependent
36. Ross FJ, et al. *Semin Cardiothorac Vasc Anesth* 2017. PMID 27694572 — TAPVC physiology; obstructed = PGE1-unresponsive emergency.
37. Vanderlaan RD, et al. *Semin Thorac Cardiovasc Surg Pediatr Card Surg Annu* 2018. PMID 29425529 — surgical approaches to TAPVC.
38. Campbell MJ, et al. *J Am Soc Echocardiogr* 2022. PMID 35863543 — fetal Doppler predicts severe postnatal obstruction.
39. White BR, et al. *Ann Thorac Surg* 2019. PMID 30885849 — risk factors for postoperative pulmonary venous obstruction.
40. Bravo-Valenzuela NJM, et al. *J Clin Ultrasound* 2021. PMID 33398887 — prenatal diagnosis of TAPVC.
41. Rychik J, et al. *Circulation* 2019. PMID 31256636 — AHA Fontan scientific statement (single-ventricle context).
26. Vlahos AP, et al. *Circulation* 2004. PMID 15136496 — HLHS with intact/restrictive atrial septum; emergent septostomy.
27. Generali T, et al. *World J Pediatr Congenit Heart Surg* 2022. PMID 35446214 — HLHS restrictive/intact septum; left-atrial decompression.
42. Mustafa HJ, et al. *Prenat Diagn* 2023. PMID 37596875 — fetal cardiac intervention in HLHS with restrictive septum (meta-analysis).
43. Arai S, et al. *Asian Cardiovasc Thorac Ann* 2015. PMID 26405018 — surgical outcome of HLHS with intact atrial septum.
44. Sukhavasi A, et al. *J Thorac Cardiovasc Surg* 2022. PMID 35414413 — PA-IVS strategies / long-term outcomes.
45. LaPar DJ, et al. *Semin Thorac Cardiovasc Surg Pediatr Card Surg Annu* 2019. PMID 31027561 — PA-IVS with borderline tricuspid valve.
46. Cheung EW, et al. *Ann Thorac Surg* 2023. PMID 36070807 — PA-IVS neonatal procedural outcomes (19-center study).

*Bibliographic data retrieved from PubMed; DOI links available per article.*
