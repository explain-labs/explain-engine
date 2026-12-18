// Generator: term_neonate_72h -> a healthy human fetus in utero, one lever profile per gestation.
//   24: fetus_24wk - 24+0 weeks, 0.65 kg, not in labour (docs/Fetus24wkReference.md, scripts/reference/fetus_24wk.json)
//   30: fetus_30wk - 30+0 weeks, 1.35 kg (docs/Fetus30wkReference.md); 36: fetus_36wk - 36+0 weeks, 2.7 kg (docs/Fetus36wkReference.md)
//
//   node scripts/_make_fetus.mjs --ga 24|30|36 [--settle 300] [--final 300] [--write | --out FILE] [--set LEVER=value ...]
//   check: node scripts/probe_term_reference.mjs fetus_<ga>wk --ref scripts/reference/fetus_<ga>wk.json [--file FILE]
//
// Why from term_neonate_72h: it is the validated baseline; the fetus shares its physiology and differs by size, maturity
// and the fetal circulation. The fetal transform is the one of the 2026-10 fetal builds (scripts/_make_fetus_validated.mjs,
// git 9386764), re-done on the current engine; their traps (docs/fetal_circulation.md at git 5e0c5c1^):
//   1. the placenta is outside every scaler group, so it is sized by hand (here from the reference blood volumes);
//   2. the placenta is a large low-resistance path in parallel, so the systemic resistance is a weak pressure lever;
//   3. duct and foramen sizes are absolute millimetres.
//
// Pipeline: build term_neonate_72h -> scale to the weight -> size/maturity levers -> fetal transform (placenta + fixed
// maternal pool, shunts, inert lungs, HbF, amniotic environment) -> settle (the baroreflex held at the target pressure) ->
// re-anchor every controller at the fetal resting state (scripts/_reanchor.mjs, as the transition and adult generators)
// -> check the fetal invariants -> save at a sinus-node firing, scaling baked.
//
// Lever values marked "start" are the step-4 starting points (the final fetus_25wk profile of 2026-10-19, adapted to
// 24 wk / 0.65 kg); step 5 replaces them one at a time, each with the author's decision.
import fs from "node:fs";
import { removeSeptum } from "./_septum.mjs";
import { createEngine } from "./_harness.mjs";
import { serializeState } from "./_serialize_state.mjs";
import { calibrateSourceResistance } from "./_source_resistance.mjs";
import * as RA from "./_reanchor.mjs";

const argv = process.argv.slice(2);
const opt = (n, d) => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : d; };
const say = (...a) => process.stderr.write(a.join(" ") + "\n");
const GA = opt("--ga", "24");
const SETTLE = Number(opt("--settle", 300)), FINAL = Number(opt("--final", 300));
const WRITE = argv.includes("--write"), OUT = opt("--out", null);

// the maternal pool: the blood leaving the intervillous space of adult_female_pregnant_24wk (PL_IVS after a 30 s run,
// 2026-11-30). A venous equilibrator: the umbilical vein approaches this blood. Fixed: it does not respond to the fetus.
const MATERNAL_24 = {
  to2: 6.32, tco2: 22.75, temp: 36.97, P50: 26.8, // pO2 51.2, pCO2 34.9, pH 7.40, SO2 85.8 %
  solutes: { na: 136.51, k: 4.198, ca: 1.004, cl: 103.43, lact: 1.0, mg: 0.752, albumin: 38.01, phosphates: 1.167, uma: 5.68, hemoglobin: 7.448, glucose: 4.797 },
};

const PROFILES = {
  24: {
    name: "fetus_24wk",
    title: "FETUS (24 WK, 0.65 KG, IN UTERO)",
    refDoc: "docs/Fetus24wkReference.md",
    diagram: { to2_lo: 2.4, to2_hi: 7.3 }, // oxygen colour window over the fetal range (lower-body venous -> umbilical vein)
    description:
      "Fetus in utero at 24 weeks (0.65 kg), not in labour: the placenta is the gas exchanger against the mother's " +
      "intervillous blood (adult_female_pregnant_24wk), the lungs are fluid-filled, the ductus arteriosus and foramen ovale " +
      "are wide open (right-to-left), fetal haemoglobin, amniotic environment. Validated against docs/Fetus24wkReference.md.",
    maternal: MATERNAL_24,
    L: {
      // --- patient (reference) ---
      WEIGHT: 0.65, HEIGHT: 0.309, // kg, m (Fenton 2013)
      // --- targets the generator steers to (reference) ---
      HR_REF: 145,         // reference: CTG baseline
      MAP: 33,             // reference: mean arterial pressure (the baroreflex holds it while settling)
      PL_BV: 36,           // reference: placental blood 30 % of 120 mL/kg = 36 mL/kg (sets the PL_* volumes)
      // --- circulation (start: fetus_25wk final profile) ---
      SVR: 2.0,            // start: systemic resistances x (ModelScaler scaling layer)
      R_BODY_PL: 1.4,      // agreed 2026-11-30; body AND placenta resistances x together (raises pressure, keeps the body/placenta split)
      FETAL_PVR: 9.5,      // start: raw r_for/r_back x on the pulmonary vessels (fluid-filled, unexpanded lungs)
      PVR: 4.2,            // agreed 2026-11-30 (3.0 x 1.4 with R_BODY_PL): pulmonary resistances x (scaling layer) on top
      CONT_LEFT: 1.0, CONT_RIGHT: 1.0, RELAX: 1.12, // no RV boost: the fetal RV gets fetal walls instead (RV_EL_RATIO)
      HEART_EL_MAX: 4.86,  // start: heart chambers el_max x (scaling layer)
      HEART_DIAST: 16.0,   // heart chambers diastolic curve x, through the el_min scaling layer alone (it scales el_min AND el_k in
                           // HeartChamber's diastolic modulation, and incorporate carries it into el_k). el_min is 0 in every chamber
                           // of the term base, so the curve is el_k alone; the old HEART_EL_MIN lever multiplied zero.
                           // 2026-12-01: was "4.0" written to BOTH the el_min and el_k layers: additive 1+3+3 = 7x while the
                           // generator ran, 16x after incorporate (el_k x4 carried, its own x4 layer never baked). The agreed
                           // sweep (2026-11-30: CVO 482, EDV 2.0/3.1, CVP 1.8) was probed on saved files = 16x, kept here; the
                           // generator now runs on the heart it saves (the 7x/16x jump at incorporate dropped AAR 39.9 -> 35.3)
      ART_EL: 7.14,        // start: large arteries el_base x (implicit aorta)
      VEN_UVOL: 0.85,      // start: VLB/VUB unstressed volume x
      // the fetal RV: walls about as thick as the LV's (Rudolph ch. 8: equal mass and compliance curves at birth, the RV
      // thins only after birth; Pinson 1991). The term base carries a thinned postnatal RV (el_max 0.32, el_k 0.57 x LV).
      RV_EL_RATIO: 0.8,    // agreed 2026-11-30 (equal walls, ~1.5x larger chamber -> lower volume-stiffness, Laplace); RV el_max = x LV el_max (systolic)
      RV_ELK_RATIO: 0.52,  // agreed 2026-11-30 (0.6, then 0.52 once the foramen flap was competent: RV share 55.1); RV el_k = x LV el_k (diastolic)
      RV_UVOL_RATIO: 1.64, // RV u_vol = x LV u_vol (the larger fetal RV chamber; tuned to the reference RV ESV)
      DA_DIAM: 3.76,       // start: fetus_25wk 3.9 x Szpinda 2.45/2.54 mm (a lever: PA = Ao is the target)
      DA_LEN: 7.7,         // start: fetus_25wk 7.9 x (24/25)
      FO_DIAM: 3.3, FO_SEPTUM: 1.66, // start: fetus_25wk x (0.65/0.7)^(1/3)
      FO_SVC_FRACTION: 0.0, // only IVC blood crosses the foramen (preferential streaming)
      FO_LR: 100,          // agreed 2026-11-30: a competent foramen flap (Shunts.fo_lr_factor; engine default 10 left 8.7 % of
                           // the foramen volume flowing L->R at atrial contraction, 100 leaves ~1 %)
      COR_R: 2.99, BRAIN_R: 0.20, UB_R: 2.34, INT_R: 1.64, LS_R: 1.8, // start: bed resistances x
      KID_R: 1.0,          // renal artery (KID_ART, owns the afferent inflow resistor) resistance x
      // BRAIN_R 0.35 -> 0.20 (2026-12-01): at 0.35 the brain autoregulation rested at 0.22 (floor 0.15, almost no dilation reserve); 0.20 rests ~0.9 after reload, CBF unchanged
      CBF_SET: 0.065,      // reference: CBF 100 mL/kg/min x 0.65 kg (L/min)
      // --- placenta (start: fetus_25wk, resistances x0.80 for UV 170 mL/kg/min at MAP 33) ---
      UMB_ART_RES: 1800, PLF_RES: 3990, UMB_VEN_RES: 265,
      PL_R: 0.8,           // agreed 2026-11-30 (placental share 38 %, UV flow 175); all three placental resistances x (umbilical flow / placental share)
      DIF_O2: 0.0003,      // agreed 2026-11-30 (after the PL_MAT lactate fix: UV pO2 42, UA SO2 72); 0.012 left the UV equilibrated with the pool
      DIF_CO2: 0.016,
      // --- metabolism, blood, kidney, environment ---
      VO2_METABOLISM: 3.95, // agreed 2026-11-30: whole-fetus VO2 5.62 (reference 5.6; the myocardium is added by Mob)
      BRAIN_VO2_FRAC: 0.65, // start
      RESP_Q: 0.95,         // reference (ovine)
      GLUCOSE: 4.2,         // reference
      HB_GDL: 12.4,         // reference
      P50: 18.5,            // reference (De Halleux 2002)
      REABS_WATER: 0.833, REABS_NACL: 0.90, // start (fetal urine is reference only); urine/GFR 0.167 ~ fetal sheep 0.14 (Smith & Lumbers 1988)
      // agreed 2026-12-01: the term kidney filtered at the Starling threshold in the fetus (glomerular 26.6 vs Bowman 8 +
      // oncotic 18.5 -> NFP 0.4 mmHg, no filtration 44 % of each beat, GFR 0.22 mL/min/kg); the TGF then pinned the afferent
      // at its 0.5 floor and the urine never met the intake
      ONCOTIC: 14.0,        // plasma oncotic pressure at the reference albumin (mmHg); term cord ~19-21 (Hauch 1995), rises with GA
                            // (Ekblad 1985, Loeb 1983); 24 wk extrapolated (grade C)
      GFR_KG: 1.2,          // target GFR (mL/min/kg), fetal sheep 1.1-1.6 (Robillard 1977, Hill & Lumbers 1988); kf is fitted to it
      P_BOWMAN: 5.0,        // agreed 2026-12-01: Bowman's capsule pressure (mmHg; term 8). Model assumption (grade C, no fetal
                            // measurement): with the saved heart the glomerular pressure is ~23.6, which against 8 + 14 left an NFP of
                            // 1.3 mmHg (kf fitted to 7.7e-6, GFR -75 % per mmHg); 5 restores a working filtration margin
      AMNIOTIC_TEMP: 37.12, // mother 36.97 + 0.15 (amniotic fluid between mother and fetus)
      SETPOINT_TEMP: 37.37, // reference: mother 36.97 + 0.4 (the core rests at the set-point; loss_trim balances)
      H_FLUID: 44,          // agreed 2026-11-30: heat transfer to the amniotic fluid (W/m2/K), sized so the auto-seeded trim is ~0
                            // (at 60 the skin path lost 1.22 W > production 0.89 W and the trim became a hidden heater)
    },
  },
};

// 30 and 36 wk (step 2 of the 30/36 build, 2026-12-01): the 24 wk levers carried over with explicit size and pressure scaling,
// as START values for the step-3/4 tuning. Weight scaling is volume-only and the placenta is in no scaler group, so the 24 wk
// resistances and elastances are absolute values for a 0.65 kg body: R ~ MAP / flow (flow ~ weight x share), E ~ P / V
// (V ~ weight), anatomical sizes ~ weight^(1/3) or the Szpinda duct regression. Targets from docs/Fetus{30,36}wkReference.md.
// the maternal pools: blood leaving the intervillous space (PL_IVS) of adult_female_pregnant_30wk / _36wk after a 30 s run
const MATERNAL_30 = {
  to2: 5.719, tco2: 23.29, temp: 36.95, P50: 26.8, // pO2 43.1, pCO2 36.0, pH 7.39, SO2 78.7 %
  solutes: { na: 136.603, k: 4.237, ca: 1.006, cl: 103.509, lact: 1.0, mg: 0.756, albumin: 36.804, phosphates: 1.185, uma: 5.816, hemoglobin: 7.358, glucose: 4.801 },
};
const MATERNAL_36 = {
  to2: 5.466, tco2: 23.55, temp: 36.97, P50: 26.8, // pO2 39.9, pCO2 37.3, pH 7.38, SO2 73.9 %
  solutes: { na: 136.662, k: 4.251, ca: 1.007, cl: 103.543, lact: 1.0, mg: 0.757, albumin: 36.828, phosphates: 1.193, uma: 5.884, hemoglobin: 7.489, glucose: 4.805 },
};
function lateProfile(ga, t) {
  const b = PROFILES[24].L;
  const kw = b.WEIGHT / t.WEIGHT;              // inverse size: flow ~ weight
  const kp = t.MAP / b.MAP;                    // pressure
  const kl = Math.cbrt(t.WEIGHT / b.WEIGHT);   // linear size
  const szp = (g) => 0.2072 + 0.0935 * g;      // Szpinda duct diameter (mm)
  const hbMmol = t.HB_GDL * 0.6206;
  return {
    name: `fetus_${ga}wk`,
    title: `FETUS (${ga} WK, ${t.WEIGHT} KG, IN UTERO)`,
    refDoc: `docs/Fetus${ga}wkReference.md`,
    diagram: { to2_lo: +(0.31 * hbMmol).toFixed(1), to2_hi: +(0.95 * hbMmol).toFixed(1) }, // the 24 wk window as fractions of Hb
    description:
      `Fetus in utero at ${ga} weeks (${t.WEIGHT} kg), not in labour: the placenta is the gas exchanger against the mother's ` +
      `intervillous blood (adult_female_pregnant_${ga}wk), the lungs are fluid-filled, the ductus arteriosus and foramen ovale ` +
      `are wide open (right-to-left), fetal haemoglobin, amniotic environment. Validated against docs/Fetus${ga}wkReference.md.`,
    maternal: t.maternal,
    L: {
      ...b,
      SVR: b.SVR * kp * kw,                       // body flow ~ weight
      PVR: b.PVR * kp * kw * (13 / t.LUNG_SHARE), // lung share 13 -> 18 %
      PL_R: b.PL_R * kp * kw * (38 / t.PL_SHARE), // placental flow ~ weight x share
      HEART_EL_MAX: b.HEART_EL_MAX * kp * kw,     // E ~ P / V
      HEART_DIAST: b.HEART_DIAST * kw,            // same filling pressures, larger volumes
      ART_EL: b.ART_EL * kp * kw,
      DA_DIAM: b.DA_DIAM * szp(ga) / szp(24),
      DA_LEN: b.DA_LEN * kl, FO_DIAM: b.FO_DIAM * kl, FO_SEPTUM: b.FO_SEPTUM * kl,
      DIF_O2: b.DIF_O2 / kw, DIF_CO2: b.DIF_CO2 / kw, // diffusing capacity ~ placental size
      CBF_SET: 0.1 * t.WEIGHT,                    // 100 mL/kg/min
      H_FLUID: b.H_FLUID * kl,                    // agreed 2026-12-01: heat production ~ mass, skin area ~ mass^(2/3), the core-amniotic
                                                  // difference fixed -> h ~ mass^(1/3) (no placental heat path); trim 30 wk -0.002 W, 36 wk +0.10 W
      ...Object.fromEntries(Object.entries(t).filter(([k]) => !["maternal", "LUNG_SHARE", "PL_SHARE"].includes(k))),
    },
  };
}
// references (agreed 2026-12-01); HEIGHT approximate (body surface only; the Fenton 50th was not available)
PROFILES[30] = lateProfile(30, { maternal: MATERNAL_30, WEIGHT: 1.35, HEIGHT: 0.40, HR_REF: 142, MAP: 39, PL_BV: 30.8, LUNG_SHARE: 18, PL_SHARE: 38,
  HB_GDL: 13.7, P50: 18.6, GLUCOSE: 4.1, AMNIOTIC_TEMP: 37.10, SETPOINT_TEMP: 37.35,
  ONCOTIC: 16.0,   // start: between 14 at 24 wk and the term cord ~19-21 (grade C)
  PL_R: 0.42,      // agreed 2026-12-01: umbilical flow 157 -> 166 mL/kg/min (scaled start 0.455)
  VO2_METABOLISM: 4.21, // agreed 2026-12-01: umbilical-Fick VO2 5.25 -> 5.51 (3.95 at 24 wk gave 5.62: the myocardial share scales differently)
  PVR: 1.415,          // agreed 2026-12-01: x0.82 on the scaled start 1.726: lung share 15.2 -> 18.0, foramen/duct 24/40
  BRAIN_R: 0.135,     // agreed 2026-12-01: brain autoregulation 0.49 -> 1.04 after reload (CBF unchanged)
  RV_UVOL_RATIO: 2.8, // agreed 2026-12-01: RV ESV 0.84 -> ~1.08 mL/kg, EF 68 -> ~62 (a pure volume shift: outputs unchanged)
  DIF_O2: 0.00125, // agreed 2026-12-01: 2x the scaled start (4x 24 wk): UV pO2 34.7 -> 38.9 against the pool's 43, near-equilibrium as Siggaard-Andersen describes at week 30
});
PROFILES[36] = lateProfile(36, { maternal: MATERNAL_36, WEIGHT: 2.7, HEIGHT: 0.47, HR_REF: 139, MAP: 46, PL_BV: 26.2, LUNG_SHARE: 18, PL_SHARE: 25,
  HB_GDL: 14.5, P50: 19.4, GLUCOSE: 3.9, AMNIOTIC_TEMP: 37.12, SETPOINT_TEMP: 37.37,
  ONCOTIC: 18.0,     // start (grade C)
  DIF_O2: 0.0025,       // agreed 2026-12-01: 2x the scaled start: UV pO2 31.6 -> 35.5 against the pool's 39.9 (the gap Siggaard-Andersen describes toward term)
  VO2_METABOLISM: 4.31, // agreed 2026-12-01: umbilical-Fick VO2 5.13 -> 5.50 (as at 30 wk: the myocardial share scales differently)
  RV_UVOL_RATIO: 2.8,   // agreed 2026-12-01 (as 30 wk): RV ESV 0.93 -> 1.17, EF 68 -> 63
  H_FLUID: 80,          // agreed 2026-12-01: the weight^(1/3) rule gives 70.7; the stronger heart and the VO2 correction raised the heat
                        // production (trim +0.43 W at 70.7, +0.14 at 77)
  HEART_DIAST: 2.2,  // agreed 2026-12-01: the size rule (16 / f) left the ventricles too stiff (CVO 373, CVP 6.0); the diastolic curve is
                     // quadratic (P = el_k (V - V0)^2), but 16 / f^2 overshoots (CVO 525): 2.2 = 16 f^-1.4 gives CVO 438, LV SV 1.34, CVP 4.5
});
const P = PROFILES[GA];
if (!P) { say(`--ga ${Object.keys(PROFILES).join("|")}`); process.exit(1); }
const L = { ...P.L };
for (let i = 0; i < argv.length; i++) {
  if (argv[i] !== "--set") continue;
  const [k, v] = argv[i + 1].split("=");
  if (!(k in L)) { say(`unknown lever ${k}; levers: ${Object.keys(L).join(", ")}`); process.exit(1); }
  L[k] = Number(v);
}

// the fetal invariants: each one silently destroys the fetal circulation while the model still builds and runs
function fetalInvariantViolations(M) {
  const bad = [];
  if (M.Placenta.placenta_running !== true) bad.push("Placenta.placenta_running is not true");
  if (M.Placenta.umb_clamped !== false) bad.push("Placenta.umb_clamped is not false");
  if (!(M.Shunts.ips_res >= 1e7)) bad.push(`Shunts.ips_res ${M.Shunts.ips_res}: intrapulmonary shunts open`);
  if (M.Pda.diameter_relative !== 1.0 || M.Pda.diameter_ao_max !== M.Pda.diameter_pa_max) bad.push("the fetal duct must be wide open and unconstricted");
  if (M.AAR_DA.no_flow) bad.push("AAR_DA no_flow");
  if (M.Breathing.is_enabled !== false || M.Breathing.breathing_enabled !== false) bad.push("Breathing is enabled");
  for (const n of ["GASEX_LL", "GASEX_RL"]) if (M[n] && (M[n].dif_o2 !== 0 || M[n].dif_co2 !== 0)) bad.push(`${n} exchanges gas: the fetal lung must be inert`);
  if (M.RAIVCI_RASVC && (M.RAIVCI_RASVC.no_flow !== true || M.RAIVCI_RASVC.mix_flow !== 0)) bad.push("RAIVCI_RASVC is open: the fetal right atrium must stay split");
  if (M.Shunts.fo_svc_fraction !== L.FO_SVC_FRACTION) bad.push("Shunts.fo_svc_fraction changed");
  return bad;
}

// The placenta in the diagram: a device group ("placenta", like the ECLS circuit) in the band below the ring. explain-ui
// shows it while Placenta.placenta_running && !umb_clamped (PLACENTA_DIAGRAM). The umbilical arteries leave the
// descending aorta, the umbilical vein returns to the IVC; the maternal pool sits below, connected by diffusion only.
function addPlacentaDiagram(dd) {
  const label = (size, pos_y) => ({ pos_x: 0, pos_y, size, rotation: 0, color: "#ffffff" });
  const node = (lbl, picto, models, x, y, fixed, lab) => ({
    type: "Compartment", label: lbl, picto, enabled: true, models, dbcFrom: "", dbcTo: "", group: "placenta",
    layout: {
      general: { animatedBy: "vol", z_index: 10, alpha: 1, tinting: true },
      path: { type: "straight", width: 5, color: "#666666" },
      sprite: { color: "#ffffff", pos: { type: "rel", x, y, dgs: 0 }, scale: { x: 1, y: 1 }, anchor: { x: 0.5, y: 0.5 }, rotation: 0, fixed_size: fixed },
      label: lab,
    },
  });
  const conn = (lbl, models, from, to) => ({
    type: "Connector", label: lbl, picto: "container.png", enabled: true, models, dbcFrom: from, dbcTo: to, group: "placenta",
    layout: {
      general: { animatedBy: "flow", z_index: 8, alpha: 1, tinting: true },
      path: { type: "outer", width: 7, color: "#666666", track: 1.6 },
      sprite: { color: "#ffffff", pos: { type: "rel", x: 0, y: 0, dgs: 0 }, scale: { x: 1, y: 2 }, anchor: { x: 0.5, y: 0.5 }, rotation: 0 },
      label: label(10, 0),
    },
  });
  Object.assign(dd.components, {
    PLACENTA: node("PLACENTA", "placenta.png", ["PL_FETAL_CAP", "PL_FETAL_ART", "PL_FETAL_VEN", "PL_UMB_ART", "PL_UMB_VEN"], 0, 1.38, 0.13, label(10, 30)),
    MATERNAL: node("INTERVILLOUS", "container.png", ["PL_MAT"], 0, 1.72, 0.07, label(9, 20)),
    UMB_ART: conn("", ["PL_UMB_ART_PL_FETAL_ART"], "AD", "PLACENTA"),
    UMB_VEN: conn("", ["PL_UMB_VEN_IVCI"], "PLACENTA", "IVCI"),
  });
  for (const [key, at] of [["DA", 0.72], ["FO", 0.75]]) {
    const c = dd.components?.[key];
    if (!c?.layout) continue;
    c.label = key;
    c.layout.label = { ...c.layout.label, visible: true, at, pos_x: 0, pos_y: -10, size: 11 };
  }
}

// the apnoeic-bradycardia reflex (CR_PO2_HR -> Heart.hr_chemo_factor) is gated on by Respiration.unventilated, which is
// true in a fetus; its neonatal range (set 60, min 30 mmHg) would read the normal fetal AA pO2 as asphyxia. Re-range it to
// the fetal resting AA pO2: set = resting (no effect at rest), min = set / 2 (full bradycardia at half the resting pO2)
function anchorFetalBradycardia(ctx, tag) {
  const { M, log } = ctx;
  const cr = M.CR_PO2_HR;
  const { po2 } = RA.avgOver(ctx, 10, () => ({ po2: M[cr.input_model][cr.input_prop] }));
  const b = `${cr.min_value}/${cr.set_value}`;
  cr.set_value = po2; cr.min_value = po2 / 2;
  log.push(`CR_PO2_HR (${tag}): min/set ${b} -> ${cr.min_value.toFixed(2)}/${cr.set_value.toFixed(2)} mmHg (resting AA pO2)`);
}

// ---------------------------------------------------------------------------------------------------------------
const dir = new URL("../model_definitions/", import.meta.url);
const j = JSON.parse(fs.readFileSync(new URL("term_neonate_72h.json", dir), "utf8"));
// build from the source WITHOUT its interventricular septum (undo its baked free-wall split); add the septum
// to the result afterwards with: node scripts/_add_septum.mjs <scenario>
j.model_definition = removeSeptum(j.model_definition);
const eng = await createEngine();
globalThis.__bc = await import("../component_models/BloodComposition.js");
const { enableImplicitAorta } = await import("../helpers/Calibrator.js");
const model = eng.build(j.model_definition);
if (!model?.models) { say("build of term_neonate_72h failed"); process.exit(1); }
const M = model.models;
const log = [];
const ctx = { eng, M, model, log };
eng.calc(60); // the loaded state settles (the Interstitium seeds at 30 s)

// 1. size and maturity
const TERM_W = model._baseline_weight;
eng.scale("weight_scale", L.WEIGHT);
log.push(`size: ${TERM_W} -> ${L.WEIGHT} kg (volume groups x${(L.WEIGHT / TERM_W).toFixed(4)})`);
const sc = model.scaler_config;
const scaleLayer = (names, p, f) => { for (const n of names) if (M[n]) M[n][p] = f; };
scaleLayer(sc.blood_systemic.resistance, "r_factor_scaling_ps", L.SVR * L.R_BODY_PL);
for (const n of ["PAAL", "PAAR", "LL_ART", "RL_ART", "LL_CAP", "RL_CAP"]) if (M[n]) { M[n].r_for *= L.FETAL_PVR; M[n].r_back *= L.FETAL_PVR; }
scaleLayer(sc.blood_pulmonary.resistance, "r_factor_scaling_ps", L.PVR);
for (const n of ["LA", "LV", "RAIVCI", "RASVC", "RV"]) { M[n].el_max_factor_scaling_ps = L.HEART_EL_MAX; M[n].el_min_factor_scaling_ps = L.HEART_DIAST; }
if (L.ART_EL !== 1) {
  enableImplicitAorta(model);
  for (const n of ["AA", "AAR", "AD", "RLB", "RUB", "INT_ART", "KID_ART", "LS_ART", "BR_ART"]) if (M[n]) M[n].el_base_factor_scaling_ps = L.ART_EL;
}
M.Heart.cont_factor_left = L.CONT_LEFT; M.Heart.cont_factor_right = L.CONT_RIGHT;
M.Heart.relax_factor_left = L.RELAX; M.Heart.relax_factor_right = L.RELAX;
M.RV.u_vol = M.LV.u_vol * L.RV_UVOL_RATIO;
M.RV.el_max = M.LV.el_max * L.RV_EL_RATIO; M.RV.el_k = M.LV.el_k * L.RV_ELK_RATIO;
for (const n of ["VLB", "VUB"]) if (M[n]) M[n].u_vol *= L.VEN_UVOL;
const bed = (names, f) => { for (const n of names) if (M[n]) { M[n].r_for *= f; M[n].r_back *= f; } };
bed(["BR_ART", "BR_CAP", "BR_VEN"], L.BRAIN_R); bed(["INT_ART", "INT_CAP", "INT_VEN"], L.INT_R); bed(["LS_ART", "LS_CAP", "LS_VEN"], L.LS_R);
bed(["RUB"], L.UB_R); bed(["AA_COR"], L.COR_R); bed(["KID_ART"], L.KID_R);
log.push(`circulation: SVR x${L.SVR} (body+placenta x${L.R_BODY_PL}), PVR raw x${L.FETAL_PVR} then x${L.PVR}; heart el_max x${L.HEART_EL_MAX} diastolic (el_min layer) x${L.HEART_DIAST}, cont L/R ${L.CONT_LEFT}/${L.CONT_RIGHT}, relax ${L.RELAX}; arteries x${L.ART_EL}; RV el_max ${L.RV_EL_RATIO} / el_k ${L.RV_ELK_RATIO} / u_vol ${L.RV_UVOL_RATIO} x LV; VLB/VUB u_vol x${L.VEN_UVOL}`);
log.push(`beds: brain x${L.BRAIN_R}, kidney artery x${L.KID_R}, upper body x${L.UB_R}, gut x${L.INT_R}, liver/spleen x${L.LS_R}, coronary x${L.COR_R}`);

// 2. the fetal transform
// 2a. placenta: running, cord patent, sized by hand to the reference placental blood volume
const PL_FETAL = ["PL_UMB_ART", "PL_FETAL_ART", "PL_FETAL_CAP", "PL_FETAL_VEN", "PL_UMB_VEN"];
const plNow = PL_FETAL.reduce((s, n) => s + M[n].vol, 0);
const plF = (L.PL_BV * L.WEIGHT / 1000) / plNow;
for (const n of PL_FETAL) { M[n].vol *= plF; M[n].u_vol *= plF; }
const PL = M.Placenta;
Object.assign(PL, { placenta_running: true, umb_clamped: false, umb_art_res: L.UMB_ART_RES * L.R_BODY_PL * L.PL_R, umb_ven_res: L.UMB_VEN_RES * L.R_BODY_PL * L.PL_R, plf_res: L.PLF_RES * L.R_BODY_PL * L.PL_R,
  dif_o2: L.DIF_O2, dif_co2: L.DIF_CO2, mat_to2: P.maternal.to2, mat_tco2: P.maternal.tco2 });
// the maternal pool: the mother's blood (her Hb, P50, plasma chemistry, temperature)
const MAT = M.PL_MAT;
Object.assign(MAT.solutes, P.maternal.solutes);
MAT.P50_0 = P.maternal.P50; MAT.temp = P.maternal.temp; MAT.to2 = P.maternal.to2; MAT.tco2 = P.maternal.tco2;
log.push(`placenta: PL_* volumes x${plF.toFixed(3)} (${(plNow * 1000).toFixed(1)} -> ${(L.PL_BV * L.WEIGHT).toFixed(1)} mL); umb_art ${L.UMB_ART_RES}, plf ${L.PLF_RES}, umb_ven ${L.UMB_VEN_RES}; dif o2/co2 ${L.DIF_O2}/${L.DIF_CO2}; maternal pool = adult_female_pregnant_${GA}wk intervillous outflow (to2 ${P.maternal.to2}, tco2 ${P.maternal.tco2}, Hb ${P.maternal.solutes.hemoglobin}, P50 ${P.maternal.P50})`);
// 2b. shunts: the duct wide open and unconstricted (both ends the same diameter), the foramen, the split right atrium
Object.assign(M.Pda, { diameter_ao_max: L.DA_DIAM, diameter_pa_max: L.DA_DIAM, diameter_relative: 1.0, length: L.DA_LEN });
M.AAR_DA.no_flow = false;
Object.assign(M.Shunts, { fo_lr_factor: L.FO_LR, diameter_fo: L.FO_DIAM, atrial_septal_width: L.FO_SEPTUM, fo_svc_fraction: L.FO_SVC_FRACTION, ips_res: 1e8 });
Object.assign(M.RAIVCI_RASVC, { no_flow: true, no_back_flow: true, mix_flow: 0 });
log.push(`shunts: duct ${L.DA_DIAM} mm x ${L.DA_LEN} mm wide open; foramen ${L.FO_DIAM} mm (septum ${L.FO_SEPTUM}, SVC share ${L.FO_SVC_FRACTION}); intrapulmonary shunts closed; right atrium split`);
// 2c. inert, fluid-filled lungs: no breathing, no alveolar exchange
M.Breathing.is_enabled = false; M.Breathing.breathing_enabled = false;
for (const n of ["GASEX_LL", "GASEX_RL"]) { M[n].dif_o2 = 0; M[n].dif_co2 = 0; }
if (M.Ventilator) M.Ventilator.is_enabled = false;
// 2d. fetal blood: Hb, P50 (HbF) and glucose in every fetal compartment; the maternal pool keeps the mother's
const fetalBlood = Object.entries(M).filter(([n, m]) => m?.solutes && m !== M.Blood && !/^(PL_MAT$|UT|MP|URINE$|ECLS)/.test(n)).map(([, m]) => m);
const hbOld = M.Blood.solutes.hemoglobin, hbNew = L.HB_GDL / 1.611;
M.Blood.set_solute("hemoglobin", hbNew);
for (const m of fetalBlood) if (typeof m.to2 === "number") m.to2 *= hbNew / hbOld;
M.Blood.set_P50(L.P50);
M.Blood.solutes.glucose = L.GLUCOSE;
for (const m of fetalBlood) if (typeof m.solutes.glucose === "number") m.solutes.glucose = L.GLUCOSE;
M.Glucose.glucose_setpoint = L.GLUCOSE; M.Glucose.glucose_default = L.GLUCOSE;
Object.assign(MAT.solutes, P.maternal.solutes); MAT.P50_0 = P.maternal.P50; // set_solute / set_P50 reach the pool too
M.Blood.calibrate_viscosity_ref();
log.push(`blood: Hb ${L.HB_GDL} g/dL, P50 ${L.P50}, glucose ${L.GLUCOSE}`);
// 2e. metabolism, kidney
M.Metabolism.vo2 = L.VO2_METABOLISM; M.Metabolism.resp_q = L.RESP_Q;
const fr = M.Metabolism.metabolic_active_models, brOld = fr.BR_CAP;
for (const n of Object.keys(fr)) fr[n] = n === "BR_CAP" ? L.BRAIN_VO2_FRAC : fr[n] * (1 - L.BRAIN_VO2_FRAC) / (1 - brOld);
const K = M.Kidneys;
K.reabsorption_fraction = L.REABS_WATER; K.reabsorption_fractions.na = L.REABS_NACL; K.reabsorption_fractions.cl = L.REABS_NACL;
K.oncotic_base = L.ONCOTIC; K.p_bowman = L.P_BOWMAN;
log.push(`metabolism: vo2 ${L.VO2_METABOLISM}, resp_q ${L.RESP_Q}, brain share ${L.BRAIN_VO2_FRAC}; kidney water ${L.REABS_WATER}, NaCl ${L.REABS_NACL}, oncotic ${L.ONCOTIC}, Bowman ${L.P_BOWMAN}`);
// 2f. amniotic environment: no evaporation, no respiratory loss, no brown fat; heat leaves through the skin into the
// amniotic fluid (MODEL LIMITATION: in the fetus ~85 % leaves through the placenta, which carries no heat here)
Object.assign(M.Thermoregulation, { env_temp: L.AMNIOTIC_TEMP, radiant_temp: null, rel_humidity: 1.0, respiratory_heat_loss: false,
  h_convective: L.H_FLUID, setpoint_temp: L.SETPOINT_TEMP, bat_gain: 0.0, loss_trim_seeded: false, _warmup_counter: 0.0 });
// the core only resets to the set-point at the init of a fresh build: the term base is a saved state, so its core
// (~37.0) stayed and the re-seeded trim balanced there (36.99, not 37.37). Start the core and the blood at the set-point.
M.Thermoregulation.core_temp = L.SETPOINT_TEMP;
M.Blood.set_perfusion_target(L.SETPOINT_TEMP);
for (const m of fetalBlood) if (typeof m.temp === "number") m.temp = L.SETPOINT_TEMP;
log.push(`environment: amniotic ${L.AMNIOTIC_TEMP} degC, h ${L.H_FLUID}, set-point ${L.SETPOINT_TEMP}, no brown fat, no evaporation`);
// 2g. heart rate, brain
M.Heart.heart_rate_ref = L.HR_REF;
M.Brain.cbf_setpoint = L.CBF_SET;
model.weight = L.WEIGHT; model.height = L.HEIGHT; model.gestational_age = Number(GA); model.age = 0;
// the interstitium keeps the volume it was seeded with (isf_volume_per_kg x the term weight: 1.276 L = 1963 mL/kg for
// 0.65 kg); the weight scaling never touches it. Re-seed it at the fetal weight (concentrations kept).
{
  const I = M.Interstitium, b = I.isf_volume;
  I.isf_volume = I.isf_volume_per_kg * L.WEIGHT; I.isf_volume_rest = I.isf_volume;
  log.push(`Interstitium isf_volume ${(b * 1000).toFixed(0)} -> ${(I.isf_volume * 1000).toFixed(0)} mL (${I.isf_volume_per_kg} L/kg x ${L.WEIGHT} kg)`);
}

// kidney: fit the filtration coefficient so GFR = L.GFR_KG at the current state (kf has no scaling layer use: bake it)
function fitKf(tag) {
  for (let i = 0; i < 4; i++) {
    const { gfr } = RA.avgOver(ctx, 10, () => ({ gfr: K.gfr }));
    const g = gfr / model.weight, f = L.GFR_KG / Math.max(g, 1e-3);
    if (Math.abs(f - 1) < 0.02) break;
    K.kf *= Math.min(Math.max(f, 0.25), 4);
    log.push(`kidney kf fit (${tag}): GFR ${g.toFixed(3)} mL/min/kg -> kf ${K.kf.toExponential(3)}`);
  }
}
// kidney re-anchor with the myogenic window kept in its term shape (25/65 around 40.9) around the new set-point, like
// BR_MAP below: left at 25/65 around a fetal set of ~29 the low edge sat 4 mmHg away and the pulse clipped against it
const MYO_SHAPE = { lo: K.myogenic_p_min / K.myogenic_p_set, hi: K.myogenic_p_max / K.myogenic_p_set };
function reanchorKidneyScaled() {
  RA.reanchorKidney(ctx);
  K.myogenic_p_min = K.myogenic_p_set * MYO_SHAPE.lo; K.myogenic_p_max = K.myogenic_p_set * MYO_SHAPE.hi;
  log.push(`Kidneys myogenic window -> ${K.myogenic_p_min.toFixed(1)}/${K.myogenic_p_set.toFixed(1)}/${K.myogenic_p_max.toFixed(1)}`);
}
// the baroreflex window follows its set-point when a re-anchor moves it (same shape as the initial re-range)
function reanchorBaroreflexScaled() {
  const B = M.BR_MAP, s0 = B.set_value;
  RA.reanchorBaroreflex(ctx);
  const f = B.set_value / s0; B.min_value *= f; B.max_value *= f;
  log.push(`BR_MAP window x${f.toFixed(3)} with the set-point -> ${B.min_value.toFixed(1)}/${B.set_value.toFixed(1)}/${B.max_value.toFixed(1)}`);
}

// 3. settle with the baroreflex held at the target pressure (re-applied as the waveform gap moves)
const holdMap = () => {
  const mm = M.Monitor?.minmax;
  const gap = Number.isFinite(mm?.abp_pre_pres_mean_int) && Number.isFinite(mm?.abp_pre_pres_mean) ? mm.abp_pre_pres_mean_int - mm.abp_pre_pres_mean : 0;
  M.BR_MAP.set_value = L.MAP + gap;
};
eng.calc(30);
// the term set-points read the normal fetus as sick: Hormones volume_setpoint 0.30 L (term blood volume) vs ~0.05 L ->
// catecholamines (hr_cat_factor 1.6, HR ~205); CR_PO2 set 72 vs AA ~34 mmHg; brain o2_ref 9.6 vs ~6.2 mmol/L (autoreg at
// its floor); kidney myogenic set 41 vs ~31 mmHg. Settled under that drive, the baroreflex re-anchor then caught the
// pressure after the drive was removed (~30, not 33). Anchor them at the fetal state before the settle.
RA.reanchorChemoreflex(ctx);
RA.reanchorBrain(ctx);
RA.reanchorHormonesGlucose(ctx);
fitKf("before settle");
reanchorKidneyScaled();
RA.reanchorMaintenance(ctx); // intake = urine before the settle too: with filtration restored the urine (~12 mL/kg/h) against
                             // the term intake (1.35) concentrated the blood during the settle (MAP 39 against 33)
anchorFetalBradycardia(ctx, "before settle");
// the baroreflex keeps the neonatal shape scaled to the fetal pressure: min 25 / set 60.6 / max 100 is nearly symmetric
// (35 below, 39 above); left at 25/100 around a fetal set of ~36 the low side is ~6x steeper than the high side, so the
// pulsatile input reads "too low" at the target mean and the re-anchor folds a standing HR/tone push into the base
{
  const B = M.BR_MAP, f = L.MAP / B.set_value, b = `${B.min_value}/${B.set_value}/${B.max_value}`;
  B.min_value *= f; B.max_value *= f; B.set_value = L.MAP;
  log.push(`BR_MAP min/set/max ${b} -> ${B.min_value.toFixed(1)}/${B.set_value.toFixed(1)}/${B.max_value.toFixed(1)} (neonatal shape x${f.toFixed(3)})`);
}
RA.reseedInterstitium(ctx);
for (let t = 0; t < SETTLE; t += 60) { holdMap(); eng.calc(Math.min(60, SETTLE - t)); }
const pre = RA.avgOver(ctx, 10, () => ({ hr: M.Monitor.heart_rate, map: M.AA.pres, efhr: M.EF_HR.effector, efsvr: M.EF_SVR.effector, efh: M.EF_HEART.effector, ar: M.Brain.autoreg_factor ?? NaN }));
log.push(`after settle: HR ${pre.hr.toFixed(1)}, MAP ${pre.map.toFixed(1)}; baroreflex effectors HR ${pre.efhr.toFixed(3)} SVR ${pre.efsvr.toFixed(3)} heart ${pre.efh.toFixed(3)}; brain autoreg ${pre.ar.toFixed(3)}`);

// 4. re-anchor every controller at the fetal resting state
RA.reanchorChemoreflex(ctx);
RA.reanchorHormonesGlucose(ctx);
reanchorKidneyScaled();
RA.reseedLactateThermo(ctx);
RA.reseedInterstitium(ctx);
eng.calc(60);
RA.reanchorMaintenance(ctx); // intake = resting urine: stands in for the placental water supply
reanchorBaroreflexScaled();
eng.calc(60);
RA.reanchorChemoreflex(ctx);
anchorFetalBradycardia(ctx, "at rest");
RA.reanchorBrain(ctx);
RA.relearnHeartFunction(ctx);
eng.calc(FINAL);
// the last anchoring at the true end: the final settle and the heart-function relearning moved the state after the
// baroreflex was anchored (EF_HR 0.96 at the fold -> 1.08 at the end; urine 7.1 -> ~1 mL/kg/h against an intake set to
// 7.1, so the blood diluted ~0.3 %/10 min after load). Re-anchor the baroreflex there (no HR/MAP nudge: postFoldCorrection targets the raw
// AA mean, not the Monitor MAP the generator holds), then intake = resting urine and the brain references.
// Kidney first (kf to the GFR target, then its set-points; it changes the volume balance and a little the pressure), then
// the baroreflex at that state, then intake = the settled urine (measured 300 s after the kidney anchor: at 180 s the
// afferent was still moving and the intake came out 11.3 against a reload urine of 10.4, BV +0.5 %/10 min).
fitKf("end");
reanchorKidneyScaled();
eng.calc(120);
reanchorBaroreflexScaled();
eng.calc(180);
RA.reanchorMaintenance(ctx);
RA.reanchorBrain(ctx);
RA.reseedInterstitium(ctx);
// re-fit the ventricular source resistance at this gestation: ModelScaler's weight scaling keeps the
// coefficient dimensionally right but not the FRACTION, because peak outflow per kg is not constant
// across development (scaled 8.27e-3 vs re-fit 6.82e-3 at 24 wk, 21 % apart)
calibrateSourceResistance(eng, model, { log });
eng.calc(60);
RA.advanceToSinusFiring(ctx);
eng.scale("incorporate", 1);

// end state, to compare with the saved file after a reload (the controllers must rest where the generator left them)
{
  const bvol = () => Object.values(M).filter((m) => m?.solutes && typeof m.vol === "number" && !m.fixed_composition && m.blood_pool !== false && m.model_type !== "Blood").reduce((t, m) => t + m.vol, 0) * 1000;
  const e = RA.avgOver(ctx, 10, () => ({ efhr: M.EF_HR.effector, efsvr: M.EF_SVR.effector, ar: M.Brain.autoreg_factor, cat: M.Heart.hr_cat_factor, chemo: M.Heart.hr_chemo_factor, tmp: M.Heart.hr_temp_factor,
    urine: M.Kidneys.urine_flow * 60 / model.weight, na: M.AA.solutes.na, bv: bvol(), aff: M.Kidneys.afferent_factor, tgf: M.Kidneys.tgf_factor, gfr: M.Kidneys.gfr }));
  log.push(`end state: EF_HR ${e.efhr.toFixed(3)} EF_SVR ${e.efsvr.toFixed(3)} brain autoreg ${e.ar.toFixed(3)} | HR factors cat ${e.cat.toFixed(3)} chemo ${e.chemo.toFixed(3)} temp ${e.tmp.toFixed(3)} | urine ${e.urine.toFixed(3)} vs intake ${M.Fluids.maintenance_rate.toFixed(3)} mL/kg/h | kidney aff ${e.aff.toFixed(3)} tgf ${e.tgf.toFixed(3)} gfr ${e.gfr.toFixed(4)} | Na ${e.na.toFixed(2)} BV ${e.bv.toFixed(2)} mL`);
}
const bad = fetalInvariantViolations(M);
if (bad.length) { say("fetal invariants violated:\n  " + bad.join("\n  ")); process.exit(1); }
log.forEach((l) => say("  " + l));
const post = RA.avgOver(ctx, 10, () => ({ hr: M.Monitor.heart_rate, map: M.AA.pres, core: M.Thermoregulation.core_temp, trim: M.Thermoregulation.loss_trim, ar: M.Brain.autoreg_factor ?? NaN }));
say(`${P.name}: after ${SETTLE}+${FINAL} s HR ${post.hr.toFixed(1)}, MAP ${post.map.toFixed(1)}, core ${post.core.toFixed(2)}, heat loss_trim ${post.trim.toFixed(3)} W, brain autoreg ${post.ar.toFixed(3)}`);

// 5. write
model.name = P.name; model.description = P.description;
j.name = P.name; j.description = P.description;
j.provenance = "script-generated";
j.provenance_note = `generated from term_neonate_72h by scripts/_make_fetus.mjs --ga ${GA}; reference set ${P.refDoc}`;
const dd = j.diagram_definition;
addPlacentaDiagram(dd);
Object.assign(dd.settings, P.diagram);
if (dd.components.TITLE) dd.components.TITLE.label = P.title;
// refresh the computed gas read-outs of every blood compartment that carries them: Blood only re-solves AA, AD, IVCI, SVC,
// RAIVCI, RASVC and PA, so the rest kept what the term base saved (AAR pO2 110 / SO2 98, COR 0 / 0, the idle ECLS tubing).
// The solver brackets pH and pO2 around the compartment's previous values (prev_ph / prev_po2), so from a term start one
// call stops at the bracket edge (AAR came out 30.8 / pH 7.300 against AD 28.4 / 7.354 at the same content): iterate.
{
  const { calc_blood_composition } = await import("../component_models/BloodComposition.js");
  let n = 0, worst = 0;
  for (const c of Object.values(M)) {
    if (typeof c?.so2 !== "number" || typeof c.to2 !== "number" || !c.solutes || c.fixed_composition) continue;
    let it = 0, d = 1;
    for (; it < 50 && d > 1e-5; it++) {
      const ph0 = c.ph, po0 = c.po2;
      c._bc_cache_initialized = false; calc_blood_composition(c);
      d = Math.max(Math.abs(c.ph - ph0), Math.abs(c.po2 - po0) / 100);
    }
    n++; worst = Math.max(worst, it);
  }
  log.push(`gas read-outs refreshed in ${n} compartments (at most ${worst} solver passes)`); say("  " + log.at(-1));
}
j.model_definition = serializeState(model);
j.model_definition._baseline_weight = L.WEIGHT;
const text = JSON.stringify(j, null, 2);
JSON.parse(text);
if (WRITE) {
  fs.writeFileSync(new URL(`${P.name}.json`, dir), text);
  const idxUrl = new URL("index.json", dir);
  const idx = JSON.parse(fs.readFileSync(idxUrl, "utf8"));
  if (!idx.includes(P.name)) { idx.push(P.name); fs.writeFileSync(idxUrl, JSON.stringify(idx, null, 2) + "\n"); }
  say(`wrote model_definitions/${P.name}.json`);
} else if (OUT) { fs.writeFileSync(OUT, text); say(`wrote ${OUT}`); }
else say("dry run (pass --write or --out FILE)");
