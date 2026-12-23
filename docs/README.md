# Explain Engine — Model Documentation Index

This directory documents the **Explain physiological simulation engine** — the framework-agnostic
ES modules in this repository, not any consuming UI layer. Each model class and engine helper has
its own reference doc; this page is the map.

**For clinicians:** the **[Clinical guide](./CLINICAL_GUIDE.md)** describes the model by organ system for medical
supervisors, without code, with a one-page summary, the validation status and the limitations.

**PDF:** [Clinical guide (PDF)](./Explain_Clinical_Guide.pdf) and
[technical documentation (PDF)](./Explain_Engine_Technical_Documentation.pdf), the whole set below in one file.
`scripts/docs_pdf/export_docs_pdf.sh --docs` regenerates them (pandoc + Chrome).

**New here?** Start with **[ARCHITECTURE](./ARCHITECTURE.md)** — the whole-model developer overview
(two-thread design, message protocol, build/step loop, the cross-cutting patterns every model uses,
and how to add a new model). Then dive into the per-class docs below.

Each per-class doc follows the v1.0 house template (see the template section in
[ARCHITECTURE](./ARCHITECTURE.md)): summary → physiology in plain language → inheritance → property
tables (with defaults) → calculation → factor system → inputs and outputs → assumptions and
limitations → example JSON → usage in the scenarios → references. Helpers and module functions use a
short form. The exemplar is [BloodCapacitance](./BloodCapacitance.md). Pages marked *experimental*
(MaternalPlacenta, Uterus, Resuscitation) describe models whose app panels are hidden as unfinished.

> **Factor layers:** every tunable has `*_factor` (per step), `*_factor_ps` (persistent) and
> `*_factor_scaling_ps` (scaling) layers; the name is the same in every model family. See
> [ARCHITECTURE §7a](./ARCHITECTURE.md#7a-the-factor--effective-value-pattern).

---

## Architecture & contract

| Doc | What it covers |
|---|---|
| [ARCHITECTURE](./ARCHITECTURE.md) | Whole-model overview: threads, wire protocol, build/step loop, cross-cutting patterns, how to add a model, the doc template. |
| [BaseModelClass](./BaseModelClass.md) | Abstract root of every model: lifecycle contract (construct → init_model → step_model → calc_model), shared fields. |

## Formats & developer workflow

| Doc | What it covers |
|---|---|
| [MODEL_DEFINITIONS](./MODEL_DEFINITIONS.md) | The scenario / model-definition JSON format a developer authors — top-level keys, the `model_definition.models` map, `scaler_config`, `configuration.events`, and how `build()` consumes it. |
| [TESTING](./TESTING.md) | Running the engine headlessly in Node — the zero-edit shim harness, the `probe_*.mjs` verification pattern, and the reseed/scenario-generation tooling in `scripts/`. |

## Base elements (`base_models/`)

The reusable physical primitives every component model is built from.

| Doc | Models |
|---|---|
| [Capacitance](./Capacitance.md) | Elastic volume compartment; pressure from volume above unstressed volume (linear + non-linear). Canonical factor/`_eff` implementation. |
| [Resistor](./Resistor.md) | Flow element between two compartments; pressure-driven flow (forward/back/non-linear R), moves volume. |
| [TimeVaryingElastance](./TimeVaryingElastance.md) | Compartment whose elastance varies over the cardiac cycle; basis for heart chambers. |
| [Container](./Container.md) | Enclosing pressure container (thorax/pericardium); applies external pressure to members. |
| [BloodDiffusor](./BloodDiffusor.md) | Diffusion of O₂/CO₂/solutes between two blood compartments. |
| [GasExchanger](./GasExchanger.md) | O₂/CO₂ transfer across the blood–gas (alveolar–capillary) barrier. |

## Blood side

| Doc | Models |
|---|---|
| [Blood](./Blood.md) | Whole-blood manager: Hb, blood volume, P50, composition init/propagation across compartments. |
| [BloodCapacitance](./BloodCapacitance.md) | Blood-filled compartment; `volume_in` mixes gases/solutes/drugs/temp/viscosity by volume fraction. **(template exemplar)** |
| [BloodTimeVaryingElastance](./BloodTimeVaryingElastance.md) | Time-varying-elastance compartment carrying blood composition (pumping chamber). |
| [BloodVessel](./BloodVessel.md) | Vessel segment with embedded resistor + ANS tone; **multiplicative** factor composition + α-coupling. |
| [BloodMixing](./BloodMixing.md) | Blood composition mixing on inflow and exchange without net flow (`mix_blood_in`, `exchange_blood`). *(helper)* |
| [Orifice](./Orifice.md) | Bernoulli orifice term and jet velocity shared by Shunts and Pda (`orifice_b`, `jet_velocity`). *(helper)* |
| [BloodComposition](./BloodComposition.md) | Acid–base / oxygenation solver (`calc_blood_composition`): Stewart SID + O₂/CO₂ dissociation, Haldane/Bohr coupling. *(module function, not a model_type)* |

## Gas side

| Doc | Models |
|---|---|
| [Gas](./Gas.md) | Gas-phase manager: atmospheric pressure, humidity, gas composition init. |
| [GasCapacitance](./GasCapacitance.md) | Gas-filled elastic compartment (lung/airway); tracks partial pressures/fractions. |
| [GasComposition](./GasComposition.md) | Builds a gas compartment's composition from a dry FiO2, temperature and humidity. *(module function)* |
| [GasMixing](./GasMixing.md) | Gas exchange between two gas compartments without net flow (`exchange_gas`, used by `Resistor.mix_flow`). *(helper)* |

## Cardiac

| Doc | Models |
|---|---|
| [Heart](./Heart.md) | Master cardiac driver: HR, conduction/cycle counters, activation, ECG, arrhythmias (AV block / escape / VT / PVC). |
| [HeartChamber](./HeartChamber.md) | A single chamber (LA/LV/RA/RV); time-varying elastance with ANS, mob, drug, load & remodel factors. |
| [HeartFunction](./HeartFunction.md) | Load-induced contractility compromise (afterload mismatch, wall-stress dilation, remodeling). |
| [HeartValve](./HeartValve.md) | Cardiac valve: a leaflet orifice ([Mynard 2012](https://doi.org/10.1002/cnm.1466)) on top of [Resistor](./Resistor.md), with annulus geometry, opening and closing times, momentum and a Doppler velocity. Stenosis, regurgitation and atresia are set as geometry. |
| [Septum](./Septum.md) | Interventricular septum: direct LV–RV interaction (septal-volume model), septal position and LV eccentricity index. |
| [Mob](./Mob.md) | Myocardial oxygen balance / heart-muscle metabolism. |

## Vascular & circulatory

| Doc | Models |
|---|---|
| [Circulation](./Circulation.md) | High-level circulation orchestrator; wires/scales the systemic & pulmonary network. |
| [Shunts](./Shunts.md) | Intracardiac/extracardiac shunts (foramen ovale, VSD, intrapulmonary). |
| [Pda](./Pda.md) | Ductus arteriosus: viscous (cone) + Bernoulli resistance on `AAR_DA`, drug-modulated diameter, Doppler velocity envelope. |
| [Coarctation](./Coarctation.md) | Juxtaductal coarctation shelf: ductal tissue narrowing the aortic isthmus as the duct constricts, writing a Poiseuille penalty onto `AD`. |
| [Mapca](./Mapca.md) | A major aortopulmonary collateral artery: a lumen in mm (with an optional stenosis) turned into a Poiseuille + Bernoulli resistance on its own aorta → lung resistor, with flow and the per-beat Doppler envelope. |
| [PulmonaryVenousConnection](./PulmonaryVenousConnection.md) | The anomalous pulmonary venous channel of TAPVC: a lumen in mm turned into a Poiseuille + Bernoulli resistance on the re-pointed `PV_LA`, with the vertical vein's Doppler jet. |
| [Placenta](./Placenta.md) | **Fetal** placenta: cord, villous circulation and exchange with a fixed maternal pool. |
| [MaternalPlacenta](./MaternalPlacenta.md) | **Maternal** intervillous-space bed / spiral-artery perfusion. *(experimental)* |
| [Uterus](./Uterus.md) | Uterine circulation + pregnancy adaptation + contractions/labor (IUP waveform, MVU). *(experimental)* |

## Control & regulatory

| Doc | Models |
|---|---|
| [Ans](./Ans.md) | Autonomic nervous system controller; hub doc for the afferent→efferent baro/chemoreflex loop. |
| [AnsAfferent](./AnsAfferent.md) | Afferent receptor (input → firing rate, piecewise linear with a time constant). |
| [AnsEfferent](./AnsEfferent.md) | Efferent pathway (summed, clamped firing rate → effect factor on a target). |
| [Hormones](./Hormones.md) | RAAS/ADH controllers acting on vascular tone & fluid balance; circulating catecholamines on heart rate. |
| [Kidneys](./Kidneys.md) | Renal filtration (NFP/GFR autoregulation, reabsorption, urine, per-solute mass balance). |
| [Brain](./Brain.md) | Cerebral autoregulation (CBF control) + ICP / Monro-Kellie. |

## Metabolic, thermal & pharmacology

| Doc | Models |
|---|---|
| [Metabolism](./Metabolism.md) | Whole-body O₂ consumption / CO₂ production; Q10 temperature dependence. |
| [Thermoregulation](./Thermoregulation.md) | Body-temperature control; drives HR temp factor, metabolic Q10, blood temperature. |
| [Glucose](./Glucose.md) | Glucose/insulin homeostasis; IV dextrose. |
| [Lactate](./Lactate.md) | Hypoxia-driven lactate production → Stewart SID → metabolic acidosis. |
| [Drugs](./Drugs.md) | Pharmacology PK/PD (adrenaline, noradrenaline, PGE1): circuit transport, clearance, ke0, effect sites. |
| [Fluids](./Fluids.md) | IV fluid/infusion administration into blood compartments; timed blood loss. |
| [Interstitium](./Interstitium.md) | Starling capillary filtration into an interstitial pool, drained by lymph (bolus redistribution, haemorrhage refill). |

## Respiratory

| Doc | Models |
|---|---|
| [Breathing](./Breathing.md) | Spontaneous breathing drive: chemoreflex minute volume split into rate and tidal volume, muscle pressure on the thorax. |
| [Apnea](./Apnea.md) | Apnea of prematurity: episodic ventilation suppression (central/obstructive/mixed) → emergent desaturation + hypoxic bradycardia. |
| [Respiration](./Respiration.md) | Respiratory coordinator: lung, chest-wall, airway and exchange levers, series dead space, atelectasis (recruitment, resorption). |
| [Surfactant](./Surfactant.md) | Dynamic RDS alveolar recruitment/derecruitment with hysteresis + surfactant therapy. |
| [PulmonaryEdema](./PulmonaryEdema.md) | Alveolar flooding from pulmonary capillary pressure: a Starling threshold on the blood's own albumin, flooding a fraction of each lung that it hands to Respiration's atelectasis machinery. |

## Devices (`device_models/`)

| Doc | Models |
|---|---|
| [Ventilator](./Ventilator.md) | Mechanical ventilator physics (modes incl. CPAP/PS/HFOV via ET tube); the base of Sle6000, and the adults' ventilator. |
| [Sle6000](./Sle6000.md) | SLE6000 neonatal ventilator, the ventilator of every shipped scenario (the adults included): the Ventilator driven through the device's modes, settings, circuits and monitored values, with the OxyGenie closed-loop O2 controller. |
| [Ecls](./Ecls.md) | Extracorporeal life support (ECMO): pump, oxygenator, cannulae. |
| [Monitor](./Monitor.md) | Patient monitor; derives displayed vitals from model state. |
| [Doppler](./Doppler.md) | Read-only echo Doppler probe: velocities and per-beat measurements at nine sites. |
| [Resuscitation](./Resuscitation.md) | CPR: chest compressions and ventilation cycles. *(experimental)* |

## Engine helpers (`helpers/`)

Infrastructure that the worker attaches to the live `model` object — not physiological models.

| Doc | Helper |
|---|---|
| [DataCollector](./DataCollector.md) | Dual-rate (fast 0.005 s / slow 1.0 s) property watchlists + sample buffers. |
| [TaskScheduler](./TaskScheduler.md) | Deferred/tweened prop mutations and scheduled model-function calls. |
| [ModelScaler](./ModelScaler.md) | Group scaling (absolute factor on the `*_factor_scaling_ps` layer), volume-only weight scaling and `incorporate` (bake). The shipped scenarios are baked, so 1.0 = the scenario as loaded. |
| [ModelRegistry](./ModelRegistry.md) | Name → class registry that lets `BaseModelClass` build built-in and custom models as sub-components. |
| [Units](./Units.md) | Shared constants: STPD O2 conversion, gas constant, water vapour pressure. |
| [Calibrator](./Calibrator.md) | Closed-loop calibration controllers (shared by patient-build and live `tune_model`). |
| [ChannelWriter](./ChannelWriter.md) | Worker→main realtime producer; writes samples into shared-memory ring buffers. |
| [RealtimeChannels](./RealtimeChannels.md) | Shared constants/layout for the realtime channel protocol. |
| [ScenarioAliases](./ScenarioAliases.md) | Old names of renamed scenarios → current names (`Model.load`, `build_patient.mjs`). |
| [AnimationPacker](./AnimationPacker.md) | Packs per-component animation values (magnitude/tint) into the animation channel. |
| [RealTimeMovingAverage](./RealTimeMovingAverage.md) | O(1) rolling-average smoother for realtime signals. |

## Realtime read side (`realtime/`, main thread)

The main-thread mirror of the `ChannelWriter`/`RealtimeChannels`/`AnimationPacker` write side.

| Doc | Component |
|---|---|
| [RealtimeBus](./RealtimeBus.md) | `requestAnimationFrame` loop that drains a `ChannelReader` and pushes frames to renderer adapters (`onRegistry`/`onFrame`). |
| [ChannelReader](./ChannelReader.md) | Read side of the data plane; decodes the shared-memory (`Atomics`/seqlock) or transferable transport. |

## Clinical references

Not tied to a single class — physiology/clinical background and scenario-build roadmaps.

| Doc | What it covers |
|---|---|
| [PregnancyReference](./PregnancyReference.md) | Reference values for `adult_female` at 24, 30 and 36 weeks of a healthy pregnancy (left lateral, fetus as an O2 sink), derived as non-pregnant values x within-study longitudinal changes, with the matching JSONs for validating `adult_female_pregnant_24wk`, `_30wk` and `_36wk`. |
| [AdultFemaleReference](./AdultFemaleReference.md) | Literature reference values for a healthy adult woman (26 y, 60 kg, supine rest), with heart and central flows anchored on cardiac MRI norms for women 20–29, graded by evidence, with the matching JSON for validating `adult_female`. |
| [AdultMaleReference](./AdultMaleReference.md) | Literature reference values for a healthy adult man (26 y, 78 kg, 1.80 m, supine rest), the male counterpart of adult_female, with the scenario's calibration and validation |
| [TermNeonateReference](./TermNeonateReference.md) | Literature reference values for a healthy term neonate at ~72 h (hemodynamics, heart, flows, breathing, gases, metabolism, shunts), graded by evidence, with the matching JSON for validating `term_neonate_72h`. |
| [TermTransitionReference](./TermTransitionReference.md) | Literature reference values for a healthy term neonate at 1 h, 12 h and 24 h (transition), derived from the 72 h baby by within-study changes, with the ductal Doppler evidence and the matching JSONs for validating `term_neonate_1h`, `term_neonate_12h` and `term_neonate_24h`. |
| [fetal_circulation](./fetal_circulation.md) | How `fetus_24wk`, `fetus_30wk` and `fetus_36wk` are built (`scripts/_make_fetus.mjs`): the fetal invariants, the traps (un-scaled placenta, term set-points and reflex windows, fetal RV, the kidney at the filtration threshold), every lever with its reason, the validated operating point and the known limitations. |
| [Fetus24wkReference](./Fetus24wkReference.md) | Reference values for a healthy fetus in utero at 24+0 weeks (0.65 kg): haemodynamics, flow distribution, shunts, cordocentesis gases, blood, metabolism and temperature, derived as term-fetus values x within-study 24-vs-40 wk changes (hybrid route), with the maternal pool taken from `adult_female_pregnant_24wk` and the matching JSON for validating `fetus_24wk`. |
| [Fetus30wkReference](./Fetus30wkReference.md) | Reference values for a healthy fetus in utero at 30+0 weeks (1.35 kg), on the 24-week route: Siggaard-Andersen's week-30 cordocentesis gases, Kiserud's placental share before 32 weeks, the maternal pool from `adult_female_pregnant_30wk`; the matching JSON for validating `fetus_30wk`. |
| [Fetus36wkReference](./Fetus36wkReference.md) | Reference values for a healthy fetus in utero at 36+0 weeks (2.7 kg), on the 24-week route: gases interpolated between Siggaard-Andersen's weeks 30 and 40, Kiserud's placental share after 32 weeks, the maternal pool from `adult_female_pregnant_36wk`; the matching JSON for validating `fetus_36wk`. |
| [HlhsReference](./HlhsReference.md) | Textbook targets and the validated values for `hlhs`: stable 48 h HLHS (mitral + aortic atresia) on PGE1, generated by `scripts/_make_hlhs.mjs`. |
| [PaivsReference](./PaivsReference.md) | Literature reference values for pulmonary atresia with intact ventricular septum at 72 h on PGE1, built on Rudolph ch 15, Lee 2009, Giordano 2022 and Manhem 2025: two patients (tripartite RV with severe TR, small RV with little TR), both suprasystemic, with the duct-closure test and the matching JSONs for validating `paivs` and `paivs_small_rv`. |
| [PavsdReference](./PavsdReference.md) | Literature reference values for pulmonary atresia with VSD and MAPCAs at 72 h, built on Rudolph ch 14, Trezzi 2022 and Reddy 1995: two balanced patients (dual supply from a PGE1 duct plus collaterals, and collaterals only), the collateral-lumen ladder and the duct-closure contrast with `tof_pa`, with the matching JSONs for validating `pavsd_mapca_duct` and `pavsd_mapca`. |
| [TofReference](./TofReference.md) | Literature reference values for tetralogy of Fallot at 72 h in four grades (pink, moderate, severe on PGE1, pulmonary atresia), built on Rudolph ch 14, with the matching JSONs for validating `tof_pink`, `tof`, `tof_severe`, `tof_pa`. |
| [CoarctationReference](./CoarctationReference.md) | Literature reference values for aortic arch obstruction at 72 h, built on Rudolph ch 12 and Hysko 2023: one patient at three duct states (wide on PGE1, restricted, closed), with the matching JSONs for validating `coarctation` and `iaa`. |
| [TapvcReference](./TapvcReference.md) | Literature reference values for TAPVC at 72 h, built on Xiang 2022, Zhu 2023, Jinghao 2014 and Rudolph ch 13: five patients across three Darling types — supracardiac at two vertical-vein lumens (wide and obstructed), cardiac via the coronary sinus, and infracardiac to the portal vein with the ductus venosus open or closed — with the obstruction ladder, the liver-resistance ladder, the duct manoeuvre that makes PGE1 the wrong drug, and the matching JSONs for validating `tapvc`, `tapvc_obstructed`, `tapvc_cardiac`, `tapvc_infracardiac` and `tapvc_infracardiac_obstructed`. |
| [chd_duct_fo_dependent](./chd_duct_fo_dependent.md) | Duct- & foramen-ovale-dependent CHD taxonomy, lesion catalog, engine-lever mapping, build roadmap, bibliography. |
