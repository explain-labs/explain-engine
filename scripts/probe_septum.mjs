// Interventricular septum probe: runs a scenario without and with a Septum and compares the haemodynamics.
//
// The septum is inserted into Heart.components right after the RV (it must step after both ventricles and
// before the valves), and the LV/RV elastances are split into free wall + septum so that each ventricle's
// total stiffness stays what the scenario was calibrated to (see docs/Septum.md):
//   systolic  (linear):    E_lvf = E_lv / (1 - G),          1/E_rvf = 1/E_rv - G/E_lv
//   diastolic (quadratic): the same rule on sqrt(el_k)
//
// Usage:
//   node scripts/probe_septum.mjs [scenario] [--gain G] [--gain-dia GD] [--split fit|simple|none] [--seconds N] [--window W] [--no-ans]
//                                 [--pvr F] [--rv-delay S]   (F multiplies the pulmonary vascular resistance in both runs)
import fs from "node:fs";
import { createEngine } from "./_harness.mjs";
import { insertSeptum, simpleSplit, preserveBaseline } from "./_septum.mjs";

const argv = process.argv.slice(2);
const scenario = argv.find((a, i) => !a.startsWith("-") && !(i > 0 && argv[i - 1].startsWith("--") && argv[i - 1] !== "--no-split" && argv[i - 1] !== "--no-ans")) || "term_neonate_72h";
const opt = (n, d) => { const i = argv.indexOf(n); return i >= 0 && argv[i + 1] !== undefined ? Number(argv[i + 1]) : d; };
const G = opt("--gain", 0.146);
const GD = opt("--gain-dia", 0.33);
const SECONDS = opt("--seconds", 60);
const WINDOW = opt("--window", 10);
const PVR = opt("--pvr", 1);
const RV_DELAY = opt("--rv-delay", 0); // s, Heart.rv_delay in both runs (after the baseline fit)
const SPLIT_MODE = (() => { const i = argv.indexOf("--split"); return i >= 0 ? argv[i + 1] : "fit"; })(); // fit | simple | none
const NO_ANS = argv.includes("--no-ans");

const base = JSON.parse(fs.readFileSync(new URL(`../model_definitions/${scenario}.json`, import.meta.url), "utf8"));
const defOf = (j) => j.model_definition || j;

// free-wall multipliers: fitted on the scenario's own baseline (no PVR change), the simple split, or none
async function wallsFor(def) {
  if (SPLIT_MODE === "fit") {
    const { walls, rms_mmHg } = await preserveBaseline(def, G, GD);
    console.error(`baseline-preserving split: LV el_max x${walls.lv.max.toFixed(3)} el_k x${walls.lv.k.toFixed(3)}, RV el_max x${walls.rv.max.toFixed(3)} el_k x${walls.rv.k.toFixed(3)}; fit rms (mmHg) ${JSON.stringify(rms_mmHg)}`);
    return walls;
  }
  return SPLIT_MODE === "simple" ? simpleSplit(def, G, GD) : null;
}

function scalePvr(def) {
  if (RV_DELAY !== 0) def.models.Heart.rv_delay = RV_DELAY;
  // the user-facing pulmonary arteriolar resistance lever (Circulation.pvr_factor_art)
  if (PVR !== 1 && def.models.Circulation) def.models.Circulation.pvr_factor_art = PVR;
  return def;
}

async function run(def) {
  const eng = await createEngine();
  const model = eng.build(def);
  if (NO_ANS && model.models.Ans) model.models.Ans.is_enabled = false;
  eng.calc(SECONDS);
  const m = model.models;
  const dt = 0.005, n = Math.round(WINDOW / dt);
  const acc = {};
  const add = (k, v) => { const a = (acc[k] ||= { min: Infinity, max: -Infinity, sum: 0 }); a.min = Math.min(a.min, v); a.max = Math.max(a.max, v); a.sum += v; };
  let maxIt = 0;
  // foramen ovale / atrial shunt resistors (Shunts components from LA), + = left-to-right
  const foNames = Object.keys(m.Shunts?.components || {}).filter((k) => m[k] && m[k].comp_from === "LA");
  let foSum = 0, lvMin = Infinity, vsptEs = 0;
  for (let i = 0; i < n; i++) {
    eng.calc(dt);
    foSum += foNames.reduce((acc, k) => acc + (m[k].is_enabled ? m[k].flow : 0), 0);
    if (m.LV.vol < lvMin) { lvMin = m.LV.vol; vsptEs = m.IVS ? m.IVS.vol_spt * 1000 : 0; }
    add("AA", m.AA.pres); add("PA", m.PA.pres); add("LV", m.LV.pres); add("RV", m.RV.pres);
    add("LV_vol", m.LV.vol * 1000); add("RV_vol", m.RV.vol * 1000);
    if (m.IVS) { add("EI_es", m.IVS.ecc_index_es); add("EI_ed", m.IVS.ecc_index_ed); add("vol_spt", m.IVS.vol_spt * 1000); add("pres_trans", m.IVS.pres_trans); maxIt = Math.max(maxIt, m.IVS.iterations); }
  }
  const H = m.Heart;
  const r = (k) => acc[k] && { min: +acc[k].min.toFixed(2), max: +acc[k].max.toFixed(2), mean: +(acc[k].sum / n).toFixed(2) };
  return {
    HR: +H.heart_rate.toFixed(1),
    ABP: r("AA"), PAP: r("PA"), LVP: r("LV"), RVP: r("RV"),
    LV_vol_ml: r("LV_vol"), RV_vol_ml: r("RV_vol"),
    LV_sv_ml: +(H.lv_sv * 1000).toFixed(2), RV_sv_ml: +(H.rv_sv * 1000).toFixed(2),
    LVO_ml_kg_min: +(H.lv_sv * 1e3 * H.heart_rate / def.weight).toFixed(0),
    RVO_ml_kg_min: +(H.rv_sv * 1e3 * H.heart_rate / def.weight).toFixed(0),
    LV_ef: +H.lv_ef.toFixed(3), RV_ef: +H.rv_ef.toFixed(3),
    LV_edp: +H.lv_edp.toFixed(2), RV_edp: +H.rv_edp.toFixed(2),
    RVSP_SAP: +(acc.RV.max / acc.AA.max).toFixed(2),
    PAPm_SAPm: +((acc.PA.sum / n) / (acc.AA.sum / n)).toFixed(2),
    FO_ml_kg_min: +((foSum / n) * 60 * 1000 / def.weight).toFixed(0),
    SaO2_pre: m.Monitor ? +m.Monitor.sao2_pre.toFixed(1) : undefined,
    vol_spt_es_ml: +vsptEs.toFixed(2),
    EI_es: acc.EI_es ? +(acc.EI_es.sum / n).toFixed(2) : undefined,
    EI_ed: acc.EI_ed ? +(acc.EI_ed.sum / n).toFixed(2) : undefined,
    vol_spt_ml: r("vol_spt"), pres_trans: r("pres_trans"), newton_max_iter: m.IVS ? maxIt : undefined,
  };
}

const walls = await wallsFor(defOf(structuredClone(base)));
const def0 = scalePvr(defOf(structuredClone(base)));
const res = { scenario, gain_rl: G, gain_rl_dia: GD, split: SPLIT_MODE, walls, pvr_factor: PVR, without: await run(def0), with: await run(insertSeptum(def0, G, false, GD, walls)) };
console.error(JSON.stringify(res, null, 1));
