// Build the pulmonary atresia with ventricular septal defect and major aortopulmonary collateral arteries
// (PA-VSD-MAPCA) scenarios from term_neonate_72h: a term neonate of 3.545 kg at 72 h, in the two patterns of
// pulmonary blood supply of the Basel figures (user decision 2026-12-23):
//   pavsd_mapca_duct  Basel 079: hypoplastic confluent central pulmonary arteries fed by a duct held open on
//                     PGE1, plus one collateral to each lung (dual supply)
//   pavsd_mapca       Basel 080 / 080_2: no central pulmonary arteries and no duct; the lungs are fed only by
//                     four collaterals from the descending aorta, two to each lung (Reddy 1995: 2-5, median 4)
// Both "balanced" (Trezzi 2022: mild cyanosis, no heart failure): targets SpO2 80-88 %, Qp:Qs 1.0-1.5, set from
// complete mixing (user decision 2026-12-23; no neonatal cohort reports them).
//
// The intracardiac anatomy is the tetralogy with pulmonary atresia (scripts/_make_tof.mjs, tof_pa): a large
// malaligned VSD, an aorta overriding it (RV_AA), an atretic pulmonary valve (RV_PA disabled) and an RV wall built
// for systemic pressure. On top of that:
//   G collaterals   one Mapca model per collateral (component_models/Mapca.js), descending aorta (AD) -> an
//                   intrapulmonary artery compartment (LL_ART / RL_ART), sized by its lumen in mm
//   H native PAs    pavsd_mapca_duct: the central PA branches narrowed (PAAL / PAAR r_factor_ps x native_r);
//                   pavsd_mapca: PAAL / PAAR disabled and unhooked from LL_ART / RL_ART (absent central PAs)
//   I duct          pavsd_mapca_duct: held open on PGE1 (mm); pavsd_mapca: closed (often absent with large MAPCAs)
//
// The diagram is the ToF teaching diagram (VSD, overriding aorta, no RVOT) with both lungs drawn as one disc and
// one "MAPCAs" vessel from the descending aorta to it, carrying every collateral resistor (summed flow). It runs
// outside the ring (an "outer" path on a track at MAPCA_TRACK ring radii, round the left heart): a chord from the
// descending aorta would cross the VSD, foramen and duct lines in the middle. pavsd_mapca_duct keeps the duct and
// draws its central PAs narrow; pavsd_mapca hides the pulmonary trunk, both branches and the duct.
//
//   node scripts/_make_pavsd.mjs <key|--all> [--mapca MM] [--duct MM] [--native-r X] [--seconds 300] [--write | --out DIR]
//   node scripts/_make_pavsd.mjs <key|--all> --diagram-only [--write]   (rebuild just the diagram of a written scenario)
//   then add the septum: node scripts/_add_septum.mjs <key> (--refit after a regeneration)
import fs from "node:fs";
import { removeSeptum } from "./_septum.mjs";
import { createEngine } from "./_harness.mjs";
import { serializeState } from "./_serialize_state.mjs";
import { calibrateSourceResistance } from "./_source_resistance.mjs";
import { SHUNT_STYLE, SHUNT_TONE, addChordConnector, addVsdConnector, hideConnectors, narrowConnector, pathCaption, simplifyDiagram } from "./_diagram.mjs";

const argv = process.argv.slice(2);
const opt = (n, d) => { const i = argv.indexOf(n); return i >= 0 && argv[i + 1] !== undefined ? Number(argv[i + 1]) : d; };
const HVD_REST_FRAC = 0.95;
const VSD_MM = 8;
const MAPCA_LENGTH = 25; // mm, aortic origin to hilum in a term neonate

const PAVSD = {
  pavsd_mapca_duct: {
    mapcas: [["MAPCA_R", "RL_ART"], ["MAPCA_L", "LL_ART"]], mapca: 1.5, duct: 2.5, native_r: 4,
    title: "PULMONARY ATRESIA, VSD, MAPCAs + DUCT (PGE1)",
    desc:
      "Term neonate (3.5 kg, 72 h) with pulmonary atresia, a ventricular septal defect and major aortopulmonary collateral arteries, with dual pulmonary supply: small confluent central pulmonary arteries fed by the ductus arteriosus (2.5 mm, held open on prostaglandin E1) and one collateral artery (1.5 mm) from the descending aorta to each lung. Both ventricles eject into the overriding aorta at the same systemic pressure, systemic and pulmonary venous blood mix completely, and the circulation is balanced: mild cyanosis (SpO2 about 80 %) with Qp:Qs about 1.4 and no heart failure. Closing the duct leaves the lungs on the collaterals alone.",
  },
  pavsd_mapca: {
    mapcas: [["MAPCA_R1", "RL_ART"], ["MAPCA_R2", "RL_ART"], ["MAPCA_L1", "LL_ART"], ["MAPCA_L2", "LL_ART"]], mapca: 1.7, duct: 0, native_r: null,
    title: "PULMONARY ATRESIA, VSD, MAPCAs",
    desc:
      "Term neonate (3.5 kg, 72 h) with pulmonary atresia, a ventricular septal defect and major aortopulmonary collateral arteries, without central pulmonary arteries or a ductus arteriosus: the lungs are supplied only by four collateral arteries (1.7 mm each) from the descending aorta, two to each lung. Both ventricles eject into the overriding aorta at the same systemic pressure and systemic and pulmonary venous blood mix completely. The circulation is balanced: mild cyanosis (SpO2 about 81 %) with Qp:Qs about 1.35 and no heart failure. Not duct-dependent, so it needs no prostaglandin; narrowing the collaterals deepens the cyanosis.",
  },
};

const SECONDS = opt("--seconds", 300);
const WRITE = argv.includes("--write");
const OUT = (() => { const i = argv.indexOf("--out"); return i >= 0 ? argv[i + 1] : null; })();
const keys = argv.includes("--all") ? Object.keys(PAVSD) : argv.filter((a, i) => !a.startsWith("-") && !argv[i - 1]?.startsWith("--"));
if (keys.length === 0 || keys.some((k) => !PAVSD[k])) {
  console.error(`usage: node scripts/_make_pavsd.mjs <key|--all> [levers]\nkeys: ${Object.keys(PAVSD).join(", ")}`);
  process.exit(1);
}
const dir = new URL("../model_definitions/", import.meta.url);
const say = (...a) => process.stderr.write(a.join(" ") + "\n");

// ---- teaching diagram (as _make_tof.mjs) ----------------------------------------------------------------------
// hypoplastic central PAs in the dual-supply patient: drawn narrower than the standard 7 px
const NATIVE_PA_W = 3;
const MAPCA_TRACK = 1.2;
function pavsdDiagram(baseDiagram, cfg) {
  const dd = structuredClone(baseDiagram);
  const dc = dd.components;
  addVsdConnector(dc);
  addChordConnector(dc, "RV_AA", ["RV_AA"], "RV", "AA");
  hideConnectors(dc, "RV_PA");
  addChordConnector(dc, "MAPCAS", cfg.mapcas.map(([n]) => `${n}_RES`), "AD", "LL", "MAPCAs");
  dc.MAPCAS.layout.path.type = "outer";
  dc.MAPCAS.layout.path.track = MAPCA_TRACK;
  const hide = ["IPS", "COR"];
  if (cfg.native_r === null) hide.push("PA", "LPA", "RPA", "DA");
  else for (const n of ["PA_LPA", "PA_RPA", "LPA_LL", "RPA_RL"]) narrowConnector(dc, n, NATIVE_PA_W);
  if (dc.TITLE) dc.TITLE.label = cfg.title;
  return simplifyDiagram(dd, {
    hide,
    lump: [
      { name: "LUNGS", label: "LUNGS", members: ["LL", "RL"] },
      { name: "RLB", label: "LOWER\nBODY", members: ["RLB", "LS", "KID", "INT", "VLB"] },
      { name: "RUB", label: "UPPER\nBODY", members: ["RUB", "BR", "VUB"], layout: { sprite: { pos: { y: 0.32 } } } },
    ],
    layout: {
      SVC: { sprite: { pos: { x: -0.56, y: 0.2 } } },
      IVCI: { sprite: { pos: { dgs: 145 } } },
      ...SHUNT_STYLE.layout,
      VSD: { path: { accent: SHUNT_TONE }, label: pathCaption(0.7) },
      RV_AA: { label: pathCaption(0.5, 11) },
      MAPCAS: { path: { accent: SHUNT_TONE }, label: pathCaption(0.5) },
    },
    labels: { ...SHUNT_STYLE.labels, IVCI: "IVC", RV_AA: "OVERRIDING AORTA", VSD: "VSD" },
    settings: { ...SHUNT_STYLE.settings, scaling: 1 },
  });
}

if (argv.includes("--diagram-only")) {
  const base = JSON.parse(fs.readFileSync(new URL("term_neonate_72h.json", dir), "utf8")).diagram_definition;
  for (const key of keys) {
    const file = new URL(`${key}.json`, dir);
    const j = JSON.parse(fs.readFileSync(file, "utf8"));
    j.diagram_definition = pavsdDiagram(base, PAVSD[key]);
    if (j.model_definition?.diagram_definition !== undefined) j.model_definition.diagram_definition = j.diagram_definition;
    if (WRITE) { fs.writeFileSync(file, JSON.stringify(j, null, 2)); say(`${key}: diagram rewritten`); }
    else say(`${key}: diagram rebuilt, dry run (pass --write)`);
  }
  process.exit(0);
}

// a collateral and the resistor it drives, as definition entries (built with the model, so they serialize)
function mapcaDefinition(name, to, diameter) {
  const res = `${name}_RES`;
  return {
    name, description: `major aortopulmonary collateral artery, AD -> ${to}`, is_enabled: true, model_type: "Mapca",
    resistor: res, diameter, length: MAPCA_LENGTH, stenosis_diameter: 0, stenosis_length: 3, discharge_coeff: 0.9,
    components: {
      [res]: {
        name: res, description: `${name} lumen`, is_enabled: true, model_type: "Resistor", comp_from: "AD", comp_to: to,
        r_for: 1e8, r_back: 1e8, r_k: 0, no_flow: false, no_back_flow: false,
      },
    },
  };
}

// mean read-outs over a window (the raw flows are instantaneous)
export function measure(eng, model, mapcas, seconds = 10) {
  const M = model.models, w = model.weight, SL = 0.005, n = Math.round(seconds / SL);
  const acc = {}, add = (k, v) => { acc[k] = (acc[k] || 0) + (v ?? 0) / n; };
  let lvPk = -1e9, rvPk = -1e9, aoPk = -1e9, aoMin = 1e9, mv = 0;
  for (let i = 0; i < n; i++) {
    eng.calc(SL);
    // Qp: everything that enters the lungs (each lung artery also drains through the intrapulmonary shunt IPSL/IPSR)
    const qp = M.LL_VEN_PV.flow + M.RL_VEN_PV.flow;
    add("qp", qp); add("ao", M.LV_AA.flow + M.RV_AA.flow); add("lvo", M.LV_AA.flow); add("rvo", M.RV_AA.flow);
    add("vsd", M.Shunts.flow_vsd); add("duct", M.Pda.flow);
    for (const [m] of mapcas) add("mapca", M[m].flow);
    add("la", M.LA.pres); add("lpa", (M.LL_ART.pres + M.RL_ART.pres) / 2);
    lvPk = Math.max(lvPk, M.LV.pres); rvPk = Math.max(rvPk, M.RV.pres);
    aoPk = Math.max(aoPk, M.AA.pres); aoMin = Math.min(aoMin, M.AA.pres);
    for (const [m] of mapcas) mv = Math.max(mv, M[m].velocity);
  }
  const pk = (L_s) => (L_s * 60000) / w;
  const Mon = M.Monitor;
  return {
    spo2: Mon.sao2_pre, qp_qs: acc.qp / (acc.ao - acc.qp), qp: pk(acc.qp), qs: pk(acc.ao - acc.qp), lvo: pk(acc.lvo), rvo: pk(acc.rvo),
    mapca: pk(acc.mapca), duct: pk(acc.duct), vsd: pk(acc.vsd), map: Mon.minmax.abp_pre_pres_mean, ao: `${aoPk.toFixed(0)}/${aoMin.toFixed(0)}`,
    lv: lvPk, rv: rvPk, lung_art: acc.lpa, la: acc.la, mapca_v: mv, hr: Mon.heart_rate, ph: M.AA.ph, lact: M.AA.solutes?.lact,
  };
}
const fmt = (r) => Object.entries(r).map(([k, v]) => `${k} ${typeof v === "number" ? v.toFixed(k === "qp_qs" || k === "mapca_v" ? 2 : 1) : v}`).join(", ");

const eng = await createEngine();
for (const key of keys) {
  const base = PAVSD[key];
  const cfg = { ...base, mapca: opt("--mapca", base.mapca), duct: opt("--duct", base.duct), native_r: base.native_r === null ? null : opt("--native-r", base.native_r) };
  const j = JSON.parse(fs.readFileSync(new URL("term_neonate_72h.json", dir), "utf8"));
  j.model_definition = removeSeptum(j.model_definition);
  // G. the collaterals, added to the definition so they are built, stepped and serialized with the rest
  for (const [name, to] of cfg.mapcas) j.model_definition.models[name] = mapcaDefinition(name, to, cfg.mapca);
  const baselineWeight = j.model_definition._baseline_weight;
  const model = eng.build(j.model_definition);
  if (!model?.models) { say(`build failed (${key})`); process.exit(1); }
  const M = model.models;

  // tof_pa: large VSD, overriding aorta, atretic pulmonary valve, RV wall for systemic pressure (_make_tof.mjs 1-4)
  M.Shunts.diameter_vsd = VSD_MM;
  M.RV_AA.is_enabled = true; M.RV_AA.no_flow = false;
  M.RV_AA.r_for = M.LV_AA.r_for; M.RV_AA.r_back = M.LV_AA.r_back;
  const aortic = M.LV_AA.diameter;
  for (const v of [M.LV_AA, M.RV_AA]) v.diameter = aortic / Math.SQRT2;
  M.RV_PA.no_flow = true; M.RV_PA.is_enabled = false; M.RV_PA.flow = 0;
  M.HeartFunction.wall_frac_rv = M.HeartFunction.wall_frac_lv;
  // H. native central pulmonary arteries: hypoplastic, or absent
  // A BloodVessel owns its INPUT resistors and rewrites them every step (resistance, on/off), so the levers go on the
  // vessels: PAAL / PAAR are the branches (their input resistor is PA -> branch); LL_ART / RL_ART own branch -> lung.
  if (cfg.native_r === null) {
    // absent: the branch vessels off (which takes PA -> branch with them), and unhooked from the lung arteries, whose
    // own input resistor (branch -> lung) would otherwise keep conducting from a frozen stump
    for (const [branch, lung] of [["PAAL", "LL_ART"], ["PAAR", "RL_ART"]]) {
      M[branch].is_enabled = false;
      const v = M[lung], rn = `${branch}_${lung}`;
      v.inputs = v.inputs.filter((n) => n !== branch);
      delete v._resistors[rn];
      v._resistor_list = Object.values(v._resistors);
      Object.assign(M[rn], { is_enabled: false, no_flow: true, flow: 0 });
    }
  } else for (const b of [M.PAAL, M.PAAR]) b.r_factor_ps *= cfg.native_r; // hypoplastic: the branch resistance
  // I. duct
  if (cfg.duct > 0) { M.Pda.diameter_ao_max = cfg.duct; M.Pda.diameter_pa_max = cfg.duct; M.Pda.diameter_relative = 1.0; }
  else M.Pda.diameter_relative = 0;

  eng.calc(SECONDS);
  const log = [];
  calibrateSourceResistance(eng, model, { log });
  say(`${key}: ${log.join("; ")}`);
  for (let pass = 0; pass < 2; pass++) {
    M.Breathing.hvd_po2_threshold = Math.min(M.Breathing.hvd_po2_threshold, HVD_REST_FRAC * M[M.Breathing.hvd_model].po2);
    M.Breathing.hvd_factor = 1.0;
    eng.calc(SECONDS);
  }
  model.name = key;
  model.description = cfg.desc;
  say(`${key}: ${cfg.mapcas.length} MAPCAs x ${cfg.mapca} mm, duct ${cfg.duct || "closed"}, native PAs ${cfg.native_r === null ? "absent" : "R x" + cfg.native_r}`);
  say(`  ${fmt(measure(eng, model, cfg.mapcas))}`);

  if (dir && (WRITE || OUT)) {
    j.diagram_definition = pavsdDiagram(j.diagram_definition, cfg);
    j.name = key;
    j.description = cfg.desc;
    j.provenance = "script-generated";
    j.provenance_note = "derived from term_neonate_72h by scripts/_make_pavsd.mjs (PA-VSD-MAPCA lever table)";
    j.model_definition = serializeState(model);
    if (baselineWeight !== undefined) j.model_definition._baseline_weight = baselineWeight;
    const text = JSON.stringify(j, null, 2);
    JSON.parse(text);
    if (WRITE) {
      fs.writeFileSync(new URL(`${key}.json`, dir), text);
      const idxUrl = new URL("index.json", dir);
      const idx = JSON.parse(fs.readFileSync(idxUrl, "utf8"));
      if (!idx.includes(key)) { idx.push(key); fs.writeFileSync(idxUrl, JSON.stringify(idx, null, 2) + "\n"); }
      say(`  wrote model_definitions/${key}.json`);
    } else { fs.writeFileSync(`${OUT}/${key}.json`, text); say(`  wrote ${OUT}/${key}.json`); }
  }
}
