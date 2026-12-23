// Build the pulmonary atresia with intact ventricular septum (PA-IVS) scenarios from term_neonate_72h: a term
// neonate of 3.545 kg at 72 h, the duct held open on PGE1, in two types that differ in the size of the right
// ventricle and of its inlet (tricuspid) valve. Levers calibrated 2026-12-23 (see docs/PaivsReference.md).
//
// PA-IVS: the pulmonary valve is atretic and the ventricular septum intact, so the RV is a BLIND chamber.
//   - all systemic venous return crosses the foramen ovale right-to-left and mixes in the left heart; the LV is
//     the only effective pump, so SpO2 is set by Qp:Qs (complete mixing)
//   - pulmonary blood flow is entirely duct-dependent (aorta -> PA)
//   - the blind RV is suprasystemic in both types (catheter data: Lee 2009 RV/LV 1.43-2.33 even with a tripartite
//     RV and severe TR; Giordano 2022 RV/Ao 1.6 +/- 0.4; Rudolph Fig 15.4 RV 120/12 vs Ao 80/50). Its only outlet
//     is tricuspid regurgitation
//
// Types (user decision 2026-12-23; Basel figures 077_1 and 077_3):
//   paivs             tripartite RV, tricuspid valve near normal (TV/MV ~0.95, Manhem 2025), severe TR with a
//                     large regurgitant volume; RV ~1.3-1.5 x systemic
//   paivs_small_rv    small (uni/bipartite) hypertrophied RV, small tricuspid valve (TV/MV ~0.55; z <= -2.5 =
//                     the RV-dependent-coronary type, Satou 2000), little TR volume at a fast jet; RV ~1.5-2 x
//                     systemic. The coronary sinusoids themselves are NOT modelled (no coronary vessel network)
//
// Levers (live model, then warmed, baked and serialized like scripts/_make_tof.mjs):
//   A atresia     RV_PA disabled + no_flow; Shunts.diameter_vsd 0 (intact septum)
//   B tricuspid   both halves of the divided tricuspid valve (RAIVCI_RV, RASVC_RV): annulus = tv_ratio x the
//                 mitral annulus (split over the two halves, / sqrt 2), regurgitant leak a_min_frac = tr
//   C RV          u_vol x rv_uvol (cavity size), el_k x rv_elk (diastolic stiffness of a thick wall),
//                 el_max x rv_emax (contractility), HeartFunction.wall_frac_rv = wall_frac_lv (a wall built for
//                 suprasystemic pressure since fetal life, as _make_tof.mjs step 4)
//   D atrial      Shunts.diameter_fo (non-restrictive: the whole systemic venous return passes R -> L)
//   E duct        Pda diameter (mm) held open on PGE1 (diameter_relative 1), the only pulmonary supply
//   F breathing   hypoxic ventilatory depression re-anchored to the resting PaO2 (as _make_tof.mjs step 6)
//
//   node scripts/_make_paivs.mjs <key|--all> [--tv-ratio R] [--tr F] [--rv-uvol X] [--rv-elk X] [--rv-emax X]
//                                [--fo MM] [--duct MM] [--seconds 300] [--write | --out DIR]
//   then add the septum: node scripts/_add_septum.mjs paivs paivs_small_rv (--refit after a regeneration)
import fs from "node:fs";
import { removeSeptum } from "./_septum.mjs";
import { createEngine } from "./_harness.mjs";
import { serializeState } from "./_serialize_state.mjs";
import { calibrateSourceResistance } from "./_source_resistance.mjs";
import { SHUNT_STYLE, hideConnectors, simplifyDiagram } from "./_diagram.mjs";

const argv = process.argv.slice(2);
const opt = (n, d) => { const i = argv.indexOf(n); return i >= 0 && argv[i + 1] !== undefined ? Number(argv[i + 1]) : d; };
const HVD_REST_FRAC = 0.95;

// ---- lever table (starting points) ---------------------------------------------------------------------
const PAIVS = {
  paivs: {
    tv_ratio: 0.95, tr: 0.1, rv_uvol: 1.0, rv_elk: 1.0, rv_emax: 1.5, fo: 6, duct: 3.5,
    title: "PULMONARY ATRESIA, INTACT SEPTUM (PGE1)",
    desc:
      "Term neonate (3.5 kg, 72 h) with pulmonary atresia and an intact ventricular septum, tripartite right ventricle. The pulmonary valve is atretic, so the right ventricle is blind: it contracts to about 100 mmHg, 1.4 times the left ventricle, and empties only backwards through severe tricuspid regurgitation (a 4.6 m/s jet). All systemic venous return crosses the foramen ovale right-to-left and mixes in the left heart, so the left ventricle is the only pump. The lungs are fed entirely by the ductus arteriosus (3.5 mm), held open on prostaglandin E1. SpO2 77 %.",
  },
  paivs_small_rv: {
    tv_ratio: 0.55, tr: 0.03, rv_uvol: 0.4, rv_elk: 3.0, rv_emax: 2.0, fo: 6, duct: 3.5,
    title: "PULMONARY ATRESIA, INTACT SEPTUM, SMALL RV (PGE1)",
    desc:
      "Term neonate (3.5 kg, 72 h) with pulmonary atresia, an intact ventricular septum and a small, hypertrophied right ventricle with a small tricuspid valve (the type at risk of a right-ventricle-dependent coronary circulation; the coronary sinusoids themselves are not modelled). The blind right ventricle reaches about 130 mmHg, 1.9 times the left ventricle, pushes the septum into the left ventricle, and leaks little back through the tricuspid valve (a 5.5 m/s jet). All systemic venous return crosses the foramen ovale right-to-left; the lungs are fed entirely by the ductus arteriosus (3.5 mm), held open on prostaglandin E1. SpO2 79 %.",
  },
};

const SECONDS = opt("--seconds", 300);
const WRITE = argv.includes("--write");
const OUT = (() => { const i = argv.indexOf("--out"); return i >= 0 ? argv[i + 1] : null; })();
const keys = argv.includes("--all") ? Object.keys(PAIVS) : argv.filter((a, i) => !a.startsWith("-") && !argv[i - 1]?.startsWith("--"));
if (keys.length === 0 || keys.some((k) => !PAIVS[k])) {
  console.error(`usage: node scripts/_make_paivs.mjs <key|--all> [levers]\nkeys: ${Object.keys(PAIVS).join(", ")}`);
  process.exit(1);
}
const dir = new URL("../model_definitions/", import.meta.url);
const say = (...a) => process.stderr.write(a.join(" ") + "\n");

const PAIVS_DIAGRAM = {
  hide: ["IPS", "COR", "VSD", "RV_AA"],
  lump: [
    { name: "RLB", label: "LOWER\nBODY", members: ["RLB", "LS", "KID", "INT", "VLB"] },
    { name: "RUB", label: "UPPER\nBODY", members: ["RUB", "BR", "VUB"], layout: { sprite: { pos: { y: 0.32 } } } },
  ],
  layout: {
    SVC: { sprite: { pos: { x: -0.56, y: 0.2 } } },
    IVCI: { sprite: { pos: { dgs: 145 } } },
    ...SHUNT_STYLE.layout,
  },
  labels: { ...SHUNT_STYLE.labels, IVCI: "IVC" },
  settings: { ...SHUNT_STYLE.settings, scaling: 1 },
};
function paivsDiagram(baseDiagram, cfg) {
  const dd = structuredClone(baseDiagram);
  hideConnectors(dd.components, "RV_PA");
  if (dd.components.TITLE) dd.components.TITLE.label = cfg.title;
  return simplifyDiagram(dd, PAIVS_DIAGRAM);
}

// mean read-outs over a window (the raw flows are instantaneous)
function measure(eng, model, seconds = 10) {
  const M = model.models, w = model.weight, SL = 0.005, n = Math.round(seconds / SL);
  const acc = {}, add = (k, v) => { acc[k] = (acc[k] || 0) + (v ?? 0) / n; };
  let rvPk = -1e9, lvPk = -1e9, aoPk = -1e9, aoMin = 1e9, trV = 0, rvMin = 1e9;
  for (let i = 0; i < n; i++) {
    eng.calc(SL);
    const tri = M.RAIVCI_RV.flow + M.RASVC_RV.flow;
    add("tr", tri < 0 ? -tri : 0); add("ti", tri > 0 ? tri : 0);
    add("fo", M.Shunts.flow_fo); add("da", M.Pda.flow_pa ?? M.Pda.flow); add("lvo", M.LV_AA.flow);
    add("ra", (M.RAIVCI.pres + M.RASVC.pres) / 2); add("la", M.LA.pres);
    rvPk = Math.max(rvPk, M.RV.pres); lvPk = Math.max(lvPk, M.LV.pres); rvMin = Math.min(rvMin, M.RV.pres);
    aoPk = Math.max(aoPk, M.AA.pres); aoMin = Math.min(aoMin, M.AA.pres);
    // TR jet velocity = backward flow / open area (the valve's own velocity read-out is blank while the leaflets are shut)
    for (const v of [M.RAIVCI_RV, M.RASVC_RV]) if (v.flow < 0 && v.area_eff > 0) trV = Math.max(trV, -v.flow / 1000 / v.area_eff);
  }
  const pk = (L_s) => (L_s * 60000) / w; // L/s -> mL/kg/min
  const Mon = M.Monitor;
  return {
    spo2: Mon.sao2_pre, map: Mon.minmax.abp_pre_pres_mean, pap: Mon.minmax.pap_pres_mean, hr: Mon.heart_rate,
    ao: `${aoPk.toFixed(0)}/${aoMin.toFixed(0)}`, rv: `${rvPk.toFixed(0)}/${rvMin.toFixed(0)}`, rv_lv: rvPk / lvPk,
    tr_flow: pk(acc.tr), tri_in: pk(acc.ti), tr_v: trV, fo: pk(acc.fo), duct: pk(acc.da), lvo: pk(acc.lvo),
    ra: acc.ra, la: acc.la, sv_so2: (M.RAIVCI.so2 + M.RASVC.so2) / 2, ph: M.AA.ph, lact: M.AA.solutes?.lactate ?? M.AA.lactate, 
  };
}
const fmt = (r) => Object.entries(r).map(([k, v]) => `${k} ${typeof v === "number" ? v.toFixed(k === "rv_lv" || k === "tr_v" ? 2 : 1) : v}`).join(", ");

const eng = await createEngine();
for (const key of keys) {
  const base = PAIVS[key];
  const cfg = {
    ...base,
    tv_ratio: opt("--tv-ratio", base.tv_ratio), tr: opt("--tr", base.tr), rv_uvol: opt("--rv-uvol", base.rv_uvol),
    rv_elk: opt("--rv-elk", base.rv_elk), rv_emax: opt("--rv-emax", base.rv_emax), fo: opt("--fo", base.fo), duct: opt("--duct", base.duct),
  };
  const j = JSON.parse(fs.readFileSync(new URL("term_neonate_72h.json", dir), "utf8"));
  j.model_definition = removeSeptum(j.model_definition);
  const baselineWeight = j.model_definition._baseline_weight;
  const model = eng.build(j.model_definition);
  if (!model?.models) { say(`build failed (${key})`); process.exit(1); }
  const M = model.models;

  // A. pulmonary atresia, intact septum
  M.RV_PA.is_enabled = false; M.RV_PA.no_flow = true; M.RV_PA.flow = 0;
  M.Shunts.diameter_vsd = 0;
  // B. tricuspid valve: annulus relative to the mitral, and the regurgitant leak
  const tvHalf = (cfg.tv_ratio * M.LA_LV.diameter) / Math.SQRT2;
  for (const v of [M.RAIVCI_RV, M.RASVC_RV]) { v.diameter = tvHalf; v.a_min_frac = cfg.tr; }
  // C. the blind right ventricle
  M.RV.u_vol *= cfg.rv_uvol;
  M.RV.el_k *= cfg.rv_elk;
  M.RV.el_max *= cfg.rv_emax;
  M.HeartFunction.wall_frac_rv = M.HeartFunction.wall_frac_lv;
  // D. non-restrictive atrial communication
  M.Shunts.diameter_fo = cfg.fo;
  // E. duct held open on PGE1
  M.Pda.diameter_ao_max = cfg.duct; M.Pda.diameter_pa_max = cfg.duct; M.Pda.diameter_relative = 1.0;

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
  say(`${key}: TV/MV ${cfg.tv_ratio}, TR ${cfg.tr}, RV u_vol x${cfg.rv_uvol} el_k x${cfg.rv_elk} el_max x${cfg.rv_emax}, FO ${cfg.fo}, duct ${cfg.duct}`);
  say(`  ${fmt(measure(eng, model))}`);

  j.diagram_definition = paivsDiagram(j.diagram_definition, cfg);
  j.name = key;
  j.description = cfg.desc;
  j.provenance = "script-generated";
  j.provenance_note = "derived from term_neonate_72h by scripts/_make_paivs.mjs (PA-IVS lever table)";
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
  } else if (OUT) { fs.writeFileSync(`${OUT}/${key}.json`, text); say(`  wrote ${OUT}/${key}.json`); }
}
