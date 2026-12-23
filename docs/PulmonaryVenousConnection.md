# PulmonaryVenousConnection

The abnormal channel that carries pulmonary venous blood to the systemic veins in anomalous pulmonary
venous connection. It turns a lumen in millimetres into both a resistance and a Doppler jet velocity,
and writes them onto the pulmonary venous resistor every step.

---

## 1. Summary

In total anomalous pulmonary venous connection (TAPVC) the pulmonary veins never reach the left
atrium. They meet in a confluence behind the heart and drain into the systemic venous system, so the
entire pulmonary venous return travels down one abnormal channel. This model *is* that channel: a wide
run plus a narrowed segment, charged a viscous (Poiseuille) and a convective (Bernoulli) pressure
loss, reporting the jet an echocardiographer would measure.

It has no opinion about where the channel goes. It drives whatever endpoints its resistor names, so the
same class serves the supracardiac, cardiac and infracardiac types — and partial anomalous drainage.

## 2. Physiology

Rudolph organises the anomaly by destination — supracardiac, cardiac, infracardiac, mixed — but
insists that what decides the patient's fate is how narrow the channel is: *"the degree of obstruction
of the pulmonary venous trunk connecting the pulmonary veins to the systemic veins is one of the most
important determinants of the hemodynamic effects and clinical manifestations of the anomaly."*

Because all pulmonary and systemic venous blood mixes completely in the right atrium, pulmonary and
systemic arterial saturations are equal, and arterial saturation becomes a pure read-out of Qp:Qs. The
two faces of the lesion follow from the single number this model controls:

- **A wide channel** lets pulmonary vascular resistance fall normally after birth. Qp:Qs becomes large
  and saturation rises with it to 85–88 % (up to 92 % in older children). A comfortable blue baby with
  pulmonary overcirculation, often undiagnosed for weeks.
- **A narrow channel** dams the lungs. Pulmonary venous pressure rises, fluid transudates, and the
  resulting oedema adds alveolar hypoxia to passive and reactive pulmonary arterial hypertension. Qp
  *falls*, so saturation falls with it, and pulmonary artery pressure exceeds aortic. This is the
  neonatal surgical emergency — and the one lesion in the duct/foramen-ovale catalogue that
  prostaglandin does not help.

What a clinician sees change when the lumen narrows: the vertical vein's Doppler velocity rises above
about 0.5 m/s and loses its normal pulsatile pulmonary venous pattern; pulmonary venous pressure and
the wedge pressure climb; pulmonary flow and arterial saturation fall together.

In the **supracardiac type via the innominate vein** — the anatomy the `tapvc` scenarios build — the
confluence drains through an ascending vertical vein into the left innominate vein and then the
superior vena cava. The vertical vein is characteristically pinched where it passes between the left
bronchus and the left pulmonary artery, which is the narrowing this model's stenosed segment stands
for, and the site an echo lab interrogates.

## 3. Inheritance

```
BaseModelClass
└── PulmonaryVenousConnection
```

No subclasses.

## 4. Properties

### Config (set in the definition JSON)

| Property | Unit | Default | Description |
|---|---|---|---|
| `resistor` | – | `"PV_LA"` | Name of the `Resistor` this model drives. The scenario re-points it at a systemic vein; this model never changes `comp_from`/`comp_to`. |
| `inlet` | – | `"PV"` | Compartment the channel starts at (the confluence), used for viscosity and the inlet pressure. Empty = take the resistor's own resolved inlet. |
| `diameter` | mm | `8.0` | Lumen of the unpinched channel: the confluence and the unnarrowed vertical and innominate veins. |
| `diameter_stenosis` | mm | `8.0` | Lumen of the narrowed segment. Equal to `diameter` = unobstructed; `0` = an atretic channel. |
| `length` | mm | `40.0` | Whole run, confluence → systemic vein. |
| `stenosis_length` | mm | `8.0` | Length of the narrowed segment. Clamped to `length`. |
| `discharge_coeff` | – | `0.8` | Vena-contracta area / anatomic area at the narrowest point. A pinched vein is a gradual narrowing, not a sharp-edged hole, so this sits at the high end (see [Orifice](./Orifice.md): ~0.6–0.65 sharp-edged hole, ~0.9 smooth funnel). |

### Outputs (computed each step)

| Property | Unit | Default | Description |
|---|---|---|---|
| `diameter_eff` | mm | `0` | `diameter` after its three factor layers. |
| `diameter_stenosis_eff` | mm | `0` | `diameter_stenosis` after its factor layers, never wider than `diameter_eff`. |
| `res` | mmHg·s/L | `0` | Viscous resistance of the whole channel. |
| `bernoulli_b` | mmHg·s²/L² | `0` | Orifice coefficient `B = K/A_eff²` at the narrowest point. |
| `flow` | L/s | `0` | Flow down the channel; +ve = pulmonary veins → systemic vein. |
| `pres_in` | mmHg | `0` | Pressure at the confluence — the pulmonary venous pressure. |
| `pres_out` | mmHg | `0` | Pressure in the receiving systemic vein. |
| `pres_gradient` | mmHg | `0` | `pres_in − pres_out`: the obstruction's own gradient. |
| `velocity` | m/s | `0` | Bulk mean velocity through the anatomic lumen of the narrowed segment, `Q/A`. |
| `velocity_doppler` | m/s | `0` | Jet velocity from the Bernoulli term, `Q/A_eff` — what the probe measures. Signed by the flow. |
| `velocity_doppler_max` / `_min` | m/s | `0` | Envelope of `velocity_doppler` over the previous beat. |
| `pres_gradient_max` | mmHg | `0` | Peak gradient over the previous beat. |

### Set by other models

None. The `*_factor` layers are written by the `TaskScheduler` (user and scenario interventions) and
`ModelScaler`; nothing else writes to this class.

## 5. Calculation

`calc_model()`, in order:

1. **Viscosity** from the inlet compartment (`PV.viscosity`), falling back to the resistor's resolved
   inlet, then `6.0` cP. Tracks haematocrit changes automatically.
2. **Geometry.** `diameter_eff` and `diameter_stenosis_eff` from the factor layers (§6); the stenosis is
   clamped so it can never exceed the channel it sits in.
3. **Pressures and flow** read from the resistor and its endpoints *before* the resistor is rewritten,
   so the read-outs describe the step just computed.
4. **Atretic fast path.** `diameter_stenosis_eff ≤ 0` seals the resistor (`no_flow`, `r_for = r_back =
   1e8`) and zeroes the velocities — a common pulmonary vein that never connected. Everything below
   degenerates at zero lumen (fourth-power divisions, the Bernoulli square root), so it is taken
   separately.
5. **Viscous loss**, Hagen–Poiseuille for each segment in series:
   `res = R(diameter, length − stenosis_length) + R(diameter_stenosis, stenosis_length)`, with
   `R = (8·μ·L)/(π·r⁴)` in `calc_resistance`. Both a focal pinch and a channel narrowed along its whole
   length therefore come out right.
6. **Convective loss** at the vena contracta of the narrowest point: `bernoulli_b = orifice_b(
   diameter_stenosis_eff, discharge_coeff)`.
7. **Write the resistor.** The quadratic term is folded into the linear resistance as a flow-dependent
   `B·|Q_prev|`:
   `r_for = r_back = res + B·|Q_prev|`, `r_k = 0`.
8. **Velocities.** `velocity_doppler = jet_velocity(B, Q)`; `velocity = Q/A` through the anatomic
   stenosed lumen.
9. **`_track_beat()`** latches the per-beat envelope when `Heart.ncc_ventricular` restarts.

### Why the quadratic term is linearised, not given to `r_k`

The engine's `Resistor` has an explicit `r_k·Q_prev²` term, and it **cannot be used here**. The explicit
form diverges whenever the viscous resistance falls below `2·√(B·ΔP)`, and an unobstructed venous
channel is far below it — its viscous resistance is tens of mmHg·s/L against a `B` of thousands. Folding
`B·Q²` into the linear resistance as `B·|Q_prev|` reproduces `ΔP = res·Q + B·Q²` exactly at steady state
and is unconditionally stable. This is the same semi-implicit linearisation [`Pda`](./Pda.md) uses, and
for the same reason. **Keep `r_k = 0`.**

## 6. Factor system

`diameter` and `diameter_stenosis` each carry the three layers — `*_factor` (non-persistent),
`*_factor_ps` (persistent, the user/scenario layer) and `*_factor_scaling_ps` — combined **additively**
against the base in the house form `d_eff = d + (f−1)·d + (f_ps−1)·d + (f_scaling_ps−1)·d`. See
[ARCHITECTURE §7a](./ARCHITECTURE.md). `diameter_stenosis_factor_ps` is the lever an intervention acts
on (a stent, or relief of the obstruction); `diameter` is anatomy.

Note that the lumen is **not** used raw anywhere: the resistance and the jet are both computed from the
effective diameters, so an intervention composes with the geometry rather than fighting it.

## 7. Inputs and outputs

**Reads:** the `Resistor` named by `resistor` (its `flow` and resolved endpoints), the compartment named
by `inlet` (`viscosity`, `pres`), and `Heart.ncc_ventricular` for the beat boundary.

**Writes:** `r_for`, `r_back`, `r_k` and `no_flow` on its resistor. Nothing else.

**Read by:** [`Doppler`](./Doppler.md), through a `jet` site sourced on `velocity_doppler`; the
scenario probes; and the UI parameter panels.

## 8. Assumptions and limitations

- **No pressure recovery.** The full orifice loss is charged where a real vein gives part of it back
  downstream, so the *effective* lumen that reproduces a patient can be smaller than the anatomic one.
  In practice this lesion needs little of that correction — the calibration table below lands close to
  what CTA calls a >50 % narrowing — unlike [`Coarctation`](./Coarctation.md), whose `diameter_open` is
  4.6 mm standing for a 1.9 mm anatomic isthmus.
- **One narrowing, not a distribution.** Rudolph describes channels "narrowed along the whole length"
  as well as focal obstructions; `stenosis_length` spans both, but a vein with several narrowings in
  series is represented by their combined effect, not individually.
- **The consequences of obstruction live elsewhere.** Pulmonary oedema is
  [`PulmonaryEdema`](./PulmonaryEdema.md)'s job and the reactive rise in pulmonary vascular resistance
  is the pulmonary bed's. This model is only the pipe.
- **No vein wall mechanics.** The channel is rigid: it neither distends with pressure nor collapses,
  and it does not constrict with oxygen as ductal tissue does. A vertical vein compressed by a
  neighbouring structure, or one that narrows as it is stretched, is outside the model.
- **The flow is lumped.** The four pulmonary veins and the confluence are one channel, so unilateral
  obstruction (common in mixed types) cannot be represented with a single instance.

## 9. Example definition (JSON)

From `model_definitions/tapvc_obstructed.json` (`model_definition.models.Tapvc`):

```json
{
  "name": "Tapvc",
  "model_type": "PulmonaryVenousConnection",
  "is_enabled": true,
  "resistor": "PV_LA",
  "inlet": "PV",
  "diameter": 8.0,
  "diameter_stenosis": 2.5,
  "length": 40.0,
  "stenosis_length": 8.0,
  "discharge_coeff": 0.8
}
```

The reroute itself is not here — it is `Circulation.components.PV_LA.comp_to`, set in the definition
before `build()` because `comp_to` is resolved into a reference during `init_model`.

## 10. Usage in the scenarios

Instantiated as `Tapvc` in `tapvc`, `tapvc_obstructed`, `tapvc_cardiac`, `tapvc_infracardiac` and
`tapvc_infracardiac_obstructed`, all built by `scripts/_make_tapvc.mjs` from the `term_neonate_72h`
baseline. The infracardiac pair carries a **second instance**, `DuctusVenosus`, which drives
`PORTAL_IVCI_DV` (inlet `PORTAL`, outlet `IVCI`, 15 mm, no narrowed segment): the model is a lumen in mm
over a length with a Doppler jet, and nothing in it is specific to pulmonary veins. Look the channel up
by name (`Tapvc`), never by type, in those scenarios.

**`outlet` is what makes one Darling type rather than another**, and it is why the model declares it
instead of reading the resistor's resolved `comp_to`: an object reference cannot tell anything
downstream where the channel goes, and the heart view needs to know.

| scenario | `outlet` | `length` | `diameter_stenosis` | type |
|---|---|---|---|---|
| `tapvc` | `VUB` (upper-body pool → SVC) | 40 mm | 8 mm | supracardiac, unobstructed |
| `tapvc_obstructed` | `VUB` | 40 mm | **2.8 mm** | supracardiac, obstructed |
| `tapvc_cardiac` | `RAIVCI` (the right atrium) | **12 mm** | 8 mm | cardiac, via the coronary sinus |
| `tapvc_infracardiac` | `PORTAL` (the portal vein) | **65 mm** | 8 mm | infracardiac, ductus venosus open (3.4 mm) |
| `tapvc_infracardiac_obstructed` | `PORTAL` | 65 mm | 8 mm | infracardiac, ductus venosus closed: the **liver** is the obstruction |

**Length, not lumen, is what makes the cardiac type benign.** Poiseuille resistance scales with
length, so the same 8 mm channel over 12 mm instead of 40 costs about a third of the gradient — and
that is the whole quantitative content of Xiang's obstruction rates, which run 7/8 infracardiac,
22/42 supracardiac and **0/13 cardiac**, in the order of how far the blood has to travel. There is no
coronary sinus compartment in the engine and none is needed: a sinus that empties into the right
atrium *is* a right-atrial connection as far as the circulation is concerned, and what the sinus adds
is anatomy, which the drawings carry.

The lumen is the lever for the supracardiac pair, and the ladder below is **measured on the running
model** (72 h, duct closed, ANS on, right-ventricular `el_max` ×1.0) rather than computed:

| `diameter_stenosis` | PV pressure | gradient | jet | SpO₂ | flooded |
|---|---|---|---|---|---|
| 8.0 mm (no stenosis) | 5.9 mmHg | 0.6 | 0.38 m/s | 78.8 % | 0 % |
| 4.0 mm | 11.0 | 6.2 | 1.25 | 76.8 % | 2 % |
| 3.2 mm | 16.6 | 12.5 | 1.71 | 73.1 % | 10 % |
| **2.8 mm** *(shipped)* | **20.8** | **17.4** | **1.99** | **68.1 %** | 18 % |
| 2.5 mm | 24.7 | 21.7 | 2.20 | 62.5 % | 22 % |
| 2.2 mm | 28.9 | 26.5 | 2.39 | 54.2 % | 26 % |

2.8 mm reproduces Rudolph Fig. 13.4 (wedge 20, saturation 65–68 %) and 2.2 mm his Fig. 13.5 (wedge 28,
saturation 50 %). Two cautions. First, the **closed loop makes the lumen tighter than an open-loop
calculation suggests**: the oedema the obstruction causes diverts pulmonary flow, and the falling flow
then relieves the gradient — the self-limiting balance Rudolph describes. An earlier estimate at an
assumed Qp put the same gradients at 3.0 and 2.5 mm. Second, the shipped obstructed patient carries
`el_max` ×1.75, which drives more flow through the same hole, so it reads higher than this table
(confluence 31 mmHg, gradient 29, jet 2.6 m/s, SpO₂ 69.3 %).

The thresholds this lever has to straddle are Zhu 2023's operative ones: pulmonary venous obstruction
is a **non-phasic velocity above 1.8 m/s** with an SpO₂ below 90 %, and Jinghao 2014 counted
1.1–1.42 m/s as unobstructed after repair. The two shipped scenarios read 0.35 and 2.6 m/s.
Full evidence, grading and validation in [TapvcReference](./TapvcReference.md).

## 11. References

- Rudolph AM. *Congenital Diseases of the Heart: Clinical–Physiological Considerations*, 3rd ed,
  ch. 13. Anatomy of all four Darling types, the obstruction sites, the role of the foramen ovale and
  the ductus arteriosus, the 85–88 % saturation of unobstructed cases, and Figures 13.3–13.5, whose
  pressures and saturations are the obstruction ladder used above.
- Darling RC, Rothney WB, Craig JM. *Lab Invest* 1957. The four-type classification.
- Xiang Y, et al. *Medicine (Baltimore)* 2022;101(25):e29552, PMID 35758399. n = 70; type distribution
  and obstruction rate per type (supracardiac 22/42, cardiac 0/13, infracardiac 7/8, mixed 1/7),
  obstruction defined on CTA as >50 % area narrowing of the draining vein or any portal-vein drainage,
  and the echo comparison of obstructed vs unobstructed.
- Zhu Y, et al. *JTCVS Open* 2023;16:742–54, PMID 38204647. n = 241 neonates; the operative definition
  of pulmonary venous obstruction (non-phasic pulmonary venous velocity > 1.8 m/s with SpO₂ < 90 %),
  which is what the lumen lever is calibrated to straddle.
- Jinghao Z, et al. *ScientificWorldJournal* 2014;2014:576569, PMID 25089291. n = 88 obstructed
  neonates; the post-repair velocity band counted as unobstructed (1.1–1.42 m/s).
- [TapvcReference](./TapvcReference.md) — the reference sets this model is validated against, the
  measured ladder above, and the limitations of the two scenarios that use it.
- [`Orifice`](./Orifice.md) for the Bernoulli coefficient and the jet velocity, and [`Pda`](./Pda.md)
  for the semi-implicit linearisation this model reuses.
