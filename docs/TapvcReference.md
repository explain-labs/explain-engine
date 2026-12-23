# TAPVC at 72 h: literature reference values

Reference values for validating five scenarios built from `term_neonate_72h`: a term neonate of
3.545 kg at 72 h postnatal age, in an incubator, in room air, breathing spontaneously, on no
prostaglandin.

| Scenario | Darling type | Channel | Route | Duct | ASD | Reference set |
|---|---|---|---|---|---|---|
| `tapvc` | I, supracardiac | wide (8 mm) | 40 mm, to the innominate vein | closed | 8.0 mm | [`tapvc.json`](../scripts/reference/tapvc.json) |
| `tapvc_obstructed` | I, supracardiac | **2.8 mm** | 40 mm, pinched at the left bronchus | closed | 7.0 mm | [`tapvc_obstructed.json`](../scripts/reference/tapvc_obstructed.json) |
| `tapvc_cardiac` | II, cardiac | wide (8 mm) | **12 mm**, to the coronary sinus | closed | 9.0 mm | [`tapvc_cardiac.json`](../scripts/reference/tapvc_cardiac.json) |
| `tapvc_infracardiac` | III, infracardiac | wide (8 mm) | 65 mm, to the **portal vein**; ductus venosus **3.4 mm** | closed | 8.0 mm | [`tapvc_infracardiac.json`](../scripts/reference/tapvc_infracardiac.json) |
| `tapvc_infracardiac_obstructed` | III, infracardiac | wide (8 mm) | 65 mm, to the portal vein; ductus venosus **closed** | closed | 7.0 mm | [`tapvc_infracardiac_obstructed.json`](../scripts/reference/tapvc_infracardiac_obstructed.json) |

All five are **the same patient**, differing only in where the pulmonary veins go and how far they
have to travel to get there. Everything else — weight, age, blood, lungs, heart — is identical, so
the set is a controlled comparison and most of what any one of them says is said by contrast with the
others.

| | `tapvc` | `tapvc_obstructed` | `tapvc_cardiac` |
|---|---|---|---|
| confluence pressure | 5.9 mmHg | **31.1** | **3.3** |
| gradient / jet | 0.6 mmHg / 0.35 m/s | **29 / 2.6** | 0.7 / 1.27 |
| SpO₂ | 78.8 % | **71.3 %** | **82.0 %** |
| **SVC saturation** | **81 %** | **81 %** | **65 %** |
| SVC flow | ~295 mL/kg/min | ~293 | **83** |
| mean PA / mean systemic | 0.47 | **1.05** | 0.38 |
| flooded lung | 0 % | **34.5 %** | 0 % |

The infracardiac pair (see [its own section](#the-infracardiac-type-the-liver-is-the-obstruction)):

| | `tapvc_infracardiac` | `tapvc_infracardiac_obstructed` |
|---|---|---|
| confluence pressure | 11.1 mmHg | **24.0** |
| portal-caval gradient | 6.3 mmHg | **21.0** |
| gradient across the descending vein | 0.7 mmHg | 0.9 |
| share of the return through the ductus venosus | 65 % | **0 %** |
| SpO₂ | 77.3 % | **74.0 %** |
| mean PA / mean systemic | 0.55 | **0.93** |
| flooded lung | 2.4 % | **29 %** |

Two of the first table's rows are the bedside discriminators. **The caval saturation and flow separate the types**:
a supracardiac connection pours the whole pulmonary venous return into the superior cava, which runs
oxygenated at three to four times normal flow — the dilated cava that gives the snowman heart on the
chest film — while a cardiac connection empties into the atrium and leaves the cava entirely normal,
65 % and 83 mL/kg/min. **The gradient separates obstructed from not**, and only the supracardiac
patient has one.

Each JSON has one entry per variable, in the same format as
[`term_neonate_72h.json`](../scripts/reference/term_neonate_72h.json) (value, range, method, age,
sources, grade, model read-out). Regenerate both with:

```bash
python3 scripts/reference/_build_tapvc_reference.py
```

and validate with

```bash
node scripts/probe_term_reference.mjs tapvc            --ref scripts/reference/tapvc.json
node scripts/probe_term_reference.mjs tapvc_obstructed --ref scripts/reference/tapvc_obstructed.json
node scripts/probe_term_reference.mjs tapvc_infracardiac            --ref scripts/reference/tapvc_infracardiac.json
node scripts/probe_term_reference.mjs tapvc_infracardiac_obstructed --ref scripts/reference/tapvc_infracardiac_obstructed.json
```

**Grades**
- **A**: primary data from neonates with this lesion (Xiang 2022, Zhu 2023, Jinghao 2014)
- **B**: Rudolph's catheter figures, or mixed-age data with the lesion
- **C**: derived, interpolated, or borrowed from `term_neonate_72h`
- **`-`**: reference only — no numeric target exists, the probe prints the model value without a
  verdict

Compiled 2026-12-22 (the infracardiac pair 2026-12-23) from a PubMed search and from Rudolph's *Congenital Diseases of the Heart*
(chapter 13, "Anomalous pulmonary venous connections", kept out of the repository).

---

## Why this lesion needed its own read-outs

In every other scenario in the repository the left atrium is the lung's downstream chamber, so mean
left atrial pressure **is** the wedge pressure and the two move together. In total anomalous
pulmonary venous connection they are disconnected:

| | normal heart | TAPVC |
|---|---|---|
| `pv_pres` (the confluence) | the pressure the lung drains against | **still** the pressure the lung drains against |
| `pawp` (mean LA) | the same number, one small resistance away | a *filling* pressure on the far side of an obligatory shunt |
| difference | a fraction of 1 mmHg | **33 mmHg** in `tapvc_obstructed` |

A set that tested only `pawp` would report a normal left atrium in a baby drowning in its own
pulmonary oedema — which is exactly the clinical trap. The left-sided pressures are innocent and
the lesion is upstream of them. The probe therefore measures the confluence pressure, the gradient
across the channel, its jet velocity and flow, and the difference between confluence and atrium, and
`docs/PulmonaryVenousConnection.md` describes the model that produces them.

The second reason is that **SpO₂ in this lesion is not an oxygenation read-out at all**. With
complete right-atrial admixture, arterial and pulmonary arterial saturations are equal and the
number is arithmetic on Qp:Qs. Every saturation row here is a statement about pulmonary blood
flow, and in both patients it moves for a reason a clinician's reflex gets backwards.

## The obstruction ladder

The lumen is the lever, and it was walked before the scenario was fixed. Measured at 72 h, duct
closed, ANS on, right ventricular `el_max` ×1.0:

| lumen (mm) | SpO₂ (%) | PV pressure | gradient | jet (m/s) | Qp:Qs | flooded | PAP/MAP |
|---|---|---|---|---|---|---|---|
| 8.0 | 78.8 | 5.9 | 0.6 | 0.38 | 1.09 | 0 % | 26/56 |
| 4.0 | 76.8 | 11.0 | 6.2 | 1.25 | 1.04 | 2 % | 31/55 |
| 3.2 | 73.1 | 16.6 | 12.5 | 1.71 | 0.95 | 10 % | 31/51 |
| **2.8** | **68.1** | **20.8** | **17.4** | **1.99** | 0.83 | 18 % | 36/53 |
| 2.5 | 62.5 | 24.7 | 21.7 | 2.20 | 0.71 | 22 % | 41/53 |
| 2.2 | 54.2 | 28.9 | 26.5 | 2.39 | 0.60 | 26 % | 37/48 |

Two rungs of this ladder are Rudolph's own figures, which is what fixes the shipped value:

- **Fig. 13.4** — wedge 20 mmHg, aortic saturation 65–68 % → **2.8 mm**
- **Fig. 13.5** — wedge 28 mmHg, aortic saturation 50 % (his most severe figure) → ~2.2 mm

2.8 mm was chosen, by the user, because it is the state a baby actually *presents* in: severe but
survivable, with a jet near 2 m/s. Narrowing further walks the same patient to Fig. 13.5; widening
it relieves the obstruction. Note that the lumen is **tighter than an open-loop calculation
suggests**, because the oedema it causes diverts pulmonary flow and the falling flow then relieves
the gradient — the self-limiting balance Rudolph describes.

On the shipped patient (`el_max` ×1.75, see below) the same 2.8 mm reads SpO₂ 69.3 %, confluence
31 mmHg, gradient 29, jet 2.6 m/s. The ladder above is at ×1.0; the pressure-loaded ventricle drives
more flow through the same hole, which raises both the pressure and the gradient.

This model needs **no effective-versus-anatomic fudge** of the kind `Coarctation.diameter_open`
carries (4.6 mm standing for a 1.9 mm isthmus). A 2.8 mm lumen in an 8 mm channel is an 88 % area
reduction, which satisfies Xiang's CTA criterion of > 50 % by a wide margin, and it is the lumen CTA
would measure.

## Suprasystemic pulmonary pressure cannot be had from resistance

The obstructed patient has to reach a pulmonary artery pressure at or above systemic — Rudolph: "if
there is no communication between the ventricles or between the aorta and pulmonary artery,
pressure in the pulmonary artery often exceeds that in the aorta". The obvious lever is pulmonary
vascular resistance, and **it does not work**. Measured, PVR ×2 left the mean pulmonary artery
pressure at 36.8 mmHg against 36.4 and merely stole flow to the systemic side (Qp:Qs 0.83 → 0.69),
*lowering* the pulmonary venous pressure and the oedema with it.

The reason is structural and worth remembering for any future lesion of this shape. The two circuits
hang off a **shared right atrium** and are driven by two separate pumps, so this is not a parallel
resistance network: a tighter pulmonary bed makes the right ventricle do *less* work rather than
generate more pressure. What raised the pressure was a pressure-loaded right ventricle, `el_max`
×1.75, which is the value at which the pulmonary artery pressure just crosses aortic ("often
exceeds", not hugely exceeds) and the gradient lands on Fig. 13.5's wedge. The published evidence
for that choice is Xiang's right-to-left ventricular **wall thickness** ratio, 1.55 ± 0.45
obstructed against 1.41 ± 0.34 unobstructed — a difference that did not reach significance
(p = .167), so it supports the *direction* of the modelling choice without licensing its magnitude.
The magnitude was set by `pap_map` instead.

Raising `el_max` further keeps lifting the pressure and, counter-intuitively, the **saturation**: a
stronger ventricle drives more flow through the obstruction, so Qp:Qs rises with the gradient.

## What the evidence actually is

Three neonatal cohorts carry these sets, and they measure almost disjoint things.

**Xiang 2022** (n = 70, *Medicine* 101:e29552) is the only paper that contrasts obstructed with
unobstructed TAPVC, and nearly every grade-A row comes from its Table 2 — eleven echo parameters as
mean ± SD for each group. It gives **no pressures and no saturations**. Its obstruction rates by
type are the cleanest published: 22/42 supracardiac (52 %), 0/13 cardiac, 7/8 infracardiac (88 %),
1/7 mixed, χ² p < .001.

**Zhu 2023** (n = 241 neonates, *JTCVS Open* 16:742–54) is the largest neonatal series and the only
source for saturation, blood gases and lactate — as medians with IQR. Critically, it also supplies
the two **operative definitions** this set is built around:

- pulmonary venous obstruction = SpO₂ < 90 % **with** a *non-phasic* pulmonary venous velocity
  > 1.8 m/s;
- a pulmonary hypertensive crisis = mean pulmonary artery / mean systemic arterial pressure **> 1**.

Both are thresholds the two patients straddle (jet 0.35 vs 2.61 m/s; ratio 0.47 vs 1.05), which is
what makes `pvc_v` and `pap_map` the load-bearing rows rather than my own arithmetic. Zhu also
records an atrial septal defect in **241 of 241**, a duct in 66.8 %, and a restrictive communication
(< 3 mm) in 29.9 % — a second lesion these scenarios deliberately do *not* carry.

**Jinghao 2014** (n = 88, *ScientificWorldJournal* 2014:576569) is the only all-obstructed
saturation range: 71–89 %, median 79. Its "± 20 %" beside that median is not a usable SD; use the
range. Its post-repair velocities are the other half of the Doppler threshold — 1.1–1.42 m/s counted
as unobstructed, and above 1.6 m/s sent the patient back on bypass.

**Rudolph ch. 13** carries everything the cohorts do not: the pulmonary venous and wedge pressures
(Figs 13.3–13.5), the 85–88 % saturation of the unobstructed connection, the 30–40/15–20 mmHg
pulmonary artery pressure, and the duct argument below. Graded B throughout.

## A selection bias the rows have to respect

All three cohorts are **operative series of babies who reached a surgical centre**. Median age at
admission: Zhu 12 days, Jinghao 16, Xiang 23. Zhu says so outright — "more critically ill newborns
may die before referral" — and his own account of severe obstruction is that those babies "present
with severe hypoxemia and low cardiac output that are unresponsive to the targeted medical
therapies".

The patients this engine builds are **72 hours old**, and the obstructed one was deliberately
anchored on Rudolph's catheterised cases, which sit at the severe end. So where a cohort median and
Rudolph disagree they are not in conflict: they describe different survivors, and the rows say
which. The practical consequence is a rule for anyone maintaining these sets:

> Do not retune the patient to a cohort median that its own age excludes it from.

The `spo2` row in `tapvc_obstructed` is written accordingly: mean 79 (Jinghao's median), **low 65**
(Rudolph's catheterised 65–68 % at a wedge of 20), high 89 (Jinghao's upper). That range is the
union of two honestly different populations and is stated as such, rather than narrowed to whichever
one the model happens to match.

## What is missing

No usable source exists, in either state, for:

- **Pre-operative pulmonary artery pressure.** None of the three cohorts reports one, and Rudolph
  prints no numbers for the supracardiac obstructed neonate. The testable form of the claim is
  `pap_map` against Zhu's crisis definition; `pap_s`, `pap_d` and `pap_m` are reference-only in the
  obstructed set for exactly this reason.
- **Any quantity of lung water.** Zhu records "worsening pulmonary oedema" as a trigger for
  emergency surgery and Jinghao counts it among the complications; neither measures it. `flooded`
  is therefore reference-graded in both sets and its bound is a statement of *direction*, not a
  calibrated target.
- **Central venous pressure**, cardiac output, Qp:Qs as a measured figure, haemoglobin, heart rate,
  respiratory rate, lung compliance, and any renal or hepatic value.
- **An absolute vertical-vein diameter.** Only Xiang's > 50 % area criterion exists, which is a
  ratio, not a lumen.
- **Paired pre/post-ductal saturations.** Complete mixing makes them equal in principle, and the
  model reads 69.8/69.5, but no series publishes the pair.

## Acceptance tests the literature can support

In rough order of how much they tell us:

1. **The two patients straddle 1.8 m/s** at the vertical vein (Zhu's obstruction threshold) and
   **straddle 1.0** on the PA/systemic pressure ratio (his crisis threshold). ✅ 0.35 / 2.61 and
   0.47 / 1.05.
2. **The confluence pressure is high while the left atrium is normal or low.** ✅ 31.1 against
   −2.5 mmHg, a 33.6 mmHg difference. This is the diagnosis, and it is the reason the engine needed
   a separate confluence pressure at all: a model that drove oedema from left atrial pressure would
   read this patient as having none.
3. **The atrial shunt is obligatory, right-to-left, and equals the whole left ventricular output.**
   ✅ 195 against an LVO of 197 mL/kg/min, the difference being the coronary return.
4. **Opening the duct makes the saturation worse.** ✅ 69.3 → 67.7 %, with Qp:Qs 1.08 → 1.02 and the
   pressure ratio capped at 1.01. See the next section.
5. **The anomalous channel carries the entire pulmonary venous return.** ✅ 213 mL/kg/min against a
   right ventricular output of 216 — if it did not, the reroute would have leaked.
6. **Lung compliance falls with the flooding.** ✅ 1.97 against 3.41 mL/cmH₂O unobstructed, and the
   intrapulmonary shunt rises from 9 % to 33 %.
7. **The superior caval vein is dilated, high-flow and oxygenated.** ✅ 293–296 mL/kg/min against a
   healthy 83, carrying pulmonary venous blood.
8. **The pulmonary artery velocity is *lower* when obstructed** — Xiang's best single discriminator
   (AUC 0.841, cut-off 1.11 m/s, 88.5 % sensitive). ✗ **The model reverses it**: 0.88 m/s obstructed
   against 0.77 unobstructed. The obstructed value is almost exactly his (0.89 ± 0.32); the
   unobstructed one is far below his 1.68 ± 1.08, and for the reason the final section gives — his
   unobstructed babies have a large pulmonary flow outgrowing the pulmonary artery, which he calls a
   functional pulmonary artery stenosis, and ours does not. This is a fourth consequence of the same
   Qp:Qs shortfall, not a separate one. It is the only acceptance test on this list that fails
   outright, and the pair of velocities should not be used to teach the discriminator until the
   unobstructed patient's pulmonary flow is right.

## The duct manoeuvre, and why PGE1 is the wrong drug

This is the lesson these two scenarios exist for, and it runs **opposite to every other entry in the
duct/foramen catalogue**. TAPVC is foramen-ovale-dependent, not duct-dependent. Rudolph's argument:
while the duct is wide it caps pulmonary artery pressure at systemic and shunts right-to-left, which
*lowers* pulmonary flow and pulmonary venous pressure — **less oedema, worse hypoxaemia**. Closing
it raises Qp and improves saturation while aggravating the oedema. Xiang's clinical counterpart is
that a duct "can alleviate the pulmonary hypertension and provide more blood flow for systemic
circulation", and that he found one in 21/30 obstructed babies against 10/40 unobstructed
(p < .001), flowing right-to-left or bidirectionally in 26 of 31.

`tapvc_obstructed` therefore ships with the duct **closed**, which is the harder and more
instructive state, and the reference set declares `duct_open_rel: 1.0`. A set carrying
`*_duct_open` rows makes `probe_term_reference.mjs` open the duct, settle and re-measure — the
mirror of the arch sets' `_restricted` / `_closed` pass.

Measured:

| | duct closed | duct wide open |
|---|---|---|
| SpO₂ | 69.3 % | **67.7 %** ✅ falls |
| Qp:Qs | 1.08 | **1.02** ✅ falls |
| mean PA / mean systemic | 1.05 | **1.01** ✅ capped at systemic |
| confluence pressure | 31.1 mmHg | 30.4 ✗ barely moves |
| flooded fraction | 34.5 % | **36.9 %** ✗ wrong direction |

**Half the arc reproduces, and it is the half that carries the teaching point.** The saturation
falls when the duct opens and the pulmonary pressure is capped at systemic, so a learner can be
shown directly why prostaglandin is the wrong drug here. The oedema half does not: the duct carries
only about −13 mL/kg/min, because the pulmonary artery pressure is only just suprasystemic and there
is almost no gradient to drive a decompressing shunt. Closing that gap would need a markedly more
suprasystemic right ventricle, which would cost the agreement on `pap_map`.

## The left heart that does not differentiate

Three of Xiang's findings fail together, and they are **one** shortfall rather than three. The probe
flags `mv_e` as `lim` in both sets and carries the explanation on the row; `lv_sv_ml` and `lv_ef`
read inside his (wide) SDs and so flag `ok`, but they are flat where the paper finds a difference.

| row | obstructed ref | model | unobstructed ref | model |
|---|---|---|---|---|
| `lv_sv_ml` | 2.97 ± 1.63 mL | 5.78 | 5.67 ± 3.96 mL | 5.90 |
| `lv_ef` | 76.1 ± 10.1 % | 65.9 | 68.8 ± 9.2 % | 65.8 |
| `mv_e` | 0.92 ± 0.16 m/s | 0.55 | 1.01 ± 0.13 m/s | 0.44 |

The cause is a single chain. Xiang's obstructed group has a **7.21 mm** atrial communication against
**9.98 mm** unobstructed — a 38 % drop in area — and that is what starves the left ventricle:
smaller defect, less filling, smaller stroke volume, lower mitral E, and a *higher* ejection
fraction as a small chamber compensates. (That the sicker baby measures *better* is the second of the
two counter-intuitive findings this build set out to reproduce.) The two scenarios ship **7.0 and
8.0 mm**, a 23 % drop, and on top of that Rudolph's small left heart was deliberately left behind the
generator's `--small-left-heart` flag — reduced LA/LV unstressed volume and raised `el_min`.

So both modelled ventricles read a stroke volume near 5.8 mL and an ejection fraction near 66 %, and
the obstructed one is not the small hyperdynamic ventricle the echo describes. **This is the one half
of the brief that measurement did not deliver.** Closing it means shipping the published ASD pair and
turning the small-left-heart flag on, then re-reading `pap_map` and `spo2`, which both depend on
atrial flow. It is a bounded piece of work, not a modelling obstacle.

Two related rows are reference-only because the engine cannot express them at all: `lv_fs`
(fractional shortening is a minor-axis *dimension* change and `HeartChamber` carries volumes — the
sphere assumption under-reads it badly, mapping a 63 % ejection fraction to a 28 % FS against a real
36 %) and `rt_lt` (wall thickness). `rd_ld` is a deliberate **surrogate**: the ratio of the cube
roots of the end-diastolic volumes, which is far less distorted than FS because the same assumption
is applied to both chambers and cancels. It reads about 1.07 in the healthy term baby and 1.13 here,
against Xiang's 1.55–1.63 — so the model's right heart is real but less dilated than the echo
describes.

## Two rows that measurement rewrote

Both were derived from prose, and both were replaced when the model contradicted them. They are
recorded here because the *reason* is more informative than the row would have been.

**`qp_qs` in the obstructed set is now reference-only.** Zhu's physiology — "increased pulmonary
vascular resistance and decreased pulmonary blood flow" — invites a bound at or below 1. The model
reads **1.08 against 1.15** unobstructed, with pulmonary flow of 213 against 218 mL/kg/min: it falls
only slightly. The reason is the same structural fact as the PVR section above. Pulmonary flow in
this anatomy is set by **how much the atrial septum passes to the left ventricle**, not by the
pulmonary bed, so a venous dam upstream of the capillaries barely moves it. What the dam does
instead is flood the lung — intrapulmonary shunt 33 % against 9 %. **So this patient desaturates by
a different route from the textbook one: not less pulmonary flow, but pulmonary flow that no longer
picks up oxygen.** Both routes are real in obstructed TAPVC; this build travels the second.

**`pap_s` in the unobstructed set had its upper bound widened** from Rudolph's 40 to **47**, the
healthy term baby's own P95 (36 ± 6.48 in `term_neonate_72h`). The model reads 41.4, and scoring
that as abnormal would mean calling a pressure *inside the healthy newborn distribution*
pathological because a textbook wrote a round number. Rudolph's figures are a typical range, not a
percentile. What the row can still exclude is pressure at or above systemic, and `pap_map` does that
properly.

## Three read-outs that lie in this anatomy

Worth knowing before trusting any panel on these patients.

**`SvO2` is not mixed venous.** The Monitor samples it in the pulmonary artery, which here carries
the same fully mixed blood as the aorta — so it reads **at or above** SaO₂ (70.5 against 69.3) while
oxygen delivery is poor. It is worse in the supracardiac form than in most, because the vertical
vein delivers oxygenated blood into the upper-body venous pool, so even the superior caval sample is
contaminated; Rudolph discusses the same streaming problem. The honest venous value is the probe's
`svo2_ven` cross-check, the inferior caval return weighted by tricuspid flow.

**Central venous pressure runs about 3 mmHg too low** (−1.6 mmHg), and mean left atrial pressure with
it (−2.5). The *mechanism* is right even though the magnitude overshoots: the dam sequesters roughly
22 mL in the pulmonary circuit (pulmonary venous volume 15.9 → 31.6 mL, arterial 11.8 → 18.1,
capillary 2.3 → 4.4) and takes about 10 mL out of the systemic veins — some **8 % of the circulating
volume**. Rudolph does describe a low right atrial pressure in obstructed connections. This is
documented rather than retuned, because the fix would be to soften systemic venous compliance, which
is calibrated against the healthy baby and shared by every other scenario in the repository.

**`aa_v` and `mv_e` sit against a pre-existing engine-wide valve-Doppler offset**, not a TAPVC
finding: the healthy term 72 h baby reads the same 1.68 m/s aortic peak (against a published
neonatal 1.0–1.3) and the same 0.59 m/s mitral E with an E/A of 0.86 (against Jain's 1.1).
`probe_doppler.mjs term_neonate_72h` prints both comparisons itself. Part of the gap is also Xiang's
denominator — his cohort spans 1 day to 5 years and both velocities rise with age.

## Length, not lumen: why the cardiac type cannot obstruct

Xiang's obstruction rates fall in one order, and it is not the order of lumen size:

| Darling type | obstructed | draining channel |
|---|---|---|
| III infracardiac | 7/8 (88 %) | longest — through the diaphragm into the portal vein |
| I supracardiac | 22/42 (52 %) | long — up the mediastinum, across the left pulmonary artery |
| IV mixed | 1/7 (14 %) | — |
| **II cardiac** | **0/13 (0 %)** | **shortest — along the atrioventricular groove** |

Xiang states the rule outright: *the longer the draining vein connecting to the right atrium, the
higher the incidence of obstruction; the infracardiac and cardiac types have the longest and shortest
drainage vein respectively.* Poiseuille resistance is proportional to length, so the model reproduces
this without being told to — `tapvc_cardiac` carries the **same 8 mm lumen** as `tapvc` over **12 mm
instead of 40**, and that alone takes the confluence pressure from 5.9 to 3.3 mmHg. The engine has no
mechanism by which the cardiac type *could* obstruct at a normal lumen, which is the right answer.

This is why the set ships no obstructed cardiac patient. A restrictive coronary sinus ostium is
described, but it is rare, and a scenario shipped for it would misrepresent a type whose defining
epidemiological fact is that none of thirteen consecutive cases obstructed.

**A second effect of the route, found by measurement rather than looked for.** Holding everything else
identical and changing only the destination:

| `outlet` | SpO₂ | Qp:Qs | foramen flow |
|---|---|---|---|
| `RAIVCI` (the atrium) | **82.3 %** | 1.13 | **293 mL/kg/min** |
| `SVC` | 80.9 % | 1.08 | 175 |
| `VUB` (upper-body pool) | 80.6 % | 1.08 | 160 |

Draining into the atrium puts the pulmonary venous return *at* the foramen, with no compliant
compartment between: the obligatory shunt is nearly twice as efficient, more of it reaches the left
ventricle, and the saturation is better for it. Draining into a systemic vein puts one or two
compartments of resistance in the way first. So the cardiac type is the mildest form twice over —
once because its channel is short, and again because its mouth is where the shunt needs it. Both
effects are the same quantity, distance from lung to foramen, which is the physiological content of
the Darling classification.

## The infracardiac type: the liver is the obstruction

Darling type III, the type that obstructs most: **7 of 8** in Xiang's series. Rudolph describes the
route: the confluence gives off a single trunk that "descends anterior to the esophagus and through the
esophageal hiatus in the diaphragm" and connects "most commonly with the portal vein near the junction
of the splenic and superior mesenteric veins, less frequently with the ductus venosus". He names four
places it can obstruct: a narrow trunk, compression at the diaphragm, a narrow entry into the portal
vein or duct, and the liver itself — "the intrahepatic portal circulation may also impose resistance",
because pulmonary venous flow after birth "may not be accommodated without a rise in venous pressure".

### The circuit

The engine had no portal vein and no ductus venosus after birth, so the generator adds them, in this
patient only:

```
PV (confluence)
  │  Tapvc: PulmonaryVenousConnection, 8 mm over 65 mm (re-pointed PV_LA)
  ▼
PORTAL   new BloodVessel, inputs: [] (volume taken out of VLB, so blood volume is unchanged)
  ├── PORTAL_IVCI_HEP  Resistor, the hepatic sinusoids + hepatic veins, 1500 mmHg·s/L ──► IVCI
  └── PORTAL_IVCI_DV   Resistor driven by DuctusVenosus, a second PulmonaryVenousConnection
                       (lumen in mm, 15 mm long, its own Doppler site `dv`; seals at 0 mm) ──► IVCI
```

Two simplifications are deliberate. The **gut does not drain through the portal vein**: `INT_VEN`
keeps its baseline route to `VLB`, because rerouting it would add only about 5 % to the liver's
throughput while un-calibrating the baseline. And the hepatic veins enter **`IVCI`** rather than the
liver compartment `LS_VEN`, as they join the cava at the diaphragm, which leaves the normal
liver/spleen bed untouched.

The two patients differ in **the ductus venosus alone**. At 72 h it is usually still open — closed in
only 12 % of healthy term babies before day 3 (Fugelseth 1997), at 4.2 ± 2.1 days on average (Kondo
2001) — which is exactly Rudolph's warning that with portal drainage "significant obstruction may not
become evident for several weeks or months, due to delayed closure of the ductus". Narrowing
`DuctusVenosus.diameter` on the live model walks the open patient into the closed one.

### The liver's resistance: the number everything hangs on

The weakest number in the build, and the one that sets every pressure. Two estimates disagree by
about 5×:

- a **fetal** one, from Rudolph ch. 1 (portal sinus 5–6 mmHg against IVC 2–3, with about half the
  umbilical return crossing the liver): **~500 mmHg·s/L**;
- a **postnatal** one, from resting term-newborn portal flow (Kao 1996: 85 mL/min through a 3.6 mm
  vein) against a normal portal gradient of a few mmHg: **~2500–3000**.

They are not in conflict: the sinusoids recruit as flow rises, so the low-flow figure overstates the
resistance at the threefold flow this lesion imposes. The ladder, duct closed:

| liver R (mmHg·s/L) | confluence | SpO₂ | PAP mean | flooded |
|---|---|---|---|---|
| 500 | 10.7 | 77.0 | 28 | ~0 % |
| 1000 | 15.0 | 74.2 | 31 | 8 % |
| **1500** (shipped) | **18.7** | **70.3** | **38** | **15 %** |
| 2500 | 24.0 | 63.2 | 36 | 21 % |

(measured before the right ventricle was pressure-loaded, see below.) 1500 puts the duct-closed patient
on Rudolph's Fig. 13.4 rung — a wedge of 20 at a saturation of 65–70 %, and his figures are themselves
infracardiac cases — while staying consistent with **Kitagawa 2019**'s baby with *no ductus venosus at
all*, who held a saturation above 70 % for over a week on the sinusoids alone. At 500 closing the duct
changes almost nothing; that is the build's most important negative result.

### The ductus venosus: wider than the measured median

| duct lumen | confluence | SpO₂ | share through the duct | duct jet |
|---|---|---|---|---|
| closed | 18.7 | 70.3 | 0 % | — |
| 2.5 mm (median) | 13.7 | 75.1 | 44 % | 1.29 m/s |
| **3.4 mm** (shipped) | **10.8** | **76.9** | **66 %** | 1.12 m/s |
| 5.0 mm (unsourced) | 7.4 | 78.4 | 87 % | 0.78 m/s |

The only measured lumen found is **2.5 mm (IQR 1.6–3.4)**, and it comes from post-mortem CT of 18
**stillborns at 29 ± 7 weeks** (Eifinger 2018), not live term babies. At that median the "open"
patient is already borderline obstructed — its capillary pressure sits on the flooding threshold — so
it ships at the **top of the range, 3.4 mm, graded C**. The argument for a wider-than-normal duct is
physiological, not measured: in this lesion the duct carried the pulmonary return as well as the
umbilical flow before birth. Loberant's healthy neonates run 0.15–0.70 m/s through it; the faster jet
here is expected, because the duct is carrying most of the lung's output.

### The pressure-loaded right ventricle, and where it stops

With the duct closed and the ventricle unchanged, the pulmonary artery stayed subsystemic (PA/systemic
0.68) and **Rudolph's arterial-duct manoeuvre ran backwards**: opening the ductus arteriosus shunted
left-to-right, raised pulmonary flow, pushed more blood through the liver, and the confluence pressure
(18.6 → 21.9) and the oedema (18 → 24 %) both rose. The obstructed patient therefore carries the same
`RV el_max ×1.75` as `tapvc_obstructed`, and the justification is specific to this type: **Haworth 1982**
found increased pulmonary arterial medial thickness at birth in all six babies dying of obstructed
drainage in the first week, five of them infradiaphragmatic.

It reaches **0.93**, not suprasystemic, and going further is the wrong answer:

| RV el_max | PAP / MAP | Qp:Qs | SpO₂ |
|---|---|---|---|
| ×1.75 (shipped) | 47.2 / 50.7 | 1.24 | 74.0 |
| ×2.0 | 47.9 / 50.3 | 1.31 | 75.8 |
| ×2.5 | 48.5 / 47.9 | 1.41 | 76.5 |

A stronger ventricle makes pressure by driving **more** blood through the liver, so pulmonary flow rises
and the aortic pressure sags, where Rudolph describes pulmonary flow falling. It is the same engine
behaviour recorded [above](#suprasystemic-pulmonary-pressure-cannot-be-had-from-resistance): both
circuits hang off one right atrium. Zhu's ratio above 1 defines a hypertensive *crisis*, and Rudolph
says the pulmonary pressure "often" exceeds aortic, so the shipped patient is severe but sub-crisis, and
`pap_map` carries that as a limitation. Consequences worth knowing:

- the duct manoeuvre's **saturation** half holds only weakly (SpO₂ 74.0 → 73.6 with the duct open) and
  its **oedema** half fails (confluence 24.0 → 25.1), as it does in `tapvc_obstructed`;
- Qp:Qs reads **higher** in the obstructed patient (1.24) than in the open one (1.06), the reverse of
  the supracardiac pair (1.08 vs 1.15). The pressure-loaded ventricle is the reason.

### Read-outs that behave differently in this type

- **There is no vertical-vein jet.** The obstruction sits downstream of the descending vein, in the
  hepatic sinusoids, so the vein carries 0.9 mmHg of gradient and a jet under 0.5 m/s even when the
  confluence is at 24 mmHg. The supracardiac Doppler sign does not apply; `pvc_v` and `pvc_grad` are
  reference-only in the obstructed set, and `portal_ivc_grad` carries the obstruction instead. A pinch
  at the oesophageal hiatus, Rudolph's other site, is available as `--stenosis` on the generator.
- **The portal vein runs red.** It carries the pulmonary return, so it is the best-saturated vein in
  the body, and the IVC above it is too (about 84 % in the open patient, at roughly 300 mL/kg/min).
  That is the bedside counterpart of the supracardiac patient's oxygenated, dilated SVC.
- **No preferential streaming.** Rudolph expects the oxygenated IVC stream to cross the foramen, so
  that aortic saturation exceeds pulmonary arterial. The model reads about **−1 point**, because every
  postnatal scenario opens the foramen equally onto both halves of the right atrium
  (`Shunts.fo_svc_fraction` 0.5) and the threefold IVC flow also spills into the SVC half. Lowering the
  fraction gives the expected sign (0.2 → +2.0 points, 0 → +3.0), but there is no measured difference
  to aim at, so it stays at 0.5 for consistency with the other TAPVC patients and is a live lever for
  teaching.

### Missing evidence

No source gives the **lumen or length of the descending vein** (65 mm is an anatomical estimate for a
3.5 kg baby, grade C), the **length of the ductus venosus** (15 mm, grade C; Loberant measured it but
the abstract does not report it), or **pre-operative catheter data specific to this type** — the large
infracardiac series (Shi 2021, *JTCVS*, n = 82, median age 21 days) report surgical outcomes, not
haemodynamics. A frequently cited case series on the urgency of operation in this type (van Son, *Ann
Thorac Surg* 2000) has been **retracted** and is not used.

---

## Why the drainage goes to `VUB`, not `SVC`

The Basel figure the animated heart follows routes the vertical vein through the **innominate
(brachiocephalic) vein**, which collects the head and arm return *before* emptying into the superior
caval vein. The anatomically faithful target is therefore `VUB`, the upper-body venous pool
(wired `VUB → SVC`), so that pulmonary venous blood mixes with upper-body venous return exactly
where it does in the drawing. Both destinations were built and compared:

| destination | SaO₂ | SVC flow |
|---|---|---|
| `SVC` | 70.0 % | 86 mL/kg/min |
| **`VUB`** | 69.6 % | **297 mL/kg/min** |

Mixing is complete in the right atrium either way, so the systemic saturation barely differs. The
caval flow does, by three to four fold — and a dilated, high-flow, bright-red superior caval vein
**is** the diagnostic sign of supracardiac TAPVC. Reading it as normal would be falsely reassuring,
so `VUB` was kept. This is also why `svc` is a reference-only row: a borrowed healthy range would be
nonsense here.

## Cautions for scenario design

**The oedema loop closes itself, and that was not guaranteed.** `PulmonaryEdema` writes
`Respiration.atelectasis_left/right`, which `recruit_atelectasis` also writes, so the scenarios set
`atelectasis_recruitable: false`. Measured, there is no oscillation: the capillary pressure spiked
to 39 mmHg, then settled to 24 as flooding and hypoxic vasoconstriction cut the flow feeding it, and
target and fraction crossed without ringing. The fallback plan — a separate `flooded_*` fraction in
`Respiration` composing with `atelectasis_*` — was not needed.

**The obstructed patient hyperventilates, and does not stop.** It reads a respiratory rate of 62 and
a pCO₂ of 37, below Zhu's cohort median of 41.4 — and that is the right physiology for *early*
obstructed TAPVC, in which tachypnoea is the cardinal sign and hypocapnia the expected gas.
Hypercapnia arrives only as the baby fatigues, and **the engine has no fatigue**. A quarter of Zhu's
neonates were mechanically ventilated and many of the rest were tiring after a fortnight of distress,
which is a different point on the same illness. Do not read a rising pCO₂ out of this model.

**`etco2` is unbounded on purpose** in the obstructed set. Flooded alveoli widen the
arterial-to-end-tidal gap, so the healthy relation between that row and `pco2` does not hold; the
model reads 22.6 against an arterial 37.4, and the difference should be read as dead space rather
than scored.

**The unobstructed patient is a 72-hour-old, not a textbook infant.** It reads SpO₂ 79 % and Qp:Qs
1.15 where Rudolph describes 85–88 % and a large pulmonary flow. The arithmetic is self-consistent —
with complete admixture, a pulmonary venous saturation of 98 and a mixed venous of 60 give 80 % at
Qp:Qs 1.1 — and the difference is **age**. Rudolph's figures belong to infants weeks old, in whom
pulmonary vascular resistance has fallen far enough for the right ventricle to recirculate two to
four times the systemic output; Xiang found that **67 % of unobstructed cases present after the
neonatal period** for exactly that reason. Two levers would close it and both are deliberately not
pulled: a lower PVR, which would misrepresent a 3-day-old, and the small left heart.

This one shortfall reaches four rows, which is worth seeing in one place before deciding whether to
chase it: `spo2` (79 against 85–88 %), `qp_qs` (1.15 against "large"), `pa_v` (0.77 against 1.68 —
reversing the between-group direction, acceptance test 8) and, through the atrial communication,
the left-heart group above. They are all the same statement: **this engine's 72-hour-old pulmonary
bed does not let the right ventricle recirculate two to four times the systemic output, so every
consequence of a large Qp is absent.** If the unobstructed patient is ever retuned, those four rows
move together and should be re-read together.

---

## Sources

The full citation, DOI, PMID and reasoning for every number is carried in the `sources` block and the
per-row `notes` of each JSON. The backbone references are:

- **Xiang Y, Peng Y, Gan Q, Qiu J, Jin K.** Echocardiographic evaluation of total anomalous pulmonary
  venous connection. *Medicine* 2022;101(25):e29552. PMID 35758399. DOI 10.1097/MD.0000000000029552.
- **Zhu Y et al.** Surgical repair of neonatal total anomalous pulmonary venous connection: a single
  institutional experience with 241 cases. *JTCVS Open* 2023;16:742–54. PMID 38204647.
  DOI 10.1016/j.xjon.2023.07.021.
- **Jinghao Z et al.** The research on operation of obstructed total anomalous pulmonary venous
  connection in neonates. *ScientificWorldJournal* 2014;2014:576569. PMID 25089291.
  DOI 10.1155/2014/576569.
- **Rudolph AM.** *Congenital Diseases of the Heart: Clinical-Physiological Considerations*, 3rd ed,
  2009, ch. 13.
- **Fugelseth D et al.** Ultrasonographic study of ductus venosus in healthy neonates. *Arch Dis Child
  Fetal Neonatal Ed* 1997;77:F131–4. PMID 9377136. DOI 10.1136/fn.77.2.f131.
- **Kondo M et al.** Time of closure of ductus venosus in term and preterm neonates. *Arch Dis Child
  Fetal Neonatal Ed* 2001;85:F57–9. PMID 11420325. DOI 10.1136/fn.85.1.f57.
- **Loberant N et al.** Closure of the ductus venosus in neonates. *AJR* 1992;159:1083–5. PMID 1414780.
  DOI 10.2214/ajr.159.5.1414780.
- **Eifinger F et al.** Investigation of umbilical venous vessels anatomy and diameters as a guideline
  for catheter placement in newborns. *Clin Anat* 2018;31:269–74. PMID 29044713. DOI 10.1002/ca.22998.
- **Kao SC et al.** Duplex Doppler sonography of changes in portal vein flow in healthy term newborn
  infants after feeding. *J Ultrasound Med* 1996;15:121–5. PMID 8622188. DOI 10.7863/jum.1996.15.2.121.
- **Kitagawa Y et al.** Fetal case of right atrial isomerism with infracardiac TAPVC and agenesis of
  the ductus venosus. *J Obstet Gynaecol Res* 2019;45:2275–9. PMID 31397516. DOI 10.1111/jog.14088.
- **Haworth SG.** Total anomalous pulmonary venous return. Prenatal damage to pulmonary vascular bed
  and extrapulmonary veins. *Br Heart J* 1982;48:513–24. PMID 7171396. DOI 10.1136/hrt.48.6.513.
- **`scripts/reference/term_neonate_72h.json`** — the healthy term baby these patients are built
  from ([TermNeonateReference](./TermNeonateReference.md)).

See also [PulmonaryVenousConnection](./PulmonaryVenousConnection.md) (the channel model),
[PulmonaryEdema](./PulmonaryEdema.md) (the flooding model) and
[chd_duct_fo_dependent](./chd_duct_fo_dependent.md) §D1 (this lesion's place in the catalogue).
