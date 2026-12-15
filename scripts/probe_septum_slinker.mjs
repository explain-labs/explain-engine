// Interventricular septum: direct vs series ventricular interaction after a sudden pulmonary artery
// constriction, after Slinker & Glantz 1986 (Am J Physiol 251:H1062).
//
// Slinker & Glantz constricted the PA in dogs and separated the change in LV size into a direct part (through
// the septum and pericardium, in the same beat) and a series part (less blood through the lungs, a few beats
// later). With the pericardium closed, direct was ~1/2 of series at end-diastole and ~1/3 at end-systole;
// with it removed ~1/5 and ~1/6.
//
// In the model the split can be made directly: run the same constriction with and without a septum.
// Without a septum every LV change is series. Direct = (change with septum) - (change without septum).
// The ANS is frozen at the moment of constriction (a few-beat transient, as in the dog experiments).
//
// Usage:
//   node scripts/probe_septum_slinker.mjs [scenario] [--constrict F] [--gain G] [--gain-dia GD] [--seconds N] [--beats B]
//                                         [--no-pericardium] [--no-breathing] [--split fit|simple|none]
//   --no-breathing stops spontaneous breathing at the constriction (removes the respiratory beat-to-beat noise).
//   --constrict F multiplies the main PA resistors (PA_PAAL, PA_PAAR); default 10.
import fs from "node:fs";
import { createEngine } from "./_harness.mjs";
import { insertSeptum, simpleSplit, preserveBaseline } from "./_septum.mjs";

const argv = process.argv.slice(2);
const opt = (n, d) => { const i = argv.indexOf(n); return i >= 0 && argv[i + 1] !== undefined ? Number(argv[i + 1]) : d; };
const scenario = argv[0] && !argv[0].startsWith("-") ? argv[0] : "term_neonate_72h";
const F = opt("--constrict", 10);
const G = opt("--gain", 0.146);
const GD = opt("--gain-dia", 0.33);
const SECONDS = opt("--seconds", 60);
const BEATS = opt("--beats", 30);
const PRE = 5;
const SPLIT_MODE = (() => { const i = argv.indexOf("--split"); return i >= 0 ? argv[i + 1] : "fit"; })(); // fit | simple | none
const NO_PC = argv.includes("--no-pericardium");
const NO_BREATH = argv.includes("--no-breathing");

const json = JSON.parse(fs.readFileSync(new URL(`../model_definitions/${scenario}.json`, import.meta.url), "utf8"));
const base = json.model_definition || json;

// free-wall multipliers: fitted on the scenario's own baseline (no PVR change), the simple split, or none
async function wallsFor(def) {
  if (SPLIT_MODE === "fit") {
    const { walls, rms_mmHg } = await preserveBaseline(def, G, GD);
    console.error(`baseline-preserving split: LV el_max x${walls.lv.max.toFixed(3)} el_k x${walls.lv.k.toFixed(3)}, RV el_max x${walls.rv.max.toFixed(3)} el_k x${walls.rv.k.toFixed(3)}; fit rms (mmHg) ${JSON.stringify(rms_mmHg)}`);
    return walls;
  }
  return SPLIT_MODE === "simple" ? simpleSplit(def, G, GD) : null;
}

async function run(def) {
  const eng = await createEngine();
  const model = eng.build(def);
  const m = model.models;
  // "removed" = a sac with no stiffness; it must stay enabled, it also passes the thoracic pressure to the heart
  if (NO_PC && m.PERICARDIUM) { m.PERICARDIUM.el_base_factor_ps = 0; m.PERICARDIUM.el_k_factor_ps = 0; }
  eng.calc(SECONDS);
  const H = m.Heart;
  const dt = model.modeling_stepsize;
  const beats = [];
  let prev = H.cardiac_cycle_state, rvp_max = 0, constricted = false;
  let vmax = -Infinity, vmin = Infinity, ed = { x: 0, fw: 0 }, es = { x: 0, fw: 0 };
  while (beats.length < PRE + BEATS) {
    eng.calc(dt);
    rvp_max = Math.max(rvp_max, m.RV.pres);
    if (m.IVS) {
      if (m.LV.vol > vmax) { vmax = m.LV.vol; ed = { x: m.IVS.vol_spt * 1000, fw: m.IVS.lv_vol_fw * 1000 }; }
      if (m.LV.vol < vmin) { vmin = m.LV.vol; es = { x: m.IVS.vol_spt * 1000, fw: m.IVS.lv_vol_fw * 1000 }; }
    }
    // a new beat: Heart closes the previous one at the diastole -> systole switch
    if (prev === 0 && H.cardiac_cycle_state === 1) {
      beats.push({ ed_x: ed.x, ed_fw: ed.fw, es_x: es.x, es_fw: es.fw, lv_edv: H.lv_edv * 1000, lv_esv: H.lv_esv * 1000, rv_edv: H.rv_edv * 1000, rv_esv: H.rv_esv * 1000, rvp: rvp_max, vol_spt: m.IVS ? m.IVS.vol_spt * 1000 : 0, hr: H.heart_rate });
      rvp_max = 0;
      vmax = -Infinity; vmin = Infinity;
      if (beats.length === PRE && !constricted) {
        // constrict the main pulmonary artery at the start of a systole; freeze the ANS
        m.PA_PAAL.r_factor_ps = F;
        m.PA_PAAR.r_factor_ps = F;
        if (m.Ans) m.Ans.is_enabled = false;
        if (NO_BREATH && m.Breathing) m.Breathing.breathing_enabled = false;
        constricted = true;
      }
    }
    prev = H.cardiac_cycle_state;
  }
  // beat k (1-based after constriction) is the beat that ran under the constriction; Heart reports a beat's
  // volumes when the next one starts, so the first fully constricted beat is beats[PRE + 1]
  const pre = beats.slice(1, PRE); // drop the first (possibly partial) beat
  const mean = (k) => pre.reduce((a, b) => a + b[k], 0) / pre.length;
  const ref = { ed_x: mean("ed_x"), ed_fw: mean("ed_fw"), es_x: mean("es_x"), es_fw: mean("es_fw"), lv_edv: mean("lv_edv"), lv_esv: mean("lv_esv"), rv_edv: mean("rv_edv"), rv_esv: mean("rv_esv"), rvp: mean("rvp") };
  return { ref, post: beats.slice(PRE + 1) };
}

const without = await run(structuredClone(base));
const withS = await run(insertSeptum(base, G, false, GD, await wallsFor(base)));

const f2 = (x) => (x >= 0 ? " " : "") + x.toFixed(2);
console.error(`scenario ${scenario}, PA constriction x${F}, gain ${G}, gain_dia ${GD}, pericardium ${NO_PC ? "removed" : "present"}, breathing ${NO_BREATH ? "stopped" : "on"}`);
console.error(`baseline RV peak pressure: without ${without.ref.rvp.toFixed(1)}, with ${withS.ref.rvp.toFixed(1)} mmHg`);
console.error("beat | RVP with | dRVEDV with | dLVEDV without  with   direct  dir/ser | dLVESV without  with   direct  dir/ser | vol_spt");
const rows = [];
for (let k = 0; k < Math.min(without.post.length, withS.post.length); k++) {
  const a = without.post[k], b = withS.post[k];
  const s_ed = a.lv_edv - without.ref.lv_edv, t_ed = b.lv_edv - withS.ref.lv_edv, d_ed = t_ed - s_ed;
  const s_es = a.lv_esv - without.ref.lv_esv, t_es = b.lv_esv - withS.ref.lv_esv, d_es = t_es - s_es;
  rows.push({ k: k + 1, s_ed, t_ed, d_ed, s_es, t_es, d_es });
  if ([1, 2, 3, 4, 5, 7, 10, 15, 20, 25, 29].includes(k + 1))
    console.error(`${String(k + 1).padStart(4)} | ${b.rvp.toFixed(1).padStart(8)} | ${f2(b.rv_edv - withS.ref.rv_edv).padStart(11)} | ${f2(s_ed).padStart(14)} ${f2(t_ed).padStart(6)} ${f2(d_ed).padStart(7)} ${(d_ed / s_ed).toFixed(2).padStart(8)} | ${f2(s_es).padStart(14)} ${f2(t_es).padStart(6)} ${f2(d_es).padStart(7)} ${(d_es / s_es).toFixed(2).padStart(8)} | ${f2(b.vol_spt)}`);
}
// summary over the transient window (beats 1-10), the window a constriction study analyses
const win = rows.slice(0, 10);
const sum = (k) => win.reduce((a, r) => a + r[k], 0);
console.error(`beats 1-10: direct/series end-diastole ${(sum("d_ed") / sum("s_ed")).toFixed(2)}, end-systole ${(sum("d_es") / sum("s_es")).toFixed(2)}   (Slinker & Glantz, closed pericardium: 0.5 / 0.33; removed: 0.2 / 0.17)`);

// Within-model split (septum run only): LV volume = free-wall volume + septal deflection. The free-wall part
// follows the LV filling pressure (series), the septal part follows the RV pushing on the septum (direct).
// Heart reports the beat's max/min volume one beat late, the max/min tracked here are for the same beats.
console.error("\nwithin-model split (septum run): change in LV volume = free wall (series) + septum (direct)");
console.error("beat | ED: free wall  septum  sep/fw | ES: free wall  septum  sep/fw");
const rows2 = [];
for (let k = 0; k < withS.post.length; k++) {
  const b = withS.post[k], r = withS.ref;
  const r2 = { k: k + 1, ed_fw: b.ed_fw - r.ed_fw, ed_x: b.ed_x - r.ed_x, es_fw: b.es_fw - r.es_fw, es_x: b.es_x - r.es_x };
  rows2.push(r2);
  if ([1, 2, 3, 5, 10, 20, 29].includes(k + 1))
    console.error(`${String(k + 1).padStart(4)} | ${f2(r2.ed_fw).padStart(13)} ${f2(r2.ed_x).padStart(7)} ${(r2.ed_x / r2.ed_fw).toFixed(2).padStart(7)} | ${f2(r2.es_fw).padStart(13)} ${f2(r2.es_x).padStart(7)} ${(r2.es_x / r2.es_fw).toFixed(2).padStart(7)}`);
}
const w2 = rows2.slice(0, 10), s2 = (k) => w2.reduce((a, r) => a + r[k], 0);
console.error(`within-model beats 1-10: direct/series end-diastole ${(s2("ed_x") / s2("ed_fw")).toFixed(2)}, end-systole ${(s2("es_x") / s2("es_fw")).toFixed(2)}`);
