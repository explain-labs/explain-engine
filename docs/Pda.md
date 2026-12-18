# Pda

`Pda` is the ductus arteriosus: the connection between the aortic arch (`AAR`) and the pulmonary trunk (`PA`). Each step it turns the duct's size into a resistance (viscous loss along the duct plus a Bernoulli loss at its narrowest point), sets it on the duct resistor `AAR_DA`, and reports the shunt flow and the Doppler velocities a clinician would measure.

## Physiology

Before birth the duct carries most of the right ventricle's output past the fluid-filled lungs into the descending aorta. After birth, rising oxygen and falling prostaglandin E2 constrict it, functionally within days, starting at the pulmonary end. In preterm infants it often stays open: blood then runs left-to-right from the aorta into the lungs ("ductal steal"), flooding the lungs and draining the systemic circulation in diastole. When pulmonary pressure is high, flow becomes bidirectional or right-to-left and lowers the post-ductal saturation.

The **size** of the duct sets how much flows, and its **shape** sets the Doppler picture:
- **Large, unrestrictive duct:** low flow velocity, aortic and pulmonary pressures nearly equal, flow following the pressure difference over the cycle.
- **Restrictive duct (narrowed at the pulmonary end):** a fast continuous jet (2.5–4 m/s) over a large pressure difference. The velocity **rises** as the duct closes, because a short narrowing turns the aorta–pulmonary pressure difference into jet speed. Catheter studies show that ductal Doppler follows the instantaneous pressure difference over the whole beat: 4v² against the Ao–MPA gradient has slope 1.03 at peak, 1.06 mean and 1.12 at end-diastole (Musewe 1987, 70 % of ducts narrowest at the pulmonary end).

Prostaglandin E1 keeps a constricting duct open (duct-dependent heart disease).

## Inheritance

```
BaseModelClass
  └── Pda
```

## Properties

### Config (set in the definition JSON)

| Property | Unit | Default | Description |
|---|---|---|---|
| `diameter_ao_max` | mm | 3.0 | Diameter of the aortic ampulla. It stays open while the duct constricts. |
| `diameter_pa_max` | mm | 2.0 | Fully open diameter at the pulmonary (narrowest) end. **Equal to `diameter_ao_max` in every shipped scenario**, so the fully open duct is a cylinder. |
| `diameter_relative` | – | 0.0 | Patency fraction 0–1 of the **pulmonary end**; 0 = closed. term_neonate_72h 0. |
| `length` | mm | 20 | Total length of the duct (ampulla plus constriction). term_neonate_72h 14. |
| `constriction_length` | mm | 2 | Length of the pulmonary-end segment that narrows as the duct closes; the rest is ampulla. Clamped to `length`. Set to 2 mm because it keeps 4v²/ΔP at 0.90–0.95 for 0.25–2 mm in term_neonate_72h; no measured value was found (NeoCardioLab: a "localized narrowing" at the pulmonary end). |
| `discharge_coeff` | – | 0.9 | Vena-contracta coefficient of the pulmonary-end orifice; lower = tighter jet. 0.9 in every shipped scenario. |

### Set by other models

| Property | Unit | Default | Description |
|---|---|---|---|
| `diameter_drug_factor` | – | 1.0 | Patency multiplier from `Drugs` (PGE1 > 1). Multiplies `diameter_relative`, capped at the anatomic maximum. It cannot reopen a fully closed duct (`diameter_relative` 0). |
| `viscosity` | cP | 6 | Read from `AAR` every step (follows the haematocrit). |

### Outputs

| Property | Unit | Description |
|---|---|---|
| `diameter_relative_eff` | – | `diameter_relative · diameter_drug_factor`. |
| `diameter_ao`, `diameter_pa` | mm | Current diameters of the ampulla and the pulmonary end. |
| `res` | mmHg·s/L | Viscous resistance of the duct (ampulla cylinder plus constricting cone). |
| `bernoulli_b` | mmHg·s²/L² | Orifice coefficient at the pulmonary end (see [Orifice](./Orifice.md)). |
| `flow` | L/s | Shunt flow; positive = left-to-right (aorta → pulmonary artery). |
| `flow_ao`, `flow_pa` | L/s | Aliases of `flow` (kept for older probes). |
| `velocity_doppler` | m/s | Jet velocity through the vena contracta, `Q / A_eff`: **the Doppler value to watch**. |
| `velocity_ao`, `velocity_pa` | m/s | Mean velocity through the anatomic area at each end (`Q / A`). |
| `velocity_pa_max`, `velocity_pa_min` | m/s | Per-beat extremes of `velocity_pa`, latched at each new ventricular activation. |
| `velocity_doppler_max`, `velocity_doppler_min` | m/s | Per-beat extremes of `velocity_doppler` (min < 0 = right-to-left). |
| `forward_fraction` | – | Fraction of the previous beat with left-to-right flow. |

## Calculation

Each step (skipped if `AAR_DA` is missing):

1. **Closed duct** (`diameter_relative` exactly 0). `AAR_DA` is sealed (`no_flow`, resistance 10⁸) and the outputs are zeroed.
2. **Geometry: closure from the pulmonary end.**
   ```
   d_pa = min(diameter_relative · drug_factor · diameter_pa_max, diameter_pa_max)
   d_ao = max(diameter_ao_max, d_pa)                     (the ampulla stays open)
   ```
3. **Viscous resistance** of two segments in series: the ampulla, a cylinder of `d_ao` over `length − constriction_length`, and the constriction, a cone from `d_ao` to `d_pa` over `constriction_length` (Hagen–Poiseuille integrated along the taper):
   ```
   res = 8·η·L_amp / (π·r_ao⁴)  +  8·η·L_c / (3π) · (r_ao² + r_ao·r_pa + r_pa²) / (r_ao³ · r_pa³)
   ```
   With `d_ao = d_pa` (fully open, equal ends) this is one cylinder of the full length, as in earlier versions.
4. **Bernoulli loss** at the pulmonary end: `B = K_BERNOULLI / (Cd · π·r_pa²)²`.
5. **Resistor:** `AAR_DA.r_for = AAR_DA.r_back = res + B·|Q_prev|`, with `r_k = 0`. The quadratic loss is linearised with the previous step's flow (semi-implicit, stable). It differs from the exact `res·Q + B·Q²` by about 1 % of the Bernoulli term per 0.5 ms step (see [Shunts](./Shunts.md#calculation)).
6. **Velocities:**
   - `velocity_doppler = jet_velocity(B, Q) = Q / A_eff`;
   - `velocity_ao` and `velocity_pa` are `Q / A` at the anatomic areas;
   - then the per-beat envelope is updated.

**Doppler velocity.** Because `B·Q²` is the kinetic (Bernoulli) loss, `velocity_doppler` is the velocity through the vena contracta, consistent across the whole closure trajectory. The viscous loss along the duct doesn't accelerate the blood, so it isn't attributed to the jet. Two consequences:
- a **long, narrow duct** is viscous-limited: low flow and low velocity even across a large gradient. Narrowing only a short pulmonary-end segment avoids this, so the velocity follows the pressure difference as in the catheter data. Before `constriction_length`, `diameter_relative` narrowed the whole 14 mm duct and 4v²/ΔP fell to 0.23 at 1 mm and 0.02 at 0.5 mm, so the velocity fell as the duct closed;
- the jet can't exceed `√(gradient / 3.975)`: a faster jet needs a larger aorta–pulmonary pressure difference, not a different duct geometry.

Earlier versions reported other velocity outputs (from a separate `DA` compartment and the old 4·v² rule); they were replaced by this single orifice velocity, consistent with [Shunts](./Shunts.md) and [Orifice](./Orifice.md).

## Factor system

None of its own. It writes the **base** `r_for`/`r_back`/`r_k`/`no_flow` of `AAR_DA` every step. `AAR_DA` is `implicit` in every scenario.

## Inputs and outputs

- **Reads:** `AAR.viscosity`, `AAR_DA.flow`, `Heart.ncc_ventricular` (beat boundary).
- **Writes:** `AAR_DA.r_for`, `r_back`, `r_k`, `no_flow`.
- **Written by:** `Drugs` (`diameter_drug_factor`); the user and the scenario generators (diameters, length, `discharge_coeff`).
- **Read by:**
  - `probe_vitals` (duct shunt), and `Monitor` through its configurable `flow_targets`;
  - `scripts/probe_pda.mjs`, `probe_term_reference.mjs` (Doppler envelope);
  - `scripts/probe_pda_ramp.mjs` (opens the duct slowly and reports velocity, peak/ED, 4v²/ΔP and the early-systolic dip at each size);
  - `DataCollector` watchers.

## Assumptions and limitations

- **No closure physiology.** Constriction by oxygen and falling PGE2 and the wall's passive and active elastance aren't computed. The duct's size is a scenario or user setting; only its geometry (closure from the pulmonary end) is modelled.
- **Fixed constriction length.** The narrowing segment keeps its length while it narrows. With the shipped 6 cP blood the fully open 3 mm × 14 mm duct still has 4v²/ΔP 0.79 at peak and 0.57 at end-diastole (viscous loss along the ampulla).
- **Doppler shape follows the pressures.** The velocity follows the aorta–pulmonary pressure difference, so the early-systolic dip and the saw-tooth come from the aortic and PA pressure curves, not from the duct. When this was tested (2026-11-05, before the dynamic heart valves), the two valves of the 72 h heart with an open duct opened together and both pressures peaked together, so the dip was small (velocity fell to about 95 % of its value at activation, against 40–60 % in NeoCardioLab's examples) and the pressure difference swung only about 8 mmHg per beat (catheter example 27). Since the dynamic heart valves the valves no longer open together: in the shipped term_neonate_72h (duct closed) the pulmonary valve opens about 17 ms before the aortic valve (20-beat mean, range 13–21 ms), and in term_neonate_24h (1.1 mm duct) about 9 ms after it (`scripts/_probe_valve_timing.mjs`). The dip test has not been repeated on the new valves. Raising PVR until the peak difference is about 17 mmHg doesn't create a dip either: the pulmonary valve then opens about 30 ms after the aortic valve, as in term babies on day 0 (Shiraishi 1987: right pre-ejection period 94 ms, left 77 ms). The restrictive early-systolic dip probably needs preterm physiology, with blood pressure close to PA pressure and the RV ejecting first. It is left for the preterm scenarios; Walther 1986 (doi 10.1111/j.1651-2227.1986.tb10251.x) has preterm and term pre-ejection periods of both ventricles.
- **Absolute millimetres.** The diameters and `length` aren't scaled with body size; each scenario sets them.
- **PGE1 cannot reopen a closed duct** (`diameter_relative` 0 is a hard stop).
- **Reopening transient.** On the first step after reopening, the Bernoulli term is 0 (no previous flow), so flow briefly overshoots for one step.

## Example definition (JSON)

From `term_neonate_72h.json`, `models.Pda` (trimmed to the config props; `components` holds `AAR_DA`):

```json
{
  "name": "Pda",
  "model_type": "Pda",
  "is_enabled": true,
  "diameter_ao_max": 3,
  "diameter_pa_max": 3,
  "diameter_relative": 0,
  "length": 14,
  "constriction_length": 2,
  "discharge_coeff": 0.9,
  "diameter_drug_factor": 1
}
```

## Usage in the scenarios

One instance in every scenario, owning `AAR_DA` (`AAR` → `PA`, implicit):

| Scenario | `diameter_relative` × max (mm) | `length` (mm) | `discharge_coeff` | Duct |
|---|---|---|---|---|
| term_neonate_72h | 0 | 14 | 0.9 | closed |
| tof, tof_pink | 0 | 14 | 0.9 | closed |
| tof_pa | 1 × 2.5 | 14 | 0.9 | open (duct-dependent) |
| tof_severe | 1 × 2.2 | 14 | 0.9 | open |

`constriction_length` isn't set in any scenario, so the class default (2 mm) applies. A fully open duct with equal end diameters doesn't depend on it, so tof_pa and tof_severe are unchanged by it.

## References

- Musewe NN, Smallhorn JF, Benson LN, Burrows PE, Freedom RM. Validation of Doppler-derived pulmonary arterial pressure in patients with ductus arteriosus under different hemodynamic states. Circulation 1987;76:1081–91. [doi](https://doi.org/10.1161/01.cir.76.5.1081)
- Shiraishi H, Yanagisawa M. Pulsed Doppler echocardiographic evaluation of neonatal circulatory changes. Br Heart J 1987;57:161–7. [doi](https://doi.org/10.1136/hrt.57.2.161)
- Altit G. Understanding PDA spectral Doppler; Restrictive vs unrestrictive. NeoCardioLab, 2025. https://www.neocardiolab.com/tnecho-and-neonatal-hemodynamics/patent-ductus-arteriosus

The orifice constant is derived in [Orifice](./Orifice.md).
