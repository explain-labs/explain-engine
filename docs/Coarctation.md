# Coarctation

`component_models/Coarctation.js` — the juxtaductal coarctation shelf: ductal tissue in the aortic
wall that narrows the isthmus as the ductus arteriosus constricts.

## Why the model exists

A coarctation of the aorta is not a fixed pipe. The shelf that narrows the aortic lumen is made of
**ductal tissue** that has migrated into the aortic wall, so it constricts with the duct and relaxes
with it. Rudolph says it plainly in the caption of Fig. 12.5 of *Congenital Diseases of the Heart*
(3rd ed, ch. 12): *"The constriction of the ductus has resulted in aortic obstruction."*

That coupling is the whole clinical picture of critical coarctation:

- While the duct is patent — held open on prostaglandin E1, or simply not yet closed — the shelf is
  relaxed. Pre- and post-ductal pressures are nearly equal (Fig. 12.4: a 3 mmHg mean gradient), the
  saturations match above and below, the femoral pulses are palpable and the baby looks well. Four in
  five of these newborns pass pulse-oximetry screening.
- As the ductal tissue constricts, the shelf tightens with it. The arm–leg gradient appears, the
  femoral pulses go, and the lower body loses its perfusion. The obstruction *"may not be demonstrable
  for several days or weeks after birth"*, and then declares itself over hours.

**Without this coupling a simulated coarctation gets the arc backwards.** The duct on its own is a
shunt between the pulmonary artery and the descending aorta; while it is open it adds a left-to-right
steal that pushes *extra* flow through the isthmus, so closing it would *lower* the arm–leg gradient
instead of raising it. Closure has to tighten the aorta, not merely stop the shunt. This was measured
before the model was written: with a fixed isthmus resistance the gradient ran 28.9 → 25.5 mmHg from
open to closed duct; with the shelf it runs 6.6 → 25.8 → 56.5 across open, restricted and closed.

## What it does

Each step it reads how far the ductal tissue is constricted — the duct's pulmonary-end diameter as a
fraction of its anatomic maximum, which is the part of the duct that actually constricts (see
[`Pda`](./Pda.md)) — and sets the isthmus lumen between two diameters:

```
patency  = Pda.diameter_pa / Pda.diameter_pa_max            (clamped to 0..1)
diameter = diameter_closed + (diameter_open - diameter_closed) * patency ^ shelf_exponent
r_factor = (diameter_open / diameter) ^ 4
```

and multiplies that onto the isthmus vessel's non-persistent resistance multiplier:

```js
isthmus.r_factor *= r_factor;
```

The fourth power is Hagen–Poiseuille: halving a lumen multiplies its resistance by sixteen. That is
why the deterioration is abrupt, and why this is an emergency rather than a gradual decline.

## Design notes

- **The non-persistent layer.** The multiplier goes on `r_factor`, which `BloodVessel.calc_resistances`
  consumes and resets to 1.0 every step. That is the layer meant for a per-step computed modifier: it
  leaves `r_factor_ps` free for the user and for scenario edits, and disabling or deleting this model
  restores the isthmus immediately. It is applied with `*=`, not `=`, so it composes with anything else
  written in the same step.
- **Normalised to the open lumen.** `r_factor` is a multiplier on the isthmus vessel's own `r_for`, not
  an absolute resistance, and equals exactly 1.0 at full patency. So the scenario sets `AD.r_for` for
  the *relaxed* shelf and this model adds the penalty on top.
- **Stiffening comes free.** `BloodVessel` composes its multipliers multiplicatively and carries the
  α R→E coupling, so a tightening shelf also stiffens that segment, as a fibromuscular narrowing does.
- **Parameters are echo measurements.** `diameter_open` / `diameter_closed` are the isthmus lumen in
  mm, which is what is measured at the bedside. The default open diameter, 1.9 mm, is the mean of 26
  consecutive neonates with isolated critical coarctation (Hysko 2023,
  doi [10.1016/j.jacadv.2023.100326](https://doi.org/10.1016/j.jacadv.2023.100326)), widening to
  2.8–3.0 mm after relief.

## Parameters

| Property | Default | Meaning |
|---|---|---|
| `isthmus_model` | `"AD"` | the `BloodVessel` carrying the isthmus resistor (`AAR_AD`) |
| `duct_model` | `"Pda"` | where the ductal tissue's constriction is read |
| `diameter_open` | 1.9 | isthmus lumen (mm) with the ductal tissue fully relaxed |
| `diameter_closed` | 1.0 | isthmus lumen (mm) once it has fully constricted |
| `shelf_exponent` | 1.0 | how the lumen follows patency; > 1 delays the narrowing |
| `max_r_factor` | 1e4 | ceiling, so a vanishing lumen stays finite |

Dependent, recomputed each step: `patency`, `diameter`, `r_factor`.

## Not modelled

- **The shelf's geometry and any convective loss.** The isthmus stays a *linear* resistance, so the
  model gives a pressure drop, not a jet. The `dao` Doppler site insonates the isthmus with a diameter
  fixed by the scenario, so **its velocity does not track this narrowing lumen** — read the gradient,
  not the velocity, when the shelf is moving. Giving the isthmus a Bernoulli term (`r_k` via
  `helpers/Orifice.js`, as `Pda` and `Shunts` have) would make velocity and gradient consistent and is
  the obvious next step.
- **Ventricular failure.** This model obstructs; it does not make the left ventricle give way.
  `HeartFunction`'s afterload depression has a `stress_deadband` of 1.5, and closing the duct raises
  mean pressure by only about 36 %, so `el_max_load_factor_lv` stays at 1.000 and the ventricle keeps
  ejecting. Clinically the gradient *peaks and then narrows* as the ventricle fails (Hysko found the
  same 27 mmHg gradient in stable and shocked babies, correlating with LV performance and **not** with
  isthmus or duct diameter), so the model's closed-duct gradient overshoots. End-organ hypoperfusion
  *is* reproduced: renal flow roughly halves and urine output stops within seconds of closure.
- **Collateral circulation**, correctly: because there is no functional obstruction before birth, no
  collaterals develop. That is precisely why the newborn decompensates so much faster than an older
  child with the same anatomy.

## See also

[`Pda`](./Pda.md) · [`BloodVessel`](./BloodVessel.md) · [`HeartFunction`](./HeartFunction.md) ·
[`CoarctationReference`](./CoarctationReference.md) · [`chd_duct_fo_dependent`](./chd_duct_fo_dependent.md)
