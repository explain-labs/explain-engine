# HeartValve

A `HeartValve` is a [`Resistor`](./Resistor.md) under its own `model_type`. It adds no code: the valve behaviour comes from its configuration (`no_back_flow: true`). The type is a label that marks the heart valves in a scenario.

```js
export class HeartValve extends Resistor {
  static model_type = "HeartValve";
}
```

## Physiology

The four heart valves keep blood moving one way: tricuspid (right atrium → right ventricle), pulmonary (right ventricle → pulmonary artery), mitral (left atrium → left ventricle) and aortic (left ventricle → aorta). A valve opens when the pressure upstream exceeds the pressure downstream and closes as soon as it reverses.

In Explain a valve is an ideal one-way resistance:
- It opens and closes instantly at zero pressure difference.
- It never leaks.
- Its small forward resistance gives a pressure drop proportional to flow.

That is why the valves set the timing of the cardiac cycle: the moments the mitral and aortic valves open and close divide the beat into filling, isovolumic contraction, ejection and isovolumic relaxation. `Heart` uses exactly those moments (the mitral and aortic flows starting and stopping) to measure end-diastolic and end-systolic volumes.

Valve disease is set up through configuration:
- **Atresia:** `no_flow: true`, or the valve disabled.
- **Regurgitation:** `no_back_flow: false` with a finite `r_back`.
- **Stenosis:** a higher `r_for`, or the turbulent `r_k`.

## Inheritance

```
BaseModelClass
  └── Resistor
        └── HeartValve
```

## Properties

All props and their defaults are `Resistor`'s: see [Resistor → Properties](./Resistor.md#properties). The ones that make a resistor a valve:

| Property | Typical value | Role |
|---|---|---|
| `no_back_flow` | `true` | One-way: no flow when the downstream pressure is higher. |
| `r_for` | 55 mmHg·s/L | Forward resistance of the open valve. The scenarios set the outflow valves from Doppler peak velocities (see [usage](#usage-in-the-scenarios)); the atrioventricular valves keep 55 in the neonates. |
| `r_back` | 55 mmHg·s/L | Only acts if `no_back_flow` is turned off (regurgitation). The scenarios keep it equal to `r_for`. |
| `no_flow` / `is_enabled` | `false` / `true` | Atresia, or an alternative connection switched off. |
| `implicit` | `true` on the outflow valves `LV_AA`, `RV_AA` | Stable flow into the stiff aorta (see [Resistor](./Resistor.md#implicit-flow-implicit)). |

## Calculation

Exactly [`Resistor`'s](./Resistor.md#calculation): forward flow `Δp / r_for_eff` (or the turbulent solve when `r_k > 0`); no flow backward while `no_back_flow`. Flow, volume transfer and composition mixing happen as in any resistor.

## Factor system

`Resistor`'s additive `r_factor` layers (see [Resistor → Factor system](./Resistor.md#factor-system)). No model writes them on the valves in the shipped scenarios.

## Inputs and outputs

- **Reads / writes:** the pressures of the two chambers or vessels it joins; their volumes and composition (as any resistor).
- **Read by:** `Heart` (`LA_LV` and the active LV outflow valve: their flow starting and stopping marks end-diastole and end-systole for the per-beat analysis), `Monitor` and `DataCollector` watchers.
- **Written by:** congenital-lesion scenarios (`no_flow`, `is_enabled`, `no_back_flow`, `r_back`).

## Assumptions and limitations

- **Ideal valves.** Instant opening and closing, no leaflet dynamics, no closing backflow, no regurgitation unless configured.
- **Outflow valves fitted, atrioventricular valves not.** The aortic and pulmonary resistances are tuned so the peak systolic gradient matches the Doppler peak velocity (ΔP = 4v²; term 0.9 and 0.8 m/s, `scripts/_fix_outflow_valves.mjs`). The mitral and tricuspid valves keep the old 55 mmHg·s/L in the neonates; their E and A velocities are shaped mainly by the inertance (see [Heart](./Heart.md)), not by this resistance.
- **Linear resistance.** A linear resistance gives a gradient proportional to flow, where a real valve's grows with flow². The turbulent `r_k` term is used only for the stenotic pulmonary valves of the tetralogy scenarios.
- **Adults are scaled, not fitted.** The adult generators divide every valve resistance by the adult/term flow ratio, so the adult gradients equal the term ones. The female reference has an aortic peak velocity target (1.2 ± 0.2 m/s), see [AdultFemaleReference](./AdultFemaleReference.md).
- **The type is a label.** The UI shows the same fields for `HeartValve` and `Resistor`. Nothing in the engine branches on the type.

## Example definition (JSON)

From `term_neonate_72h.json`, `models.Heart.components.LV_AA` (trimmed to the config props):

```json
{
  "name": "LV_AA",
  "model_type": "HeartValve",
  "is_enabled": true,
  "comp_from": "LV",
  "comp_to": "AA",
  "r_for": 55,
  "r_back": 55,
  "r_k": 0,
  "no_flow": false,
  "no_back_flow": true,
  "implicit": true
}
```

## Usage in the scenarios

Seven valves in every scenario, all owned by `Heart`:

| Valve | Connection | State |
|---|---|---|
| Tricuspid | `RAIVCI_RV`, `RASVC_RV` (one per right-atrial half) | enabled |
| Mitral | `LA_LV` | enabled |
| Pulmonary | `RV_PA` | enabled |
| Aortic | `LV_AA` | enabled, implicit |
| Alternative outflows | `RV_AA`, `LV_PA` | disabled; switched on for a transposition (d-TGA) or an overriding aorta |

Forward resistances (`r_back` is the same), mmHg·s/L:

| Scenarios | Mitral, tricuspid | Pulmonary | Aortic | Notes |
|---|---|---|---|---|
| term_neonate_1h / 12h / 24h / 72h | 55 | 41.43 | 29.97 | outflow valves from Doppler, term 0.8 / 0.9 m/s |
| tof_pink, tof, tof_severe | 55 | 41.43 + `r_k` | 29.97 | pulmonary stenosis by the turbulent `r_k` (rising with severity); `RV_AA` enabled at 29.97 (overriding aorta) |
| tof_pa | 55 | disabled (atresia) | 29.97 | `RV_AA` enabled |
| hlhs | 55 (mitral disabled) | 41.43 | disabled (atresia) | |
| adult_female and the three pregnancies | 7.40 | 5.58 | 4.03 | term values ÷ the flow ratio |
| adult_male | 6.06 | 4.56 | 3.30 | term values ÷ the flow ratio |

## References

No literature-derived values. The valve resistance is a scenario parameter.
