# Septum

The Septum is the interventricular septum, the wall the left and right ventricle share. It adds **direct ventricular interaction**: a pressure change in one ventricle changes the pressure and filling of the other within the same beat. It is a sub-model of `Heart` (`IVS`), placed right after the `RV`.

## Physiology

The two ventricles are not independent pumps. They share the septum, so each ventricle is really a free wall plus a part of a common wall. The septum sits where the pressures on its two sides balance. Normally the LV pressure is higher, so the septum bulges slightly into the RV and the LV is round in a short-axis view.

When the RV pressure rises (pulmonary hypertension, PPHN, CDH, BPD-PH, an acute rise in PVR), the septum moves toward the LV. It flattens, and in diastole it can bow into the LV: the D-shaped LV of an echo short-axis view. The LV then holds less blood at the same filling pressure, so its end-diastolic volume, stroke volume and output fall, even before the reduced RV output reaches the left heart. A clinician sees:

- a flattened septum, with an LV eccentricity index above 1;
- a smaller, underfilled LV with a raised LV end-diastolic pressure for its volume;
- a lower LV output, with an LV that itself contracts normally.

The coupling works both ways, but the RV feels the LV less than the other way round (the left-to-right gain is smaller), because the LV free wall is much stiffer.

This is the second of two kinds of ventricular interaction. The other, **series interaction** (RV output becomes LV preload a few beats later), was already in the model through the circulation. The pericardium (`PERICARDIUM`) adds a third, shared-space interaction once it is filled; in the shipped scenarios it is slack at rest.

## Inheritance

```
BaseModelClass
  └── Septum
```

No class extends it. It reads the ventricles through two methods of [`TimeVaryingElastance`](./TimeVaryingElastance.md), `recoil_at(vol)` and `stiffness_at(vol)`.

## Properties

### Config (set in the definition JSON)

| Property | Unit | Default | Description |
|---|---|---|---|
| `lv` | – | `"LV"` | Name of the left ventricle. |
| `rv` | – | `"RV"` | Name of the right ventricle. |
| `gain_rl` | – | 0.146 | Right-to-left cross-talk gain in systole, dP_LV/dP_RV with the LV volume held constant (0 < gain < 1). Maughan 1987. |
| `gain_rl_dia` | – | 0.33 | The same gain in diastole, dLVEDP/dRVEDP. `< 0` = same as `gain_rl`. Slinker, Goto & LeWinter 1989. |
| `u_vol` | L | 0.0 | Septal deflection at zero transseptal pressure. `0` = a flat septum (the eccentricity index assumes this). |
| `heart` | – | `"Heart"` | The heart model whose `cardiac_cycle_state` marks the beat for the eccentricity index. |
| `septal_arc` | degrees | 120 | Share of the LV mid-ventricular circumference that is septum (2 of 6 segments). Only used by the eccentricity index. |
| `fw_factors` | object | – | Not read by the model. Written by `scripts/_add_septum.mjs`: the free-wall multipliers baked into LV/RV (`{lv:{max,k}, rv:{max,k}}`), so the split can be undone. See [Assumptions](#the-baseline-preserving-split). |

### Outputs

| Property | Unit | Default | Description |
|---|---|---|---|
| `vol_spt` | L | 0.0 | Septal deflection volume. `+` = bulging into the RV (normal), `−` = bulging into the LV. |
| `pres_trans` | mmHg | 0.0 | Transseptal pressure P_LV − P_RV. |
| `el_spt` | mmHg/L | 0.0 | Septal elastance used this step. |
| `lv_vol_fw`, `rv_vol_fw` | L | 0.0 | Volume held by the LV and RV free wall. |
| `iterations` | – | 0 | Newton iterations this step (normally 1–2). |
| `ecc_index_es` | – | 1.0 | LV eccentricity index D2/D1 at end-systole of the last beat. |
| `ecc_index_ed` | – | 1.0 | LV eccentricity index D2/D1 at end-diastole of the last beat. |

### Set on other models

The Septum overwrites the `LV`'s and `RV`'s `pres_in` and `pres` of the current step (see [Calculation](#calculation)).

## Calculation

`calc_model()`:

1. **Guard.** If the LV or RV is missing or disabled, `vol_spt = 0` and nothing else happens (single-ventricle hearts).
2. **External pressures.** `ext_l = LV.pres − LV.pres_in`, `ext_r = RV.pres − RV.pres_in`: the pericardial and thoracic pressure each ventricle saw this step. They are kept.
3. **Septal elastance.** With `r = (1 − G)/G` for each gain:

   ```
   ratio  = r_dia + (r_sys − r_dia) · LV.act_factor
   el_spt = ratio · LV.stiffness_at(V_lv − vol_spt) · (1 + (el_factor−1) + (el_factor_ps−1) + (el_factor_scaling_ps−1))
   ```

   Tying the septum to the LV free wall's current tangent stiffness makes the right-to-left gain constant: `gain_rl` in systole, `gain_rl_dia` in diastole. It also makes the septum follow every LV contractility, relaxation, drug and ANS change automatically.
4. **Force balance** (`solve`). Find `x = vol_spt` with

   ```
   P_lvf(V_lv − x) + ext_l − (P_rvf(V_rv + x) + ext_r) = el_spt · (x − u_vol)
   ```

   where `P_lvf`/`P_rvf` are the chambers' own pressure laws (`recoil_at`). The left side falls as `x` rises, so Newton from the previous position converges in 1–2 iterations (at most 20; it stops when all walls are slack).
5. **Pressure correction.** `lv_vol_fw = V_lv − x`, `rv_vol_fw = V_rv + x`; `LV.pres_in = LV.recoil_at(lv_vol_fw)`, `LV.pres = pres_in + ext_l`, and the same for the RV. `pres_trans = LV.pres − RV.pres`.
6. **Eccentricity index.** Over each beat the septum keeps `vol_spt` and `lv_vol_fw` at the largest and smallest LV volume. When `Heart.cardiac_cycle_state` goes 0 → 1, it publishes `ecc_index_ed`/`ecc_index_es` from them.
7. `el_factor` is reset to 1.

The ventricles keep their own volumes; only their pressures change. Because the valves read those pressures, **the Septum must step after LV and RV and before the valves** (`init_model` warns otherwise). In `Heart.components` it is inserted right after `RV`.

### The eccentricity index

`eccentricity_index(vol_spt, vol_fw, septal_arc)` (exported from `Septum.js`) uses a mid-ventricular short-axis section:

- the LV free wall is an arc of a circle spanning `360 − septal_arc` degrees;
- the septum is a second arc on the same chord, flat at `vol_spt = 0` (no pressure difference, no curvature: Laplace);
- the section areas are taken proportional to the volumes, so only `vol_spt / vol_fw` matters.

D1 runs from the septum to the posterior wall and D2 is perpendicular to it. EI = D2/D1 is 1.00 for a round LV (`vol_spt = 0.243 · vol_fw` at 120°), 1.33 for a flat septum, and higher when the septum bows into the LV.

## Factor system

`el_spt` carries the three layers (`el_factor`, `el_factor_ps`, `el_factor_scaling_ps`), composed **additively** on top of the gain-derived elastance. See [ARCHITECTURE §7a](./ARCHITECTURE.md#7a-the-factor--effective-value-pattern). A factor above 1 makes the septum stiffer than the gains imply (less interaction); below 1, softer.

## Inputs and outputs

- **Reads:** `LV` and `RV` (`vol`, `pres`, `pres_in`, `act_factor`, `is_enabled`, `recoil_at`, `stiffness_at`); `Heart.cardiac_cycle_state`.
- **Writes:** `LV` and `RV` `pres_in` and `pres`.
- **Read by:** the heart valves and every reader of ventricular pressure (the `Heart` per-beat analysis, `Monitor`, `DataCollector` watchers), which now see the interacting pressures.

## Assumptions and limitations

### The baseline-preserving split

Adding a septum to a calibrated heart changes its pressure–volume behaviour: part of each ventricle is now a shared wall. To keep each scenario's calibrated baseline, `scripts/_add_septum.mjs`:

1. runs the scenario without a septum and records 4 beats (volumes, pressures, activation, and the pressure factor of the [source resistance](./HeartChamber.md));
2. fits four multipliers, LV and RV free-wall `el_max` and `el_k` (`el_min` follows `el_k`), by Levenberg–Marquardt so the same volumes give the same pressures with the septum;
3. bakes them into `Heart.components.LV`/`RV` and stores them on the IVS as `fw_factors`.

The patient therefore looks the same at rest; the interaction shows when the load changes. Fitted values:

| Scenarios | LV el_max / el_k | RV el_max / el_k |
|---|---|---|
| term neonate 1–72 h | ×1.02–1.11 / ×1.10–1.21 | ×0.94–0.99 / ×0.84–0.92 |
| adults (female, male, pregnant) | ×1.19–1.20 / ×1.13–1.17 | ×0.88–0.89 / ×0.85–0.87 |
| ToF family | ≈ ×1.00 | ≈ ×1.00 |
| fetus 24/30/36 wk | ×1.00–1.01 / ×0.99–1.13 | ×1.00–1.01 / ×0.90–1.00 |

In the ToFs and fetuses the LV and RV pressures are nearly equal (large VSD, open duct), so the septum carries almost no load. The fit error is below 0.5 mmHg in diastole and 1–4 mmHg on systolic peaks (term neonate 1, 12 and 24 h, refitted 2026-12-18: ≤0.35 in diastole, 0.6–1.4 in systole; the fetuses, same date: ≤0.13 and ≤0.42). `probe_vitals` before and after: no vital sign changed its range flag in any scenario, largest change 5%.

`--refit` divides `fw_factors` back out, removes the IVS and fits again. The `_make_*.mjs` generators call `removeSeptum` on their source scenario, so they build exactly as before; run `_add_septum.mjs` on their output, every time: a regenerated scenario has no septum until then.

**The fit has to know the source resistance** (since 2026-12-18). A ventricle with `sr_ks` loses pressure while it ejects. A fit without that loss takes it for a weaker wall: in term_neonate_1h, 12h and 24h it cut the RV `el_max` by 17–20 % and the RV EF from 48 to 43 %.

### Calibration and validation

- **Gains.** Right-to-left 0.146 systolic (Maughan 1987, isolated canine hearts) and 0.33 diastolic (Slinker, Goto & LeWinter 1989, intact dogs, series interaction held constant). Both are adult canine values; no neonatal measurement exists. The diastolic value includes the pericardium's share; with the slack pericardium the septum carries it all.
- **Left-to-right gain** is emergent: 0.045–0.048 in systole (Maughan 0.08, Yaku 0.12: low) and 0.23–0.24 in diastole.
- **Pulmonary arterial banding test** (Slinker & Glantz type, PA constriction ×40, term_neonate_72h): direct/series ratio 0.28 at end-diastole (dogs 0.2–0.5); **0.78 at end-systole** (dogs 0.17–0.33). The end-systolic direct share is too high: a known limitation.
- **PVR sweep** (term_neonate_72h, `Circulation.pvr_factor_art`): LVO 202 → 185 → 139 → 104 ml/kg/min at ×1/×4/×8/×12; at ×8 the no-septum model gives 157, with LV EDV 6.42 vs 7.33 ml.
- **Eccentricity index:** end-systolic 1.23 at baseline (neonatal normal ≈ 1.21), 1.29 / 1.34 / 1.37 at PVR ×4 / ×8 / ×12; end-diastolic 1.26 → 1.84 → 2.53. The end-systolic EI levels off near 1.35 until RV pressure reaches LV pressure. Abraham & Weismann's 1.3 is a detection threshold for an RV pressure above half-systemic, which the model crosses near PVR ×4–8.

### Other simplifications

- **One-dimensional septum.** Its position is one volume; no curvature mechanics, fibre stress or regional strain (the TriSeg model of Lumens 2009 has these).
- **No septal activation of its own.** The septum follows the LV's activation and stiffness; `Heart.rv_delay` changes only the RV free wall's timing (0–60 ms did not change the end-systolic EI).
- **No mass or inertia.** The septum is in force balance every step, so paradoxical septal motion from conduction delay is not modelled.
- **Prism geometry for the EI.** Areas proportional to volumes along the long axis, a 120° septal arc, a flat septum at zero transseptal pressure. The EI is an output only.
- **Pericardium.** Its own interaction (shared-space constraint) only appears once the pericardium is filled. To test without it, zero its elastance factors; don't disable `PERICARDIUM`, because it also carries thoracic pressure to the heart.
- **Single-ventricle hearts** (hlhs) have no septum; the guard also makes a disabled LV or RV safe.

## Example definition (JSON)

From `term_neonate_72h.json`, `models.Heart.components.IVS`:

```json
{
  "name": "IVS",
  "model_type": "Septum",
  "description": "interventricular septum",
  "is_enabled": true,
  "lv": "LV",
  "rv": "RV",
  "gain_rl": 0.146,
  "gain_rl_dia": 0.33,
  "u_vol": 0,
  "fw_factors": {
    "lv": { "max": 1.1133037073662089, "k": 1.0975543200966025 },
    "rv": { "max": 0.9423455727776859, "k": 0.9128459538360478 }
  }
}
```

## Usage in the scenarios

One `IVS` in every scenario with two working ventricles (term neonates 1/12/24/72 h, the four ToFs, the adults and pregnancies, fetus 24/30/36 wk), in `Heart.components` right after `RV`. `hlhs` has none. All use the default gains.

Tooling:

- `scripts/_add_septum.mjs [--refit] <scenario>… | --all`: add (or refit) the septum and bake the split;
- `scripts/_septum.mjs`: `insertSeptum`, `preserveBaseline`, `removeSeptum` (shared with the generators);
- `scripts/probe_septum.mjs`: with/without comparison, `--pvr`, `--split fit|simple|none`, `--rv-delay`;
- `scripts/probe_septum_gain.mjs`: measures the cross-talk gains in systole and diastole;
- `scripts/probe_septum_slinker.mjs`: PA banding, direct vs series interaction.

## References

- Smith BW, Chase JG, Nokes RI, Shaw GM, Wake G. Minimal haemodynamic system model including ventricular interaction and valve dynamics. *Med Eng Phys* 2004;26:131–139. doi:10.1016/j.medengphy.2003.10.001. The septal-volume formulation.
- Maughan WL, Sunagawa K, Sagawa K. Ventricular systolic interdependence: volume elastance model in isolated canine hearts. *Am J Physiol* 1987;253:H1381–H1390. doi:10.1152/ajpheart.1987.253.6.H1381. Systolic gains 0.146 / 0.08.
- Slinker BK, Goto Y, LeWinter MM. Direct diastolic ventricular interaction gain measured with sudden hemodynamic transients. *Am J Physiol* 1989;256:H567–H573. doi:10.1152/ajpheart.1989.256.2.H567. Diastolic gain 0.33 (95% CI 0.16–0.51).
- Slinker BK, Glantz SA. End-systolic and end-diastolic ventricular interaction. *Am J Physiol* 1986;251:H1062–H1075. doi:10.1152/ajpheart.1986.251.5.H1062. Direct vs series interaction under PA and caval constriction: direct/series 1/2 at end-diastole and 1/3 at end-systole with the pericardium closed, 1/5 and 1/6 with it removed.
- Abraham S, Weismann CG. Left ventricular end-systolic eccentricity index for assessment of pulmonary hypertension in infants. *Echocardiography* 2016;33:910–915. doi:10.1111/echo.13171. Eccentricity index definition; flattening recognised at EI ≥ 1.15, more than half-systemic RV pressure at EI ≥ 1.3.
- Lumens J, Delhaas T, Kirn B, Arts T. Three-wall segment (TriSeg) model describing mechanics and hemodynamics of ventricular interaction. *Ann Biomed Eng* 2009;37:2234–2255. doi:10.1007/s10439-009-9774-2. The fuller alternative, not used.
