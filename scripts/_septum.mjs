// Shared helper: add an interventricular Septum to a scenario definition (in memory), and split the LV/RV
// elastances into free wall + septum.
//
// Two ways to split:
//
// 1. "simple" (insertSeptum(def, G, true, GD)): each ventricle keeps its total stiffness with the OTHER
//    ventricle's pressure held fixed:
//      systolic  (linear):    E_lvf = E_lv / (1 - G),   1/E_rvf = 1/E_rv - G/E_lv
//      diastolic (quadratic): the same rule on sqrt(el_k), with the diastolic gain GD
//    It ignores that the other ventricle pushes back, so the baseline moves (term_neonate_72h, GD 0.33:
//    LV EDV -16%, LVO -13%).
//
// 2. "baseline-preserving" (preserveBaseline(def, G, GD)): records the scenario WITHOUT a septum for a few
//    beats (LV/RV volume, pressure, activation), then fits the LV and RV free-wall el_max and el_k so that,
//    with the septum, the same volumes give the same pressures along that whole recording. At the baseline
//    the patient then behaves as calibrated; the interaction shows up only when the load changes.
import { createEngine } from "./_harness.mjs";

// fw_factors records the free-wall multipliers that were baked into LV/RV, so the split can be undone and
// refitted (_add_septum.mjs --refit); the Septum model itself does not use it
const SEPTUM = (G, GD, walls) => ({ name: "IVS", model_type: "Septum", description: "interventricular septum", is_enabled: true, lv: "LV", rv: "RV", gain_rl: G, gain_rl_dia: GD, u_vol: 0, fw_factors: walls || { lv: { max: 1, k: 1 }, rv: { max: 1, k: 1 } } });

// undo a baked split: divide the recorded free-wall multipliers back out and remove the septum
export function removeSeptum(def) {
  const d = structuredClone(def);
  const comps = d.models.Heart.components;
  const w = comps.IVS?.fw_factors;
  if (w) {
    for (const [name, m] of [["LV", w.lv], ["RV", w.rv]]) {
      const c = comps[name];
      c.el_max /= m.max;
      c.el_k /= m.k;
      c.el_min /= m.k;
    }
  }
  delete comps.IVS;
  return d;
}

// multipliers on the free walls' el_max and el_k (el_min follows el_k) of the "simple" split
export function simpleSplit(def, G = 0.146, GD = 0.33) {
  const { LV: lv, RV: rv } = def.models.Heart.components;
  const lv_max = lv.el_max / (1 - G);
  const rv_max = 1 / (1 / rv.el_max - G / lv.el_max);
  const sk_lv = Math.sqrt(lv.el_k), sk_rv = Math.sqrt(rv.el_k);
  const lv_k = (sk_lv / (1 - GD)) ** 2;
  const rv_k = (1 / (1 / sk_rv - GD / sk_lv)) ** 2;
  return { lv: { max: lv_max / lv.el_max, k: lv_k / lv.el_k }, rv: { max: rv_max / rv.el_max, k: rv_k / rv.el_k } };
}

// add the septum after the RV; walls = multipliers { lv: {max, k}, rv: {max, k} } on the free walls, or
// SPLIT = true for the simple split, or neither for no split
export function insertSeptum(def, G = 0.146, SPLIT = true, GD = 0.33, walls = null) {
  const d = structuredClone(def);
  const comps = d.models.Heart.components;
  const w = walls || (SPLIT ? simpleSplit(def, G, GD) : null);
  if (w) {
    for (const [name, m] of [["LV", w.lv], ["RV", w.rv]]) {
      const c = comps[name];
      c.el_max *= m.max;
      c.el_k *= m.k;
      c.el_min *= m.k;
    }
  }
  const out = {};
  for (const [k, v] of Object.entries(comps)) {
    out[k] = v;
    if (k === "RV") out.IVS = SEPTUM(G, GD, w);
  }
  d.models.Heart.components = out;
  return d;
}

// --- baseline-preserving split ---------------------------------------------------------------------------

// record the scenario without a septum: per model step the ventricles' volume, recoil pressure, activation,
// effective elastances and source-resistance factor (HeartChamber.recoil_at; 1 without sr_ks)
export async function recordBaseline(def, { seconds = 60, beats = 4, every = 2 } = {}) {
  const eng = await createEngine();
  const model = eng.build(structuredClone(def));
  eng.calc(seconds);
  const { LV: lv, RV: rv, Heart: H } = model.models;
  const dt = model.modeling_stepsize;
  const n = Math.round((beats * 60) / H.heart_rate / dt);
  const wall = (c) => ({ v: c.vol, p: c.pres_in, act: c.act_factor, emin: c.el_min_eff, emax: c.el_max_eff, ek: c.el_k_eff, u: c.u_vol_eff, sr: c.sr_ks > 0 ? 1 - c.sr_ks_eff * c.sr_q_out : 1 });
  const rec = [];
  for (let i = 0; i < n; i++) {
    eng.calc(dt);
    if (i % every === 0) rec.push({ l: wall(lv), r: wall(rv) });
  }
  return rec;
}

// the chamber pressure law (HeartChamber.recoil_at, with the recorded source-resistance factor w.sr, and
// TimeVaryingElastance.stiffness_at) for a wall w with multipliers m. Without w.sr the fit would read the
// pressure lost during ejection as a weaker wall
const recoil = (w, m, v) => {
  const s = v - w.u;
  const ed = (s > 0 ? w.ek * m.k * s * s : 0) + w.emin * m.k * s;
  return ((s * w.emax * m.max - ed) * w.act + ed) * w.sr;
};
const stiff = (w, m, v) => {
  const s = v - w.u;
  const ed = (s > 0 ? 2 * w.ek * m.k * s : 0) + w.emin * m.k;
  return (w.emax * m.max - ed) * w.act + ed;
};

// pressures of the recorded beats with a septum (Septum.calc_model + Septum.solve, offline)
function withSeptum(rec, walls, G, GD) {
  const r_sys = (1 - G) / G, r_dia = (1 - GD) / GD;
  let x = 0;
  const out = [];
  for (const { l, r } of rec) {
    const el_spt = (r_dia + (r_sys - r_dia) * l.act) * stiff(l, walls.lv, l.v - x);
    for (let i = 0; i < 20; i++) {
      const f = recoil(l, walls.lv, l.v - x) - recoil(r, walls.rv, r.v + x) - el_spt * x;
      const fp = -(stiff(l, walls.lv, l.v - x) + stiff(r, walls.rv, r.v + x) + el_spt);
      if (fp > -1e-9) break;
      const dx = -f / fp;
      x += dx;
      if (Math.abs(dx) < 1e-12) break;
    }
    out.push([recoil(l, walls.lv, l.v - x), recoil(r, walls.rv, r.v + x)]);
  }
  return out;
}

// weighted pressure errors (mmHg); the weight keeps diastole (a few mmHg) from being swamped by systole
function residuals(rec, walls, G, GD) {
  const p = withSeptum(rec, walls, G, GD);
  const res = [];
  rec.forEach(({ l, r }, i) => {
    res.push((p[i][0] - l.p) / (1 + Math.abs(l.p) / 10));
    res.push((p[i][1] - r.p) / (1 + Math.abs(r.p) / 10));
  });
  return res;
}

const toWalls = (th) => ({ lv: { max: Math.exp(th[0]), k: Math.exp(th[1]) }, rv: { max: Math.exp(th[2]), k: Math.exp(th[3]) } });

// Levenberg-Marquardt on the log multipliers [LV el_max, LV el_k, RV el_max, RV el_k]
export function fitWalls(rec, G, GD, start) {
  let th = [start.lv.max, start.lv.k, start.rv.max, start.rv.k].map(Math.log);
  let res = residuals(rec, toWalls(th), G, GD);
  let cost = res.reduce((a, b) => a + b * b, 0);
  let lambda = 1e-2;
  for (let it = 0; it < 50; it++) {
    const J = th.map((_, j) => {
      const t2 = th.slice();
      t2[j] += 1e-4;
      const r2 = residuals(rec, toWalls(t2), G, GD);
      return r2.map((v, i) => (v - res[i]) / 1e-4);
    });
    // normal equations (J^T J + lambda diag) d = -J^T r
    const A = th.map((_, a) => th.map((_, b) => J[a].reduce((s, v, i) => s + v * J[b][i], 0)));
    const g = th.map((_, a) => J[a].reduce((s, v, i) => s + v * res[i], 0));
    let improved = false;
    for (let tries = 0; tries < 10 && !improved; tries++) {
      const M = A.map((row, a) => row.map((v, b) => v + (a === b ? lambda * (v || 1) : 0)));
      const d = solve4(M, g.map((v) => -v));
      const t2 = th.map((v, j) => v + d[j]);
      const r2 = residuals(rec, toWalls(t2), G, GD);
      const c2 = r2.reduce((a, b) => a + b * b, 0);
      if (c2 < cost) { th = t2; res = r2; const dc = cost - c2; cost = c2; lambda /= 3; improved = true; if (dc < 1e-10 * cost) it = 1e9; }
      else lambda *= 4;
    }
    if (!improved) break;
  }
  // unweighted fit quality in mmHg, split by phase
  const p = withSeptum(rec, toWalls(th), G, GD);
  const rms = (sel, k, side) => {
    const e = rec.map((s, i) => (sel(s) ? (p[i][k] - s[side].p) ** 2 : null)).filter((v) => v !== null);
    return +Math.sqrt(e.reduce((a, b) => a + b, 0) / Math.max(e.length, 1)).toFixed(3);
  };
  const dia = (s) => s.l.act < 0.01, sys = (s) => s.l.act > 0.5;
  return {
    walls: toWalls(th),
    rms_mmHg: { lv_dia: rms(dia, 0, "l"), lv_sys: rms(sys, 0, "l"), rv_dia: rms(dia, 1, "r"), rv_sys: rms(sys, 1, "r") },
  };
}

function solve4(M, b) {
  const n = b.length, A = M.map((r, i) => [...r, b[i]]);
  for (let c = 0; c < n; c++) {
    let piv = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[piv][c])) piv = r;
    [A[c], A[piv]] = [A[piv], A[c]];
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const f = A[r][c] / A[c][c];
      for (let k = c; k <= n; k++) A[r][k] -= f * A[c][k];
    }
  }
  return A.map((r, i) => r[n] / r[i]);
}

// record the baseline, fit the free walls, return { def (with septum), walls, rms_mmHg }
export async function preserveBaseline(def, G = 0.146, GD = 0.33, opts = {}) {
  const rec = await recordBaseline(def, opts);
  const fit = fitWalls(rec, G, GD, simpleSplit(def, G, GD));
  return { def: insertSeptum(def, G, false, GD, fit.walls), ...fit };
}
