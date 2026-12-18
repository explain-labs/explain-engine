# Explain: a clinical guide to the model

*For medical supervisors of students working with Explain. Describes engine version `40a3b48` (2026-11-28).*

This guide explains what the Explain model simulates and how, in physiological rather than
technical terms. It is meant for readers with clinical and pathophysiological expertise but
little programming background. Students use the [technical documentation](./README.md), one page
per model component. This guide covers the same ground organised by organ system, and
[Appendix B](#appendix-b-map-to-the-technical-documentation) points each chapter to those pages.

---

## Summary

**What Explain is.** Explain is a whole-body physiological simulation that runs in real time in a
web browser. It models the heart, circulation, lungs, gas exchange, blood chemistry, autonomic and
hormonal regulation, metabolism, kidneys, fluids and drugs, together with the devices used in
intensive care: ventilator, ECMO and patient monitor. Everything interacts. A change in one place
(a drug, a shunt, a ventilator setting) propagates through the whole patient, and the monitor
shows the result beat by beat.

**The core idea.** The body is described as a network of **elastic compartments** (heart
chambers, arteries, capillary beds, veins, airways, alveoli) connected by **resistances**. Each
compartment's pressure follows from how much it is filled and how stiff it is. Blood and gas
flow from higher to lower pressure through the resistances between them. Two pumps drive the
network: the **heart**, whose chambers stiffen and relax with every beat (the *time-varying
elastance* model), and the **respiratory muscles**, which lower the pressure around the lungs.
This "lumped-parameter" approach is the same one used in classic cardiovascular models: each
region is one compartment, not a three-dimensional anatomy.

**What is simulated.**

| System | In one line |
|---|---|
| Heart | Four chambers with valves; contractility, relaxation, conduction and rhythm disorders, ECG, myocardial oxygen balance. |
| Circulation | Systemic and pulmonary circuits with organ beds (brain, coronaries, kidneys, liver/spleen, intestines, upper and lower body), vascular tone, shunts (foramen ovale, VSD, ductus arteriosus), fetal placenta. |
| Lungs | Airways, left and right alveolar compartments, chest wall, dead space, spontaneous breathing, atelectasis and recruitment, surfactant deficiency, apnoea of prematurity. |
| Gas exchange and blood | O₂ and CO₂ diffusion in the lungs, consumption in the organs, oxygen and CO₂ dissociation curves, Bohr and Haldane effects, Stewart acid–base, lactate. |
| Regulation | Baroreflex and chemoreflex through the autonomic nervous system; RAAS, ADH and catecholamines; cerebral autoregulation. |
| Metabolism and fluids | Oxygen consumption and CO₂ production, temperature, glucose and insulin, kidney function and urine, capillary filtration and lymph, IV fluids and haemorrhage. |
| Drugs | Adrenaline, noradrenaline and prostaglandin E1, with distribution, clearance and dose–response. |
| Devices | Conventional and high-frequency ventilation (modelled on the SLE6000), closed-loop oxygen control, ECMO (VA and VV), patient monitor. |

**The patients.** Fourteen validated patients ship with the model: a healthy term neonate at 1, 12,
24 and 72 hours; tetralogy of Fallot in four grades; hypoplastic left heart syndrome on PGE1; a
healthy adult woman and man; and the woman at 24, 30 and 36 weeks of pregnancy. All are built from
the same components. The 72-hour term neonate is the root, and every other patient is derived from
it in documented steps ([chapter 10](#10-the-patients)).

**How it is validated.** For each patient, reference values were collected from the literature
(blood pressures, heart rate, cardiac output, flows, chamber volumes, breathing, blood gases,
metabolism), each with its normal range, measurement method and an evidence grade (A: measured in
the matching population, B: indirect or mixed cohort, C: textbook or extrapolated). The model is
tuned until its read-outs fall inside those ranges, and every deviation is written down
([chapter 11](#11-validation-and-evidence)).

**What it is not.** It is a model of physiological mechanisms, not of an individual patient.
Its parameters represent population averages. It is validated in the resting states listed above;
behaviour far from them, such as severe or combined disease, is the model's prediction, not a
validated result. Each region is a single compartment, so it has no spatial detail (no pressure
waves along the aorta, no regional lung differences beyond left and right). Some parts are
explicitly experimental: the maternal placenta, the uterus and resuscitation. The full list is in
[chapter 12](#12-assumptions-and-limitations).

**How to read this guide.** Chapter 1 explains the modelling idea and is worth reading first.
Chapters 2–9 can be read on their own, per organ system. Chapters 10–12 cover the patients, the
validation and the limitations: the parts most relevant when judging a student's results.
Chapter 13 lists questions to ask a student about their work. Equations appear in shaded boxes;
they can be skipped without losing the thread.

---

## Contents

1. [The modelling idea](#1-the-modelling-idea)
2. [The heart](#2-the-heart)
3. [The circulation](#3-the-circulation)
4. [The lungs and breathing](#4-the-lungs-and-breathing)
5. [Gas exchange, blood gases and acid–base](#5-gas-exchange-blood-gases-and-acidbase)
6. [Regulation](#6-regulation)
7. [Metabolism, temperature, kidneys and fluids](#7-metabolism-temperature-kidneys-and-fluids)
8. [Drugs](#8-drugs)
9. [Devices](#9-devices)
10. [The patients](#10-the-patients)
11. [Validation and evidence](#11-validation-and-evidence)
12. [Assumptions and limitations](#12-assumptions-and-limitations)
13. [Questions to ask a student](#13-questions-to-ask-a-student)
- [Appendix A: Glossary](#appendix-a-glossary)
- [Appendix B: Map to the technical documentation](#appendix-b-map-to-the-technical-documentation)

---

## 1. The modelling idea

Almost everything in Explain is built from two elements: a **compartment** that holds a volume,
and a **resistance** through which volume moves from one compartment to the next. Hundreds of
these, connected in the right order, make up the heart, the vessels, the airways, the lungs and
even the tubing of the ventilator and the ECMO circuit. The organ systems of chapters 2–9 add
behaviour on top of this network: they change its stiffnesses and resistances (a reflex, a drug, a
disease) and they track what the blood and gas carry (oxygen, CO₂, solutes, drugs).

### 1.1 The compartment: an elastic bag

A blood vessel, a resting heart chamber or an air space in the lung behaves like an elastic bag.
Three properties describe it:

- **Unstressed volume.** Up to a certain volume the wall is slack, and filling it costs no
  pressure. In the veins this is most of the blood they hold, the reserve the body mobilises by
  venoconstriction.
- **Elastance.** Above the unstressed volume, every extra millilitre raises the pressure. A stiffer
  wall has a higher elastance. Elastance is the inverse of compliance: a compliant vein has a low
  elastance, a stiff artery a high one.
- **Stiffening.** Many walls get stiffer as they are stretched further (arteries at high pressure,
  a full pericardium, a filling heart). An optional extra term makes the pressure rise more steeply
  at high volumes.

> **Box 1. Pressure in a compartment**
>
> P = E · (V − V₀) + k · (V − V₀)² + P<sub>ext</sub>
>
> *E* is the elastance, *V* the volume, *V₀* the unstressed volume, *k* the optional stiffening term
> (used only above *V₀*), and *P*<sub>ext</sub> the pressure from outside (the thorax around the
> lungs and great vessels, the pericardium around the heart).
>
> *Clinical reading:* the pressure in a vessel rises with the stressed volume (V − V₀), not with
> the total volume. Venoconstriction lowers V₀ and raises pressure without any change in blood
> volume: the body's quick "autotransfusion".

A compartment has **one pressure**. The aorta of a neonate, for example, is three compartments in
a row (ascending aorta, arch, descending aorta), each with one pressure at any moment.

### 1.2 The resistance: flow from high to low pressure

Blood and gas flow from high to low pressure, and how much flows depends on the resistance of the
path. A resistance in the model is the same quantity as SVR or PVR, only for one connection.

> **Box 2. Flow through a resistance**
>
> Q = (P<sub>upstream</sub> − P<sub>downstream</sub>) / R
>
> *Clinical reading:* the familiar Ohm's law of the circulation, MAP − CVP = CO × SVR, applied to
> every single connection in the network. Halving a resistance doubles the flow through it at the
> same pressure difference.

Connections can be refined where physiology needs it:

- **One-way connections** (heart valves, venous valves) let flow through in one direction only.
- **Turbulent loss** through a narrow opening (a restrictive duct or septal defect) grows with the
  square of the flow (Bernoulli), as on echo, where ΔP ≈ 4v².
- **Inertia** of the blood column: blood must be accelerated. The model uses this only at the
  atrioventricular valves, where it shapes the E and A filling waves.
- **Mixing without net flow:** between two spaces that are really one (the two halves of the right
  atrium, the dead space and the alveoli), blood or gas also mixes by eddies or diffusion.
- **Occlusion:** a connection can be closed completely (a clamped cord, an obstructed airway).

Each time step, every resistance moves a little volume from one compartment to the next, using
the pressures at that moment. A compartment cannot give more than it holds, so volume is never
created or lost. The blood (or gas) that moves carries its contents with it: oxygen, CO₂,
electrolytes, drugs, temperature. That is how a change in the lungs reaches the tissues, and how a
drug injected into a vein reaches the heart a few seconds later ([chapter 5](#5-gas-exchange-blood-gases-and-acidbase)).

### 1.3 A lumped model is not anatomy

This type of model is called a **lumped-parameter** model: each region is lumped into one
compartment with one pressure. The brain is one vascular bed, the gut another, each lung one
alveolar space. The consequences are worth keeping in mind when judging results:

- There is **no spatial detail**: no pressure waves travelling along the aorta, no wave reflection,
  no difference between the apex and base of a lung, no regional differences within an organ.
- Values are **averages over a region**. A "capillary" pO₂ is the pO₂ of the whole capillary bed of
  that organ, not of one capillary.
- Anatomical **size** enters through volumes, elastances and resistances, not through geometry.
  Where geometry matters clinically (the diameter of a duct, foramen ovale or VSD), the model
  converts millimetres into a resistance explicitly.

The advantage is that the whole patient runs in real time, and that every parameter has a
physiological meaning a clinician can reason about.

### 1.4 Time

The model advances in steps of **0.5 milliseconds**. In each step every component is updated once,
in a fixed order: the heart sets the phase of the beat, the compartments compute their pressures,
the resistances move volume, the controllers (reflexes, hormones, kidneys) adjust their targets,
and so on. Two thousand steps make one simulated second, which is enough to resolve the pressure
curves of a heart beating at 200 per minute.

The model runs either **in real time**, with the monitor and waveforms updating as you watch, or
**as fast as possible** for a set simulated period (useful for experiments: "what happens 30
minutes after...").

Each patient is saved at a **settled steady state**, so it starts in balance. A change made by the
user or by a student's experiment needs time to settle again: seconds for the circulation,
minutes for the reflexes and blood gases, hours for slow processes such as kidney fluid balance
or cardiac remodelling. When a student reports a result, the time after the change matters
([chapter 13](#13-questions-to-ask-a-student)).

### 1.5 Parameters and outputs

It helps to separate two kinds of numbers:

- **Parameters** are what you set: an elastance, a resistance, a heart rate set point, a duct
  diameter, a ventilator setting, a haemoglobin concentration. They are the model's assumptions.
- **Outputs** are what the model computes from them: pressures, flows, volumes, saturations, blood
  gases, cardiac output, urine output. Outputs are never set directly; they emerge.

A clinical observation such as "a cardiac output of 200 mL/kg/min" is therefore never typed into
the model. It is the result of the heart's contractility, the filling, the resistances and the
reflexes together. Calibrating a patient means adjusting parameters until the outputs match the
literature ([chapter 11](#11-validation-and-evidence)).

### 1.6 How changes combine

Many influences can act on the same parameter at once. The resistance of the systemic arterioles,
for example, is changed by the baroreflex, by angiotensin and vasopressin, by noradrenaline, by
the clinician, and by the patient's body size. The model keeps these apart. Each tunable parameter
has a **baseline value** and three adjustment layers on top of it:

| Layer | What it represents | Example |
|---|---|---|
| Transient | An effect recomputed every moment, gone as soon as its cause stops. | A reflex or drug effect at this instant. |
| Persistent | A lasting change, kept until someone changes it back. | A student doubles the pulmonary vascular resistance; a scenario sets a stiff lung. |
| Scaling | A size adjustment for the whole patient or a group of components. | Scaling a model to another body weight. |

Each layer is expressed as a factor (1.0 = no change). In most components the factors add up:
a factor of 1.5 from one source and 1.2 from another give +50 % +20 % = +70 %. The blood vessels
are the exception: there the factors multiply (1.5 × 1.2 = 1.8), which better represents how
independent constricting influences combine.

*In the app,* the persistent factor is what you usually see in the parameter editor as
"factor": changing a resistance factor from 1.0 to 2.0 doubles that resistance from its baseline.
In scripted experiments a change can also be ramped over a chosen number of seconds instead of
applied at once, which avoids unphysiological jumps.

## 2. The heart

The heart consists of five chambers (left atrium, left ventricle, right ventricle and a right
atrium in two halves, see 2.3), the valves between them, the pericardium around them, and the
coronary circulation. A conduction system times each beat, and a myocardial oxygen balance tracks
whether the heart muscle gets enough oxygen for the work it does.

### 2.1 A chamber that stiffens with every beat

Heart muscle is soft when relaxed and stiff when contracted. Explain uses the **time-varying
elastance** concept of Suga and Sagawa: a heart chamber is an elastic compartment (Box 1) whose
stiffness changes over the cycle.

- **In diastole** the chamber sits on its end-diastolic pressure–volume relation: a low stiffness,
  so it fills at low pressure. The relation is curved: the fuller the chamber, the stiffer it gets.
- **In systole** the stiffness rises to a maximum, the slope of the end-systolic pressure–volume
  relation (*E*<sub>max</sub>), the classic load-independent index of contractility.
- **In between,** an activation signal from the conduction system (0 = relaxed, 1 = fully
  contracted) blends the two curves.

> **Box 3. Time-varying elastance**
>
> P = P<sub>diastolic</sub>(V) + a(t) · [ E<sub>max</sub> · (V − V₀) − P<sub>diastolic</sub>(V) ]
>
> *a(t)* is the activation over the beat, from 0 to 1. *P*<sub>diastolic</sub>(V) is the passive
> filling curve, *E*<sub>max</sub> the contractility.
>
> *Clinical reading:* contractility is the slope of the end-systolic line in the pressure–volume
> loop; diastolic stiffness is the steepness of the filling curve. A student who changes
> "contractility" changes *E*<sub>max</sub>; one who changes "relaxation" changes the filling curve.

Ejection, isovolumic relaxation and filling are not programmed separately. They follow from this
one mechanism together with the valves and the pressures around the chamber. That is also why the
classic responses to load need no extra rules:

- **Frank–Starling:** more filling gives a higher pressure at the same activation, so a larger
  stroke volume.
- **Afterload sensitivity:** a higher aortic pressure stops ejection at a larger end-systolic
  volume, so a smaller stroke volume.
- **Limited preload reserve of the newborn heart:** because the filling curve is steep, adding
  30 mL of blood to the 72-hour term neonate (reflexes switched off) raises stroke volume by about
  17 % and LV end-diastolic pressure by about 5.6 mmHg.

**What changes contractility and stiffness.** Several influences act on each chamber at once and
add up:

- sympathetic (β1) stimulation, which raises contractility and speeds relaxation;
- inotropic drugs (adrenaline);
- myocardial hypoxia, which depresses contractility (2.6);
- acute overload and chronic remodelling (2.7);
- the user or scenario, separately for the left and right heart.

**Relaxation speed** scales with the beat: at a higher heart rate the ventricle relaxes faster,
as the real heart does. Together with the valve inertia (2.3) this gives realistic filling
waves: in the 72-hour term neonate the mitral E and A velocities are 0.61 and 0.59 m/s.

### 2.2 The right ventricle

The right ventricle uses the same mechanism with its own values. Its end-systolic stiffness is
about a third of the left ventricle's (in the term neonate 9.8 against 30.5 mmHg/mL), as in real
hearts, so it is more sensitive to afterload: doubling the pulmonary arteriolar resistance lowers
RV stroke volume by about 6 % with the reflexes off. The right ventricle can contract slightly
later than the left (a pressure-loaded RV) or slightly earlier (the transitional circulation, where
the pulmonary valve opens first); this delay is a patient setting.

### 2.3 Valves, the split right atrium and the pericardium

**Valves** are ideal one-way connections: they open as soon as the pressure upstream exceeds the
pressure downstream, close instantly when it reverses, and never leak. The moments the mitral and
aortic valves open and close divide the beat into filling, isovolumic contraction, ejection and
isovolumic relaxation, exactly as in the clinical definition.

- The **atrioventricular valves** also carry the inertia of the blood column (1.2). Without it the
  ventricles filled in one early surge; with it the E and A waves have realistic velocities.
- The **outflow valves** (aortic and pulmonary) have resistances fitted to published Doppler peak
  velocities in the term neonate. The other neonates keep these values; in the adults they are
  scaled to the larger flow, so the gradients stay the same.
- **Valve disease** is set up by configuration: atresia (valve closed), stenosis (a higher forward
  resistance) or regurgitation (backflow allowed through a finite resistance). The model also
  contains a direct right-ventricle-to-aorta and left-ventricle-to-pulmonary-artery connection,
  normally switched off, for transposition of the great arteries.

**The right atrium is two chambers**: one receiving the inferior vena cava and the coronary sinus,
one receiving the superior vena cava. Each has its own half of the tricuspid valve and of the
foramen ovale. In the fetal circulation the two halves are separated, which reproduces
**preferential streaming**: oxygen-rich umbilical venous blood from the IVC crosses the foramen
ovale to the left heart, while SVC blood goes to the right ventricle. After birth the two halves
are joined: one pressure, but only partly mixed, as IVC and SVC streams are in a real atrium.

The **pericardium** encloses the chambers and sits itself inside the thorax, so the falling chest
pressure of a spontaneous breath reaches the heart through both. At normal filling the pericardium
is slack. Once the heart, or fluid in the sac, fills it beyond its reserve, it becomes very stiff
very quickly (a J-shaped pressure–volume curve) and limits the filling of all four chambers
together: the mechanism of **cardiac tamponade**, which can be simulated by adding pericardial
fluid. The chamber pressures the model reports are **transmural** (inside minus outside), so they
read a few mmHg higher than a catheter's cavity pressure (the pressure around the heart is about
−3 to −8 mmHg at term).

### 2.4 Conduction, rhythm and the ECG

Each beat starts in the **sinus node**. Its rate is a resting rate that the autonomic nervous
system, circulating catecholamines, drugs, temperature and myocardial hypoxia push up or down. The
impulse activates the atria (P wave, atrial contraction), pauses in the AV node, then activates
the ventricles (QRS, ventricular contraction); the ventricles stay refractory until repolarisation
ends (T wave, end of QT). The model synthesises an **ECG** from this sequence.

The conduction disorders a clinician meets can be produced:

- first-degree AV block (a long PR interval);
- second-degree block, 2:1 and 3:1 (some P waves without a QRS);
- complete heart block (atria and ventricles independent, a slow ventricular escape rhythm);
- sinus arrest with a ventricular escape rhythm;
- ventricular tachycardia;
- single premature ventricular contractions.

The QT interval sets both the ECG and the duration of the contraction. The PQ, QRS and QT times
are the same in every patient, from neonate to adult; they do not scale with age or size. The
rhythm is deterministic: there is no beat-to-beat heart rate variability.

### 2.5 What the heart measures

Like an echo or catheter study, the model measures every beat: end-diastolic and end-systolic
volumes and pressures of all four chambers, and stroke volume and ejection fraction of both
ventricles. End-diastole is the moment the mitral valve closes, end-systole the moment the aortic
valve closes. Pressure–volume loops of each chamber can be plotted in the app.

### 2.6 Myocardial oxygen balance and the coronary circulation

The heart extracts more oxygen from its blood than any other organ, so it can raise its oxygen
supply almost only by raising coronary flow. The model computes the heart's oxygen consumption as
a **basal part** plus a **work part** proportional to the area of each beat's pressure–volume loop,
and takes that oxygen from the coronary blood.

- The **coronary bed** is perfused from the ascending aorta and drains into the right atrium. Like
  the chambers, it is squeezed by the contracting myocardium, so the left ventricle is perfused
  mainly in diastole.
- At rest, coronary flow is set so that the heart extracts 55 % of the delivered oxygen in the
  term neonate (between newborn lambs, about 50 %, and adults, about 70 %).
- In **hypoxaemia** coronary flow rises to keep the heart's oxygen delivery matched to its use, up
  to about 3.75 times the resting flow, close to what is measured in hypoxaemic newborn lambs.
  The flow does not rise with a higher workload (there is no metabolic coronary regulation for
  demand, only for low oxygen content).
- Only when that reserve is exhausted and coronary oxygen falls very low does **ischaemia** depress
  heart rate, contractility and the response to sympathetic drive: the ischaemic, failing
  myocardium that ends in bradycardia and collapse.

There is currently **no direct effect of acidosis on the heart**. A cyanotic patient can therefore
tolerate severe hypoxaemia longer than may be realistic (chapter 12).

### 2.7 Overload and remodelling

The healthy responses to load emerge from the time-varying elastance (2.1). A separate component
adds the **pathological** response to load, using the ventricular wall stress (Laplace:
σ = P · r / 2h) as the common signal for both pressure and volume overload:

- **Acute (seconds to minutes):** when wall stress rises well above its resting level, contractility
  falls, following Ross's concept of afterload mismatch. It recovers fully when the load
  normalises. The response starts only above 1.5 times the resting stress. In the term neonate
  (reflexes off) that is reached at a mean arterial pressure of about 80 mmHg for the LV, a left
  atrial pressure of about 9 mmHg, or a doubled PVR for the RV.
- **Chronic (hours to days):** sustained pressure overload stiffens the ventricle and lowers its
  contractility slightly (concentric remodelling); sustained volume overload dilates it (eccentric
  remodelling). The wall does not thicken, and remodelling is so slow that it hardly changes
  during a normal session.

## 3. The circulation

### 3.1 The network

The circulation is a closed loop of compartments (Box 1) joined by resistances (Box 2). Every
patient has the same layout; patients differ in the values of the elastances, unstressed volumes
and resistances, and in which connections are open.

```mermaid
flowchart LR
    RA["Right atrium<br/>(IVC half + SVC half)"] --> RV[Right ventricle]
    RV --> PA[Pulmonary artery]
    PA --> LUNGS["Left and right lung<br/>arteries → capillaries → veins"]
    LUNGS --> PV[Pulmonary veins] --> LA[Left atrium] --> LV[Left ventricle]
    LV --> AA[Ascending aorta]
    AA --> COR[Coronaries] --> RA
    AA --> ARCH[Aortic arch]
    AA --> BRAIN[Brain] --> SVC
    AA --> UB[Upper body] --> SVC
    ARCH --> AD[Descending aorta]
    AD --> LS[Liver and spleen] --> IVC
    AD --> KID[Kidneys] --> IVC
    AD --> INT[Intestines] --> IVC
    AD --> LB[Lower body] --> IVC
    AD -.-> PLAC["Placenta<br/>(fetus only)"] -.-> IVC
    SVC[Superior vena cava] --> RA
    IVC[Inferior vena cava] --> RA
    ARCH <-.->|ductus arteriosus| PA
    LA <-.->|foramen ovale| RA
    LV <-.->|VSD| RV
```

*Solid arrows: the normal path of blood. Dotted: shunts and the placenta, each open, restrictive or
closed depending on the patient.*

**The organ beds.** Each organ is an arterial, a capillary and a venous compartment in series: the
brain, the kidneys, the liver and spleen, and the intestines, plus the two lungs. The rest of the
body (muscle, skin, bone) is lumped into an **upper body** and a **lower body** bed, which together
carry about 36 % of the systemic organ flow in the term neonate. The adult woman also has a
**uterine** bed, which becomes the uteroplacental circulation in pregnancy (3.8). Each organ
receives its share of cardiac output through the resistance of its arterioles, so its flow
changes when its own resistance changes or when the perfusion pressure changes.

**The vessels.** Almost every compartment of the circulation is a **blood vessel** in the model's
sense: an elastic compartment with its own inflow resistance and its own response to the autonomic
nervous system. Most of the resistance sits in the arterioles, so they set the systemic and
pulmonary vascular resistance; most of the volume sits in the veins.

The model reports the **distribution of blood volume** (systemic arteries, capillaries and veins,
pulmonary circulation, heart) in the way a clinician thinks about it.

### 3.2 Vascular tone

Blood pressure and organ flow are set largely by the tone of the small arteries and arterioles,
venous return by the tone of the veins. Several influences change that tone at once and are
combined (1.6):

- the **sympathetic nervous system** (baroreflex, chemoreflex; [chapter 6](#6-regulation));
- **hormones**: angiotensin II and vasopressin;
- **drugs**: noradrenaline and the α effect of adrenaline;
- **the clinician**: a change in systemic or pulmonary vascular resistance, for example to
  represent a vasodilator, a vasopressor or inhaled NO.

Autonomic tone has three effects on a vessel:

1. **Resistance.** Sympathetic activity constricts the arterioles (resistance and pressure rise);
   withdrawal dilates them.
2. **Stiffness follows resistance.** A constricted vessel has a narrower, thicker-walled lumen, so
   it is also stiffer. Explain couples the two with one exponent per vessel type: constriction
   raises resistance and elastance together. This coupling is a defining feature of Explain.
3. **The venous reservoir.** Sympathetic venoconstriction mainly shrinks the unstressed volume of
   the large veins rather than stiffening them. That shifts blood from the reservoir into the
   circulating (stressed) volume and raises venous return.

How strongly each vessel responds is set per vessel type: fully in the systemic and pulmonary
arterioles, half in the aorta and central veins, very little in the pulmonary trunk and veins, and
not at all in the capillaries. There is **one autonomic signal for the whole circulation**: the
model has no separate sympathetic output to the brain, kidneys or gut. Regional differences come
from local controllers instead: autoregulation in the brain (3.6) and kidneys
([chapter 7](#7-metabolism-temperature-kidneys-and-fluids)).

### 3.3 Viscosity

Blood viscosity sets resistance (Poiseuille). Every vessel's resistance scales with the viscosity
of the blood it contains relative to the viscosity at which the patient was calibrated, and
viscosity rises steeply with the haemoglobin (haematocrit) of that blood. Polycythaemia therefore raises resistance in every vessel, and
haemodilution lowers it.

### 3.4 Shunts

Three kinds of shunt pathways exist besides the duct (3.5). The foramen ovale and VSD are set by
their **diameter in millimetres**, as measured on echo; the model converts the diameter into a
resistance with a viscous loss along the opening plus a Bernoulli loss at the narrowest point, and
reports the shunt flow and the Doppler velocity across it.

- **Foramen ovale.** In the fetus it carries oxygenated IVC blood into the left heart. Most term
  newborns still have a small, mostly left-to-right patent foramen ovale in the first days; when
  right-sided pressures rise it can shunt right to left and cause desaturation. In the term
  neonate a 3 mm foramen carries about 18 mL/kg/min (Qp:Qs 1.04, Doppler 0.66 m/s).
- **Ventricular septal defect.** Flow is set by its size and by the pressure difference between the
  ventricles: a restrictive VSD keeps a high-velocity jet, a large one lets the ventricles
  equalise. It is closed in the healthy patients.
- **Intrapulmonary shunt.** Blood that crosses each lung without meeting ventilated alveoli,
  from the pulmonary arterioles straight to the pulmonary veins. In practice it stands for venous
  admixture from perfused but unventilated lung (atelectasis, RDS, pneumonia), a major cause of
  hypoxaemia in lung disease, and for the rare true anatomical channels.

The diameters are absolute millimetres and do not scale with body size: each patient sets its own.

### 3.5 The ductus arteriosus

The duct connects the aortic arch with the pulmonary trunk. The model turns its **size and shape**
into a resistance every moment (a viscous loss along the duct plus a Bernoulli loss at its
narrowest point) and reports the shunt flow and the **Doppler velocities** a clinician would
measure.

- A **large, unrestrictive duct** has a low flow velocity; aortic and pulmonary pressures are nearly
  equal, and flow follows the pressure difference over the cycle, left to right, right to left
  or bidirectional.
- A **restrictive duct**, narrowed at its pulmonary end as it closes, has a fast continuous jet
  (2.5–4 m/s) over a large pressure difference; the velocity rises as the duct closes. This agrees
  with catheter studies in which ductal Doppler follows the instantaneous aorta–pulmonary pressure
  difference over the whole beat.
- **Prostaglandin E1** keeps a constricting duct open ([chapter 8](#8-drugs)), but cannot reopen a
  duct that is fully closed.

The duct does **not close by itself**: constriction by oxygen and falling PGE2 is not modelled.
Its size is a patient or user setting, and only the geometry of closure (from the pulmonary end)
is represented. The 1, 12 and 24-hour term neonates each have their own duct size and pulmonary
pressure, which reproduce the transition from bidirectional flow at 1 hour to left-to-right flow
before closure ([chapter 10](#10-the-patients)).

### 3.6 The brain: autoregulation and intracranial pressure

The brain keeps its blood flow nearly constant over a range of perfusion pressures by adjusting
its arteriolar tone (autoregulation). The model has a controller that does this, acting on the
cerebral resistance and neutral at the patient's resting state.

- **Cerebral perfusion pressure** is MAP − ICP: the cerebral veins cannot drain below the
  intracranial pressure.
- With **intact autoregulation**, cerebral blood flow in the term neonate holds down to a perfusion
  pressure of about 35 mmHg; below about 30 mmHg the dilation reserve is exhausted.
- With **impaired autoregulation**, as in the sick or very preterm newborn, the circulation becomes
  **pressure-passive**: flow follows blood pressure. Autoregulation can be switched off to study
  this.
- **Intracranial pressure** follows Monro–Kellie: added volume (oedema, haemorrhage, a mass) raises
  ICP along an exponential pressure–volume curve, gentler in the newborn with an open fontanelle.
  In the term neonate 10 mL of oedema raises ICP from 5 to about 24 mmHg, 16 mL to about 60 mmHg,
  at which point perfusion pressure and flow approach zero.
- **CO₂ and O₂.** A higher arterial pCO₂ raises cerebral blood flow (about 4 % per mmHg, close to
  data from ventilated preterm infants on day 2) and a lower one reduces it. A falling arterial
  oxygen content raises flow to keep oxygen delivery up, a rule taken from newborn lambs. Both act
  through the autoregulation controller, so both are lost when autoregulation is off.

The brain is one vascular bed: there is no regional cerebral flow and no model of venous
haemorrhage.

### 3.7 The fetal circulation and the placenta

In the fetus the placenta is the lung. About 40 % of the combined ventricular output leaves the
descending aorta through the umbilical arteries, takes up oxygen and gives off CO₂ in the villous
capillaries by diffusion with the mother's blood, and returns through the umbilical vein to the
inferior vena cava. By preferential streaming (2.3) that blood crosses the foramen ovale to the
left heart and the brain. The ductus venosus is not modelled separately.

The mother's blood is represented as an unlimited pool with a fixed oxygen and CO₂ content, so it
does not respond to the fetus. Clamping the cord stops placental flow, removes the low-resistance
placental bed (systemic resistance rises), and moves gas exchange to the lungs. The blood in the
cord and placenta stays there: delayed cord clamping and cord milking cannot be represented.

Every patient contains these components; in the postnatal patients the placental circulation is
closed. No fetal patient is currently in the shipped set.

### 3.8 The uterus and the maternal placenta (experimental)

The adult woman has a uterine vascular bed with its own oxygen consumption. In pregnancy the
uterine and spiral arteries become wide, low-resistance vessels, uterine flow rises to roughly
500–750 mL/min at term, and a **maternal placenta** (the intervillous space) appears as a
low-resistance blood lake fed by the spiral arteries. Labour contractions can be applied as a
fixed intrauterine pressure waveform that compresses the uterine vessels and the placental bed;
their strength is reported in Montevideo units.

These parts are **experimental**. The three pregnant patients (24, 30 and 36 weeks) are each
calibrated to that week's published values, but the model's own progression with gestational age
is not calibrated, so other weeks are not validated. The maternal placenta is not connected to a
fetal circulation: the fetus is represented as an oxygen consumer, not as a second circulation.
The Pregnancy panel is hidden in the app as unfinished.

## 4. The lungs and breathing

The respiratory system uses the same building blocks as the circulation (chapter 1), now filled
with gas instead of blood: compartments that hold gas at a pressure set by their stiffness, joined
by airway resistances. Air flows in when the pressure in the alveoli falls below the pressure at
the mouth, and out when it rises above it.

### 4.1 The layout

```mermaid
flowchart LR
    AIR["Room air<br/>or ventilator"] --> MOUTH[Mouth]
    MOUTH -->|upper airway| DS["Dead space<br/>(conducting airways)"]
    DS -->|left main bronchus| ALL[Left alveoli]
    DS -->|right main bronchus| ALR[Right alveoli]
    ALL <-.->|gas exchange| BL[Left lung capillaries]
    ALR <-.->|gas exchange| BR[Right lung capillaries]
    subgraph THORAX [Thorax]
        ALL
        ALR
    end
```

- The **mouth** is open to room air, or connected to the ventilator through an endotracheal tube or
  nasal prongs ([chapter 9](#9-devices)).
- The **upper airway** (nose, larynx, trachea) and the **lower airways** (the two main bronchi down
  to the alveolar ducts) are resistances. Raising them represents a narrow airway, secretions or
  bronchospasm.
- The **dead space** is the gas in the conducting airways. It is modelled as a chain of small
  compartments, so the gas moves through it as a plug: the first gas to reach the alveoli on
  inspiration is the CO₂-rich gas left from the previous expiration. Only the part of each breath
  beyond the dead-space volume brings fresh gas, so alveolar ventilation = (tidal volume − dead
  space) × rate. The capnograph samples the gas at the mouth end of the dead space.
- Each lung's **alveoli** are one gas compartment, with an elastance (the lung's compliance) and an
  unstressed volume (roughly, the functional residual capacity).
- The **thorax** encloses the lungs, heart and great vessels. Its pressure (the pleural pressure)
  acts on everything inside. Its stiffness represents the chest wall: stiff, or floppy as in a
  preterm infant.

On the way in, gas is warmed and saturated with water vapour by the airway wall, so alveolar gas is
at body temperature and fully humidified. Partial pressures follow Dalton's law, and the water
vapour pressure (about 47 mmHg at 37 °C) dilutes the other gases.

Disease acts on a few properties at once, and the model offers a lever for each: **compliance** of
the lungs and chest wall, **resistance** of the upper and lower airways, and the **exchange surface**
([chapter 5](#5-gas-exchange-blood-gases-and-acidbase)).

### 4.2 Spontaneous breathing

The brainstem sets ventilation to keep arterial CO₂, and less strongly O₂, at its set point.

- **Target minute volume.** The chemoreflex ([chapter 6](#6-regulation)) sets how much the patient
  should breathe: a rising pCO₂ or a falling pO₂ increases it.
- **Rate and depth.** That target is split into a rate and a tidal volume. A newborn breathes fast
  and shallow (about 40/min at 5–6 mL/kg). When the drive rises, rate and depth rise together,
  following Mecklenburgh's relation.
- **Muscle pressure.** Each breath, the respiratory muscles lower the pleural pressure during
  inspiration. Expiration is passive.

The effort follows the **neural drive**, not the resulting tidal volume. The same effort therefore
moves less air into stiff lungs or through a narrow airway, and more on CPAP or pressure support.
The chemoreflex then compensates partly: a stiff lung shows as faster, shallower breathing and a
higher pCO₂, as in a real infant.

**Hypoxic ventilatory depression.** Under sustained hypoxaemia the newborn's ventilation first
rises (within a minute, the peripheral chemoreflex) and then falls back over minutes (a central
depression of the drive). The model reproduces this biphasic response
([chapter 6](#6-regulation)).

Limitations to keep in mind: the rate follows only the drive (no vagal response to stiff lungs, no
Hering–Breuer reflex), and every change in minute volume raises rate and depth by the same
fraction. In newborns the CO₂ response leans more on tidal volume, so at strong drives the model's
rate is probably too high.

### 4.3 Apnoea of prematurity

Recurring pauses in breathing can be switched on: **central** (no effort), **obstructive** (effort
against a closed upper airway) or **mixed** (obstructive, then central). The model does not compute
the consequences separately: the desaturation follows from the gas exchange, and the bradycardia
from the chemoreflex. Heart rate recovers before saturation, as in real infants. The episodes are
scheduled with irregular but reproducible timing. They do not depend on sleep state, hypoxia,
temperature or caffeine, and they do not end early when the infant desaturates. With an
endotracheal tube in place, an obstructive apnoea has no effect, because the tube bypasses the
upper airway. None of the currently shipped patients includes this component; it belongs to the
preterm patients still to be rebuilt.

### 4.4 Atelectasis and recruitment

A collapsed part of a lung loses four things at once: gas volume, its share of the lung's
compliance, exchange surface, and the oxygenation of the blood that still flows past it. That
blood becomes intrapulmonary shunt, partly limited by **hypoxic pulmonary vasoconstriction**.
The model represents all four, per lung. In the term neonate, collapsing 60 % of the right lung on
room air lowers SaO₂ from 96 to about 90 % and raises the total shunt from 9 to 32 % of cardiac
output.

Collapse can be **recruitable**. Each unit has an opening pressure and a lower closing pressure.
The units reopen above the opening pressure (a sustained inflation, a high peak pressure, a sigh
during oscillation) and close again below the closing pressure. That hysteresis is why PEEP keeps a
recruited lung open:

- PEEP 8 cmH₂O or more holds the recruited lung open;
- PEEP 5 lets about a fifth of the unstable region collapse again;
- PEEP 2, or no support, lets most of it collapse again.

Recruitment depends on time at pressure, so a sustained inflation opens more than brief breaths to
the same peak. The thresholds are calibrated on the term lung.

**Resorption atelectasis.** Behind a blocked bronchus (a mucus plug, or a tube in the other main
bronchus) the trapped gas is absorbed and the lung collapses: within minutes if the trapped gas was
oxygen, over about half an hour if it was air, because nitrogen dissolves poorly. A right bronchial
plug in a spontaneously breathing term neonate lowers SaO₂ from 96 to 76 % in 5 minutes.

### 4.5 Surfactant deficiency

In respiratory distress syndrome the alveoli collapse at end-expiration: the lung is stiff, its FRC
low, blood passes collapsed alveoli unoxygenated, and the infant needs CPAP or PEEP. The model
represents this as a fraction of open alveoli that rises and falls with the mean distending
pressure, again with an opening and a closing threshold. The open fraction drives the compliance,
the FRC, the exchange surface and the intrapulmonary shunt together.

**Exogenous surfactant** lowers both thresholds, so the same CPAP or PEEP now opens the lung:
compliance and FRC improve, oxygenation improves and the needed FiO₂ falls. The model has no
surfactant kinetics: no inactivation (meconium, protein leak), no decay that would require
redosing. Collapse is whole-lung, with no gravity-dependent regions. Like apnoea, this component
is not part of any currently shipped patient (none is preterm); it is used when a preterm patient
is built.

### 4.6 Airway events

Three events from the DOPE list can be triggered while a patient is ventilated:

| Event | What happens |
|---|---|
| Tube in the right main bronchus | All the tidal volume goes to the right lung; measured compliance and SpO₂ fall; the left lung collapses by resorption, faster on oxygen. Pulling the tube back leaves the collapse to be recruited. |
| Extubation | The ventilator blows into the room; the patient breathes through the natural airway without PEEP. An apnoeic patient desaturates (to about 60 % after one minute in the term neonate). |
| Circuit disconnection | Circuit pressure falls to about 2 cmH₂O, no PEEP; the flow sensor sees only the patient's own breaths. |

A bronchial plug can also be placed in either main bronchus, ventilated or not.

## 5. Gas exchange, blood gases and acid–base

### 5.1 Contents travel, partial pressures are computed

Each blood compartment carries **amounts**: total oxygen content, total CO₂ content, electrolytes
(sodium, potassium, calcium, magnesium, chloride, lactate), albumin, phosphate, haemoglobin, glucose,
drugs and temperature. When blood moves from one compartment to the next, the receiving
compartment mixes the incoming amounts in by volume (1.2). That is how a change anywhere propagates
through the whole patient.

Gases diffuse and receptors sense along **partial pressures and pH**, not contents. A blood-gas
solver converts one into the other: given a compartment's contents it computes pH, pCO₂, pO₂, SO₂,
bicarbonate and base excess, as a blood-gas analyser reports them. The solver runs where these
values are needed: at the sampling sites a clinician uses (pre-ductal in the ascending aorta,
post-ductal in the descending aorta, mixed venous in the pulmonary artery, and the central veins),
in the lung capillaries for gas exchange, and at the chemoreceptors. The values at the sampling
sites are refreshed once per second.

*In the app,* oxygen and CO₂ contents are given in mmol/L. 1 mmol O₂ is about 22.4 mL, so an
arterial content of 8 mmol/L is about 18 mL/dL.

### 5.2 Gas exchange in the lungs

Alveolar gas and capillary blood are separated by a thin membrane. O₂ diffuses from the alveoli
into the mixed venous blood and CO₂ the other way, driven by the difference in partial pressure.

> **Box 4. Diffusion (Fick)**
>
> flux = D · (P<sub>alveolar</sub> − P<sub>capillary</sub>)
>
> *D* is the diffusing capacity of the lung for that gas: it lumps membrane area, thickness and
> solubility.
>
> *Clinical reading:* lung disease (RDS, atelectasis, oedema) lowers *D* by removing area. In a
> healthy lung the blood almost equilibrates with alveolar gas, so oxygenation is limited by
> ventilation and perfusion rather than by diffusion.

Each lung has its own exchanger, between its alveolar compartment and its capillary compartment.
**Ventilation–perfusion mismatch** therefore comes from the network: the intrapulmonary shunt
(3.4), atelectasis (4.4) and differences between the two lungs. There is no mismatch within one
lung beyond that.

More O₂ is taken up than CO₂ given off, so alveolar gas shrinks a little with every breath. During
apnoea that shrinkage draws gas down the airways: **apnoeic oxygenation** emerges from the model.

Two calibration choices are worth knowing. The CO₂ diffusing capacity is set at 6 times the O₂
capacity rather than the physical ratio of about 20. And neither water vapour nor nitrogen crosses
the membrane.

The same exchanger is used in the **ECMO oxygenator** (blood against sweep gas), and a blood-to-blood
version in the **placenta** (fetal against maternal blood).

### 5.3 Oxygen consumption in the tissues

The tissues do not have their own gas compartments. Oxygen consumption and CO₂ production are taken
directly from the blood of the organ beds, each bed with a fixed share of the whole-body
consumption ([chapter 7](#7-metabolism-temperature-kidneys-and-fluids)). That is what makes venous
blood desaturated and CO₂-rich. The heart muscle has its own balance (2.6).

### 5.4 Oxygen

Oxygen is carried bound to haemoglobin (1.36 mL per gram, Hüfner) and a little dissolved
(0.0031 mL/dL per mmHg). Saturation follows a sigmoid dissociation curve. Its position (P50):

- is lower in **fetal haemoglobin** (about 18–19 mmHg against 27 mmHg in adult blood), so a fetus or
  newborn is more saturated at the same pO₂;
- shifts right with acidosis (**Bohr effect**), a higher pCO₂ and a higher temperature.

2,3-DPG is fixed, and methaemoglobin and carboxyhaemoglobin are absent. The curve is a fixed Hill
curve, less accurate at very low and very high saturations than the full clinical curves.

### 5.5 CO₂ and acid–base

CO₂ is carried mostly as bicarbonate. Deoxygenated blood binds more CO₂ (**Haldane effect**), which
helps unload CO₂ in the tissues and the lungs.

Acid–base follows the **physicochemical (Stewart) approach**. A sample's pH is set by three
independent things:

- the **strong ion difference**: Na + K + 2Ca + 2Mg − Cl − lactate;
- the **total CO₂**;
- the **weak acids**: albumin, phosphate and haemoglobin.

pH is whatever makes the solution electrically neutral. This makes the clinical acid–base
disturbances emerge rather than be programmed:

- CO₂ retention gives a respiratory acidosis;
- a high chloride (normal saline) lowers the strong ion difference: hyperchloraemic acidosis;
- a high lactate lowers it too: lactic acidosis (5.6);
- a low albumin raises pH.

Two simplifications: acid–base is computed at 37 °C (pH and pCO₂ are what an analyser reports at
37 °C, also in hypothermia), and there is no red-cell compartment or chloride shift.

### 5.6 Lactate

When an organ bed's oxygen content falls below half its resting value, the bed produces lactate in
proportion to its unmet oxygen demand (about 0.33 mmol lactate per mmol O₂ not delivered, the yield
of anaerobic glycolysis). Lactate is cleared back toward baseline everywhere, with a half-life of
minutes. Because lactate is a strong anion in the acid–base solver, a rise lowers pH, bicarbonate
and base excess: shock, asphyxia and severe hypoxaemia produce a lactic acidosis, and successful
resuscitation clears it.

Lactate lives only in the blood, so its concentration changes faster than in reality, where it
spreads through total body water. Its clearance does not fall when the liver is poorly perfused or
cold.

### 5.7 Haemoglobin, temperature and the inspired gas

- **Haemoglobin** and the other blood-wide properties (P50, viscosity) are patient settings and can
  be changed, for example to represent anaemia or polycythaemia; packed red cells raise it
  ([chapter 7](#7-metabolism-temperature-kidneys-and-fluids)).
- **Blood temperature** follows the tissues the blood passes through.
- **The inspired gas.** FiO₂, room temperature and humidity can be set. At **altitude** a lower
  barometric pressure lowers the inspired pO₂ at the same FiO₂; acclimatisation is not modelled.

## 6. Regulation

Three kinds of control keep the patient near its set points: the fast **autonomic reflexes**
(seconds), the slower **hormones** (minutes to hours), and **local controllers** in individual
organs (the brain and the kidneys). All are neutral at the patient's resting state: they act only
when something is changed.

### 6.1 The autonomic nervous system

Each reflex is an arc:

1. A **receptor** reads one quantity (arterial pressure, arterial pO₂ or pCO₂) and turns it into a
   firing rate. At the set point the rate is in the middle of its range; it rises or falls
   roughly linearly as the input moves away, and saturates at the extremes. The receptor follows
   changes with a short lag.
2. An **efferent pathway** combines the firing of its receptors into one effect on one target, with
   its own gain, range and speed.

The reflex network in every patient:

| Reflex | Receptor reads | Acts on | Speed |
|---|---|---|---|
| Baroreflex | Pressure in the aortic arch | Heart rate | Within about a second (vagal) |
| | | Vascular tone (systemic and pulmonary arterioles, veins; 3.2) | About 10 s (sympathetic) |
| | | Contractility and relaxation of the heart | About 10 s |
| Chemoreflex | Arterial pCO₂ (central) and pO₂ (peripheral) | Minute ventilation (4.2) | Several breaths |
| Apnoeic bradycardia | Arterial pO₂, only when no gas is moving | Heart rate (slowing only) | About a second |

The **baroreflex** set point is the patient's own resting arch pressure. A fall in pressure raises
heart rate, contractility and vascular tone; a rise does the opposite. In the term neonate its
sensitivity (from systolic pressure to RR interval) is about 6 ms/mmHg, within the range reported
for term infants in the first weeks.

The **chemoreflex** raises ventilation when CO₂ rises or O₂ falls. In the term neonate the
hypercapnic response is a 25 % rise in ventilation per mmHg PaCO₂. Breathing 15 % oxygen raises
minute ventilation by about 18 % at one minute, after which it falls back as PaCO₂ drops and the
central hypoxic depression sets in, as in term newborns.

The **apnoeic bradycardia** reproduces the newborn's diving-reflex-like response: hypoxaemia slows
the heart only when breathing is absent or ineffective. A breathing hypoxaemic newborn does not
become bradycardic; an apnoeic one does, within seconds (4.3).

Limitations of the reflexes:
- **One autonomic signal for the whole circulation** (3.2). Sympathetic and vagal limbs are not
  separate, and there is no separate sympathetic output to individual organs.
- **No resetting.** Set points are fixed: no baroreceptor resetting over hours, no chemoreceptor
  adaptation to chronic hypercapnia.
- **The receptors respond to the level, not the rate of change,** of their input.
- The whole autonomic system can be switched off, for example to study a heart without reflexes.
  Many of the test results quoted in this guide were obtained that way ("reflexes off").

### 6.2 Hormones

The hormonal systems are the slow, long-loop counterpart of the baroreflex. Each hormone is an
activity level (1.0 at rest) that moves toward a target set by its stimuli.

- **Renin–angiotensin.** When renal perfusion pressure or circulating volume falls, angiotensin II
  rises within tens of seconds to minutes. It constricts the systemic arterioles and veins and the
  efferent arteriole of the glomerulus, defending glomerular filtration.
  The newborn's renin cannot be switched off completely: a volume load lowers it to about a third of
  rest, not to zero.
- **Aldosterone** acts over hours: it retains sodium and excretes potassium. In the model its effect
  shows mainly as lower urinary sodium rather than as volume, and it barely moves in a short
  session.
- **ADH (vasopressin)** rises with plasma osmolality (a 1–2 % rise is enough) and, less sensitively,
  with a large volume loss. It reduces urine output and, at high levels, constricts the vessels.
- **Circulating catecholamines.** A sustained blood-volume loss releases adrenaline from the adrenal
  medulla, which keeps the heart rate up for as long as the volume stays low. In the term neonate a
  20 % haemorrhage keeps the heart rate about 25 % above rest for an hour, as in newborn lambs; a
  10 % bleed does not. This arm acts on heart rate only.

A known deviation: after a 20 % haemorrhage, blood pressure in the model stays too high (about 7–8 %
below baseline from 15 minutes, against a sustained 20 % in newborn lambs). Natriuretic peptides,
thirst and fluid intake are not modelled.

### 6.3 Local controllers

- **Cerebral autoregulation** keeps brain blood flow constant over a range of perfusion pressures and
  adjusts it to CO₂ and O₂ (3.6).
- **Renal autoregulation** keeps renal blood flow and filtration nearly constant over a range of
  pressures (7.4).
- **Coronary flow** rises with hypoxaemia to hold the heart's oxygen delivery (2.6).

## 7. Metabolism, temperature, kidneys and fluids

### 7.1 Oxygen consumption and CO₂ production

The whole-body oxygen consumption (VO₂) is a patient setting per kilogram. It is divided over the
organ beds by fixed shares (brain, kidneys, liver and spleen, intestines, upper and lower body, the
aortic wall) and removed from their blood every step, while CO₂ is added at the respiratory quotient.
The heart muscle has its own consumption (2.6), so the uptake measured at the lungs is the sum of
both: in the term neonate 7.7 + about 0.8 = 8.5 mL O₂/kg/min, with a mixed venous saturation of
about 78 %.

- **Temperature.** Consumption falls with hypothermia and rises with fever (Q10 ≈ 2, about 7 % per
  °C), and brown-fat thermogenesis raises it in the cold (7.2).
- **Supply failure.** When a bed's blood runs out of oxygen, its aerobic metabolism stops there and
  lactate production takes over (5.6).
- **Fixed shares.** A bed's consumption does not depend on its blood flow or its oxygen supply
  (until the supply runs out), and does not follow organ activity such as seizures, feeding or the
  work of breathing.

### 7.2 Temperature

Body temperature follows a heat balance:

- **production:** metabolic heat from the oxygen consumption, plus brown-fat (non-shivering)
  thermogenesis when the core falls below its set point;
- **loss:** radiation and convection to the surroundings, evaporation from the skin, and the heat
  spent warming and humidifying inspired gas;
- **exchange with the blood**, which carries the core temperature around the circulation.

The core temperature in turn changes oxygen consumption (7.1), heart rate (2.4) and the temperature
of the blood and airway gas. Room temperature can be changed: moving the term neonate from 32 to
28 °C for an hour lowers the core from about 37.0 to 35.9 °C despite brown-fat heat production. A
heated humidifier slowly warms the core by a few tenths of a degree. The infant's own vasomotor
defence (peripheral vasoconstriction, sweating) is not modelled, and there is no separate skin
temperature.

### 7.3 Glucose and insulin

Glucose is a blood solute that flows with the blood. The liver adds glucose into the central veins;
the organ beds use it in the same shares as oxygen (7.1). Glucose also distributes into an
interstitial pool, so its concentration changes at a realistic speed.

- **Insulin** rises with hyperglycaemia: it increases uptake by the tissues and suppresses hepatic
  output.
- **Counter-regulation** (glucagon, catecholamines, cortisol together) rises with hypoglycaemia and
  raises hepatic output.
- **Brain uptake does not depend on insulin,** only on the glucose level, which is why
  hypoglycaemia threatens the brain first.

In the term neonate, stopping hepatic output lowers glucose from 4.0 to 1.7 mmol/L over 90 minutes;
a 2 mL/kg bolus of 10 % dextrose peaks at 9.3 mmol/L and is back to 4.9 after an hour, reflecting
the newborn's poor insulin response. There is no glucosuria, no glycogen store, and no coupling
between lactate and glucose.

### 7.4 The kidneys

The kidney turns its vascular bed into a filtering organ:

- **Filtration.** Plasma is filtered out of the glomerular capillary by the Starling balance:
  glomerular capillary pressure minus Bowman's capsule pressure minus plasma oncotic pressure, times
  a filtration coefficient. In the term neonate the GFR is about 4 mL/min.
- **Reabsorption.** Each solute and water is reabsorbed by its own fixed fraction (about 99 % of
  water and sodium at term); the rest becomes urine.
- **Autoregulation.** The afferent arteriole keeps renal blood flow and GFR nearly constant over a
  range of pressures, by a myogenic response and by tubuloglomerular feedback.
- **Hormones.** Angiotensin II constricts the efferent arteriole (defending GFR), ADH reduces water
  excretion and aldosterone sodium excretion (6.2).

The renal model is simple by design: reabsorption fractions are fixed (no transport maxima, no
secretion), there is no concentrating mechanism and no renal acid–base handling (bicarbonate,
ammonium), and urine accumulates in a bladder that never empties. The kidney therefore does not
correct an acidosis. A preterm kidney, with a lower GFR for its gestation and size, is applied when
a preterm patient is built.

### 7.5 The interstitium

The extracellular fluid outside the blood is one well-mixed pool (about 0.36 L/kg in the
newborn), filled by **Starling filtration** from the systemic capillary beds and drained by
**lymph** back into the veins. At rest filtration equals lymph flow, so the pool does nothing
until the blood volume or the plasma albumin changes. Then:

- a **crystalloid bolus** leaves the blood within minutes: of 20 mL/kg normal saline given over
  10 minutes to the term neonate, 21 % is still in the blood after 30 minutes;
- a **colloid** (albumin) stays longer, because the capillary wall reflects albumin, and draws fluid
  in;
- after a **haemorrhage**, the lower capillary pressure draws interstitial fluid back into the blood
  (transcapillary refill): about 45 % of a 14 % blood loss is restored after 30 minutes, diluting
  the haemoglobin.

The lungs, brain, kidneys and heart do not filter into the pool, so fluid overload or a high left
atrial pressure does **not cause pulmonary oedema** by itself (its effects can be imitated with the
lung levers of 4.1), and fluid shifts do not cause cerebral oedema (which can be added as a volume,
3.6).
There are no insensible losses. The tetralogy of Fallot patients have no interstitium, so in them
fluids stay in the blood (chapter 10).

### 7.6 Fluids and haemorrhage

Fluids can be given as boluses or infusions into the blood, each with its own composition:

| Fluid | Main effect |
|---|---|
| Normal saline (154 mmol/L Na and Cl) | Volume; lowers the strong ion difference: hyperchloraemic acidosis |
| Ringer's lactate | Volume, "balanced" (its lactate is cleared) |
| Packed red cells | Volume and haemoglobin (a fresh unit: no storage lesion, no citrate effect) |
| Albumin 20 % | Raises oncotic pressure, draws fluid in from the interstitium |
| Dextrose | Glucose |

Every fluid also dilutes what it lacks: haemoglobin, albumin, oxygen and CO₂ content. A
continuous **maintenance** intake replaces what the kidneys excrete. Whole blood can be removed
over a set time (**haemorrhage** or blood sampling); the patient's response then combines the
baroreflex (6.1), the hormones (6.2) and transcapillary refill (7.5).

## 8. Drugs

### 8.1 From dose to effect

- **Dosing.** Drugs are given intravenously, as a bolus or as a weight-based infusion
  (mcg/kg/min), into a central vein.
- **Transport.** The drug travels with the blood like any solute (1.2), so it reaches the heart and
  arterial tree within seconds of reaching the central veins.
- **Clearance.** A whole-body elimination everywhere plus organ clearance in the kidney, liver and
  gut. During an infusion the concentration settles where infusion rate equals clearance; the
  half-life sets how fast it rises and falls.
- **Effect.** Each drug acts through a sigmoid dose–response curve (maximal effect, EC50, Hill
  slope) on heart rate, contractility, relaxation, vascular resistance and ductal patency. Effects
  of several drugs add.

### 8.2 The drugs

| Drug | Acts on | Calibration |
|---|---|---|
| Adrenaline | β1 at low doses (heart rate, contractility, faster relaxation), plus α1 vasoconstriction at higher doses | Neonatal pharmacokinetics and dose–response (Oualha 2014): clearance about 25 mL/kg/min, half-life about 2 minutes |
| Noradrenaline | Mainly α1 vasoconstriction | No neonatal PK/PD data; clearance as adrenaline, effect fitted to neonatal cohorts (MAP +15–20 % at 0.1–0.5 mcg/kg/min, heart rate unchanged or lower) |
| Prostaglandin E1 | Keeps a constricting ductus arteriosus open | Cleared largely in one pass through the lungs, hence continuous infusion |

Responses of the term neonate to 20-minute infusions, with the reflexes active:

| Infusion (mcg/kg/min) | Heart rate | MAP | LV output |
|---|---|---|---|
| Adrenaline 0.05 / 0.1 / 0.3 | +11 / +16 / +24 % | +14 / +24 / +42 % | +15 / +25 / +45 % |
| Noradrenaline 0.1 / 0.3 / 0.5 | 0 / −3 / −5 % | +9 / +18 / +22 % | +2 / +4 / +3 % |

### 8.3 Limitations

- **Three drugs only.** There are no inodilators (milrinone), vasodilators, sedatives, opioids
  or caffeine. A student who wants their effect can imitate it with the
  levers of the heart and circulation (for example, lower systemic resistance and higher
  contractility for milrinone), but that is not a pharmacological model.
- **No biophase lag** by default: the effect follows the arterial concentration at once. A bolus
  therefore reaches the aorta unmixed and gives a brief overshoot (a few seconds of very high
  pressure after an adrenaline bolus), where real adrenaline takes tens of seconds to act.
- **PGE1 cannot reopen a closed duct,** and its systemic vasodilation and apnoea are not modelled.
- **No tolerance or interaction:** no receptor down-regulation, and effects simply add.
- **Drugs live in the blood only,** with no distribution into tissues.

## 9. Devices

The devices are built from the same compartments and resistances as the patient (chapter 1), so
they interact with the patient's physiology rather than imposing values on it. A ventilator
delivers a pressure, and the tidal volume follows from the patient's lungs; an ECMO pump delivers a
pressure head, and the flow follows from the cannulae and the patient's venous return.

### 9.1 The ventilator

In the app the ventilator is a model of the **SLE6000** neonatal ventilator, with the device's own
modes, settings, limits, patient circuits and monitored values, reproduced from its instructions
for use. Every patient has one, on standby until it is started.

| Mode | What it does |
|---|---|
| CPAP | A constant distending pressure while the patient breathes; backup breaths if apnoeic |
| nCPAP | CPAP through nasal prongs or a mask, without a tube |
| CMV | Time-triggered, time-cycled pressure breaths (not synchronised) |
| PTV | Assist/control: every patient effort triggers a pressure breath |
| PSV | Pressure support, flow-cycled at the end of each breath |
| SIMV | Synchronised mandatory breaths, with pressure support in between |
| HFOV, HFOV+CMV | High-frequency oscillation around a mean airway pressure, optionally with sighs or conventional breaths |

Volume targeting (VTV) adjusts the pressure breath by breath to reach a set tidal volume.
**Triggering** comes from a flow sensor at the tube, which detects the patient's own effort; an
uncuffed tube leaks, and the leak affects triggering and cycling as on the real device. The
ventilator reports what the device displays: pressures, tidal and minute volumes, compliance,
resistance, leak and end-tidal CO₂.

Interaction with the patient's own breathing (4.2) emerges: on CPAP or pressure support the same
effort moves more air, and a triggered breath adds to the patient's effort.

**OxyGenie**, the SLE6000's closed-loop oxygen controller, can be switched on. It adjusts the
inspired oxygen once a second to keep SpO₂ within a target range, following the published adaptive
algorithm. In shunt-dominated lung disease the model's SpO₂ responds slowly to oxygen (a time
constant of about 30 s), so the controller works over minutes.

Simplifications: the device's jet pneumatics are approximated (the pressure waveforms are
reproduced, not the jet flows); the other non-invasive modes (nIPPV, nHFOV) and alarms are not yet
modelled.

### 9.2 ECMO

The extracorporeal circuit consists of a drainage cannula, tubing, a pump, a membrane oxygenator,
tubing and a return cannula, plus a sweep-gas supply to the oxygenator.

- **Veno-arterial (VA):** blood is drained from the right atrium and returned to the aortic arch
  (the carotid route in neonates), supporting both heart and lungs.
- **Veno-venous (VV):** one double-lumen cannula drains from and returns to the right atrium,
  supporting only the lungs. Recirculation of returned blood into the drainage lumen follows from
  the mixing in the atrium; there is no separate recirculation fraction.

Pumps (centrifugal or roller), oxygenators and cannulae are chosen from libraries of named
devices, with pressure–flow characteristics fitted to the manufacturers' curves. As in reality,
circuit flow is limited by venous drainage (cannula size, the patient's volume) as much as by the
pump: a term neonate stays at about 0.5 L/min even at high pump speed. Oxygenation depends on blood
flow, CO₂ removal on sweep-gas flow. A heater-cooler can control the blood temperature. Circuit
thrombosis, haemolysis, air and heparin effects are not modelled.

### 9.3 The monitor

The monitor is an observer: it reads the model and never changes it. It shows heart rate (from the
beats), respiratory rate (spontaneous and ventilator breaths together), pre-ductal and post-ductal
saturation (ascending and descending aorta), mixed venous saturation (pulmonary artery), blood
pressures (minimum, maximum and mean of the pressure curves at chosen sites), flows, end-tidal CO₂
and temperature. Like a real monitor it averages over beats and breaths, so its numbers lag fast
changes by a few seconds.

Two differences from a bedside measurement are important when comparing with the literature
([chapter 11](#11-validation-and-evidence)):

- The model's arterial pressure is the **intra-arterial** pressure in the aorta (pre-ductal in the
  ascending aorta, post-ductal in the descending aorta); most neonatal reference values are
  **cuff** (oscillometric) measurements.
- Saturation is the **arterial** saturation of the blood in the aorta, without the noise, delay and
  averaging of a pulse oximeter.

### 9.4 Resuscitation (experimental)

A cardiopulmonary resuscitation sequence can be run: chest compressions as a pressure applied to
the heart chambers, the great vessels and the lungs (each receiving a set fraction of it),
alternating with ventilator breaths in a set ratio (15:2 by default; 3:1 for neonates).
Compressions are a pressure waveform, not a force on a chest model: there is no compression depth,
no chest recoil and no distinction between the cardiac and thoracic pump mechanisms. The model
works, but its panel is hidden in the app as unfinished, and its effectiveness has not been
validated against neonatal CPR data.

## 10. The patients

A "patient" (in the technical documentation: a *scenario*) is a complete, saved state of the model:
every compartment, resistance and controller with its values, settled at a steady state. Loading a
patient starts the simulation from that state. Students can change a patient and save their own
version, which is why it matters which patient and which version a result came from
([chapter 13](#13-questions-to-ask-a-student)).

### 10.1 The shipped patients

All patients breathe spontaneously on room air at rest; the ventilator and ECMO are present but
switched off. All neonates weigh 3.545 kg.

| Patient | Description | Key features |
|---|---|---|
| Term neonate, 72 h | Healthy term neonate, calm mixed sleep/awake state | The root patient, validated against the literature; duct closed |
| Term neonate, 1 h | The same baby an hour after an uncomplicated birth | Wide bidirectional duct (4.85 mm), near-systemic pulmonary pressure, lung liquid not yet cleared, the mild metabolic acidosis of birth |
| Term neonate, 12 h | The same baby at 12 h | Closing left-to-right duct (1.6 mm) |
| Term neonate, 24 h | The same baby at 24 h | Duct nearly closed (1.1 mm), fast left-to-right jet |
| Tetralogy of Fallot, pink | Mild right ventricular outflow obstruction, 72 h | Net left-to-right VSD shunt, acyanotic; duct closed |
| Tetralogy of Fallot | Moderate obstruction, 72 h | Bidirectional VSD shunt; duct closed |
| Tetralogy of Fallot, severe | Severe obstruction, 72 h | Right-to-left VSD shunt; duct-dependent, held open at 2.2 mm (representing PGE1) |
| Tetralogy of Fallot with pulmonary atresia | No antegrade pulmonary flow, 72 h | The duct (2.5 mm) is the only source of pulmonary flow |
| Hypoplastic left heart syndrome | Mitral and aortic atresia, 48 h, before Norwood palliation | Systemic right ventricle, 6 mm atrial septal opening, duct open on a PGE1 infusion (0.02 mcg/kg/min) |
| Adult woman | 26 years, 60 kg, 1.65 m, awake, supine, rest | Non-pregnant, with a uterine circulation |
| Adult man | 26 years, 78 kg, 1.80 m, awake, supine, rest | The male counterpart of the adult woman |
| Pregnant woman, 24 / 30 / 36 weeks | The adult woman in a healthy singleton pregnancy, left lateral | Higher cardiac output, blood volume and GFR, lower PaCO₂, uteroplacental flow; the fetus as an oxygen consumer only |

A few points that are easy to miss:

- **In the tetralogy patients "on PGE1" means a duct of fixed size.** Their duct is set open; no
  PGE1 infusion runs, so stopping PGE1 is simulated by closing the duct. In the HLHS patient a PGE1
  infusion does run, and stopping it narrows the duct.
- **The tetralogy patients have no interstitium** (7.5), so fluids stay in the blood.
- **The adult devices are still the neonatal ones.** The ventilator, ECMO and resuscitation settings
  in the adult patients are those of the neonate (for example a 3.5 mm tube); they are off at rest
  but not adapted to adults.
- **No preterm and no fetal patients are currently shipped.** Earlier versions had them; they were
  removed to be rebuilt on the current validated baseline. Components that only matter there
  (surfactant deficiency, apnoea of prematurity, the running placenta) are present in the model but
  unused by the shipped patients.

### 10.2 How a patient is built

Every patient goes back to one root: the **72-hour term neonate**, calibrated directly against
literature reference values for a healthy term neonate (chapter 11). Every other patient is
generated from it by a documented script, so it can be rebuilt and every step can be inspected.
The steps are:

1. **Start from a validated patient** (the 72-hour neonate, or for the pregnancies the adult woman).
2. **Apply the changes** that define the new age or condition, each one a named lever with its
   source: a duct diameter, a pulmonary resistance, a contractility, a heart rate set point, a
   blood volume.
3. **Let the patient settle** and re-anchor the controllers (reflexes, hormones, kidneys,
   temperature, glucose) to the new resting state, so that the new patient is in balance and its
   reflexes are neutral at rest.
4. **Compare against the reference values** for that patient, adjust, and repeat until the
   read-outs are in range or a deviation is accepted and written down.
5. **Bake and save** the settled state.

**Derived patients use changes, not absolute values.** A younger baby's target is the 72-hour value
multiplied by the change between those ages **measured within one study**, in the same cohort with
the same method. Absolute values from other cohorts would mix in the differences between
methods and populations: echo cardiac output at 12 hours of 290 mL/kg/min against an MRI output
of 196 at 72 hours looks like a 48 % rise, while within one echo study the change is 13 %. The
pregnancies are derived from the adult woman the same way, using longitudinal studies from before
or early in pregnancy to the target week.

**Lesions without a reference set** use textbook physiology. The tetralogy patients are built on
Rudolph's *Congenital Diseases of the Heart*, because quantitative neonatal haemodynamics of
tetralogy are almost absent from the literature; the HLHS patient uses classic textbook values for a
stable, balanced circulation before Norwood palliation.

**Scaling.** The model can be scaled to another body weight, but the shipped patients are not made
that way: each one's size calibration is built into its values. A student who scales a patient to
another weight produces an unvalidated patient.

## 11. Validation and evidence

### 11.1 Reference values

For each patient, a reference set is compiled from the literature: textbooks, reference papers and
a PubMed search. Each reference value records:

- the value, its spread and the study's own normal range (P2.3–P97.7, P5–P95, mean ± 2 SD, or a
  range, as reported);
- the measurement method, the age and the population;
- the sources (with DOI or PMID);
- an **evidence grade**;
- the model read-out it is compared with.

The grades:

| Grade | Neonates | Adults |
|---|---|---|
| A | Healthy term infants measured at the matching age (day 2–4 for the 72-hour baby) | A large normative cohort of matching age, sex and method |
| B | First week, a mixed cohort, or a value read off a published figure | A smaller study, an adjacent age band, a mixed-sex cohort, or a value derived from A/B data |
| C | Textbook range or extrapolation; no primary data in the matching population | The same |

The reference sets are documented per patient in the technical documentation (term neonate,
transition, tetralogy, HLHS, adult woman, adult man, pregnancy) and stored in a machine-readable
form, so that a script can compare every model read-out with its reference automatically.

### 11.2 Measurement method matters

A comparison is only fair when the model read-out matches what the clinicians measured. The
pitfalls found while compiling the reference sets:

- **Blood pressure.** Neonatal references are cuff (oscillometric) measurements; the model reads
  intra-arterial pressure in the aorta. For the adults, the brachial cuff values were converted to
  central aortic values (diastolic and true mean pressure are about the same, central systolic
  pressure about 10 mmHg lower in young adults).
- **Heart rate** depends on behavioural state: in term neonates about 112 in quiet sleep, 117–120
  in a calm mixed state, about 6 higher awake. The 72-hour baby is calibrated to the calm mixed
  state.
- **Cardiac output.** MRI and echo differ systematically, and echo output is about twice as noisy
  as MRI. The neonatal patients are anchored on MRI, and stroke volume per kg is compared first,
  because it is less dependent on heart rate.
- **Tidal breathing** measured through a face mask with a pneumotachograph overestimates tidal
  volume (about 13 %) and minute ventilation (about 30 %).
- **Saturation.** The model's saturation is arterial, without the noise and delay of a pulse
  oximeter (9.3).

### 11.3 What "in range" means

A model value is **in range** when it falls inside the study's own normal range for that variable.
For variables without a numeric reference (for example foramen ovale flow at 72 hours), the model
value is reported but not judged. When a value stays out of range after calibration, the deviation
is either fixed in a later step or explicitly **accepted** by the model's author, with the reason
written down.

Being in range at rest does not mean the responses to interventions are validated. Those are
tested separately, case by case: the reflex responses (6.1), haemorrhage (6.2), fluid boluses
(7.5), drug infusions (8.2), the brain's response to CO₂, hypoxaemia and oedema (3.6), and others.
The results of those tests are quoted throughout this guide.

### 11.4 How the patients score

The table shows, for each patient, the number of reference values with a numeric range, how many
the model meets, and the grade of the evidence behind them. It was produced for this guide by
running the comparison script on the shipped patients (engine `40a3b48`); the counts match the
deviations documented in the reference pages.

The four term neonates were scored again on 2026-12-18, after their valve timing was recalibrated.

| Patient | Numeric targets | In range | Outside the range (accepted) | Evidence A / B / C |
|---|---|---|---|---|
| Term neonate, 72 h | 53 | 53 | – | 30 / 13 / 10 |
| Term neonate, 1 h | 57 | 53 | LV ejection fraction 70 % (the shunt's volume load); LV stroke volume 2.02 mL/kg (just above the limit); urine output 0.98 mL/kg/h (before the diuresis); coronary flow 34 mL/min (both ventricles working harder) | 5 / 20 / 32 |
| Term neonate, 12 h | 60 | 56 | Coronary flow 30 mL/min (range 18–28); LV ejection fraction 70 % (limit 69); LV stroke volume 1.99 mL/kg and RV end-systolic volume 1.93 mL/kg (both just above the limit) | 11 / 16 / 33 |
| Term neonate, 24 h | 60 | 57 | Ductal peak velocity 2.63 m/s (limit 2.55); RV end-systolic volume 1.98 mL/kg (limit 1.9); LV stroke volume 1.91 mL/kg (just above the limit) | 11 / 16 / 33 |
| Tetralogy, pink | 25 | 25 | – | 1 / 9 / 15 |
| Tetralogy | 23 | 23 | – | 1 / 5 / 17 |
| Tetralogy, severe | 24 | 24 | – | 0 / 9 / 15 |
| Tetralogy, pulmonary atresia | 23 | 22 | Systemic venous saturation 53 % (range 55–65) | 0 / 6 / 17 |
| HLHS | 6 | 6 | – | textbook (C) |
| Adult woman | 74 | 73 | RV ejection fraction 55 % (range 56–66; a side effect of the blood-pressure calibration) | 22 / 21 / 29 |
| Adult man | 70 | 70 | – | 19 / 21 / 28 |
| Pregnant, 24 weeks | 39 | 39 | – | 4 / 23 / 12 |
| Pregnant, 30 weeks | 39 | 39 | – | 4 / 24 / 11 |
| Pregnant, 36 weeks | 39 | 39 | – | 4 / 24 / 11 |

*Evidence counts are of the targets that carry a single grade letter, so they can add up to
slightly less than the number of targets. The HLHS targets are classic textbook values for a stable
pre-Norwood circulation (saturations, Qp:Qs, single-ventricle output, blood pressure, pulmonary
pressure, lactate).*

How to read this table:

- **The 72-hour neonate is the best-supported patient:** most of its targets are grade A, measured
  in healthy term infants at day 2–4. It is the anchor of every other patient.
- **The derived patients inherit that anchor,** but their own targets are more often grade C: where
  no study measured the change between ages, the 72-hour value is kept (10.2).
- **The tetralogy patients rest mostly on textbook physiology** (grade C), because quantitative
  neonatal data hardly exist. No data were found for Qp:Qs, ventricular outputs, catheter pressures,
  heart rate, blood pressure, lactate or haemoglobin in neonatal tetralogy. Their validation shows
  that the model reproduces the textbook picture, not that it matches measured patients.
- **In range is not the same as correct.** A wide normal range is easy to meet, and grade C ranges
  are often wide. The number of targets met says more when the evidence is strong.

Each reference page also lists its **open items**: known deviations, missing data and decisions
still to be made. They are the best place to find what the model's author already knows to be
imperfect.

## 12. Assumptions and limitations

This chapter collects the assumptions and limitations from chapters 1–11 and from the technical
documentation, grouped by system. Most are deliberate simplifications; some are known
deviations still open. The section numbers point to the full explanation.

### 12.1 The kinds of conclusions the model supports

Explain is best used to understand **mechanisms and their interactions**: why a shunt reverses,
how a ventilator setting changes oxygenation and CO₂, how preload, afterload and contractility
trade off, how the reflexes respond to a bleed. It reproduces the direction and approximate size
of these responses in the patients it was validated for.

It does **not** support:

- **Predictions for an individual patient.** Its parameters are population averages, not fitted
  to one person.
- **Precise numbers outside the validated states.** Each patient is validated at rest. Responses
  to interventions were tested for a selection of cases (the tests quoted in this guide); other
  responses, severe illness and combinations of disorders are the model's prediction, not a
  validated result.
- **Conclusions that depend on an unmodelled mechanism** (12.3 onward). A typical example: a
  cyanotic patient that "tolerates" severe hypoxaemia for a long time may do so because acidosis
  does not depress the heart in the model (2.6).
- **Spatial or regional questions** within an organ (1.3).
- **Long-term outcomes.** Slow processes (remodelling, growth, ductal closure, maturation) are
  either very simplified or set by hand.

### 12.2 The modelling approach

- **Lumped compartments:** one pressure per region, no wave propagation, no regional differences
  within an organ (1.3).
- **No vessel collapse:** below its unstressed volume a vessel's pressure goes negative instead of
  collapsing. The model breaks down at an extreme blood loss (50 % or more), where arterial pressure
  goes below zero; up to 35 % it behaves.
- **No visco-elasticity:** walls respond instantly, without stress relaxation. A slow colloid load
  therefore raises the CVP too much (twice the rise in newborn lambs).
- **Deterministic:** no beat-to-beat or breath-to-breath variability, no random events (2.4).
- **Changes add:** in most components simultaneous influences on one parameter add up linearly
  (1.6), which may misrepresent large, combined effects.

### 12.3 Heart

- The same PQ, QRS and QT times in every patient, from neonate to adult (2.4).
- Ideal valves: no leaflet dynamics, no closing backflow (2.3).
- Linear end-systolic and quadratic end-diastolic relations, approximations of the measured curves.
  No force–velocity relation; preload acts only through the pressure–volume relation (2.1).
- **No direct effect of acidosis on the heart.** Combined with coronary flow that rises in
  hypoxaemia, hypoxaemic patients may tolerate hypoxaemia too well (2.6).
- Coronary flow does not rise with a higher workload, only with low oxygen content (2.6).
- Remodelling does not thicken the wall and is too slow to matter within a session (2.7).
- Chamber pressures are transmural, a few mmHg above catheter values (2.3).

### 12.4 Circulation

- One autonomic signal for all vessels; no separate sympathetic outflow to organs (3.2).
- The duct does not close by itself; its size is set (3.5). PGE1 cannot reopen a closed duct.
- Shunt diameters are absolute millimetres and do not scale with body size (3.4).
- The placenta's maternal side is a fixed pool; no placental transfusion at cord clamping (3.7).
- Pregnancy physiology is experimental: calibrated at 24, 30 and 36 weeks only; the gestational
  progression is not calibrated; no aortocaval compression (3.8).
- After a 20 % haemorrhage, blood pressure is defended too well (6.2).

### 12.5 Lungs and breathing

- Two alveolar compartments (left and right lung); no gravity-dependent or regional disease
  beyond that (4.1).
- No vagal rate response to stiff lungs, no Hering–Breuer reflex; at strong drives the breathing
  rate is probably too high (4.2).
- Apnoea episodes are scheduled, not caused, and do not end on hypoxaemia (4.3).
- Atelectasis thresholds are calibrated on the term lung (4.4). Surfactant has no kinetics or
  inactivation (4.5).
- Recovery from a long apnoea looks too easy: three minutes of apnoea is followed by a near-normal
  heart rate and blood pressure within 15 seconds of breathing again, where a real infant would
  probably need resuscitation.

### 12.6 Gas exchange and acid–base

- Ventilation–perfusion mismatch only between the two lungs and through the shunt; the CO₂ to O₂
  diffusion ratio is a calibration value (5.2).
- Tissues consume oxygen in fixed shares, independent of their flow until the supply runs out (5.3,
  7.1). Newborn animals lower their oxygen consumption in hypoxia; the model does not.
- Acid–base at 37 °C only; a fixed oxygen dissociation curve with fixed 2,3-DPG and no
  methaemoglobin or carboxyhaemoglobin (5.4, 5.5).
- **A metabolic acidosis gets no respiratory compensation:** the chemoreflex responds to CO₂ and O₂,
  not to pH, so a lactic acidosis does not cause hyperventilation.
- The acid–base effect of a rising lactate after a large bleed is weaker than expected.
- Lactate lives only in the blood; its clearance does not fall with liver hypoperfusion (5.6).

### 12.7 Regulation, metabolism, kidneys and fluids

- Reflex set points never reset; receptors respond to level, not rate of change (6.1).
- The ADH response to blood loss is much flatter than measured in newborn lambs; aldosterone
  barely moves within a session (6.2).
- No shivering, no peripheral vasoconstriction, no sweating (7.2). The adults therefore cool faster
  in the cold than real adults.
- No glucosuria or glycogen store (7.3).
- The kidney has fixed reabsorption fractions, no concentrating mechanism and no acid–base handling
  (7.4).
- No pulmonary interstitium: fluid overload does not cause pulmonary oedema (7.5).

### 12.8 Drugs and devices

- Three drugs (adrenaline, noradrenaline, PGE1); no biophase lag, tolerance or interaction (8.3).
- The ventilator reproduces the SLE6000's modes and waveforms but not its jet pneumatics; nIPPV,
  nHFOV and alarms are missing (9.1).
- ECMO has no thrombosis, haemolysis or anticoagulation; recirculation follows the atrial mixing
  only (9.2).
- The model's arterial pressure is intra-arterial and its saturation arterial; most clinical
  references are cuff pressures and pulse oximetry (9.3).
- Resuscitation is experimental and not validated against CPR data (9.4).
- The adult patients still carry neonatal device settings (10.1).

## 13. Questions to ask a student

A checklist for reviewing a student's simulation work. None of these questions needs technical
knowledge, and a good answer to each should be easy for the student to give.

**The starting point**

1. *Which patient did you start from, and which version of the model?* A result should name the
   patient (chapter 10) and the engine version or date. Results from different versions are not
   necessarily comparable, because patients are recalibrated as the model improves.
2. *Did you change the patient before your experiment, and is that changed version saved?* A
   student's own variant of a patient is no longer validated (10.2).

**The intervention**

3. *What exactly did you change, from what to what, and how quickly?* For example "pulmonary
   arteriolar resistance factor 1.0 → 2.0, ramped over 60 s". Changes are best expressed as factors
   relative to the patient's baseline (1.6).
4. *Which mechanisms did you switch on or off?* Reflexes, hormones, autoregulation and the
   interstitium can all be switched off. Results "with the reflexes off" show the mechanics alone
   and are not what a real patient would do.
5. *Is the change physiologically plausible in size?* A factor of 10 on a resistance may be
   needed to represent a disease, but should be justified against the clinical picture.

**Time and steady state**

6. *How long after the change did you measure, and had the patient settled?* The circulation
   settles in seconds, the reflexes and blood gases in minutes, kidneys and fluid balance in hours
   (1.4). A value read during the transient is not a steady-state result.
7. *Did you average over beats and breaths?* Many read-outs are pulsatile; the monitor averages
   (9.3).

**The comparison**

8. *What do you compare the model against, and is it like for like?* Same population, same
   state (sleep, awake, ventilated), same method: cuff against intra-arterial pressure, echo against
   MRI output, pulse oximetry against arterial saturation (11.2).
9. *Is the result within or outside the validated range of the model?* Rest in a shipped patient
   is validated; a large intervention, a combination of disorders or a scaled patient is not
   (12.1).

**The mechanism**

10. *Does your result depend on a part of the model that is simplified, experimental or missing?*
    Check chapter 12 for the systems involved. Examples: tolerance of hypoxaemia (no acidotic
    depression of the heart), a pregnancy at another gestational age (uncalibrated), a duct that
    is expected to close (it does not by itself), fluid overload expected to cause pulmonary oedema
    (it does not).
11. *Can you explain the result physiologically?* The model's strength is that every output can be
    traced back to its causes. A result the student cannot explain is either a new insight or, more
    often, a mistake in the set-up: worth discussing with the technical supervisor before drawing
    conclusions.
12. *Is it reproducible?* Running the same experiment again from the same saved patient gives the
    same result, because the model is deterministic (12.2). A result that cannot be reproduced
    points to an undocumented step.

## Appendix A: Glossary

Technical terms used in this guide and in conversations with students. The section where a term
is explained is given in brackets.

| Term | Meaning |
|---|---|
| **Afferent / efferent** | The two halves of a reflex in the model: an afferent reads a variable (blood pressure, pO₂, pCO₂) and turns its deviation from a set point into a signal; an efferent turns the combined signals into an effect on a target such as heart rate or vascular tone (6.1). |
| **Baking** | Building the current state of a patient (its adjusted parameters, its settled volumes and blood composition) into its baseline values before saving, so that it loads as a clean patient with every adjustment factor at 1.0 (10.2). |
| **Baseline value** | The value of a parameter before any adjustment layer acts on it (1.6). |
| **Calibration** | Adjusting parameters until the outputs match literature reference values (1.5, chapter 11). |
| **Compartment** | One elastic space with one pressure: a vessel segment, a heart chamber, an air space (1.1). |
| **Compliance** | The inverse of elastance: the volume added per unit of pressure rise. |
| **Container** | A compartment that encloses others and passes its pressure on to them as an external pressure: the thorax and the pericardium (2.3, 4.1). |
| **Content vs partial pressure** | The model carries the total amount of O₂ and CO₂ (the content) with the blood; partial pressures, saturation and pH are computed from it where they are needed (5.1). |
| **Deterministic** | The same patient and the same actions always give exactly the same result; there is no random noise (12.2). |
| **Effective value** | The value the model actually uses at a given moment: the baseline value adjusted by all its layers (1.6). |
| **Elastance** | The pressure rise per millilitre of volume above the unstressed volume; a stiff wall has a high elastance (1.1). |
| **Emax** | The maximal elastance of a heart chamber at end-systole; the model's measure of contractility (2.1). |
| **EDPVR** | End-diastolic pressure–volume relation; in the model the diastolic stiffness curve of a chamber (2.1). |
| **Evidence grade (A/B/C)** | How directly a reference value applies to the patient: A measured in healthy subjects of the matching age (and for adults sex and method), B less direct (a wider age band, a mixed or smaller cohort, a value read off a figure), C a textbook range or an extrapolation (11.1). |
| **Experimental** | A part of the model that is implemented but not validated; its app panel is hidden as unfinished (3.8, 9.4). |
| **Factor** | A multiplier on a baseline value (1.0 = no change). Each tunable parameter has a transient, a persistent and a scaling factor (1.6). |
| **Inertance** | The inertia of a blood column: pressure is needed to accelerate the blood. Used at the atrioventricular valves (1.2, 2.3). |
| **Lumped-parameter model** | A model in which each region is represented by one compartment with one pressure, without spatial detail (1.3). |
| **Model definition** | The file that describes a patient: every component with its parameters and connections. In the technical documentation, a "scenario" (chapter 10). |
| **Output** | A value the model computes and that cannot be set directly: pressures, flows, saturations, cardiac output (1.5). |
| **Parameter** | A value that is set: an elastance, a resistance, a set point, a device setting. The parameters are the model's assumptions (1.5). |
| **Probe** | A script that runs a patient without the app and compares its read-outs with the reference values; the source of the numbers in 11.4. |
| **Re-anchoring** | Setting the set points of the controllers (reflexes, hormones, kidneys, temperature, glucose) to the resting state of a new patient, so that they are neutral at rest (10.2). |
| **Reference value** | A literature value, with range, source and evidence grade, against which a patient's output is compared (11.1). |
| **Resistance** | The pressure difference needed per unit of flow through a connection; the same quantity as SVR or PVR for one connection (1.2). |
| **Scaling** | Adjusting a patient or a group of its components to another size. A scaled patient is not validated (1.6, 10.2). |
| **Scenario** | See *model definition*. In this guide called a "patient". |
| **Set point** | The value a controller tries to maintain, for example the mean arterial pressure of the baroreflex (6.1). |
| **Settling / steady state** | After a change the model needs time before the outputs stop changing; a patient is saved at a settled steady state (1.4). |
| **Stewart approach** | The physicochemical acid–base model used to compute pH from the strong ion difference, the weak acids and pCO₂ (5.5). |
| **Time step** | The interval with which the model advances: 0.5 ms (1.4). |
| **Time-varying elastance** | The heart model: a chamber whose elastance rises during systole and falls during diastole (2.1). |
| **Transmural pressure** | The pressure inside a compartment minus the pressure around it; what distends the wall (2.3). |
| **Unstressed volume** | The volume a compartment holds at zero distending pressure (1.1). |
| **Within-study change** | The relative change between two ages or conditions measured in one cohort with one method; used to derive one patient from another (10.2). |

## Appendix B: Map to the technical documentation

Each chapter of this guide is based on the technical pages listed here. They are written for the
students and use code names, but every page has a section "Physiology" in plain language and a
section "Assumptions and limitations" that a clinician can read directly. The overview for
developers is [ARCHITECTURE](./ARCHITECTURE.md); the index of all pages is the [README](./README.md).

| Chapter | Technical pages |
|---|---|
| 1. The modelling idea | [Capacitance](./Capacitance.md) (compartment), [Resistor](./Resistor.md) (resistance), [BloodCapacitance](./BloodCapacitance.md) (blood that carries its contents), [Orifice](./Orifice.md) (turbulent loss), [Container](./Container.md), [ARCHITECTURE](./ARCHITECTURE.md) (time step, factor layers) |
| 2. The heart | [Heart](./Heart.md), [HeartChamber](./HeartChamber.md), [TimeVaryingElastance](./TimeVaryingElastance.md), [BloodTimeVaryingElastance](./BloodTimeVaryingElastance.md), [HeartValve](./HeartValve.md), [Container](./Container.md) (pericardium), [Mob](./Mob.md) (myocardial oxygen balance), [HeartFunction](./HeartFunction.md) (overload and remodelling) |
| 3. The circulation | [Circulation](./Circulation.md), [BloodVessel](./BloodVessel.md), [Shunts](./Shunts.md), [Pda](./Pda.md), [Orifice](./Orifice.md), [Brain](./Brain.md), [Placenta](./Placenta.md), [Uterus](./Uterus.md), [MaternalPlacenta](./MaternalPlacenta.md), [chd_duct_fo_dependent](./chd_duct_fo_dependent.md) (duct- and foramen-dependent lesions) |
| 4. The lungs and breathing | [Respiration](./Respiration.md), [Breathing](./Breathing.md), [Apnea](./Apnea.md), [Surfactant](./Surfactant.md), [GasCapacitance](./GasCapacitance.md), [Container](./Container.md) (thorax), [Ventilator](./Ventilator.md#airway-events) (airway events) |
| 5. Gas exchange, blood gases and acid–base | [GasExchanger](./GasExchanger.md), [BloodDiffusor](./BloodDiffusor.md), [BloodComposition](./BloodComposition.md), [Blood](./Blood.md), [BloodMixing](./BloodMixing.md), [Lactate](./Lactate.md), [Gas](./Gas.md), [GasComposition](./GasComposition.md), [GasMixing](./GasMixing.md), [Units](./Units.md) |
| 6. Regulation | [Ans](./Ans.md), [AnsAfferent](./AnsAfferent.md), [AnsEfferent](./AnsEfferent.md), [Hormones](./Hormones.md), [Brain](./Brain.md) (cerebral blood flow), [Mob](./Mob.md) (coronary flow) |
| 7. Metabolism, temperature, kidneys and fluids | [Metabolism](./Metabolism.md), [Thermoregulation](./Thermoregulation.md), [Glucose](./Glucose.md), [Kidneys](./Kidneys.md), [Interstitium](./Interstitium.md), [Fluids](./Fluids.md) |
| 8. Drugs | [Drugs](./Drugs.md) |
| 9. Devices | [Ventilator](./Ventilator.md), [Sle6000](./Sle6000.md), [Ecls](./Ecls.md), [Monitor](./Monitor.md), [Resuscitation](./Resuscitation.md) |
| 10. The patients | [MODEL_DEFINITIONS](./MODEL_DEFINITIONS.md) (the patient file and the list of shipped patients), [ModelScaler](./ModelScaler.md) (scaling), [Calibrator](./Calibrator.md) (the closed-loop tuning used while building a patient), [ScenarioAliases](./ScenarioAliases.md) (old patient names) |
| 11. Validation and evidence | [TermNeonateReference](./TermNeonateReference.md), [TermTransitionReference](./TermTransitionReference.md), [TofReference](./TofReference.md), [HlhsReference](./HlhsReference.md), [AdultFemaleReference](./AdultFemaleReference.md), [AdultMaleReference](./AdultMaleReference.md), [PregnancyReference](./PregnancyReference.md), [TESTING](./TESTING.md) (how the probes run) |
| 12. Assumptions and limitations | The "Assumptions and limitations" section of each page above, and the open items at the end of each reference page |

**Pointing a student to a page.** When a student's result depends on a particular mechanism, the
page for that mechanism tells them exactly how it is computed, which parameters control it, and
which published sources it rests on. A useful question in supervision is: *"Which page describes
the part of the model your result depends on, and does your experiment stay within its stated
assumptions?"*
