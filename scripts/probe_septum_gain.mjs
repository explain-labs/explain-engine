// Interventricular septum: measures the direct cross-talk gains through the cycle.
//
// Maughan, Sunagawa & Sagawa 1987 (Am J Physiol 253:H1381) define the gain as the change in one ventricle's
// pressure per unit change in the other's, with the first ventricle isovolumic:
//   G_RL = dP_lv / dP_rv  (LV volume fixed, RV volume perturbed)   measured 0.146 (dog, systole)
//   G_LR = dP_rv / dP_lv  (RV volume fixed, LV volume perturbed)   measured 0.08
// The probe runs the scenario with a septum (scripts/_septum.mjs), and at every sample perturbs one
// ventricle's volume by a small amount, re-solving the septum with the engine's own Septum.solve.
//
// Usage:
//   node scripts/probe_septum_gain.mjs [scenario] [--gain G] [--gain-dia GD] [--pvr F] [--seconds N] [--beats B] [--split fit|simple|none]
import fs from "node:fs";
import { createEngine } from "./_harness.mjs";
import { insertSeptum, simpleSplit, preserveBaseline } from "./_septum.mjs";

const argv = process.argv.slice(2);
const opt = (n, d) => { const i = argv.indexOf(n); return i >= 0 && argv[i + 1] !== undefined ? Number(argv[i + 1]) : d; };
const scenario = argv[0] && !argv[0].startsWith("-") ? argv[0] : "term_neonate_72h";
const G = opt("--gain", 0.146);
const GD = opt("--gain-dia", 0.33);
const PVR = opt("--pvr", 1);
const SECONDS = opt("--seconds", 60);
const BEATS = opt("--beats", 5);
const SPLIT_MODE = (() => { const i = argv.indexOf("--split"); return i >= 0 ? argv[i + 1] : "fit"; })(); // fit | simple | none
const DV = 1e-5; // perturbation: 0.01 ml

const json = JSON.parse(fs.readFileSync(new URL(`../model_definitions/${scenario}.json`, import.meta.url), "utf8"));
// free-wall multipliers: fitted on the scenario's own baseline (no PVR change), the simple split, or none
async function wallsFor(def) {
  if (SPLIT_MODE === "fit") {
    const { walls, rms_mmHg } = await preserveBaseline(def, G, GD);
    console.error(`baseline-preserving split: LV el_max x${walls.lv.max.toFixed(3)} el_k x${walls.lv.k.toFixed(3)}, RV el_max x${walls.rv.max.toFixed(3)} el_k x${walls.rv.k.toFixed(3)}; fit rms (mmHg) ${JSON.stringify(rms_mmHg)}`);
    return walls;
  }
  return SPLIT_MODE === "simple" ? simpleSplit(def, G, GD) : null;
}
const def = insertSeptum(json.model_definition || json, G, false, GD, await wallsFor(json.model_definition || json));
if (PVR !== 1) def.models.Circulation.pvr_factor_art = PVR;

const eng = await createEngine();
const model = eng.build(def);
eng.calc(SECONDS);
const { LV: lv, RV: rv, IVS: ivs, Heart: heart } = model.models;

// pressures of both ventricles (recoil, no external pressure: it is equal on both and cancels in the gain)
function pressures(v_lv, v_rv) {
  const { x } = ivs.solve(v_lv, v_rv, ivs.vol_spt, ivs.el_spt);
  return [lv.recoil_at(v_lv - x), rv.recoil_at(v_rv + x)];
}

const dt = model.modeling_stepsize;
const n = Math.round((BEATS * 60) / heart.heart_rate / dt);
const bins = { systole: [], diastole: [], all: [] };
for (let i = 0; i < n; i++) {
  eng.calc(dt);
  const [pl0, pr0] = pressures(lv.vol, rv.vol);
  const [pl1, pr1] = pressures(lv.vol, rv.vol + DV); // LV isovolumic, load the RV
  const [pl2, pr2] = pressures(lv.vol + DV, rv.vol); // RV isovolumic, load the LV
  const g_rl = (pl1 - pl0) / (pr1 - pr0);
  const g_lr = (pr2 - pr0) / (pl2 - pl0);
  const row = { g_rl, g_lr, el_ratio: ivs.el_spt / lv.stiffness_at(lv.vol - ivs.vol_spt) };
  bins.all.push(row);
  if (lv.act_factor > 0.95) bins.systole.push(row); // around peak activation (end systole)
  if (lv.act_factor < 0.01) bins.diastole.push(row); // relaxed
}

const stat = (rows, k) => {
  const v = rows.map((r) => r[k]).filter(Number.isFinite);
  if (!v.length) return null;
  return { mean: +(v.reduce((a, b) => a + b, 0) / v.length).toFixed(3), min: +Math.min(...v).toFixed(3), max: +Math.max(...v).toFixed(3) };
};
const out = { scenario, gain_rl_param: G, pvr_factor: PVR, samples: n };
for (const [phase, rows] of Object.entries(bins)) {
  out[phase] = { n: rows.length, G_RL: stat(rows, "g_rl"), G_LR: stat(rows, "g_lr"), septum_over_lvfw: stat(rows, "el_ratio") };
}
console.error(JSON.stringify(out, null, 1));
