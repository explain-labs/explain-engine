# PulmonaryEdema

Alveolar flooding driven by pulmonary capillary pressure. It computes a flooded fraction per lung from
a Starling balance and hands it to [`Respiration`](./Respiration.md)'s atelectasis machinery, which
already knows what to do with lung units that no longer exchange gas.

---

## 1. Summary

The engine had no lung water. Nothing connected pulmonary venous hypertension to gas exchange, which
left a hole under every lesion that dams the lungs — obstructed TAPVC, a restrictive atrial septum in
HLHS, mitral stenosis, cor triatriatum. In all of those the hypoxaemia is as much oedema as reduced
pulmonary flow, and the simulator could previously produce only the second half.

This model closes that loop. It does not re-implement collapse: a flooded alveolus behaves, for gas
exchange, exactly like a collapsed one, and `Respiration` already models that — loss of aerated volume,
of compliance and of exchange surface, with the flooded units' perfusion split between shunt and
hypoxic vasoconstriction. This model only decides *how much* of each lung is flooded.

## 2. Physiology

Rudolph sets out the mechanism for obstructed pulmonary venous drainage (*Congenital Diseases of the
Heart*, 3rd ed, ch. 13):

> "if the veins are obstructed, pulmonary venous pressure becomes elevated. If plasma oncotic pressure
> is exceeded, increased transudation of fluid into the pulmonary alveoli will occur; when the rate of
> fluid accumulation exceeds the ability of lymphatic drainage to remove it, pulmonary edema results.
> This interferes with alveolar ventilation, decreasing the Po2 to which the pulmonary arterioles are
> exposed, with resulting pulmonary vasoconstriction."

That is a closed loop, and reproducing it is the point of the model:

1. Capillary pressure exceeds the plasma oncotic pressure, and fluid crosses into the alveoli.
2. Flooded alveoli stop exchanging gas but are still perfused — an intrapulmonary shunt.
3. The resulting alveolar hypoxia constricts the pulmonary arterioles.
4. Constriction reduces pulmonary flow, which lowers capillary pressure and so relieves the flooding.

Rudolph continues that "a balance would be established, but this could readily be upset by changes in
pulmonary vascular resistance, such as may result with ventilation after birth or in neonates when
assisted ventilation is altered." That instability is a clinical fact worth being able to demonstrate,
and it falls out of the loop rather than being scripted.

What a clinician sees: falling saturation and rising oxygen requirement that do not respond to more
oxygen (because the defect is shunt, not diffusion), stiffening lungs, and — in obstructed TAPVC — a
chest film of pulmonary venous congestion with a normal-sized heart.

## 3. Inheritance

```
BaseModelClass
└── PulmonaryEdema
```

No subclasses.

## 4. Properties

### Config (set in the definition JSON)

| Property | Unit | Default | Description |
|---|---|---|---|
| `bed_left` | – | `"LL_CAP"` | Capillary compartment whose pressure drives the left lung's flooding. |
| `bed_right` | – | `"RL_CAP"` | The same for the right lung. Per-lung, so unilateral pulmonary venous obstruction floods only its own side. |
| `respiration` | – | `"Respiration"` | The model whose collapsed fraction this one adds to. |
| `oncotic_base` | mmHg | `18.0` | Plasma oncotic pressure at `albumin_ref`. Same value and law as [`Interstitium`](./Interstitium.md) and [`Kidneys`](./Kidneys.md). |
| `albumin_ref` | g/L | `25.0` | Reference albumin for that law. |
| `sigma` | – | `0.9` | Albumin reflection coefficient of the pulmonary capillary. Higher than the systemic beds' 0.85: the lung's barrier is tighter. |
| `safety_margin` | mmHg | `4.0` | The lung's interstitial and lymphatic reserve, as one pressure offset — how far above oncotic pressure the capillary must go before fluid reaches the *alveoli* rather than the interstitium. |
| `fraction_max` | – | `0.6` | The most of a lung that can flood. Not 1.0: that is not survivable, and the atelectasis maths degenerates as the open fraction reaches zero. |
| `pres_half` | mmHg | `10.0` | Excess pressure that floods half of `fraction_max`. |
| `tau_fill` | s | `300.0` | Time constant while filling (minutes). |
| `tau_clear` | s | `3600.0` | Time constant while clearing (hours), as lymph carries the fluid away. |

### Outputs (computed each update)

| Property | Unit | Default | Description |
|---|---|---|---|
| `fraction_left` / `_right` | – | `0` | Flooded fraction of each lung, `0 … fraction_max`. |
| `target_left` / `_right` | – | `0` | The fraction the current pressure would eventually flood. |
| `pres_cap_left` / `_right` | mmHg | `0` | Each lung's capillary pressure. |
| `pres_excess_left` / `_right` | mmHg | `0` | How far that exceeds the flooding threshold. |
| `pres_threshold` | mmHg | `0` | `sigma · oncotic_plasma + safety_margin`. |
| `oncotic_plasma` | mmHg | `0` | Plasma oncotic pressure from the blood's own albumin. |

### Set by other models

None.

## 5. Calculation

`calc_model()` runs on its own `_update_interval` of 0.015 s — the cadence `Respiration` itself updates
on, so there is nothing to gain from going faster. Per update, for each lung:

```
pi_plasma  = oncotic_base · albumin / albumin_ref          (albumin from the capillary blood)
threshold  = sigma · pi_plasma + safety_margin
excess     = max(0, Pc − threshold)
target     = fraction_max · excess / (excess + pres_half)
fraction  += (target − fraction) · dt / tau,   tau = tau_fill if filling else tau_clear
```

The saturating form means the fraction approaches `fraction_max` asymptotically and never overshoots
it, and `pres_half` is a directly interpretable half-point rather than the slope of a line with a kink
at its clamp.

The oncotic term is read from the blood rather than hard-coded, using the same law as `Interstitium`
and `Kidneys`, so **hypoalbuminaemia lowers the threshold and worsens the oedema** as it does in a
patient.

### How it writes to Respiration

By **delta**, not by assignment:

```
resp.atelectasis_left += (fraction_left − previously_written_left)
```

Adding only its own change means the oedema **composes** with any other cause of non-exchanging units —
the atelectasis of RDS, a bronchial plug — instead of erasing it, and disabling this model hands its
own units back without disturbing the rest. `Respiration` polls the field on its own interval and
applies the gas-side consequences (`_apply_atelectasis_gas`) and the blood-side ones
(`apply_atelectasis_perfusion`, which is where hypoxic vasoconstriction and the shunt split live).

> ⚠️ **The delta tracker must survive a reload, and it does not survive serialization.** Writing by
> delta needs `previously_written_*`, which is a `_`-prefixed local (`_written_left` / `_written_right`)
> and so is **not** serialized with the scenario — while `fraction_left` / `fraction_right` *are*, and
> `Respiration.atelectasis_*` already contains them. So `init_model` adopts the definition's fractions
> as **already written**:
>
> ```js
> this._written_left = this.fraction_left;
> this._written_right = this.fraction_right;
> ```
>
> Starting the tracker at zero instead makes the first update post the whole fraction a second time,
> doubling the oedema on every reload. This was a real bug, found by the probe: a scenario built at
> SpO₂ 71 reloaded at 41. Any future `_`-prefixed state that mirrors a serialized output needs the
> same treatment.

> ⚠️ **Scenarios using this model must set `Respiration.atelectasis_recruitable: false`.** The
> recruitment model (normally distributed opening and closing pressures, with hysteresis) acts on any
> non-zero collapsed fraction and would fight a fraction written from here. That is not merely a
> technical clash: flooded alveoli are not recruitable in that sense. PEEP redistributes alveolar
> fluid and improves oxygenation; it does not pop a flooded unit open at an opening pressure.

## 6. Factor system

No factors of its own. Nothing here is a core physics parameter that interventions scale — the clinical
levers are the pressure that drives it and, for a lesion, the obstruction upstream.

## 7. Inputs and outputs

**Reads:** `pres` and `solutes.albumin` from the compartments named by `bed_left` / `bed_right`.

**Writes:** `atelectasis_left` / `atelectasis_right` on `Respiration`, by delta.

**Read by:** the scenario probes and the UI parameter panels. Its effect reaches the patient entirely
through `Respiration`.

## 8. Assumptions and limitations

- **No interstitial stage and no lung-water volume.** Real oedema fills the interstitium first, where
  rising interstitial pressure and recruited lymph flow buffer it, and spills into the alveoli only
  when that buffer is exhausted. This model skips to the alveolar stage and represents the entire
  buffer as one pressure offset (`safety_margin`). There is therefore no interstitial oedema, no
  measurable lung water, no weight gain from it, and no lymph flow — and `tau_clear` stands in for
  lymphatic clearance rather than modelling it.
- **Not `Interstitium`, deliberately.** [`Interstitium`](./Interstitium.md) already performs
  albumin-driven Starling filtration with lymph drainage, and the lung is deliberately not one of its
  filtration sites. Adding it would be wrong rather than merely risky: that model is **one well-mixed
  pool**, and lung water is not the same compartment as peripheral oedema — a baby can drown in its
  lungs with dry legs. The oncotic law is shared; the pool is not.
- **Flooding is modelled as collapse.** A flooded unit and a collapsed unit are not identical: a
  flooded one is stiffer in a different way, and its hypoxic vasoconstriction is blunted by the
  inflammation that accompanies real oedema. Reusing the atelectasis machinery buys the dominant
  effects — lost exchange surface, lost compliance, continued perfusion — at the cost of that detail.
- **The time constants are assumptions.** No neonatal measurement of alveolar flooding or clearance
  kinetics was found. Minutes to fill and hours to clear matches bedside experience and the clinical
  course after relief of obstruction, but the numbers are not sourced and should be treated as
  tunables, not findings.
- **`safety_margin` is a lumped guess.** 4 mmHg over the reflected oncotic pressure puts the alveolar
  flooding threshold at roughly 20 mmHg of capillary pressure for a normally nourished term neonate
  (whose capillary bed runs at about 12 mmHg). It is calibrated to put the threshold in the right
  place, not measured.
- **Pressure only.** Permeability oedema — sepsis, meconium aspiration, the ARDS-like injuries, where
  the barrier leaks at a normal pressure — is not represented. A `sigma` or `safety_margin` reduction
  can fake it, but there is no inflammatory mechanism behind it.

## 9. Example definition (JSON)

From `model_definitions/tapvc_obstructed.json` (`model_definition.models.PulmonaryEdema`):

```json
{
  "name": "PulmonaryEdema",
  "model_type": "PulmonaryEdema",
  "is_enabled": true,
  "bed_left": "LL_CAP",
  "bed_right": "RL_CAP",
  "safety_margin": 4.0,
  "fraction_max": 0.6,
  "pres_half": 10.0,
  "tau_fill": 300.0,
  "tau_clear": 3600.0
}
```

with `Respiration.atelectasis_recruitable: false` in the same definition — see the warning in §5.

## 10. Usage in the scenarios

Instantiated in `tapvc_obstructed`, where the obstructed vertical vein
([`PulmonaryVenousConnection`](./PulmonaryVenousConnection.md)) raises pulmonary venous and so
capillary pressure past the threshold. Present but quiescent in `tapvc`, whose wide channel keeps
capillary pressure normal — carried there so the same patient can be walked into obstruction by
narrowing the channel on the live model.

It is deliberately general rather than TAPVC-specific, and is the mechanism that was missing under
`hlhs_restrictive`, whose severe hypoxaemia comes only from reduced pulmonary flow and complete
mixing — a left atrium at ≈ 21 mmHg makes that scenario the obvious second patient for this model,
though it has not been added there yet.

**The loop closes itself, measured.** Nothing guarantees that a model which floods the lung in
response to a pressure, and thereby cuts the flow producing that pressure, will settle rather than
ring. In `tapvc_obstructed` it settles: capillary pressure spiked to 39 mmHg, then came down to 24 as
flooding and hypoxic vasoconstriction cut the flow feeding it, and target and fraction crossed without
oscillation. The fallback design — a separate `flooded_*` fraction in `Respiration` composing with
`atelectasis_*` instead of sharing it — was therefore not needed. At the shipped lumen the lung ends
up 34.5 % flooded, which takes respiratory-system compliance from 3.41 to 1.97 mL/cmH₂O and the
intrapulmonary shunt from 9 % to 33 %. See [TapvcReference](./TapvcReference.md).

## 11. References

- Rudolph AM. *Congenital Diseases of the Heart: Clinical–Physiological Considerations*, 3rd ed,
  ch. 13 — the mechanism quoted in §2, the oedema/hypoxia/vasoconstriction loop, and the observation
  that the resulting balance is easily upset by changes in pulmonary vascular resistance. Also ch. 13
  on the association of obstructed anomalous drainage with pulmonary lymphangiectasia.
- The oncotic law (`oncotic_base` 18 mmHg at `albumin_ref` 25 g/L) is taken unchanged from
  [`Interstitium`](./Interstitium.md) and [`Kidneys`](./Kidneys.md); see those pages for its own
  sourcing.
- `sigma`, `safety_margin`, `pres_half`, `fraction_max`, `tau_fill` and `tau_clear` are **calibrated
  assumptions, not literature values** — see §8.
