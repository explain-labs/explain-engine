// Build the two left-aortic-arch-obstruction neonates from the calibrated term_neonate_72h baseline:
//
//   coarctation  critical juxtaductal coarctation of the aorta. A severely narrowed but still PATENT
//                aortic isthmus. Intact atrial and ventricular septum.
//   iaa          interrupted aortic arch (type B) with a ventricular septal defect. The arch is
//                discontinuous: no antegrade flow at all reaches the descending aorta.
//
// Both make the LOWER body duct-dependent. The upper body (head and arms, off the ascending aorta AA)
// is perfused antegrade by the left ventricle; everything below the duct - gut, kidneys, legs, off the
// descending aorta AD - depends on the ductus arteriosus delivering pulmonary-artery blood
// right-to-left into the descending aorta. The duct is held open on prostaglandin E1.
//
// THE POINT OF THESE PATIENTS (see docs/CoarctationReference.md)
// --------------------------------------------------------------
// With the duct WIDE OPEN the lesion is nearly invisible: the duct bypasses the narrowing, so the
// pre- and post-ductal pressures equalise (Rudolph Fig. 12.4: a 3 mmHg mean gradient) and the
// saturations are the same above and below (Zou, n=133: 95.2 vs 94.5, no significant difference
// between any of the four limbs - four in five of these babies pass pulse-oximetry screening).
// The lesion declares itself only as the duct constricts. So the scenario ships in the deceptively
// stable state, and DUCT DIAMETER is the lever that walks it along the clinical spectrum:
//
//   Pda.diameter_relative          state            arm-leg systolic gradient
//   as shipped                     wide on PGE1     ~0-5 mmHg      (Rudolph Fig. 12.4)
//   x0.3                           restricted       ~28 mmHg       (Hysko 2023, n=26 on PGE1)
//   0                              closed           peaks, then NARROWS as the LV fails
//
// The probe runs exactly that sweep:
//   node scripts/probe_term_reference.mjs coarctation --ref scripts/reference/coarctation.json
//   node scripts/probe_coarc.mjs coarctation
//
// ENGINE WIRING (JSON-only, no engine code change; both facts cost time the first time round)
// --------------------------------------------------------------------------------------------
//  1. The duct is normally wired AAR -> PA, but for these lesions it must join the DESCENDING aorta,
//     so the Pda's resistor is re-pointed: Pda.components.AAR_DA.comp_from = "AD" (PA <-> AD). The Pda
//     model drives whatever endpoints its resistor names. This is what keeps the duct desaturating
//     only the lower body. It must be done in the DEFINITION, before build(), because comp_from is
//     resolved into a reference during init_model.
//  2. The isthmus lever is Circulation.components.AD.r_for, NOT AAR_AD.r_for: the AD BloodVessel
//     adopts its same-named input resistor and overwrites r_for with AD.r_for_eff every step, so a
//     direct edit to the resistor is wiped. Interruption is AD.no_flow = true, which propagates the
//     same way. Both can be set on the LIVE model (unlike the duct re-point).
//
// What is deliberately NOT done: the left ventricle is left exactly as the term baby's. A normal
// neonatal LV meeting a sudden afterload is the physiology of this lesion ("the neonatal myocardium
// is very sensitive to rapid increases in afterload" - Rudolph), so whatever HeartFunction's load
// term does to it is a result, not something to calibrate away. Contrast _make_tof.mjs / _make_hlhs.mjs,
// where the RV has carried systemic pressure since fetal life and its wall had to be thickened.
//
//   node scripts/_make_coarc.mjs <coarctation|iaa|--all> [--isthmus R] [--duct MM] [--duct-rel F]
//                                [--pge1 D] [--vsd MM] [--seconds S] [--write | --out DIR]
//                                [--diagram-only]
//
// --write writes model_definitions/<key>.json and adds it to index.json; --out writes DIR/<key>.json
// (a prototype); neither = dry run. Afterwards add the interventricular septum back:
//   node scripts/_add_septum.mjs <key>

import fs from "node:fs";
import { removeSeptum } from "./_septum.mjs";
import { createEngine } from "./_harness.mjs";
import { serializeState } from "./_serialize_state.mjs";
import { calibrateSourceResistance } from "./_source_resistance.mjs";
import { SHUNT_STYLE, narrowConnector, hideConnectors, addVsdConnector, simplifyDiagram } from "./_diagram.mjs";

const argv = process.argv.slice(2);
const opt = (n, d) => { const i = argv.indexOf(n); return i >= 0 && argv[i + 1] !== undefined ? argv[i + 1] : d; };
const flag = (n) => argv.includes(n);

// ---- per-variant lever table -------------------------------------------------------------------------
// isthmus: AD.r_for in mmHg*s/L. The term baseline is ~28.6; the value here is the whole point of the
// calibration, and is swept against the reference set's gradient rows (see the header).
const COARC = {
  coarctation: {
    // AD.r_for with the duct WIDE OPEN and the shelf therefore relaxed. The Coarctation model adds the
    // Poiseuille penalty on top as the ductal tissue constricts, so this is the loose end of the range.
    isthmus: Number(opt("--isthmus", 120)),
    interrupted: false,
    shelf: { // the juxtaductal shelf, driven by duct patency (component_models/Coarctation.js)
      diameter_open: Number(opt("--isthmus-open", 4.6)), // EFFECTIVE hydraulic lumen, not the 1.9 mm
      // anatomic diameter Hysko measured by echo: the model has no pressure recovery, so a true 1.9 mm
      // orifice would cost ~27 mmHg at rest. See the calibration note in docs/Coarctation.md.
      diameter_closed: Number(opt("--isthmus-closed", 1.3)),
      shelf_exponent: Number(opt("--shelf-exp", 1.0)),
      discharge_coeff: Number(opt("--shelf-cd", 0.8)),
    },
    vsd: Number(opt("--vsd", 0)), // intact ventricular septum
    isthmus_d: 1.9, // mm, the echo diameter this resistance stands for (Hysko, n=26) - sets the Doppler site
    title: "CRITICAL COARCTATION OF THE AORTA (PGE1)",
    desc:
      "Term neonate (3.5 kg, 72 h) with a critical juxtaductal coarctation of the aorta: a severely " +
      "narrowed but patent aortic isthmus, with the ductus arteriosus held open on prostaglandin E1. " +
      "The lower body - gut, kidneys and legs - is perfused by a trickle through the isthmus plus " +
      "right-to-left ductal flow into the descending aorta. While the duct is wide the pressures and " +
      "saturations are nearly normal and the lesion is easily missed; it declares itself as the duct " +
      "closes, with upper-body hypertension, absent femoral pulses and circulatory collapse.",
  },
  iaa: {
    isthmus: null,
    shelf: null, // nothing to narrow: the arch is already discontinuous
    interrupted: true, // AD.no_flow: no antegrade flow at all
    vsd: Number(opt("--vsd", 6)), // non-restrictive; present in over 90 % of interrupted arches
    // In an interrupted arch the duct IS the descending aorta - every drop the lower body gets passes
    // through it - so it is far wider than the duct of a coarctation. Measured: it drops only 0.7 mmHg
    // at this flow, and widening it to 8 or 10 mm changes nothing, so the duct is not what limits lower-
    // body perfusion. PULMONARY ARTERY PRESSURE is. Because the arch is interrupted, the upper and lower
    // body are two separate circulations: the lower body is perfused at whatever pressure the RIGHT
    // ventricle sustains, and that is set by how much of its output runs off into the lungs in diastole.
    // At the term baby's PVR the lungs took 315 mL/kg/min and the lower body only 71 (against 110 in the
    // healthy term baby), with a descending aortic mean of 44 against an ascending 56 - contradicting
    // Rudolph, who says that while the duct is widely patent "pulses in the lower extremities are
    // palpable and no blood pressure difference is noted between the arms and legs". x2.0 restores lower-
    // body flow to 84 and the descending mean to 49. This is Rudolph's own mechanism (a large systemic-
    // to-pulmonary communication impedes the normal decline of pulmonary vascular resistance), and it is
    // why the first build's x1.0 was wrong: this patient has a 6 mm VSD AND a wide duct, so it should
    // hold PVR up MORE than the coarctation patient (x1.5), not less.
    // The cost, measured: the saturation split widens (12.3 -> 15.2) because less pulmonary flow returns
    // less oxygenated blood. That is accepted - see the spo2_split row in scripts/reference/iaa.json for
    // why the split's target is the weakly held number and the lower-body pressure is not.
    duct_mm: Number(opt("--duct", 6.0)),
    pvr: Number(opt("--pvr", 2.0)),
    isthmus_d: null,
    // Subvalvar left ventricular outflow obstruction, characteristic of type B: the posterior-malalignment
    // VSD pushes the outlet septum into the LV outflow tract. It is not decoration - it is what sends left
    // ventricular blood through the defect into the pulmonary artery and thence the duct, which is what
    // keeps the lower body's saturation up at all.
    // CORRECTION: an earlier version of this comment claimed the lower body can be BETTER saturated than
    // the upper, citing Rudolph Fig. 12.7. That is the wrong lesion. Rudolph attributes a descending aorta
    // more saturated than the ascending to aortopulmonary transposition or Taussig-Bing with arch
    // interruption, and to double-outlet right ventricle - where venous blood reaches the ASCENDING aorta.
    // For plain type B he says the opposite: "in type B interruption both arms will have higher oxygen
    // saturations". The one way the split vanishes in this lesion is anatomical rather than haemodynamic -
    // "if the right subclavian artery has an anomalous origin from the descending aorta, the saturation
    // will be the same as in the legs" - i.e. the right arm is post-ductal too. This model wires sao2_pre
    // to the ascending aorta, so it represents type B WITHOUT an aberrant right subclavian, and a visible
    // split is the correct answer for that anatomy.
    // Geva 1993 measured an LVOT area of 0.64 +/- 0.25 cm2/m2 where obstruction developed against
    // 1.70 +/- 1.01 normal; an area ratio of 0.38 is a diameter ratio of about 0.6.
    lvoto: Number(opt("--lvoto", 0.6)), // multiplier on the aortic valve diameter
    title: "INTERRUPTED AORTIC ARCH (PGE1)",
    desc:
      "Term neonate (3.5 kg, 72 h) with an interrupted aortic arch: the arch is discontinuous, so the " +
      "descending aorta and the entire lower body are perfused exclusively right-to-left through the " +
      "ductus arteriosus, held open on prostaglandin E1, with a non-restrictive ventricular septal " +
      "defect. The defect streams left-ventricular blood into the pulmonary artery and thence the duct, " +
      "which is what keeps the lower body's saturation up, but the legs still read lower than the right " +
      "arm: this build is type B without an aberrant right subclavian. A duct-dependent systemic " +
      "lesion, strongly associated with 22q11 deletion, that collapses into shock as the duct closes.",
  },
};

// Pulmonary arteriolar resistance multiplier. NOT cosmetic: it is what makes the lower body
// duct-DEPENDENT. With the healthy 72 h PVR the pulmonary artery sits below the descending aorta, so a
// wide duct runs the wrong way (aorta -> PA), stealing from the lower body instead of supplying it, and
// closing the duct then makes the baby BETTER. A large systemic-to-pulmonary communication holds the
// pulmonary resistance up ("the presence of a large systemic-to-pulmonary communication impedes the
// normal decline of pulmonary vascular resistance", Rudolph ch. 12), which lifts PA pressure to systemic
// and reverses the duct. Same lever and same reason as _make_hlhs.mjs.
const PVR_VESSELS = ["PAAL", "PAAR", "LL_ART", "RL_ART", "LL_CAP", "RL_CAP"];

const CFG = {
  pvr: Number(opt("--pvr", 1.5)),
  // In these lesions the right ventricle supplies the lower body through the duct as well as the lungs,
  // as it did before birth, so it never involutes. Without the wall fix HeartFunction reads the systemic
  // pressure it works against as afterload mismatch and depresses it (the same trap as _make_tof.mjs and
  // _make_hlhs.mjs). el_max is left at 1.0 by default: unlike HLHS this ventricle is not the ONLY pump.
  rv_wall: opt("--rv-wall", "1") !== "0",
  rv_emax: Number(opt("--rv-emax", 1.0)),
  duct_mm: Number(opt("--duct", 2.0)), // the duct's anatomic maximum at both ends (mm)
  duct_rel: Number(opt("--duct-rel", 0.5)), // its own closing tendency; PGE1 opens it the rest of the way
  pge1: Number(opt("--pge1", 0.02)), // mcg/kg/min
  age_days: 3, // 72 h
};
const SECONDS = Number(opt("--seconds", 300));
const WRITE = flag("--write");
const OUT = opt("--out", null);
const DIAGRAM_ONLY = flag("--diagram-only");
const dir = new URL("../model_definitions/", import.meta.url);
const say = (...a) => process.stderr.write(a.join(" ") + "\n");

const keys = flag("--all") ? Object.keys(COARC) : argv.filter((a) => !a.startsWith("-") && COARC[a]);
if (keys.length === 0) {
  say(`usage: node scripts/_make_coarc.mjs <${Object.keys(COARC).join("|")}|--all> [--write|--out DIR]`);
  process.exit(1);
}

// ---- teaching diagram ---------------------------------------------------------------------------------
// The upper and lower body are lumped into one disc each, because the pre- vs post-ductal split IS the
// lesson: an upper body fed antegrade by the LV, a lower body fed backwards through the duct.
function archDiagram(baseDiagram, cfg) {
  const dd = structuredClone(baseDiagram);
  const dc = dd.components;

  // the duct joins the DESCENDING aorta, matching the re-pointed resistor
  if (dc.DA) dc.DA.dbcFrom = "AD";

  if (cfg.interrupted) hideConnectors(dc, "AAR_AD"); // the arch simply stops
  else narrowConnector(dc, "AAR_AD"); // the coarctation shelf, drawn as a thin line
  if (cfg.vsd > 0) addVsdConnector(dc);
  if (dc.TITLE) dc.TITLE.label = cfg.title;

  return simplifyDiagram(dd, {
    hide: ["IPS", "COR", "RV_AA", ...(cfg.vsd > 0 ? [] : ["VSD"])],
    lump: [
      { name: "RUB", label: "UPPER\nBODY", members: ["RUB", "BR", "VUB"], layout: { sprite: { pos: { y: 0.32 } } } },
      { name: "RLB", label: "LOWER\nBODY", members: ["RLB", "LS", "KID", "INT", "VLB"] },
    ],
    layout: {
      SVC: { sprite: { pos: { x: -0.56, y: 0.2 } } },
      IVCI: { sprite: { pos: { dgs: 145 } } },
      ...SHUNT_STYLE.layout,
    },
    labels: { ...SHUNT_STYLE.labels, IVCI: "IVC" },
    settings: { ...SHUNT_STYLE.settings, scaling: 1 },
  });
}

for (const key of keys) {
  const cfg = COARC[key];

  if (DIAGRAM_ONLY) {
    const base = JSON.parse(fs.readFileSync(new URL("term_neonate_72h.json", dir), "utf8")).diagram_definition;
    const file = new URL(`${key}.json`, dir);
    const j = JSON.parse(fs.readFileSync(file, "utf8"));
    j.diagram_definition = archDiagram(base, cfg);
    if (j.model_definition?.diagram_definition !== undefined) j.model_definition.diagram_definition = j.diagram_definition;
    const text = JSON.stringify(j, null, 2);
    if (WRITE) { fs.writeFileSync(file, text); say(`${key}: diagram rewritten`); } else say(`${key}: diagram rebuilt, dry run (pass --write)`);
    continue;
  }

  const eng = await createEngine();
  const j = JSON.parse(fs.readFileSync(new URL("term_neonate_72h.json", dir), "utf8"));
  // build from the source WITHOUT its interventricular septum (undo its baked free-wall split); add the
  // septum back afterwards with scripts/_add_septum.mjs
  j.model_definition = removeSeptum(j.model_definition);
  const baselineWeight = j.model_definition._baseline_weight;

  // ---- A. re-point the duct to the descending aorta, BEFORE build ------------------------------------
  // comp_from is resolved into an object reference during init_model, so this cannot be done on the live
  // model. PA <-> AD: the duct now desaturates only the lower body.
  j.model_definition.models.Pda.components.AAR_DA.comp_from = "AD";
  // The Doppler probe's `dao` site insonates AAR_AD - the isthmus itself. In the term baby it is a
  // "vessel" site: flow through a fixed 6.18 mm lumen. That is wrong here twice over, because the lumen
  // is neither 6.18 mm nor fixed, and because a diameter chosen independently of the isthmus resistance
  // makes the velocity and the gradient two unrelated numbers. Point it instead at the shelf's own jet,
  // which is computed from the same Bernoulli coefficient that produces the gradient.
  if (cfg.shelf) {
    const sites = j.model_definition.models.Doppler?.sites;
    const site = sites?.find((s) => s.name === "dao");
    if (site) {
      site.kind = "jet";
      site.sources = ["Coarctation.velocity"];
      site.open_if = "Coarctation.diameter";
      site.profile = 0; // a jet velocity is already the peak; no profile correction
      delete site.diameter;
    }
  }

  // the juxtaductal shelf: ductal tissue in the aortic wall, so it constricts WITH the duct. Without it
  // the arc runs backwards - an open duct adds a left-to-right steal through the isthmus, so closing it
  // would lower the arm-leg gradient instead of raising it. See component_models/Coarctation.js.
  if (cfg.shelf) {
    j.model_definition.models.Coarctation = {
      name: "Coarctation",
      description: "juxtaductal coarctation shelf (ductal tissue narrowing the aortic isthmus)",
      model_type: "Coarctation",
      is_enabled: true,
      components: {},
      isthmus_model: "AD",
      duct_model: "Pda",
      ...cfg.shelf,
    };
  }

  const model = eng.build(j.model_definition);
  if (!model?.models) { say(`${key}: build failed for the term_neonate_72h baseline`); process.exit(1); }
  const M = model.models;
  const log = [];

  // ---- B. the arch obstruction, on the live model ----------------------------------------------------
  if (cfg.interrupted) {
    M.AD.no_flow = true;
    M.AAR_AD.flow = 0; // a resistor that stops stepping keeps its last flow, which the diagram animates
    log.push("B isthmus: AD.no_flow = true (arch interrupted, no antegrade flow)");
  } else {
    M.AD.r_for = cfg.isthmus;
    M.AD.r_back = cfg.isthmus;
    log.push(`B isthmus: AD.r_for = ${cfg.isthmus} (term baseline ~28.6) with the duct wide and the shelf relaxed`);
    log.push(`B shelf: lumen ${cfg.shelf.diameter_open} -> ${cfg.shelf.diameter_closed} mm as the ductal tissue constricts (r ∝ 1/d⁴)`);
  }

  // ---- C. the duct, held open on PGE1 ----------------------------------------------------------------
  const duct_mm = cfg.duct_mm ?? CFG.duct_mm;
  M.Pda.diameter_ao_max = duct_mm;
  M.Pda.diameter_pa_max = duct_mm;
  M.Pda.diameter_relative = CFG.duct_rel;
  M.Drugs.set_infusion("pge1", CFG.pge1);
  log.push(`C duct: ${duct_mm} mm x${CFG.duct_rel} + PGE1 ${CFG.pge1} mcg/kg/min, re-pointed PA <-> AD`);

  // ---- C2. pulmonary vascular resistance -------------------------------------------------------------
  const pvr = cfg.pvr ?? CFG.pvr;
  for (const n of PVR_VESSELS) { M[n].r_for *= pvr; M[n].r_back *= pvr; }
  log.push(`C2 PVR: x${pvr} (lifts PA pressure to systemic, so the duct supplies the lower body rather than stealing from it)`);

  // ---- C3. the right ventricle, which has never stopped doing systemic work -------------------------
  if (CFG.rv_wall) M.HeartFunction.wall_frac_rv = M.HeartFunction.wall_frac_lv;
  if (CFG.rv_emax !== 1) M.RV.el_max *= CFG.rv_emax;
  log.push(`C3 RV: wall_frac_rv ${CFG.rv_wall ? "= wall_frac_lv" : "unchanged"}, el_max x${CFG.rv_emax}`);

  // ---- C4. subvalvar left ventricular outflow obstruction (type B interruption) ---------------------
  if (cfg.lvoto && cfg.lvoto !== 1) {
    M.LV_AA.diameter_factor_ps = cfg.lvoto;
    log.push(`C4 LVOTO: aortic valve diameter x${cfg.lvoto} (${(M.LV_AA.diameter * cfg.lvoto).toFixed(1)} mm), driving LV blood through the VSD`);
  }

  // ---- D. the ventricular septum ---------------------------------------------------------------------
  M.Shunts.diameter_vsd = cfg.vsd;
  log.push(`D septum: diameter_vsd = ${cfg.vsd}${cfg.vsd ? " (non-restrictive)" : " (intact)"}, FO left at the term baby's ${M.Shunts.diameter_fo} mm`);

  model.age = CFG.age_days / 365;
  eng.calc(SECONDS);

  // the ventricular source resistance is a fraction of the ventricle's OWN peak outflow, so it is re-fit
  // once the loading conditions have changed
  calibrateSourceResistance(eng, model, { log });
  eng.calc(SECONDS);

  model.name = key;
  model.description = cfg.desc;

  j.diagram_definition = archDiagram(j.diagram_definition, cfg);
  j.name = key;
  j.description = cfg.desc;
  j.provenance = "script-generated";
  j.provenance_note = `derived from term_neonate_72h by scripts/_make_coarc.mjs (${key} lever table); reference values in docs/CoarctationReference.md`;
  j.model_definition = serializeState(model);
  if (baselineWeight !== undefined) j.model_definition._baseline_weight = baselineWeight;
  const text = JSON.stringify(j, null, 2);
  JSON.parse(text);

  const Mon = M.Monitor;
  say(`\n${key}:\n  ${log.join("\n  ")}`);
  say(`  after ${2 * SECONDS} s: SpO2 ${Mon.sao2_pre.toFixed(1)} pre / ${Mon.sao2_post.toFixed(1)} post, ` +
      `HR ${Mon.heart_rate.toFixed(0)}, MAP ${Mon.minmax.abp_pre_pres_mean.toFixed(1)}, ` +
      `duct ${(M.Pda.flow * 60000 / model.weight).toFixed(0)} mL/kg/min, ` +
      `isthmus ${(M.AAR_AD.flow * 60000 / model.weight).toFixed(0)} mL/kg/min`);

  if (WRITE) {
    fs.writeFileSync(new URL(`${key}.json`, dir), text);
    const idxUrl = new URL("index.json", dir);
    const idx = JSON.parse(fs.readFileSync(idxUrl, "utf8"));
    if (!idx.includes(key)) { idx.push(key); fs.writeFileSync(idxUrl, JSON.stringify(idx, null, 2) + "\n"); }
    say(`  wrote model_definitions/${key}.json`);
  } else if (OUT) {
    fs.writeFileSync(`${OUT}/${key}.json`, text);
    say(`  wrote ${OUT}/${key}.json`);
  } else say("  dry run (pass --write or --out DIR)");
}
