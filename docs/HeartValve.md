# HeartValve

A `HeartValve` is the heart's own flow element: an orifice whose leaflets take time to open and close, after Mynard et al. 2012. It extends [`Resistor`](./Resistor.md) and replaces the resistor's flow law with an orifice law, so flow has momentum and the valve opens and closes gradually instead of switching at zero pressure difference.

A valve with `diameter` 0 keeps the inherited one-way resistor behaviour, so a scenario that carries no valve geometry behaves exactly as it did before this class had any code.

## Physiology

The four heart valves keep blood moving one way: tricuspid (right atrium → right ventricle), pulmonary (right ventricle → pulmonary artery), mitral (left atrium → left ventricle) and aortic (left ventricle → aorta).

A real valve is not a switch. Its leaflets are pushed open by the pressure difference and swing shut again over tens of milliseconds, and the blood in the open orifice has mass, so it keeps moving after the pressure difference has reversed. Three consequences matter for what an echo shows:

- **Ejection ends gradually.** Flow decelerates through late systole instead of stopping the instant ventricular and arterial pressure cross.
- **The valves do not close together.** The pulmonary valve shuts after the aortic one — the split second heart sound (A2–P2).
- **A little blood flows back while a valve closes** (closing backflow), at the aortic and pulmonary valves.

Valve disease becomes geometry:

| Lesion | How it is set |
|---|---|
| Stenosis | `open_frac` < 1 (a smaller open orifice in a normal annulus), or a smaller `diameter` (a hypoplastic annulus) |
| Regurgitation | `a_min_frac` > 0: an orifice that stays open when the leaflets are shut |
| Atresia | `no_flow: true`, or the valve disabled |

## Inheritance

```
BaseModelClass
  └── Resistor
        └── HeartValve
```

## Properties

Everything a [`Resistor`](./Resistor.md#properties) has, plus:

### Config (set in the definition JSON)

| Property | Unit | Default | Description |
|---|---|---|---|
| `diameter` | mm | 0.0 | Annulus diameter. **0 = no geometry:** the valve falls back to the one-way resistor (`r_for`/`r_back`/`r_k`) and every property below is ignored. |
| `open_frac` | – | 1.0 | Fraction of the annulus area open when the leaflets are fully open. Below 1 = stenosis. |
| `a_min_frac` | – | 0.0 | Leak area as a fraction of the open orifice. Above 0 = regurgitation. |
| `k_vo` | 1/(Pa·s) | 0.0 | How fast the leaflets open under pressure. |
| `k_vc` | 1/(Pa·s) | 0.0 | How fast they close. |
| `l_eff` | m | 0.0 | Length of the blood column that moves with the valve (its inertance). |
| `r_visc` | mmHg·s/L | 0.0 | Optional linear resistance in series with the orifice. |

### Outputs

| Property | Unit | Description |
|---|---|---|
| `zeta` | – | Leaflet position: 0 closed, 1 fully open. |
| `area_eff` | m² | Open orifice area at the current leaflet position. |
| `velocity` | m/s | Flow velocity through the orifice: **the Doppler read-out**. Reported only above `zeta` 0.05, since Q/A through a nearly shut valve is numerical noise. |
| `gradient` | mmHg | Pressure difference over the valve. |
| `diameter_eff`, `b_eff`, `l_valve` | mm, mmHg·s²/L², mmHg·s²/L | The diameter after its factor layers, and the orifice and inertance coefficients that belong to the current area. |

## Calculation

Each step, for a valve with geometry:

1. **Leaflets** move at a rate proportional to the pressure difference `dp` (Mynard eq. 5–6), opening while it drives the valve forward and closing while it drives it back:
   ```
   dζ/dt = k_vo · (1 − ζ) · dp     (dp > 0)
   dζ/dt = k_vc · ζ · dp           (dp < 0)       dp in Pa
   ```
   ζ is clamped to [0, 1]; below a millionth it is treated as shut, which keeps denormal numbers out of a saved state.
2. **Area** at that position: `A = (A_max − A_min)·ζ + A_min`, with `A_max = open_frac · π·(d/2)²` and `A_min = a_min_frac · A_max`.
3. **Flow** through the orifice, with the Bernoulli coefficient `B = ρ/(2A²)` ([Orifice](./Orifice.md)) and the inertance `L = ρ·l_eff/A`, both growing as the opening narrows:
   ```
   dp = B·|Q|·Q + r_visc·Q + L·dQ/dt
   ```
   Updated semi-implicitly, as [`Resistor`'s inertial flow](./Resistor.md#inertance-inertance): the quadratic term is linearised at the previous flow, which is unconditionally stable for the valve itself. With `l_eff` 0 the quasi-steady orifice law is solved exactly instead.
4. **Volume** moves between the two compartments as in any resistor, with the same guard against draining an empty one.

A closed connection (`no_flow`) holds the leaflets shut and carries nothing.

## Factor system

`Resistor`'s `r_factor` layers still apply to `r_visc` only; the orifice itself is driven by the **diameter**, which has its own additive layers in the house pattern:

```
diameter_eff = diameter + (diameter_factor − 1)·diameter
                        + (diameter_factor_ps − 1)·diameter
                        + (diameter_factor_scaling_ps − 1)·diameter
```

`diameter_factor` is reset to 1 every step; `diameter_factor_ps` is the user/scenario layer; `diameter_factor_scaling_ps` is written by [`ModelScaler`](./ModelScaler.md) (group `heart_valve_diameters`).

## Inputs and outputs

- **Reads / writes:** the pressures of the two chambers or vessels it joins; their volumes and composition (as any resistor).
- **Read by:** [`Heart`](./Heart.md) (`LA_LV` and the active LV outflow valve: their flow starting and stopping marks end-diastole and end-systole), [`HeartChamber`](./HeartChamber.md) (its outflow valves' flow, for the ventricular source resistance), `Monitor` and `DataCollector` watchers.
- **Written by:** the scenario generators (geometry), congenital-lesion scenarios (`no_flow`, `is_enabled`, `open_frac`), `ModelScaler`.

## Assumptions and limitations

- **Two behaviours ship side by side.** A valve without `diameter` is the old one-way resistor. Every shipped scenario now carries geometry; the fallback exists for definitions made before it and for a scenario that deliberately wants an ideal valve.
- **The rate constants are adult.** `k_vo`/`k_vc` are Mynard's Table III and are **not** scaled with body size. The justification is the result, not the measurement: the closing volume they produce is the same fraction of the stroke volume in a term neonate (2.5–3 %) as in an adult (2.4 %). No neonatal leaflet-dynamics data was found.
- **`l_eff` is 1 cm everywhere**, Mynard's outflow-tract length. Scaling it with the annulus was tested and rejected: it made the fetal aortic closing backflow far worse (7.2 → 29.9 % of the stroke volume), because this inertance is what protects a small heart from reversal.
- **Closing backflow makes EDV − ESV larger than forward stroke volume.** It happens at the semilunar valves only (the AV valves close at 0.0 %), so a probe that reads stroke volume as the volume swing reads high by that amount. Read forward flow for stroke volume.
- **Annulus diameters are scaled, not developmental.** They come from two measured anchors (term and adult) scaled by √(BSA / BSA_anchor), because the proportions change with growth: a newborn's mitral annulus is 1.45 times its aortic one, an adult's only 1.06. Geometric scaling alone cannot bridge that — rescaling the term neonate to 70 kg gives an aortic annulus of 22.7 mm against the real adult 30.6 mm. The fetal scenarios use the term anchor scaled down; a fetal annulus nomogram (and the dominant fetal right heart) is an open point.
- **One annulus, two connections.** Where a valve is split over two resistors — the divided right atrium (`RAIVCI_RV` + `RASVC_RV`), or an overriding aorta (`LV_AA` + `RV_AA`) — each carries `d/√2`, so the areas add up to the one annulus.
- **No leaflet mass or prolapse, no vegetations, no annular motion.**

## Example definition (JSON)

From `term_neonate_72h.json`, `models.Heart.components.LV_AA`:

```json
{
  "name": "LV_AA",
  "model_type": "HeartValve",
  "is_enabled": true,
  "comp_from": "LV",
  "comp_to": "AA",
  "diameter": 8.4,
  "open_frac": 1,
  "a_min_frac": 0,
  "k_vo": 0.12,
  "k_vc": 0.12,
  "l_eff": 0.01,
  "r_for": 29.97,
  "r_back": 29.97,
  "no_flow": false,
  "no_back_flow": true
}
```

`r_for`/`r_back` are kept so the valve still works if its geometry is removed; they are not used while `diameter` > 0.

## Usage in the scenarios

Seven valves in every scenario, all owned by `Heart`:

| Valve | Connection | State |
|---|---|---|
| Tricuspid | `RAIVCI_RV`, `RASVC_RV` (one per right-atrial half) | enabled |
| Mitral | `LA_LV` | enabled |
| Pulmonary | `RV_PA` | enabled |
| Aortic | `LV_AA` | enabled |
| Alternative outflows | `RV_AA`, `LV_PA` | disabled; switched on for an overriding aorta or a transposition |

Annulus diameters (mm), from `scripts/_fix_heart_valves.mjs`:

| Scenario | Mitral | Tricuspid (each half) | Pulmonary | Aortic |
|---|---|---|---|---|
| term_neonate 1 h / 12 h / 24 h / 72 h | 12.2 | 10.61 | 8.9 | 8.4 |
| fetus 24 / 30 / 36 wk | scaled by √(BSA/BSA_term) | " | " | " |
| adult_female, adult_male, the pregnancies | adult anchor, scaled by √(BSA/1.80) | " | " | " |

The rate constants are the same everywhere: aortic 0.12/0.12, pulmonary 0.2/0.2, mitral and tricuspid 0.3/0.4 (1/(Pa·s)).

Lesions:

| Scenario | How the valves differ |
|---|---|
| tof_pink, tof, tof_severe | pulmonary `open_frac` < 1 (the RVOT orifice); `RV_AA` enabled, and `LV_AA`/`RV_AA` each at `d/√2` (one overridden aortic valve) |
| tof_pa | `RV_PA` disabled (pulmonary atresia); aorta overridden as above |
| hlhs | `LA_LV` and `LV_AA` disabled (mitral and aortic atresia) |

## References

- Mynard JP, Davidson MR, Penny DJ, Smolich JJ. A simple, versatile valve model for use in lumped parameter and one-dimensional cardiovascular models. Int J Numer Method Biomed Eng 2012;28:626–41. [doi](https://doi.org/10.1002/cnm.1466) — the leaflet model, the rate constants (Table III) and the adult annulus areas.
- Shroff SG, Janicki JS, Weber KT. Evidence and quantitation of left ventricular systolic resistance. Am J Physiol 1985;249:H358–70. [doi](https://doi.org/10.1152/ajpheart.1985.249.2.H358) — the ventricular source resistance that goes with these valves (see [HeartChamber](./HeartChamber.md)).
- Joshi et al. 2026, Kathmandu Univ Med J, PMID 43098879 — the term annulus anchor: echocardiographic annulus dimensions in healthy term neonates at 2.9 kg (mitral 11.4, tricuspid 14.0, aortic root 7.85, pulmonary 8.3 mm), scaled here to 3.545 kg.
