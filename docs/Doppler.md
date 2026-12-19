# Doppler

The `Doppler` device model is a **read-only echo Doppler probe**. Every step it reports the velocity an echo machine would show at nine sites in the heart and great vessels, and once per beat it publishes the usual measurements. Like the [Monitor](./Monitor.md) it never writes to the models it samples.

## Physiology

Pulsed and continuous wave Doppler measure how fast blood moves along the ultrasound beam. Velocity says two things. Through a narrow opening it gives the pressure difference across it (4v², the simplified Bernoulli equation): a closing duct with a 3 m/s jet has about 36 mmHg between aorta and pulmonary artery. Through an opening of known size, the area under the velocity curve (the velocity-time integral) gives the stroke volume.

The shape of the curve matters as much as its height. A restrictive duct runs fast through the whole beat, an unrestrictive one is pulsatile and falls to a low velocity at end-diastole, and raised pulmonary pressure makes the flow bidirectional or right-to-left.

This model produces the velocity only. The grey spectrum on the screen (speckle, filling, noise, aliasing) is drawn by the user interface and carries no physiology.

## Inheritance

```
BaseModelClass
└── Doppler
```

## Properties

**Config**

| Property | Unit | Default | Description |
|---|---|---|---|
| `sites` | – | `[]` | List of sites, see below |
| `onset_fraction` | – | 0.05 | A forward jet starts and ends where it crosses this fraction of the previous beat's peak |
| `reverse_threshold` | m/s | 0.02 | Slower flow than this counts as no flow |
| `beat_timeout` | s | 3.0 | Without a beat for this long, the measurements read 0 |

Each site is `{ name, kind, sources, open_if, diameter, profile }`:

| `kind` | Velocity | Sites |
|---|---|---|
| `jet` | Read from the shunt model, which computes it from its effective orifice | `pda`, `fo`, `vsd` |
| `valve` | Σflow / Σopen area over the valves in `sources` | `mv`, `tv` (both right-atrial inlets), `av` and `pv` (both ventricles, for an overriding aorta or transposition) |
| `vessel` | Flow / area of a vessel of `diameter` mm × the peak-to-mean factor | `dao` (arch to descending aorta, the isthmus), `lpa` |

`open_if` names the diameter that must be above 0 for a jet site. `profile` is the exponent n of the velocity profile 1 − (r/R)ⁿ: 0 is flat, otherwise peak / mean = (n + 2) / n.

**Outputs**

| Property | Unit | Description |
|---|---|---|
| `velocity.<site>` | m/s | Peak (envelope) velocity now. Positive = forward, or left to right through a shunt |
| `available.<site>` | 0 / 1 | 0 when the site is absent or closed in this patient |
| `heart_rate` | bpm | Rate of the previous beat |
| `beat.<site>_<field>` | | Measurements of the previous beat |
| `beat.ivrt_l`, `beat.ivrt_r` | ms | Isovolumic relaxation: end of outflow to the first inflow after it |

| `<field>` | Unit | Description |
|---|---|---|
| `vmax`, `vmin`, `ved`, `vmean` | m/s | Highest, lowest, end-diastolic and time-averaged velocity, signed |
| `pg_max`, `pg_mean` | mmHg | Peak and mean gradient (4v²) in the dominant direction |
| `vti` | cm | Velocity-time integral of forward flow |
| `sv`, `co` | mL, mL/min | Forward stroke volume and output; 0 for `jet` sites |
| `at`, `et`, `at_et` | ms, ms, – | Acceleration time, ejection time, ratio |
| `e`, `a`, `ea` | m/s, m/s, – | Peak before and after the atrial activation, ratio; 0 when the two waves are fused |
| `ri`, `pi`, `ped` | – | Resistance index, pulsatility index, peak / end-diastolic ratio |
| `rl` | % | Share of the beat with reverse (right-to-left) flow |

Paths are three levels deep, so every read-out can go on the watchlist (`Doppler.velocity.pda`, `Doppler.beat.pda_vmax`).

## Calculation

1. At `Heart.ncc_ventricular === 1`, `_measure()` turns the finished beat's sums into read-outs, `_publish()` writes them, and `_refresh()` finds which sites are open and how large they are. A diameter changed mid-beat therefore shows up from the next beat.
2. `_read()` computes the velocity of each open site.
3. `_accumulate()` updates the running peak, integral, jet onset and E/A peaks.

**Why not `HeartValve.velocity`.** That is flow / the leaflets' *momentary* area. While a valve shuts, the last drops pass through a vanishing opening and the value runs to −4.5 m/s at a normal aortic valve. The probe divides by the valve's full opening (`diameter_eff`, `open_frac`), which gives 1.68 m/s forward and a short −0.34 m/s closing flow. A stenosis still reads as a fast jet, because `open_frac` or `diameter` is smaller. Reverse flow through a leaking valve (`a_min_frac` > 0) uses the leaflets' momentary area, so a regurgitant jet is fast too.

## Factor system

None of its own. The valve sites follow `HeartValve.diameter_eff`, factors included.

## Inputs and outputs

Reads `Heart` (`ncc_ventricular`, `ncc_atrial`), `Pda`, `Shunts`, the heart valves, `AAR_AD` and `PA_PAAL`. Writes to nothing.

## Assumptions and limitations

- **Flat profile** at the valves and jets, n = 9 (peak 1.22 × mean) in `dao` and `lpa`. Assumptions.
- **`dao` diameter:** 13.0 mm × √BSA, fitted to the aortic isthmus of 268 healthy preterm infants of 0.6–3.4 kg (Abushaban 2018). Term and adult values are extrapolations.
- **`lpa` diameter:** 0.55 × the pulmonary annulus. **An assumption without a published source**, so absolute LPA velocities are indicative; their shape, RI and PI don't depend on it.
- The beam is taken to lie exactly along the flow (no angle error).
- The `ModelScaler` doesn't scale `dao` and `lpa`. Rerun `scripts/_add_doppler.mjs --refresh` after building a scenario of another size.
- `e` and `a` are split at the atrial activation. Where early filling hasn't peaked by then (the fetuses, the tricuspid valve at 1 h), they read 0.

**Where the model's Doppler differs from real echo** (shown as it is, nothing is reshaped; `scripts/probe_doppler.mjs`, 2026-12-19):

| Finding | Model | Published |
|---|---|---|
| Aortic acceleration time, 72 h | 24 ms | 53 ms (Shiraishi 1987) |
| Aortic ejection time, 72 h | 167 ms | 195 ms at HR 117 (Shiraishi 1987) |
| Left isovolumic relaxation, 72 h | 88 ms | 48 ± 16 ms (Bokiniec 2013, tissue Doppler) |
| Pulmonary acceleration time, 72 h | 63 ms | 120 ms (Shiraishi 1987) or 59 ms (Jain 2017) |
| Mitral E/A, 72 h | 0.86 | 1.1 on day 1–2 (Jain 2017) |
| Restrictive duct | No early-systolic dip | Dip after the QRS |
| Bidirectional duct, 1 h | Right-to-left in late systole | Right-to-left from early systole |
| Duct peak, 24 h | 2.63 m/s | 1.5–2.55 m/s (Ha 2018, Mandorla 1990) |
| Fetal inflow, 30 wk | E and A fused | Not yet compared |

## Example definition (JSON)

From `term_neonate_72h`, `models.Doppler` (three of nine sites):

```json
"Doppler": {
  "name": "Doppler",
  "description": "echo Doppler probe (read-only)",
  "is_enabled": true,
  "model_type": "Doppler",
  "components": {},
  "sites": [
    { "name": "pda", "kind": "jet", "sources": ["Pda.velocity_doppler"], "open_if": "Pda.diameter_pa", "profile": 0 },
    { "name": "av", "kind": "valve", "sources": ["LV_AA", "RV_AA"], "profile": 0 },
    { "name": "dao", "kind": "vessel", "sources": ["AAR_AD"], "diameter": 6.18, "profile": 9 }
  ]
}
```

## Usage in the scenarios

In every shipped scenario, as the last model, so it samples the finished step. `scripts/_add_doppler.mjs` adds it. `scripts/probe_doppler.mjs` prints all sites next to published values.

## References

- Abushaban L et al. Normal reference ranges for aortic diameters in preterm infants. J Saudi Heart Assoc 2018;30:86–94. [doi](https://doi.org/10.1016/j.jsha.2017.09.003)
- Shiraishi H, Yanagisawa M. Br Heart J 1987;57:161. [doi](https://doi.org/10.1136/hrt.57.2.161)
- Bokiniec R et al. Kardiol Pol 2013. [doi](https://doi.org/10.5603/KP.2013.0296)
- Jain A et al. J Pediatr 2017;182:197.
- Duct velocities: see [TermTransitionReference](./TermTransitionReference.md).
