# Uterus

> **Experimental pregnancy physiology.** `adult_female` uses it non-pregnant, calibrated at rest, and `adult_female_pregnant_24wk`, `_30wk` and `_36wk` pregnant, each trimmed by its generator to that week's targets (see [Usage in the scenarios](#usage-in-the-scenarios)). The model's own gestational ramp isn't calibrated (see [Assumptions and limitations](#assumptions-and-limitations)); the Pregnancy panel is hidden in the app as unfinished.

`Uterus` turns the adult uterine vascular bed (`UT_ART` → `UT_CAP` → `UT_VEN`) into an organ. It holds no blood. It controls those vessels and adds:
- a uterine oxygen consumption, with blood-flow and oxygen read-outs;
- **pregnancy:** with gestational age the bed dilates and fills, and its O2 demand rises;
- **labour:** periodic contractions that raise the intrauterine pressure and throttle uterine flow;
- an optional coupling that feeds uterine arterial blood into the fetal placenta's maternal pool.

It is the single source of the pregnancy state (`pregnant`, `preg_ga`, `iup`) that [MaternalPlacenta](./MaternalPlacenta.md) reads.

## Physiology

Outside pregnancy the uterus receives a small blood flow (~50 mL/min). In pregnancy the uterine arteries and the spiral arteries remodel into wide, low-resistance vessels, and uterine blood flow rises to roughly 500–750 mL/min at term, 10–15 % of the mother's cardiac output, most of it to the placenta. The uterus and the conceptus consume more oxygen as they grow.

In labour the myometrium contracts every few minutes. The pressure inside the uterus (resting tone ~8–12 mmHg, peaks 40–60 mmHg above it) compresses the vessels in its wall: inflow falls and venous blood is squeezed out. Contraction strength is summarised clinically in **Montevideo units** (peak amplitude × contractions per 10 min; adequate labour ≥ 200).

## Inheritance

```
BaseModelClass
  └── Uterus
```

## Properties

### Config: wiring (model names)

| Property | Default | Description |
|---|---|---|
| `ut_art_name`, `ut_cap_name`, `ut_ven_name` | `"UT_ART"`, `"UT_CAP"`, `"UT_VEN"` | The uterine arteriole, capillary and venule (BloodVessels). |
| `ut_in_res_name` | `"AD_UT_ART"` | Inflow resistor (the uterine blood-flow read-out). |
| `ut_out_res_name` | `"UT_VEN_VLB"` | Venous drainage resistor (owned by `VLB`; scaled in pregnancy). |
| `pl_mat_name` | `"PL_MAT"` | Fetal placenta's maternal pool, for the coupling. |

### Config: metabolism and tone

| Property | Unit | Default | Description |
|---|---|---|---|
| `uterus_running` | boolean | `true` | Master switch. Off restores the pregnancy layers and zeroes the outputs. |
| `met_active` | boolean | `true` | Switches the uterine O2 consumption. |
| `ut_vo2` | mL O2/kg/min | 0.04 | Uterine O2 consumption per kg maternal weight (2.4 mL/min at 60 kg). Not part of `Metabolism`'s map. |
| `vo2_factor`, `vo2_factor_ps` | – | 1.0 | Non-persistent (reset each step) and persistent VO2 multipliers. |
| `resp_q` | – | 0.8 | Respiratory quotient. |
| `perfusion_factor` | – | 1.0 | Vascular tone of `UT_ART`: < 1 dilates, > 1 constricts. |

### Config: pregnancy

| Property | Unit | Default | Description |
|---|---|---|---|
| `pregnant` | boolean | `false` | Pregnancy switch. |
| `preg_ga` | weeks | 0 | Gestational age of the pregnancy (not `model.gestational_age`, which is the mother's own). |
| `preg_ga_threshold`, `preg_ga_term` | weeks | 4, 40 | The adaptations ramp linearly between these ages. |
| `preg_res_term_factor` | – | 0.083 | Resistance multiplier of `UT_ART`, `UT_VEN` and the drainage at term. |
| `preg_cap_res_term_factor` | – | 0.083 | Resistance multiplier of `UT_CAP` (myometrium) at term. |
| `preg_vol_term_factor` | – | 3.0 | Unstressed-volume multiplier of the bed at term (engorgement). |
| `preg_vo2_term_factor` | – | 8.0 | VO2 multiplier at term. |
| `couple_placenta` | boolean | `false` | Drive `PL_MAT`'s O2/CO2 content from `UT_ART` while pregnant. Set `Placenta.skip_mat_gas_write` with it. |

### Config: contractions

| Property | Unit | Default | Description |
|---|---|---|---|
| `contractions_running` | boolean | `false` | Labour switch. |
| `contraction_period` | s | 180 | Time between contraction onsets. |
| `contraction_duration` | s | 60 | Duration of each contraction. |
| `resting_tone` | mmHg | 8 | Intrauterine pressure between contractions. |
| `contraction_amplitude` | mmHg | 50 | Peak pressure above resting tone. |
| `contraction_pres_gain` | – | 0.6 | Fraction of the pressure applied to the bed vessels as external pressure. |
| `contraction_r_peak` | – | 2.0 | Bed resistance multiplier at the contraction peak. |

### Outputs

| Property | Unit | Description |
|---|---|---|
| `ut_blood_flow` | mL/min | Total uterine inflow (placental + myometrial), smoothed over 5 s. |
| `ut_do2`, `ut_vo2_ml` | mL O2/min | O2 delivery and the uterine consumption (`MaternalPlacenta` reports the placental one). |
| `ut_o2er` | % | Whole-uterus extraction `(Ca − Cv)/Ca` from `UT_ART` and `UT_VEN`, so it includes the placenta. |
| `ut_avo2` | mmol/L | Arterio-venous O2 content difference. |
| `iup` | mmHg | Intrauterine pressure (0 when contractions are off). |
| `contraction_active` | boolean | Inside a contraction. |
| `montevideo_units` | MVU | `contraction_amplitude · 600 / contraction_period` (the setting, not a measurement). |

## Calculation

Each step (references resolved lazily; skipped without the three vessels; outputs zeroed when `UT_CAP` is empty):

1. **Pregnancy scaling.** `frac = (preg_ga − threshold)/(term − threshold)`, 0–1, 0 when not pregnant. Linear in `frac`:
   - `r_factor_scaling_ps` of `UT_ART`, `UT_VEN` and the drainage resistor → `preg_res_term_factor`; of `UT_CAP` → `preg_cap_res_term_factor`;
   - `u_vol_factor_scaling_ps` of the three vessels → `preg_vol_term_factor`.
   Written every step, so they return to 1 when the pregnancy is switched off.
2. **VO2 multiplier** follows the myometrial flow gain (`1/cap_res_factor`), reaching `preg_vo2_term_factor` exactly at term, so the extraction stays physiological while flow rises.
3. **Contractions.** A timer runs over `contraction_period`; inside the first `contraction_duration` the intensity is a half-sine 0 → 1 → 0.
   - `iup = resting_tone + contraction_amplitude · intensity`;
   - each bed vessel gets `pres_ext += iup · contraction_pres_gain` (compression; venous blood squeezed out);
   - the bed's resistance factor is `1 + intensity·(contraction_r_peak − 1)`.
4. **Non-persistent tone:** `UT_ART.r_factor = perfusion_factor · contraction factor`; `UT_CAP` and `UT_VEN.r_factor` = contraction factor.
5. **Uterine metabolism** on `UT_CAP`: `ut_vo2 · factors · pregnancy multiplier`, STPD conversion as in Metabolism; `resp_q` times it added as CO2.
6. **Read-outs:** smoothed inflow, DO2, AV difference and O2ER.
7. **Coupling** (pregnant and `couple_placenta`): `PL_MAT.to2/tco2` = `UT_ART.to2/tco2`.

## Factor system

- It writes the **scaling layers** (`r_factor_scaling_ps`, `u_vol_factor_scaling_ps`), which belong to `ModelScaler`. That is safe only while the uterine vessels aren't in a scaler group (they aren't in the shipped scaler config).
- It writes the **non-persistent** `r_factor` every step (tone and contractions).
- It leaves `r_factor_ps` (Circulation's SVR channels) and the ANS alone; BloodVessel multiplies all layers.

## Inputs and outputs

- **Reads:** the three vessels and the inflow resistor (flows, O2 contents, `UT_CAP` volume); `model.weight`.
- **Writes:** the vessels' scaling layers, `r_factor`, `pres_ext`; `UT_CAP.to2/tco2`; `UT_VEN_VLB.r_factor_scaling_ps`; `PL_MAT.to2/tco2` when coupled.
- **Read by:** `MaternalPlacenta` (`pregnant`, `preg_ga`, `iup`).
- **Written by:** the user.

## Assumptions and limitations

- **The gestational ramp isn't calibrated** (the pregnancy scenarios trim the uterine flow per week instead). Resistance falls linearly with gestation, so flow (∝ 1/R) stays low until the last weeks and then jumps; real uterine flow rises steadily from the first trimester. MAP is non-monotonic with gestation. The maternal blood volume expansion, cardiac output rise and fall in SVR of pregnancy aren't modelled.
- **Scaling-layer use** (see [Factor system](#factor-system)).
- **Contractions are a fixed waveform.** No uterine electrophysiology, no oxytocin; `montevideo_units` restates the settings.
- **The coupling is plumbing only.** No combined mother + fetus scenario uses it.
- **Consumption is silently capped** when it would make `UT_CAP`'s O2 content negative.

## Example definition (JSON)

No shipped scenario has a Uterus model; a `models.Uterus` entry (physiology props only; the wiring props are the defaults) looks like:

```json
{
  "name": "Uterus",
  "model_type": "Uterus",
  "is_enabled": true,
  "uterus_running": true,
  "ut_vo2": 0.04,
  "perfusion_factor": 1,
  "pregnant": false,
  "preg_ga": 0,
  "preg_res_term_factor": 0.083,
  "preg_cap_res_term_factor": 0.43,
  "preg_vol_term_factor": 3,
  "preg_vo2_term_factor": 2,
  "couple_placenta": false,
  "contractions_running": false,
  "contraction_period": 180,
  "contraction_duration": 60,
  "resting_tone": 8,
  "contraction_amplitude": 50,
  "contraction_pres_gain": 0.6,
  "contraction_r_peak": 2
}
```

## Usage in the scenarios

`adult_female` (non-pregnant, early follicular phase; `scripts/_make_adult_female.mjs`, reference rows in
[AdultFemaleReference](./AdultFemaleReference.md)): the uterine bed is a clone of the kidney bed (~5 mL of blood), trimmed
to a uterine blood flow of 45 mL/min out of the lower body, with the arteriole's share of the bed resistance x0.3 so the
inflow waveform has a high-resistance Doppler shape (PI 2.7, RI 0.90; reference PI 3.2, P5-P95 1.9-5.0, RI 0.88).
`ut_vo2` 0.00683 mL/kg/min = 0.41 mL/min (resting smooth muscle x ~55 g, extraction ~5 %), subtracted from
`Metabolism.vo2` so whole-body VO2 stays 3.2 mL/kg/min. The vessels are not in a ModelScaler group (the pregnancy layers
live in the scaling layer).

`adult_female_pregnant_24wk`, `_30wk` and `_36wk` (`scripts/_make_adult_female_pregnant.mjs --ga 24|30|36`;
[PregnancyReference](./PregnancyReference.md)): the uterine bed grows with the uterine mass (~55 g to ~1 kg at 36 weeks, same
pressures), `UT_VEN`'s resistance is x0.1 (low-impedance inflow) and the generator trims `UT_ART` to the week's total uterine
flow. The intervillous space is [MaternalPlacenta](./MaternalPlacenta.md).

| Week | Bed growth | Uterine flow target | Settled (probe, 2026-11-28) | Uterine artery PI, model (reference median) |
|---|---|---|---|---|
| 24 | x11 | 440 mL/min | 416 | 1.35 (0.94) |
| 30 | x14 | 570 mL/min | 526 | 1.34 (0.77) |
| 36 | x18 | 700 mL/min | 649 | 1.15 (0.69) |

The PI is low-impedance but above the reference medians (at release 0.9-1.0; it rose with the +5 mmHg blood pressure of
2026-11-28; the probe reads it without a range). The 24 and 30-week flows are the 36-week decision (700) scaled by the Flo
2010 / Konje 2001 longitudinal ratios; the linear
ramp alone gives ~205 mL/min at 36 weeks. `term_neonate_72h` and `adult_male` have no Uterus model.

## References

Non-pregnant resting values (`adult_female`): Ziegler 1999 (uterine artery volume flow, PMID 10546712), Bernstein 2002
(PMID 12039123), Guedes-Martins 2015 (pulsatility index by cycle day, PMID 25742286), Kurjak 1991 (RI, PMID 1936320), Platt
1990 and Burt 2019 (uterine weight / volume). Pregnancy (uterine volume flow and PI by week: Flo 2010, Konje 2001,
Gómez 2008): see [PregnancyReference](./PregnancyReference.md).
