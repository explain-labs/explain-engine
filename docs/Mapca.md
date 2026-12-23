# Mapca

`component_models/Mapca.js` — one major aortopulmonary collateral artery (MAPCA): a vessel from the
descending aorta into an intrapulmonary artery, sized by its lumen in millimetres.

## Why the model exists

In pulmonary atresia with a ventricular septal defect the lungs may be supplied, wholly or in part, by
collateral arteries that arise from the descending thoracic aorta (or its branches) and run to the hilum,
where they join intrapulmonary arteries. They are remnants of the fetal segmental connections between the
dorsal aorta and the lung buds, which normally regress once the central pulmonary arteries form
(Rudolph, *Congenital Diseases of the Heart*, 3rd ed, ch. 14). Patients have two to five of them, median
four, supplying a median of 15 of the 20 lung segments (Reddy 1995,
doi [10.1016/S0022-5223(95)70305-5](https://doi.org/10.1016/S0022-5223(95)70305-5)).

What a collateral does to the circulation is set by its lumen:

- **Unobstructed**, it carries systemic arterial pressure into the lung. Flow is limited only by the
  pulmonary vascular resistance, which is why large MAPCAs flood the lungs as that resistance falls and
  load the left ventricle into failure within weeks.
- **Narrowed** — at its origin from the aorta or along its course — it limits the flow and protects the
  lung from systemic pressure, at the price of cyanosis. Stenoses are seldom significant in the newborn
  but develop and progress with age (Rudolph ch. 14).

So the lumen is what a teacher wants to move, and it is given in millimetres, as an angiogram or CT
measures it, not as a resistance. Before this model the engine had no collateral vessel at all
([chd_duct_fo_dependent](./chd_duct_fo_dependent.md) §3), and `pa_vsd` was built duct-only.

## What it does

The collateral is one `Resistor` from `comp_from` (the descending aorta, `AD`) to `comp_to` (an
intrapulmonary artery compartment, `LL_ART` or `RL_ART`). The `Mapca` owns it as a component and
rewrites it every step:

```
viscous      r = Poiseuille(diameter, length - stenosis_length) + Poiseuille(stenosis_diameter, stenosis_length)
convective   B = orifice_b(narrowest lumen, discharge_coeff)          (helpers/Orifice)
resistor     r_for = r_back = r,  r_k = B       ->  ΔP = r·Q + B·Q²   (solved exactly by the Resistor)
```

Poiseuille is `R = 8·μ·L / (π·r⁴)` with the viscosity of the upstream compartment, so the flow scales
with roughly the fourth power of the lumen. Because the viscous and the convective term are both set by
the same lumen, the gradient and the Doppler velocity are one calculation.

Several collaterals to the same lung act in parallel. A `diameter` of 0 occludes the collateral (ligation,
coil occlusion, or unifocalization taking it off the aorta): the resistor is sealed and the outputs read 0.

## Properties

| Property | Unit | Default | Meaning |
|---|---|---|---|
| `resistor` | – | `""` | name of the owned `Resistor` component (its `comp_from` / `comp_to` place the collateral) |
| `diameter` | mm | 3.0 | lumen of the collateral; 0 = occluded |
| `length` | mm | 25 | aortic origin to hilum (a term neonate) |
| `stenosis_diameter` | mm | 0 | lumen of a stenotic segment; 0 = none |
| `stenosis_length` | mm | 3 | length of that segment |
| `discharge_coeff` | – | 0.9 | vena-contracta contraction at the narrowest lumen: ~0.9 for a smooth vessel, ~0.65 for a discrete origin stenosis |

Read-outs: `diameter_min` (narrowest lumen, mm), `viscosity` (cP), `res` (mmHg·s/L), `bernoulli_b`
(mmHg·s²/L²), `flow` (L/s, aorta → lung positive), `pres_drop` (mmHg), `velocity` (jet velocity at the
narrowest lumen, m/s, signed with the flow), and the per-beat envelope `velocity_peak` / `velocity_min`
(the systolic peak and the end-diastolic value a Doppler of the collateral would show).

## In a scenario

The scenario adds the collateral and its resistor as model definitions, so they are built, stepped and
serialized like any other model (`scripts/_make_pavsd.mjs`, `mapcaDefinition`):

```json
"MAPCA_R1": {
  "name": "MAPCA_R1", "model_type": "Mapca", "is_enabled": true, "resistor": "MAPCA_R1_RES",
  "diameter": 1.7, "length": 25, "stenosis_diameter": 0, "stenosis_length": 3, "discharge_coeff": 0.9,
  "components": {
    "MAPCA_R1_RES": { "name": "MAPCA_R1_RES", "model_type": "Resistor", "is_enabled": true,
                      "comp_from": "AD", "comp_to": "RL_ART", "r_for": 1e8, "r_back": 1e8, "r_k": 0 }
  }
}
```

The lung arteries are `BloodVessel`s, which own and rewrite their **input** resistors every step. The
collateral's resistor is not one of those inputs (`LL_ART.inputs` lists only `PAAL`), so the `Mapca` is
its only writer.

## Not modelled

- **Segmental anatomy.** The lung is two compartments, so a collateral supplies a whole lung, not one
  lobe, and dual supply inside a segment is represented only as far as a collateral and a native artery
  feed the same lung compartment.
- **Change with age.** The thickening, tortuosity and progressive stenosis collaterals acquire over months,
  and the pulmonary vascular disease that unobstructed systemic pressure causes, are not computed. Move
  `stenosis_diameter` by hand to show them.
- **Collaterals from other arteries** (subclavian, coronary — about 10 % have coronary-to-pulmonary
  collaterals, Amin 2000) can be placed by pointing `comp_from` at another compartment; the shipped
  scenarios use the descending aorta only.

See [PavsdReference](./PavsdReference.md) for the two calibrated patients.
