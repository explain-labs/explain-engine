# Aortic arch obstruction at 72 h: literature reference values

Reference values for validating two aortic-arch-obstruction scenarios built from `term_neonate_72h`:
a term neonate of 3.545 kg at 72 h postnatal age, in an incubator, on a prostaglandin E1 infusion.

| Scenario | Lesion | Isthmus | Duct | Reference set |
|---|---|---|---|---|
| `coarctation` | critical juxtaductal coarctation, intact septum | tight but patent | wide open on PGE1 | [`coarctation.json`](../scripts/reference/coarctation.json) |
| `iaa` | interrupted aortic arch type B, with VSD | interrupted | wide open on PGE1 | [`iaa.json`](../scripts/reference/iaa.json) |

Each JSON has one entry per variable, in the same format as
[`term_neonate_72h.json`](../scripts/reference/term_neonate_72h.json) (value, range, method, age,
sources, grade, model read-out). Regenerate both with:

```bash
python3 scripts/reference/_build_coarc_reference.py
```

**Grades**
- **A**: primary data from neonates with this lesion
- **B**: infant/mixed-age data with the lesion, or a textbook catheter diagram
- **C**: derived, interpolated, or borrowed from `term_neonate_72h` (or, for `iaa`, from the
  coarctation set)
- **`-`**: reference only — no numeric target exists anywhere, the probe prints the model value
  without a verdict

Compiled 2026-12-21 from a PubMed search and from Rudolph's *Congenital Diseases of the Heart*
(chapter 12, "Aortic arch obstruction", kept out of the repository).

---

## One patient, three duct states

The literature contains two mutually inconsistent pictures of "critical coarctation on PGE1", and
reconciling them is the central design decision of this set.

- **Rudolph, Fig. 12.4** draws a *newborn* whose duct is still open, and whose "pressures are
  similar to those observed normally": ascending aorta 80/55 mean 63, descending 75/50 mean 60 — a
  **3 mmHg** mean gradient — with saturations of 96 % above and below. The lesion is invisible.
- **Hysko 2023** measured 26 consecutive neonates with isolated critical coarctation, *all on
  PGE1*, and found a **27.7 mmHg** systolic cuff gradient — the same in the clinically stable and
  the shocked arm, and with **no correlation** to isthmus or duct diameter.

The reconciliation adopted here: Hysko's babies were 11–15 days old and their ducts had largely
**failed to reopen** on prostaglandin (6 of 10 did not reopen at all, 2 barely widened). They are
therefore *restricted duct, compensated* — not *duct wide open*. Rudolph's 3 mmHg is the genuinely
wide duct. Part of the remaining gap is method: Hysko's is a systolic cuff gradient, Rudolph's a
catheter mean.

So the set describes **one patient at three points along a single lever — duct diameter**:

| State | Row suffix | Duct | Gradient | Ventricle | Metabolic |
|---|---|---|---|---|---|
| Baseline | *(none)* | wide open on PGE1 | mean ≈ 3, systolic ≈ 5 | normal (EF 63) | pH 7.40, lactate 1.4 |
| Restricted | `_restricted` | partly constricted | systolic ≈ 28 | EF 54, strain −16.3 | pH 7.41, lactate 2.2 |
| Closed | `_closed` | shut | systolic ≈ 27, *narrowing* | EF 42, strain −12.3 | pH 7.27, lactate 5.8 |

The derived states are reached by **narrowing the duct in the running model**, not by loading a
different scenario.

## Rudolph's circulation diagrams

Chapter 12 gives catheter pressures and saturations at every site, in the same style as the
chapter 14 diagrams used for the tetralogy set.

| | Fig. 12.4: CoA, duct open | Fig. 12.5: CoA, duct constricted | Fig. 12.7: IAA + VSD, duct wide |
|---|---|---|---|
| Ascending aorta | 80/55, m63 — 96 % | 120/80, m95 — 95 % | 80/45, m56 — **85 %** |
| Descending aorta | 75/50, m60 — 96 % | 70/60, m65 — 95 % | 70/40, m50 — **95 %** |
| Mean gradient | **3** | **30** | 6 |
| Pulmonary artery | 60/40, m48 — 70 % | 60/35, m42 — 60 % | 80/8 — 85 % |
| LV | 80/5 — 96 % | 120/11 — 95 % | 80/8 — 95 % |
| RV | 60/4 — 70 % | 60/6 — 60 % | 80/7 — 65 % |
| RA | a5 v3 m3 | a6 v4 m4 | a7 v5 m5 |
| LA | a4 v6 m5 | a10 **v15 m11** | a8 v10 m9 |
| SVC / IVC | 60 / 65 % | 70 / **50 %** | 60 / 60 % |

Three things to read off these:

1. **The gradient and the differential cyanosis are anti-correlated.** Duct open: no gradient, no
   saturation split. Duct closed: a 30 mmHg gradient and *still* no saturation split (95 % both
   ends), with the IVC saturation collapsing to 50 % — the lower body is starved of *flow*, not of
   oxygen. The 2026 build of this scenario had a 55 mmHg gradient and a 97/87 % split
   simultaneously, which cannot happen.
2. **The left atrium is the early warning.** LA mean rises 5 → 11 with a v wave of 15 as the LV
   fails against the new afterload; Rudolph notes this stretches the atrial septum open and may
   produce pulmonary oedema.
3. **In IAA with a VSD the split reverses.** The lower body is *more* saturated than the upper
   (95 % vs 85 %), because the VSD streams left-ventricular blood into the pulmonary artery and
   from there through the duct. Any check that hard-codes "pre > post" will mislabel this.

## What the evidence actually is

**One excellent source.** Hysko 2023 (JACC Advances, open access) is to this set what Rudolph's
chapter 14 was to the tetralogy set: 26 consecutive neonates with *isolated* critical coarctation,
split into a clinically stable surgical arm (n = 16) and an interventional arm in or near
cardiogenic shock (n = 10), with paired echocardiography, speckle-tracking strain and laboratory
values before and after relief. Nearly every grade-A row here comes from it. Note that the paper
reports **standard errors**; the SDs in the JSON are reconstructed as SEM × √n.

**The saturation literature is unexpectedly strong**, because pulse-oximetry screening studies
happen to measure exactly the pre/post-ductal split. Zou's 133 echo-confirmed coarctations give
95.2 % pre and 94.5 % post with *no statistically significant difference between any of the four
limbs*, and only 7.5 % of babies had a split above 5 points. Four in five critical coarctations are
screen-negative. **This is the most important correction to the old build**: a hard-coded pre > post
offset would make the model more detectable than real babies are. The sign and size of the split
must emerge from duct resistance and the PVR/SVR balance.

**The echo evidence is good but contested.** Sreeram's 31 neonates with proven arch obstruction are
the most on-point source: a jet above 2.2 m/s in only 12 of them, prominent diastolic flow in the
arch *upstream* of the obstruction in coarctation, and — the cleanest discriminator — a
**systolic-only** proximal-arch signal in interrupted arch, with no diastolic component. Sanders
found the descending-aortic profile *indistinguishable from controls* when the duct supplies it.
But Wisotzkey found diastolic continuation of flow **not** associated with arch obstruction, so the
run-off sign is contested and must not be used as a hard discriminator.

**The interrupted-arch evidence is close to empty.** Of roughly 97 papers, essentially all are
surgical outcome series or anatomic/echo-morphology studies; there are no pre-operative
haemodynamics. Every numeric IAA row is either n = 1, non-neonatal, or borrowed from the
coarctation set and graded C. The set says so row by row rather than smoothing it over.

## What is missing

No usable source exists, at any age, in either lesion, for:

- **Pre- and post-ductal mean arterial pressure on PGE1** — the number this set most wanted. The
  only direct evidence is a single 1981 catheterisation (Norwood, n = 1, type C interruption) in
  which a 20 mmHg gradient was abolished to zero when the duct opened, and **those numbers could
  not be verified at source**.
- Cardiac output, left and right ventricular output, the division of output between upper and lower
  body, and the fraction of combined output carried by the duct.
- Duct diameter at the pulmonary end, and ductal Doppler velocity or waveform, on PGE1 in a term
  neonate — even though duct diameter is the lever this whole set turns on.
- Pulmonary artery pressure in a pre-operative term neonate. The 62 ± 8 mmHg figure sometimes
  quoted for IAA comes from 1–15-year-olds with established pulmonary vascular disease and **must
  not be used**.
- LV systolic pressure, LV end-diastolic pressure, left atrial pressure, mitral regurgitation.
- Paired pre- and post-ductal blood gases; haemoglobin; heart rate; renin or angiotensin.
- For IAA additionally: Qp:Qs, PA saturation, absolute VSD dimensions, and any cohort blood gas,
  lactate or creatinine value.

**Base excess** deserves its own warning. The only cohort figure (−1.8 ± 1.8 alongside a lactate of
5.78 and a pH of 7.24) is internally inconsistent — a base deficit of −10 would be expected — so it
is either mislabelled, sign-flipped, or measured after bicarbonate. Derive base excess from the
modelled lactate and pH instead of targeting it.

**Unverified at source**, and flagged as such in the JSON: Norwood & Stellin 1981 (the 20 → 0 mmHg
abolition) and Freed 1981 (the 45 → 9 mmHg response to PGE1 and the ~96-hour responsiveness
cut-off). Worth obtaining before this set is relied on further, in priority order: **Lang 1977**
(J Pediatr 91:805–7, the original interrupted-arch-on-PGE1 case, indexed under *Blood Pressure*),
**Granelli 2005** (Acta Paediatr 94:1590–6, whose per-patient table probably holds the
coarctation-on-prostaglandin saturations), **Norwood 1981**, **Sreeram 1993**, and **Hirano 2018**
(pre- and post-banding catheterisation in 9 interrupted arches).

## Acceptance tests the literature can support

These are the checks worth building the scenario against, in rough order of how much they would
tell us:

1. **No mean pre/post-ductal gradient at a wide duct**, with a gradient appearing only as the duct
   restricts.
2. **A pre-minus-post saturation split of essentially zero** in isolated coarctation (−2 to +2),
   larger but still modest in interrupted arch (−2 to +6), and **able to reverse** in IAA.
3. **A gradient that narrows rather than widens once the left ventricle decompensates.** This is
   Hysko's central finding — the gradient is bounded by what the ventricle can generate, not by the
   geometry. If the model's flow-dependent pressure drop produces this without being tuned for it,
   that is real corroboration rather than a fitted result. **It does not** — see "The ventricle that
   does not fail" below. This is the one acceptance test on this list that the build fails, and it
   fails for a stated reason.
4. **Lactate rises before pH falls.** Documented in the only serial case (lactate 4 mmol/L with no
   significant acidosis *before* closure) and consistent with the cohorts separating more strongly
   on pH < 7.2 than on lactate.
5. **A normal, control-like descending-aortic Doppler profile while the duct is wide**, turning
   into upstream-arch diastolic flow as it closes — treated as a soft expectation, given Wisotzkey.
6. **Systolic-only proximal-arch flow in IAA** versus prominent diastolic flow in coarctation.
7. **Gut and kidney before heart.** The mesenteric and renal beds hang off the descending aorta in
   this model, so ductal closure should show as falling SMA and renal flow and falling urine output
   before the global numbers move.

## The three states are not reached on the same timescale

The duct is one lever, but its consequences arrive at very different speeds, and the `_closed` rows
are where that matters. Closing the duct redistributes **flow** within a single beat; urine output
reaches zero within the first simulated minute; but pH and lactate take tens of minutes to hours.
The closed-state literature measures the slow ones, because those babies present after a duct that
shut at home — so reading `ph_closed` and `lactate_closed` a few seconds after closure measures
nothing except the fact that blood takes time to turn acid.

The reference set therefore declares its own requirement, `closed_settle_s: 1800`, which
`probe_term_reference.mjs` honours before reading any `_closed` row (`--closed-settle` overrides it).
Thirty simulated minutes is the shortest settle that reaches the published ranges:

| simulated time after closure | pH | lactate | base excess | urine |
|---|---|---|---|---|
| 60 s | 7.38 | 1.56 | −2.5 | 0 |
| 5 min | 7.37 | 2.00 | −3.0 | 0 |
| 15 min | 7.35 | 2.50 | −3.7 | 0 |
| **30 min** | **7.35** | **2.70** | **−4.2** | **0** |
| 1 h | 7.33 | 2.78 | −5.0 | 0 |
| 8 h | 7.20 | 3.02 | −11.5 | 0 |

This costs real time to measure: the engine steps at 0.5 ms and the scenario has 71 models, so 30
simulated minutes is roughly 255 million model-steps — around 40 % of the whole probe run on its
own. The curve past 30 minutes is shallow, so a longer settle buys depth that no row tests. **Do not
lengthen it without a measured reason.**

## The ventricle that does not fail

Two `_closed` rows do not pass, and they are **one** shortfall rather than two. The probe reports
them as `lim` (a documented limitation) instead of `HIGH`, with the explanation carried on the row
itself, so that they stay visible without being mistaken for an open calibration failure.

| row | reference | model at 30 min | at 8 h |
|---|---|---|---|
| `grad_sys_closed` | 27.3 ± 12.8 (12–42) | 78.6 | 76 |
| `lv_ef_closed` | 41.7 ± 7.0 (30–52) | 56.3 | 55 |

The clinical reason these two belong together is Hysko's central finding, listed as acceptance test
3 above: **the arm-leg gradient is bounded by what the left ventricle can drive across the shelf, not
by the geometry of the shelf.** A ventricle that has failed cannot generate a large gradient, which
is why the shocked arm measured the same gradient as the stable arm. Our ventricle keeps EF at 56 %,
so it keeps driving ~79 mmHg across the isthmus. Fix the ejection fraction and the gradient follows;
they cannot be addressed separately.

What the model *does* reproduce on closure is the haemodynamic and metabolic collapse: lower-body
flow falls from 90 to 39 mL/kg/min within a beat, urine output stops in the first minute, mesenteric
and renal flow fall before any global number moves, and a progressive metabolic acidosis develops on
the curve tabulated above. What it does not reproduce is the **contractile** collapse. Over 8
simulated hours the afterload load factor only reaches 0.93 and `remodel_e` 0.95, with `remodel_tc`
at 86 400 s — so this is not a settle-length problem that more simulated time would solve. The
afterload-failure path in `HeartChamber` is simply slower than the clinical course, in which a
ventricle decompensates over hours.

This is deliberately not chased. The lever that would change it, `HeartFunction.stress_deadband`, is
shared by every validated scenario in the repository; retuning it to make one lesson intervention
hit its target would put roughly twenty calibrated patients back on the bench. The closed state is
reached by a user narrowing the duct in a running model — it is a lesson intervention, not a shipped
scenario — so the proportionate response is to document the boundary rather than move it.

**What this means for teaching.** The model is sound for the *pre-failure* half of the deterioration
— the half Awasthy's serial case documents, gradient 30 → 64 mmHg — and overstates the gradient in
frank shock. A lesson can legitimately ask a learner to watch the gradient climb, the pulses
disappear, the urine stop and the lactate rise. It should not ask them to recognise the *late*,
paradoxically narrow gradient of a failing ventricle, because this model does not produce it.

## Two cautions for scenario design

**Ductal closure is not cleanly reversible.** Restarting PGE1 after the duct has shut did not work
in 6 of Hysko's 10 patients, and barely widened the duct in 2 more, *despite higher doses* than the
stable patients received; the authors conclude that duct responsiveness is "more adequate and
prognostically decisive than pressure gradients". The clean 24–48 h recovery of ventricular
function in the literature belongs to **mechanical** relief (balloon, stent, surgery), not to
reopening the duct. A lesson that lets the user close the duct and then rescue the baby with PGE1
is teaching something the evidence does not support.

**The collapse is fast and under-documented.** The only serial observation anywhere is a single
13-day-old whose gradient went from 30 to 64 mmHg and whose ejection fraction fell to 45 % in
**twelve hours** after spontaneous closure. No cohort has serial pH, lactate, blood pressure or
ejection fraction across the deterioration. Any hour-scale time course in the model is extrapolation
from that one case, and should be documented as such.

---

## Sources

The full citation, DOI, PMID and verification status of every source is carried in the `sources`
block of each JSON, and the reasoning behind each number is in that row's `notes` field. The
backbone references are:

- **Hysko K et al.** *JACC Adv* 2023;2(3):100326. PMID 38939588.
- **Rudolph AM.** *Congenital Diseases of the Heart*, 3rd ed, 2009, ch. 12.
- **Zou R et al.** *Congenit Heart Dis* 2021;16(2). DOI 10.32604/CHD.2021.015050 — peer-reviewed
  but **not PubMed-indexed**; graded accordingly.
- **Sreeram N et al.** *Int J Cardiol* 1993;40(2):101–10. PMID 8349371.
- **de-Wahl Granelli A et al.** *BMJ* 2009;338:a3037. PMID 19131383.
- **Awasthy N et al.** *Ann Pediatr Cardiol* 2010;3(2):181–3. PMID 21234202.
- **Lee JY.** *Korean J Pediatr* 2010;53(6):669–79. PMID 21189937.
