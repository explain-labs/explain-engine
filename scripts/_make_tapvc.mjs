// Build the total anomalous pulmonary venous connection neonates from the calibrated term_neonate_72h
// baseline:
//
//   tapvc             supracardiac TAPVC via the innominate vein, UNOBSTRUCTED. A wide vertical vein, a
//                     non-restrictive atrial communication, the duct closed. The comfortable blue baby
//                     with pulmonary overcirculation.
//   tapvc_obstructed  the same anatomy with the vertical vein pinched where it crosses the left
//                     bronchus and the left pulmonary artery. Pulmonary venous hypertension, oedema,
//                     suprasystemic pulmonary artery pressure, severe cyanosis - the surgical emergency.
//
// ANATOMY (Basel chd-diagrams.com id 56, stem 030_2, "Total anomalous pulmonary venous connection
// (TAPVC); supracardiac type via inomminate veins")
// -------------------------------------------------------------------------------------------------
// The four pulmonary veins meet in a confluence behind the heart, with NO connection to the left
// atrium. From the left end of the confluence an ascending (vertical) vein runs up to the left
// innominate vein, which crosses to the right superior vena cava and so to the right atrium. All of the
// pulmonary venous return therefore arrives on the systemic venous side, mixes completely in the right
// atrium, and the left heart is filled ONLY by an obligatory right-to-left atrial shunt.
//
// THE POINT OF THESE PATIENTS (see docs/TapvcReference.md)
// --------------------------------------------------------
// Because mixing is complete in the right atrium, pulmonary and systemic arterial saturations are
// equal, so arterial saturation is a pure read-out of Qp:Qs. Everything then follows from ONE number -
// how narrow the channel is - which is why the vertical vein's lumen is this family's single lever:
//
//   Tapvc.diameter_stenosis    state                    saturation        pulmonary venous pressure
//   8.0 mm (= the channel)     unobstructed             85-88 %           normal
//   ~3 mm                      moderately obstructed    ~65-70 %          Rudolph Fig 13.4, wedge 20
//   ~2.2 mm                    severely obstructed      ~50-70 %          Rudolph Fig 13.5, wedge m28
//
// Two findings worth preserving, both counter-intuitive:
//
//  1. PROSTAGLANDIN IS THE WRONG DRUG, and a patent duct cuts both ways. While the duct is wide it caps
//     pulmonary artery pressure at systemic and shunts right-to-left, which LOWERS pulmonary flow and
//     venous pressure - less oedema, but worse hypoxaemia. Closing it raises Qp and improves saturation
//     while aggravating the oedema (Rudolph ch 13, "Role of the ductus arteriosus"). TAPVC is
//     foramen-ovale-dependent, not duct-dependent. The shipped obstructed patient has a CLOSED duct, so
//     pulmonary artery pressure can exceed aortic, which is the classic picture; opening it is the
//     teaching manoeuvre and must move saturation DOWN.
//  2. OBSTRUCTED HEARTS MEASURE "BETTER" on several echo indices (Xiang 2022, n=70): stroke volume
//     2.97 vs 5.67 mL and LVEF 76 vs 69 % when obstructed, because the left ventricle is small and
//     underfilled rather than strong. A high ejection fraction here is a finding, not a calibration
//     error.
//
// ENGINE WIRING (JSON-only for the reroute; the obstruction needs the model)
// --------------------------------------------------------------------------
//  1. The reroute is PV_LA.comp_to. PV_LA is a free-standing Resistor: the LA HeartChamber does not
//     adopt it, and neither does the destination vessel, which adopts only resistors named
//     "<input>_<its own name>" from its `inputs` list. So leave the destination's `inputs` ALONE - add
//     PV to it and the vessel would overwrite r_for every step and wipe the obstruction.
//     It must be set in the DEFINITION, before build(), because comp_to is resolved into a reference
//     during init_model.
//  2. The obstruction is the PulmonaryVenousConnection model, which owns PV_LA's resistance and
//     publishes the vertical vein's Doppler jet. A raw r_for would work hydraulically but gives no
//     lumen and no velocity, and the bedside rule for pulmonary venous obstruction IS a velocity.
//  3. Pulmonary oedema is the PulmonaryEdema model, which needs Respiration.atelectasis_recruitable
//     false - flooded alveoli are not recruitable at an opening pressure.
//
//   node scripts/_make_tapvc.mjs <tapvc|tapvc_obstructed|--all> [--stenosis MM] [--channel MM]
//                                [--fo MM] [--duct-rel F] [--dest VUB|SVC] [--small-left-heart]
//                                [--seconds S] [--write | --out DIR] [--diagram-only]
//
// --write writes model_definitions/<key>.json and adds it to index.json; --out writes DIR/<key>.json
// (a prototype); neither = dry run. Afterwards add the interventricular septum back:
//   node scripts/_add_septum.mjs <key>

import fs from "node:fs";
import { removeSeptum } from "./_septum.mjs";
import { createEngine } from "./_harness.mjs";
import { serializeState } from "./_serialize_state.mjs";
import { calibrateSourceResistance } from "./_source_resistance.mjs";
import { SHUNT_STYLE, SHUNT_TONE, pathCaption, hideConnectors, patchDiagram } from "./_diagram.mjs";

const argv = process.argv.slice(2);
const opt = (n, d) => { const i = argv.indexOf(n); return i >= 0 && argv[i + 1] !== undefined ? argv[i + 1] : d; };
const flag = (n) => argv.includes(n);
const say = (s) => process.stderr.write(s + "\n");

const WRITE = flag("--write");
const OUT = opt("--out", null);
const DIAGRAM_ONLY = flag("--diagram-only");
const SECONDS = Number(opt("--seconds", 120));
// where the vertical vein lands. VUB (the upper-body venous pool, wired VUB -> SVC) is the faithful
// Overrides the variant's own destination. Each one carries its own in the lever table, because what
// the pulmonary veins drain INTO is the Darling type: VUB (the upper-body pool the innominate vein
// empties into) for the supracardiac patients, RAIVCI (the right atrium, which the coronary sinus
// opens into) for the cardiac one. SVC is the alternative supracardiac target, and what an earlier
// build on the old engine used.
const DEST = opt("--dest", null);
const SMALL_LEFT_HEART = flag("--small-left-heart");

// The pulmonary arterioles. Rudolph names THREE mechanisms of pulmonary arterial hypertension in
// obstructed anomalous drainage: "the high pulmonary venous pressure results in passive pulmonary
// arterial hypertension, pulmonary vasoconstriction results from alveolar hypoxia, and pulmonary venous
// hypertension induces pulmonary arteriolar constriction". The engine has the first (the dam) and the
// second (PulmonaryEdema -> atelectasis -> hypoxic vasoconstriction). It has NO mechanism for the third,
// so the obstructed patient needs that reactive arteriolar constriction applied as a resistance
// multiplier, exactly as hlhs and coarctation apply theirs.
const PVR_VESSELS = ["PAAL", "PAAR", "LL_ART", "RL_ART", "LL_CAP", "RL_CAP"];

// ---- shared settings -------------------------------------------------------------------------------
const CFG = {
  age_days: 3,          // 72 h, as the baseline
  channel_mm: Number(opt("--channel", 8.0)),  // the unpinched anomalous channel
  stenosis_length: 8.0, // the pinch where the vein crosses the left PA and bronchus
  discharge_coeff: 0.8,
};

// ---- per-variant lever table -------------------------------------------------------------------------
const TAPVC = {
  tapvc: {
    // no stenosis: the narrowed segment is as wide as the channel, so the two behave as one tube
    stenosis: Number(opt("--stenosis", CFG.channel_mm)),
    dest: DEST ?? "VUB", // the innominate vein, which empties into the superior cava
    length: 40.0,        // confluence -> vertical vein -> innominate vein -> cava
    route: "confluence -> vertical vein -> innominate vein -> cava",
    connector: "VERTICAL VEIN",
    channel_desc: "anomalous pulmonary venous channel (confluence -> vertical vein -> innominate vein -> cava)",
    // Xiang 2022: unobstructed ASD 9.98 +/- 4.37 mm, "rarely restrictive"
    fo: Number(opt("--fo", 8.0)),
    duct_rel: Number(opt("--duct-rel", 0.0)), // closed; Xiang found a duct in only 25 % of unobstructed
    pvr: Number(opt("--pvr", 1.0)), // no reactive constriction: the channel is wide, the veins are not hypertensive
    rv_emax: Number(opt("--rv-emax", 1.0)), // the unobstructed RV is volume-loaded, not pressure-loaded
    rv_wall: flag("--rv-wall"),
    title: "TAPVC, SUPRACARDIAC, UNOBSTRUCTED",
    label: "TAPVC, supracardiac, unobstructed",
    desc:
      "Term neonate (3.5 kg, 72 h) with total anomalous pulmonary venous connection, supracardiac type: " +
      "the pulmonary veins meet in a confluence behind the heart and drain through a wide vertical vein " +
      "into the left innominate vein and the superior vena cava. No connection reaches the left atrium, " +
      "so all pulmonary and systemic venous blood mixes completely in the right atrium and the left " +
      "heart is filled only by an obligatory right-to-left shunt across a non-restrictive atrial " +
      "communication. The channel is UNOBSTRUCTED: pulmonary venous pressure is normal and the lung is " +
      "dry, so this is the comfortable blue baby - the form that often goes undiagnosed for weeks. At " +
      "72 h the saturation sits near 79 %, not the mid-80s of the textbooks: with complete mixing the " +
      "saturation is arithmetic on Qp:Qs, and pulmonary vascular resistance has not yet fallen far " +
      "enough for the right ventricle to recirculate much more than the systemic output. Those babies " +
      "are weeks old, which is when two-thirds of unobstructed cases present. Narrow " +
      "Tapvc.diameter_stenosis to walk this patient into the obstructed state.",
  },
  tapvc_obstructed: {
    // The pinch, and the whole lever. 2.8 mm reproduces Rudolph Fig 13.4 - a wedge of 20 mmHg and an
    // aortic saturation of 65-68 - which is the state a baby actually PRESENTS in: severe but
    // survivable, with a jet of about 2 m/s. Narrowing further walks the same patient to Fig 13.5
    // (2.2 mm: wedge 29, saturation 54, his most severe figure), widening it back relieves the
    // obstruction. Note the lumen is tighter than an open-loop calculation suggests, because the
    // oedema it causes diverts pulmonary flow and the falling flow then relieves the gradient - the
    // self-limiting balance Rudolph describes. Ladder in docs/TapvcReference.md.
    stenosis: Number(opt("--stenosis", 2.8)),
    dest: DEST ?? "VUB",
    length: 40.0,
    route: "confluence -> OBSTRUCTED vertical vein -> innominate vein -> cava",
    connector: "VERTICAL VEIN",
    channel_desc: "anomalous pulmonary venous channel (confluence -> vertical vein -> innominate vein -> cava)",
    // Xiang 2022: obstructed ASD 7.21 +/- 1.91 mm, significantly smaller than unobstructed (P = .002)
    fo: Number(opt("--fo", 7.0)),
    // closed, so pulmonary artery pressure can exceed aortic (Rudolph: "if there is no communication
    // between the ventricles or between the aorta and pulmonary artery, pressure in the pulmonary
    // artery often exceeds that in the aorta"). Opening it is the teaching manoeuvre.
    duct_rel: Number(opt("--duct-rel", 0.0)),
    // 1.0 = no arteriolar constriction applied. Measured, PVR is the wrong lever here: PVR x2 left the
    // pulmonary artery pressure where it was (36.8 against 36.4 mmHg) and merely stole flow to the
    // systemic side, because both circuits hang off a shared right atrium and a tighter bed makes the
    // right ventricle do LESS work. The pressure comes from rv_emax instead; see PVR_VESSELS above.
    pvr: Number(opt("--pvr", 1.0)),
    // The pressure-loaded right ventricle (section C3). 1.75 is the value at which pulmonary artery
    // pressure just crosses aortic - "often exceeds", as Rudolph puts it, not hugely exceeds - and at
    // which the gradient lands on his Fig 13.5 wedge of 28. Raising it further keeps lifting both the
    // pressure and, counter-intuitively, the saturation: a stronger ventricle drives MORE flow through
    // the obstruction, so Qp:Qs rises with the gradient.
    rv_emax: Number(opt("--rv-emax", 1.75)),
    rv_wall: flag("--rv-wall"),
    title: "TAPVC, SUPRACARDIAC, OBSTRUCTED",
    label: "TAPVC, supracardiac, obstructed",
    desc:
      "Term neonate (3.5 kg, 72 h) with total anomalous pulmonary venous connection, supracardiac type, " +
      "with an OBSTRUCTED vertical vein - pinched where it crosses between the left bronchus and the " +
      "left pulmonary artery, the commonest site. The dammed lungs develop pulmonary venous " +
      "hypertension and alveolar oedema, which adds intrapulmonary shunt and hypoxic vasoconstriction " +
      "to the passive and reactive pulmonary arterial hypertension, so pulmonary flow FALLS and " +
      "arterial saturation falls with it. Pulmonary artery pressure exceeds aortic. This is a true " +
      "neonatal surgical emergency and it does not respond to prostaglandin: the lesion is " +
      "foramen-ovale-dependent, not duct-dependent. Opening the duct lowers pulmonary venous pressure " +
      "and the oedema but makes the hypoxaemia WORSE, which is the teaching point.",
  },
  // Darling type II. The benign end of the spectrum, and the reason the set is worth having: Xiang
  // found pulmonary venous obstruction in 22/42 supracardiac, 7/8 infracardiac and 0/13 CARDIAC cases,
  // because the drainage vein of this type is the shortest there is. Its whole clinical story is the
  // contrast with tapvc_obstructed - the same complete mixing, the same obligate atrial shunt, and
  // none of the dam.
  tapvc_cardiac: {
    stenosis: Number(opt("--stenosis", CFG.channel_mm)), // no narrowing: this type does not obstruct
    // The coronary sinus opens into the right atrium beside the tricuspid valve, so the engine's
    // IVC-side atrium is the right target. There is no coronary sinus compartment to drain into - and
    // there need not be, because a sinus that empties into the right atrium IS a right-atrial
    // connection as far as the circulation is concerned. What the sinus adds is anatomy, not
    // physiology: the drawings carry it, the model does not.
    dest: DEST ?? "RAIVCI",
    // The point of the type. 12 mm against 40: the confluence sits immediately behind the left atrium
    // and the sinus runs along the atrioventricular groove into the right atrium, a few centimetres
    // where the supracardiac route climbs the mediastinum. Resistance scales with length, so at the
    // same lumen this channel drops about a third of the gradient the supracardiac one does, and that
    // is the whole of why it does not obstruct.
    length: 12.0,
    route: "confluence -> coronary sinus -> right atrium",
    connector: "CORONARY SINUS",
    channel_desc: "anomalous pulmonary venous channel (confluence -> coronary sinus -> right atrium)",
    // Xiang's unobstructed mean, 9.98 +/- 4.37 mm: every cardiac-type case in his series was in the
    // unobstructed group, so the unobstructed ASD is the one that belongs here.
    fo: Number(opt("--fo", 9.0)),
    duct_rel: Number(opt("--duct-rel", 0.0)), // closed, as in 75 % of unobstructed cases
    pvr: Number(opt("--pvr", 1.0)),
    rv_emax: Number(opt("--rv-emax", 1.0)), // volume-loaded, not pressure-loaded
    rv_wall: flag("--rv-wall"),
    title: "TAPVC, CARDIAC, VIA CORONARY SINUS",
    label: "TAPVC, cardiac, via coronary sinus",
    desc:
      "Term neonate (3.5 kg, 72 h) with total anomalous pulmonary venous connection, cardiac type: the " +
      "four pulmonary veins meet in a confluence behind the left atrium and empty through a dilated " +
      "CORONARY SINUS into the right atrium. No connection reaches the left atrium, so mixing is " +
      "complete in the right atrium and the left heart is filled only by an obligatory right-to-left " +
      "shunt across the atrial septum - the same physiology as the supracardiac patients. What differs " +
      "is the drainage route: it is the shortest of the four Darling types, a few centimetres along " +
      "the atrioventricular groove rather than a climb up the mediastinum, and it is the type that " +
      "essentially never obstructs (0 of 13 in Xiang 2022). So there is no pulmonary venous " +
      "hypertension, no oedema, no suprasystemic pulmonary artery pressure and no emergency - a " +
      "comfortable blue baby whose only lesion is where the blood goes. Read it beside " +
      "tapvc_obstructed: same mixing, opposite outlook.",
  },
};

const keys = flag("--all") ? Object.keys(TAPVC) : argv.filter((a) => !a.startsWith("-") && TAPVC[a]);
if (!keys.length) { say("usage: node scripts/_make_tapvc.mjs <tapvc|tapvc_obstructed|--all> [--write]"); process.exit(1); }

const dir = new URL("../model_definitions/", import.meta.url);

// ---- teaching diagram ---------------------------------------------------------------------------------
// The PV_LA connector is re-pointed so the animation shows the anomalous drainage and a left atrium fed
// only across the foramen ovale. PV keeps its ring position; since the destination is off the ring the
// path renders as a curved chord across the diagram interior, drawn arc_flip so it bends over the
// pulmonary side rather than down over the upper-body nodes (a straight one would lie on the FO chord).
function tapvcDiagram(baseDiagram, cfg) {
  const dd = structuredClone(baseDiagram);
  const dc = dd.components;

  // The pulmonary veins never reach the left atrium. Re-point the PV_LA connector at the systemic vein
  // the model now drains into, and caption it, so the animation shows the anomalous drainage and a left
  // atrium fed only across the foramen ovale. PV keeps its ring position and the destination is off the
  // ring, so the path renders as a chord across the interior rather than an arc along it.
  //
  // NOTE for anyone editing this: connector edits must be made HERE, directly on dd.components, and only
  // then handed to patchDiagram/simplifyDiagram. Those take a spec of hide/lump/layout/labels/settings
  // and silently ignore anything else - an earlier version of this function passed a `connectors`
  // callback, which did nothing at all: the duct stayed drawn and the caption still read NORMAL NEONATE.
  if (dc.PV_LA) {
    dc.PV_LA.dbcTo = cfg.dest;
    dc.PV_LA.label = cfg.connector;
    dc.PV_LA.layout.path.type = "straight";
    dc.PV_LA.layout.path.accent = SHUNT_TONE;
    // 0.22 keeps the caption up near the pulmonary veins: the vertical vein and the foramen ovale
    // cross in the middle of the ring, and at 0.45 the two captions sat on top of each other
    dc.PV_LA.layout.label = pathCaption(0.22, 9);
  }

  // the duct is closed in both patients - TAPVC is foramen-ovale-dependent, not duct-dependent - so the
  // connector drawn over it would animate a channel that carries nothing
  if (cfg.duct_rel === 0) hideConnectors(dc, "DA");

  if (dc.TITLE) dc.TITLE.label = cfg.title;

  return patchDiagram(dd, {
    layout: { FO: SHUNT_STYLE.layout.FO },
    labels: { FO: "FORAMEN OVALE", IVCI: "IVC" },
    settings: { ...SHUNT_STYLE.settings, scaling: 1 },
  });
}

for (const key of keys) {
  const cfg = TAPVC[key];

  if (DIAGRAM_ONLY) {
    const base = JSON.parse(fs.readFileSync(new URL("term_neonate_72h.json", dir), "utf8")).diagram_definition;
    const file = new URL(`${key}.json`, dir);
    const j = JSON.parse(fs.readFileSync(file, "utf8"));
    j.diagram_definition = tapvcDiagram(base, cfg);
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
  const D = j.model_definition.models;

  // ---- A. the reroute, BEFORE build ------------------------------------------------------------------
  // comp_to is resolved into an object reference during init_model, so this cannot be done on the live
  // model. The destination's `inputs` list is deliberately NOT touched: a BloodVessel adopts only
  // resistors named "<input>_<itself>", so PV_LA stays free-standing and the model below keeps control
  // of its resistance.
  D.Circulation.components.PV_LA.comp_to = cfg.dest;

  // ---- A2. the anomalous channel ---------------------------------------------------------------------
  D.Tapvc = {
    name: "Tapvc",
    description: cfg.channel_desc ?? "anomalous pulmonary venous channel",
    model_type: "PulmonaryVenousConnection",
    is_enabled: true,
    components: {},
    resistor: "PV_LA",
    inlet: "PV",
    outlet: cfg.dest,
    diameter: CFG.channel_mm,
    diameter_stenosis: cfg.stenosis,
    length: cfg.length,
    stenosis_length: CFG.stenosis_length,
    discharge_coeff: CFG.discharge_coeff,
  };

  // ---- A3. pulmonary oedema ---------------------------------------------------------------------------
  // Carried by BOTH patients, so the unobstructed one can be walked into obstruction on the live model.
  // It is quiescent while the channel is wide: capillary pressure stays well under the flooding
  // threshold and the model is a clean no-op.
  D.PulmonaryEdema = {
    name: "PulmonaryEdema",
    description: "alveolar flooding driven by pulmonary capillary pressure",
    model_type: "PulmonaryEdema",
    is_enabled: true,
    components: {},
    bed_left: "LL_CAP",
    bed_right: "RL_CAP",
  };
  // flooded alveoli are not recruitable at an opening pressure; see docs/PulmonaryEdema.md
  D.Respiration.atelectasis_recruitable = false;

  // ---- A4. the vertical vein's Doppler site ------------------------------------------------------------
  // The bedside rule for pulmonary venous obstruction is a velocity (> ~0.5 m/s in the vertical vein, or
  // loss of the normal pulsatile pulmonary venous pattern), so the channel's own jet gets a site.
  const sites = D.Doppler?.sites;
  if (sites && !sites.find((s) => s.name === "pvc")) {
    sites.push({
      name: "pvc",
      kind: "jet",
      sources: ["Tapvc.velocity_doppler"],
      open_if: "Tapvc.diameter_stenosis",
      profile: 0, // a jet velocity is already the peak; no profile correction
    });
  }

  const model = eng.build(j.model_definition);
  if (!model?.models) { say(`${key}: build failed for the term_neonate_72h baseline`); process.exit(1); }
  const M = model.models;
  const log = [];
  log.push(`A reroute: PV_LA.comp_to = "${cfg.dest}" (${cfg.route})`);
  log.push(`A2 channel: ${CFG.channel_mm} mm over ${cfg.length} mm, narrowed to ${cfg.stenosis} mm over ${CFG.stenosis_length} mm`);

  // ---- B. the obligatory atrial shunt ------------------------------------------------------------------
  // This carries the ENTIRE filling of the left heart, right-to-left. fo_lr_factor is left at the term
  // baby's value, which on the CURRENT engine is 1 (symmetric) - docs/chd_duct_fo_dependent.md still
  // says 25, which described the old engine and is stale. A symmetric foramen is fine here: unlike
  // HLHS the shunt direction is set by the pressure difference, and with no pulmonary venous return
  // reaching the left atrium that difference is firmly right-to-left.
  M.Shunts.diameter_fo = cfg.fo;
  M.Shunts.diameter_vsd = 0; // intact ventricular septum
  log.push(`B atrial septum: diameter_fo = ${cfg.fo} mm (obligate R->L, the whole left-heart filling), ` +
           `fo_lr_factor left at ${M.Shunts.fo_lr_factor}; ventricular septum intact`);

  // ---- C. the duct ------------------------------------------------------------------------------------
  M.Pda.diameter_relative = cfg.duct_rel;
  log.push(`C duct: diameter_relative = ${cfg.duct_rel}` +
           (cfg.duct_rel === 0 ? " (closed - TAPVC is FO-dependent, not duct-dependent; PGE1 does not help)" : ""));

  // ---- C2. reactive pulmonary arteriolar constriction ----------------------------------------------
  // The one of Rudolph's three mechanisms the engine cannot produce by itself (see PVR_VESSELS).
  if (cfg.pvr && cfg.pvr !== 1) {
    for (const n of PVR_VESSELS) { M[n].r_for *= cfg.pvr; M[n].r_back *= cfg.pvr; }
    log.push(`C2 PVR: x${cfg.pvr} (reactive arteriolar constriction induced by pulmonary venous hypertension)`);
  }

  // ---- C3. the pressure-loaded right ventricle -------------------------------------------------------
  // Rudolph says pulmonary artery pressure in obstructed anomalous drainage "often exceeds that in the
  // aorta", and the engine will not produce that from resistance alone: both circuits hang in parallel
  // off a SHARED right atrium, so raising pulmonary arteriolar resistance makes the right ventricle do
  // less work rather than generate more pressure (measured: PVR x2 left PAP at 36.8 instead of 36.4,
  // and stole flow to the systemic side). Suprasystemic pressure needs a ventricle that can drive it.
  // That is justified rather than convenient: in these infants "pulmonary vascular smooth muscle was
  // markedly increased in pulmonary arterioles" from fetal life (Rudolph ch 13, citing the obstructed
  // series), so the right ventricle arrives at birth already pressure-loaded. Same lever as hlhs.
  if (cfg.rv_emax && cfg.rv_emax !== 1) {
    M.RV.el_max *= cfg.rv_emax;
    log.push(`C3 RV: el_max x${cfg.rv_emax} (pressure-loaded since fetal life, so it can drive a suprasystemic PA)`);
  }
  if (cfg.rv_wall) {
    M.HeartFunction.wall_frac_rv = M.HeartFunction.wall_frac_lv;
    log.push("C3 RV: wall_frac_rv = wall_frac_lv (a thick wall, so HeartFunction does not read the load as mismatch)");
  }

  // ---- D. the small left heart (optional) ---------------------------------------------------------------
  // Rudolph: the left atrium and ventricle are frequently small, because the veins never contributed to
  // the atrial wall and foraminal flow does not compensate in utero. Off by default: whether the engine
  // needs it to reach Xiang's RV/LV ratio (~1.6) and stroke volumes is a question for the probe, not an
  // assumption. Note the Basel drawing does NOT emphasise a small left heart.
  if (SMALL_LEFT_HEART) {
    M.LA.u_vol_factor_ps = 0.7;
    M.LV.u_vol_factor_ps = 0.7;
    log.push("D left heart: LA/LV u_vol x0.7 (Rudolph: frequently small)");
  }

  model.age = CFG.age_days / 365;
  eng.calc(SECONDS);

  // the ventricular source resistance is a fraction of the ventricle's OWN peak outflow, so it is re-fit
  // once the loading conditions have changed
  calibrateSourceResistance(eng, model, { log });
  eng.calc(SECONDS);

  model.name = key;
  model.description = cfg.desc;

  // Snapshot the read-outs BEFORE serializing: serializeState collapses each model's components back
  // into their parent, so model.models loses the chamber and valve entries (LA, LV, ...) and keeps only
  // the ~70 top-level ones. Anything read after it must be a top-level model or a copied value.
  //
  // Every flow here is AVERAGED over a window. The raw props are instantaneous - LV_AA.flow is zero
  // through diastole and Shunts.flow_fo swings with the atrial pressure difference - so reading them at
  // one instant produces numbers that look like physiology and are not. (A negative instantaneous LV
  // output in a build log is how this was noticed.)
  const Mon = M.Monitor, T = M.Tapvc, E = M.PulmonaryEdema;
  const SLICE = 0.02, WINDOW = 20, N = Math.round(WINDOW / SLICE);
  const acc = {};
  const add = (k, v) => { acc[k] = (acc[k] || 0) + (v ?? 0); };
  for (let i = 0; i < N; i++) {
    eng.calc(SLICE);
    add("q_channel", T.flow);
    add("q_fo", M.Shunts.flow_fo);
    add("lvo", M.LV_AA.flow);
    add("rvo", M.RV_PA.flow);
    add("pv", T.pres_in);
    add("gradient", T.pres_gradient);
    add("la", M.LA.pres);
    add("ra", M.RAIVCI.pres);
    add("pc", E.pres_cap_left);
  }
  const mean = (k) => acc[k] / N;
  const perKg = (k) => (mean(k) * 60000) / model.weight; // L/s -> mL/kg/min
  const report = {
    sat_pre: Mon.sao2_pre, sat_post: Mon.sao2_post, hr: Mon.heart_rate,
    map: Mon.minmax.abp_pre_pres_mean, pap: Mon.minmax.pap_pres_mean,
    pv: mean("pv"), gradient: mean("gradient"), jet: T.velocity_doppler_max,
    q_channel: perKg("q_channel"),
    threshold: E.pres_threshold, pc: mean("pc"),
    flooded: E.fraction_left, flooded_target: E.target_left,
    q_fo: perKg("q_fo"),
    la: mean("la"), ra: mean("ra"),
    lvo: perKg("lvo"), rvo: perKg("rvo"),
    qpqs: mean("lvo") !== 0 ? mean("rvo") / mean("lvo") : 0,
  };

  j.diagram_definition = tapvcDiagram(j.diagram_definition, cfg);
  j.name = key;
  j.description = cfg.desc;
  j.provenance = "script-generated";
  j.provenance_note = `derived from term_neonate_72h by scripts/_make_tapvc.mjs (${key} lever table); reference values in docs/TapvcReference.md`;
  j.model_definition = serializeState(model);
  if (baselineWeight !== undefined) j.model_definition._baseline_weight = baselineWeight;
  const text = JSON.stringify(j, null, 2);
  JSON.parse(text);

  const R = report;
  say(`\n${key}:\n  ${log.join("\n  ")}`);
  say(`  after ${2 * SECONDS} s: SpO2 ${R.sat_pre.toFixed(1)} pre / ${R.sat_post.toFixed(1)} post, ` +
      `HR ${R.hr.toFixed(0)}, MAP ${R.map.toFixed(1)}, PAP ${R.pap.toFixed(1)}` +
      `${R.pap >= R.map ? "  <- PAP >= MAP" : ""}`);
  say(`  output:  LV ${R.lvo.toFixed(0)} / RV ${R.rvo.toFixed(0)} mL/kg/min, Qp:Qs ${R.qpqs.toFixed(2)}`);
  say(`  channel: PV ${R.pv.toFixed(1)} mmHg, gradient ${R.gradient.toFixed(1)}, ` +
      `jet ${R.jet.toFixed(2)} m/s, flow ${R.q_channel.toFixed(0)} mL/kg/min`);
  say(`  oedema:  threshold ${R.threshold.toFixed(1)} mmHg, Pc ${R.pc.toFixed(1)}, ` +
      `flooded ${(100 * R.flooded).toFixed(1)} % (target ${(100 * R.flooded_target).toFixed(1)} %)`);
  say(`  atrial:  FO flow ${Math.abs(R.q_fo).toFixed(0)} mL/kg/min ` +
      `(${R.q_fo < 0 ? "R->L" : "L->R"}), LA ${R.la.toFixed(1)} / RA ${R.ra.toFixed(1)} mmHg`);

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
