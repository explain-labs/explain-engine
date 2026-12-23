# PA-VSD-MAPCA reference (pavsd_mapca_duct, pavsd_mapca, 72 h)

Two term neonates (3.545 kg, 72 h) with **pulmonary atresia, a ventricular septal defect and major
aortopulmonary collateral arteries (MAPCAs)**, in the two patterns of pulmonary blood supply drawn by the
Basel CHD diagrams. Both are generated from `term_neonate_72h` by `scripts/_make_pavsd.mjs` (lever table
in its header), given the interventricular septum with `scripts/_add_septum.mjs`, and validated against
literature reference sets:

```
python3 scripts/reference/_build_pavsd_reference.py .
node scripts/probe_term_reference.mjs pavsd_mapca_duct --ref scripts/reference/pavsd_mapca_duct.json
node scripts/probe_term_reference.mjs pavsd_mapca      --ref scripts/reference/pavsd_mapca.json
```

| Scenario | Pulmonary supply | Collaterals | Duct | Basel figure |
|---|---|---|---|---|
| `pavsd_mapca_duct` | dual: small confluent central PAs fed by the duct, plus collaterals | 2 × 1.5 mm (one per lung) | 2.5 mm on PGE1 | `079` |
| `pavsd_mapca` | collaterals only: no central PAs, no duct | 4 × 1.7 mm (two per lung) | closed | `080`, `080_2` |

Shared, from `tof_pa` ([TofReference](./TofReference.md)): a large malaligned VSD (8 mm), the aorta overriding
it (`RV_AA`), an atretic pulmonary valve (`RV_PA` disabled), an RV free wall as thick as the LV's, and the
hypoxic ventilatory depression re-anchored to the resting PaO₂. Each collateral is a
[`Mapca`](./Mapca.md) from the descending aorta (`AD`) to a lung artery (`LL_ART` / `RL_ART`).

## The physiology

Both ventricles eject into the overriding aorta at the same systemic pressure (the VSD is non-restrictive),
and systemic and pulmonary venous blood mix completely, so the aortic and pulmonary-artery saturations are
the same and SpO₂ is set by Qp:Qs alone (Rudolph ch 14). Every source of pulmonary flow — duct and
collaterals — is aortic blood.

What decides the clinical picture is how much the collaterals let through. Rudolph and Trezzi 2022
(doi [10.3390/children9040515](https://doi.org/10.3390/children9040515)) describe three groups: **cyanotic**
(narrow collaterals or tiny native PAs), **heart failure** (large collaterals flooding the lungs and loading
the LV within weeks), and **balanced** (mild cyanosis, no failure; most of these need no neonatal
treatment). Both patients here are balanced (user decision 2026-12-23).

**The two patterns.** About 20 % have no intrapericardial native pulmonary arteries (Barron 2018); in a fetal
series of 24, 6 were MAPCA-dependent, 7 had dual supply and 11 were duct-dependent (Uygur 2023). With large
collaterals a duct is often not found at all (Rudolph). The dual-supply patient keeps a duct on PGE1 and
hypoplastic native PAs (`PAAL` / `PAAR` resistance ×4); the MAPCA-only patient has neither, and needs no
prostaglandin.

**The lumen is a steep lever.** Flow scales with roughly the fourth power of the collateral lumen.
Generator sweep, MAPCA-only patient (4 collaterals, 120–180 s settle):

| Lumen, mm | 1.4 | 1.6 | 1.7 | 1.8 | 2.0 | 2.2 |
|---|---|---|---|---|---|---|
| SpO₂, % | 73 | 78 | 81 | 82 | 85 | 85 |
| Qp:Qs | 0.87 | 1.25 | 1.35 | 1.69 | 1.95 | 2.20 |

A tenth of a millimetre moves the baby between the cyanotic and the overcirculated group, which is the
clinical point of collateral stenosis: narrowing a collateral (`Mapca.stenosis_diameter`) shows the
progressive cyanosis Rudolph describes, and widening one shows the flooded lung.

**Duct closure is the teaching contrast.** In `tof_pa` (duct-only) closing the duct drops SpO₂ to ~1 %. In
`pavsd_mapca_duct` the collaterals keep part of the lung flow and SpO₂ falls to 61 %. `pavsd_mapca` has no
duct to close.

## Results (probe_term_reference, 180 s settle, 20 s window)

`pavsd_mapca_duct`: 23 ok, 8 report-only, 0 off. `pavsd_mapca`: 23 ok, 7 report-only, 0 off. No limitations.

| Row | `pavsd_mapca_duct` | `pavsd_mapca` | Reference | Source |
|---|---|---|---|---|
| SpO₂, % | 80.0 | 80.4 | 80–88 (target) | Trezzi 2022, Rudolph (user target) |
| Qp:Qs | 1.39 | 1.40 | 1.0–1.5 (target) | Trezzi 2022, Rudolph (user target) |
| Qs, mL/kg/min | 162 | 164 | 108–284 | term LVO (borrowed) |
| RV − LV peak, mmHg | −0.5 | −0.5 | −5 to 5 | Rudolph (non-restrictive VSD) |
| Systemic venous so₂, % | 56.8 | 56.9 | 55–65 | Rudolph Fig 14.3 (as `tof_pa`) |
| MAP, mmHg | 49.7 | 49.4 | 45–72 | term (borrowed) |
| RA mean, mmHg | 3.9 | 3.8 | 2–8 | Rudolph Figs 14.2–14.4 |
| pH, pCO₂, lactate | 7.44, 31.4, 1.5 | 7.44, 31.5, 1.5 | term (borrowed) | |
| Collaterals | 2 | 4 | 2–5 | Reddy 1995 |
| Collateral flow, mL/kg/min | 80 | 229 | ≥ 0 (aorta → lung) | rule |
| Collateral share of Qp, % | 36 | 100 | – / 99–100 | reported / definition |
| Native central PA flow, mL/kg/min | 144 | 0 | ≥ 0 / 0 | rule / definition |
| Duct, mL/kg/min | 144 | 0 | ≥ 0 / 0 | rule / definition |
| Collateral Doppler, m/s (peak / end-diastolic) | 2.23 / 0.77 | 2.36 / 0.96 | – | reported |
| Lung arterial mean, mmHg | 22.7 | 23.0 | – | reported |
| SpO₂ after duct closure | 61 % | – | ≥ 40 (no collapse) | rule (dual supply) |

## Limitations and gaps

- **The targets are not cohort values.** No neonatal cohort reports SpO₂ or Qp:Qs for the balanced group;
  80–88 % and 1.0–1.5 were set from complete mixing (user decision 2026-12-23). Ugurlucan 2009 (68–83 %
  before a shunt) is a sicker group and supports only the lower end.
- **SpO₂ sits at the bottom of its target.** The systemic output is low (~163 mL/kg/min against the term
  baby's ~200), so the systemic venous return is desaturated (57 %), and with complete mixing a SpO₂ above
  ~85 % would need Qp:Qs above ~1.7. The Qp:Qs target was kept and SpO₂ follows from it. The same low output
  is behind `tof_pa`'s MAP of 47.
- **The collaterals are restrictive.** Their lung arteries sit at ~23 mmHg mean, not at systemic pressure:
  a 1.5–1.7 mm, 25 mm long vessel takes off about half the aortic pressure. That is what keeps these babies
  balanced; an unobstructed collateral (Rudolph) belongs to the overcirculated group. No neonatal collateral
  diameters were found; the lumen is the calibration lever.
- **Whole lungs, not segments.** Each lung is one compartment, so collaterals supply whole lungs and the
  segmental pattern of dual supply is not represented (see [Mapca](./Mapca.md)).
- **No time course.** Collateral stenosis and pulmonary vascular disease develop over months; these are 72 h
  snapshots.
- **Gaps with no PA-VSD-MAPCA neonatal data:** heart rate, blood pressure, gases, lactate, systemic output.
  Graded C (borrowed from `term_neonate_72h`, as in the ToF and PA-IVS sets).

## Sources

- Rudolph AM. *Congenital Diseases of the Heart: Clinical-Physiological Considerations*, 3rd ed. Wiley-Blackwell 2009, ch 14.
- Trezzi M et al. The modern surgical approach to PA/VSD/MAPCAs. *Children* 2022;9:515. doi [10.3390/children9040515](https://doi.org/10.3390/children9040515)
- Reddy VM, Liddicoat JR, Hanley FL. Midline one-stage complete unifocalization. *J Thorac Cardiovasc Surg* 1995;109:832–45. doi [10.1016/S0022-5223(95)70305-5](https://doi.org/10.1016/S0022-5223(95)70305-5)
- Barron DJ, Botha P. Approaches to pulmonary atresia with MAPCAs. *Semin Thorac Cardiovasc Surg Pediatr Card Surg Annu* 2018;21:64–74. doi [10.1053/j.pcsu.2017.11.001](https://doi.org/10.1053/j.pcsu.2017.11.001)
- Uygur L et al. Pulmonary atresia and VSD: fetal echocardiography and MAPCAs. *Echocardiography* 2023;40:1259–68. doi [10.1111/echo.15706](https://doi.org/10.1111/echo.15706)
- Ugurlucan M et al. Modified central aortopulmonary shunt. *Thorac Cardiovasc Surg* 2009;57:85–90. doi [10.1055/s-2008-1039045](https://doi.org/10.1055/s-2008-1039045)
- Soquet J, Barron DJ, d'Udekem Y. Management of PA/VSD/MAPCAs. *Ann Thorac Surg* 2019;108:601–12. doi [10.1016/j.athoracsur.2019.01.046](https://doi.org/10.1016/j.athoracsur.2019.01.046)
- Basel CHD diagrams (University of Basel, CC BY-NC-ND 4.0), figures 079, 080 and 080_2: anatomy of the two patterns.
