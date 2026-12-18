// Valve-timing and ductal-gradient probe.
//
// Measures, on one settled beat, the things that decide the transitional ductal Doppler
// pattern and that the ordinary reference probe does not report:
//
//   * when each semilunar valve opens, and the gap between them
//   * the classic systolic time intervals (RPEP/RVET, LPEP/LVET, AcT/ET) for comparison
//     with Yoshida 1983 (J Clin Ultrasound 11:431, doi 10.1002/jcu.1870110805) and
//     Shiraishi 1986
//   * the pressure-wave landmarks at BOTH ends of the duct: AAR (aortic end, the arch)
//     and PA (pulmonary end). In a 0D model these differ only by RC charging through
//     AA_AAR, never by wave transit -- that difference is what the lumped formulation
//     cannot represent.
//   * the PA - AAR gradient through the beat, and the resulting right-to-left volume,
//     its onset and its duration.
//   * how fast each ventricle generates pressure, which is what sets the valve gap.
//
// Valve timing is averaged over --beats beats (default 20): breathing moves a single beat's
// pre-ejection periods by 3-4 ms, enough to misread the gap between the valves. The summary
// gives mean, SD and range; the detailed sections below it analyse one beat (the first).
//
// Everything goes to stderr: the harness silences console.log, and a caller may want
// stdout for JSON.
//
// Usage: node scripts/_probe_valve_timing.mjs --scenario term_neonate_1h [--settle 300] [--beats 20]
//                                             [--def path/to/scenario.json] [--json]

import fs from "node:fs";
import { createEngine } from "./_harness.mjs";

const argv = process.argv.slice(2);
const opt = (flag, dflt) => {
  const i = argv.indexOf(flag);
  return i >= 0 && argv[i + 1] ? argv[i + 1] : dflt;
};
const has = (flag) => argv.includes(flag);

const SCENARIO = opt("--scenario", "term_neonate_1h");
const SETTLE = Number(opt("--settle", 300));
const BEATS = Math.max(1, Math.round(Number(opt("--beats", 20))));
const DEF_PATH = opt("--def", `./model_definitions/${SCENARIO}.json`);

const E = (...a) => process.stderr.write(a.join(" ") + "\n");
const fx = (v, n = 1, w = 0) => v.toFixed(n).padStart(w);

const def = JSON.parse(fs.readFileSync(DEF_PATH, "utf8")).model_definition;
const eng = await createEngine();
const model = eng.build(def);
const dt = model.modeling_stepsize;
E(`# ${SCENARIO}  (${DEF_PATH})  settle ${SETTLE} s, stepsize ${dt * 1000} ms`);
eng.calc(SETTLE);

const M = model.models;
const DUCT = M.AAR_DA || null; // the duct: a single resistor AAR -> PA, +ve = left-to-right

// record until BEATS whole beats (plus one for pre-roll) have been captured; cap at 120 s
const rows = [];
let nAct = 0;
for (let i = 0; i < Math.round(120 / dt) && nAct < BEATS + 2; i++) {
  eng.calc(dt);
  if (M.Heart.ncc_ventricular === 1) nAct++;
  rows.push({
    ncc: M.Heart.ncc_ventricular,
    lvp: M.LV.pres, rvp: M.RV.pres,
    aa: M.AA.pres, aar: M.AAR.pres, pa: M.PA.pres,
    av: M.LV_AA.flow, pv: M.RV_PA.flow,
    duct: DUCT ? DUCT.flow : 0,
  });
}

const starts = rows.map((r, i) => (r.ncc === 1 ? i : -1)).filter((i) => i >= 0);
if (starts.length < 3) {
  E("ERROR: fewer than three ventricular activations captured in 120 s");
  process.exit(1);
}
const A = starts[1];          // activation of the beat we analyse
const END = starts[2];        // the next activation
const beat = rows.slice(A, END);
const ms = (i) => i * dt * 1000;   // index within the beat -> ms after activation
E(`# heart rate ${fx(60 / ((END - A) * dt), 1)} /min, beat ${fx((END - A) * dt * 1000, 1)} ms`);

// ---------------------------------------------------------------- valve timing
function ejection(flowKey, b = beat) {
  const beat = b;
  const open = beat.findIndex((r) => r[flowKey] > 0);
  let close = open;
  for (let i = open; i < beat.length; i++) if (beat[i][flowKey] > 0) close = i;
  let peak = open, pv = -Infinity;
  for (let i = open; i <= close; i++) if (beat[i][flowKey] > pv) { pv = beat[i][flowKey]; peak = i; }
  return { open, close, peak, pep: ms(open), et: ms(close - open), act: ms(peak - open), peakFlow: pv };
}
const L = ejection("av");
const R = ejection("pv");

// ------------------------------------------------- valve timing over all captured beats
const per = [];
for (let k = 1; k < starts.length - 1 && per.length < BEATS; k++) {
  const b = rows.slice(starts[k], starts[k + 1]);
  const l = ejection("av", b), r = ejection("pv", b);
  per.push({
    hr: 60 / (b.length * dt),
    lpep: l.pep, rpep: r.pep, gap: r.pep - l.pep, lvet: l.et, rvet: r.et,
    a2p2: (r.pep + r.et) - (l.pep + l.et),
    lpep_lvet: l.pep / l.et, rpep_rvet: r.pep / r.et, act_et_lv: l.act / l.et, act_et_rv: r.act / r.et,
  });
}
const stat = (k) => {
  const v = per.map((p) => p[k]);
  const mean = v.reduce((a, b) => a + b, 0) / v.length;
  const sd = Math.sqrt(v.reduce((a, b) => a + (b - mean) ** 2, 0) / Math.max(1, v.length - 1));
  return { mean, sd, min: Math.min(...v), max: Math.max(...v) };
};
const SUMMARY = Object.fromEntries(Object.keys(per[0]).map((k) => [k, stat(k)]));
E("");
E(`VALVE TIMING OVER ${per.length} BEATS (ms after activation)     mean      SD          range`);
for (const [k, label, n] of [
  ["hr", "heart rate, /min", 1], ["lpep", "LPEP (aortic valve opens)", 1], ["rpep", "RPEP (pulmonary valve opens)", 1],
  ["gap", "pulmonary minus aortic opening", 1], ["lvet", "LVET", 1], ["rvet", "RVET", 1],
  ["a2p2", "A2-P2 split (pulmonary minus aortic closing)", 1],
  ["lpep_lvet", "LPEP/LVET", 3], ["rpep_rvet", "RPEP/RVET", 3], ["act_et_lv", "AcT/ET left", 3], ["act_et_rv", "AcT/ET right", 3],
]) {
  const st = SUMMARY[k];
  E(`  ${label.padEnd(46)}${fx(st.mean, n, 8)}${fx(st.sd, n, 8)}   ${fx(st.min, n)} .. ${fx(st.max, n)}`);
}

E("");
E("SEMILUNAR VALVES, one beat             left (LV->AA)   right (RV->PA)");
E(`  opens, ms after activation        ${fx(L.pep, 1, 15)}  ${fx(R.pep, 1, 15)}`);
E(`  pre-ejection period (PEP), ms     ${fx(L.pep, 1, 15)}  ${fx(R.pep, 1, 15)}`);
E(`  ejection time (ET), ms            ${fx(L.et, 1, 15)}  ${fx(R.et, 1, 15)}`);
E(`  PEP/ET                            ${fx(L.pep / L.et, 3, 15)}  ${fx(R.pep / R.et, 3, 15)}`);
E(`  acceleration time (AcT), ms       ${fx(L.act, 1, 15)}  ${fx(R.act, 1, 15)}`);
E(`  AcT/ET                            ${fx(L.act / L.et, 3, 15)}  ${fx(R.act / R.et, 3, 15)}`);
E(`  LPEP/LVET ${fx(L.pep / L.et, 3)}  vs  RPEP/LVET ${fx(R.pep / L.et, 3)}   (Yoshida 1983: RPEP/LVET > LPEP/LVET on day 1)`);
E("");
E(`  >> pulmonary opens ${fx(R.pep - L.pep, 1)} ms after aortic`);

// ------------------------------------------------- pressure generation (the cause)
function climb(pKey, openIdx) {
  // end-diastolic pressure: the minimum over the 60 ms before activation
  const pre = rows.slice(A - Math.round(0.06 / dt), A + 1).map((r) => r[pKey]);
  const ped = Math.min(...pre);
  const popen = beat[openIdx][pKey];
  let maxdp = 0;
  for (let i = 0; i < openIdx; i++) {
    const d = (beat[i + 1][pKey] - beat[i][pKey]) / dt;
    if (d > maxdp) maxdp = d;
  }
  return { ped, popen, maxdp };
}
const cl = climb("lvp", L.open), cr = climb("rvp", R.open);
// developed-pressure ratio, sampled across the isovolumic phase
const ratios = [];
for (let i = 5; i < L.open; i += 5) {
  const dl = beat[i].lvp - cl.ped, dr = beat[i].rvp - cr.ped;
  if (dl > 0.5) ratios.push(dr / dl);
}
const meanRatio = ratios.reduce((a, b) => a + b, 0) / (ratios.length || 1);

E("");
E("PRESSURE GENERATION                             LV               RV");
E(`  end-diastolic pressure, mmHg      ${fx(cl.ped, 2, 15)}  ${fx(cr.ped, 2, 15)}`);
E(`  pressure at valve opening, mmHg   ${fx(cl.popen, 2, 15)}  ${fx(cr.popen, 2, 15)}`);
E(`  pressure it had to climb, mmHg    ${fx(cl.popen - cl.ped, 2, 15)}  ${fx(cr.popen - cr.ped, 2, 15)}`);
E(`  peak dP/dt before opening, mmHg/s ${fx(cl.maxdp, 0, 15)}  ${fx(cr.maxdp, 0, 15)}`);
E(`  el_max_eff                        ${fx(M.LV.el_max_eff, 0, 15)}  ${fx(M.RV.el_max_eff, 0, 15)}`);
E(`  el_k_eff                          ${fx(M.LV.el_k_eff, 0, 15)}  ${fx(M.RV.el_k_eff, 0, 15)}`);
E(`  >> RV develops pressure at ${fx(meanRatio, 3)} of the LV's rate through the isovolumic phase`);

// ------------------------------------------------------ waves at the duct's two ends
E("");
E("PRESSURE WAVE LANDMARKS, ms after activation (0D: no transit, only RC charging)");
E("  site                     trough        foot(+2%)          peak     dia/sys mmHg");
const landmarks = {};
for (const [key, label] of [["aa", "AA  ascending"], ["aar", "AAR arch = duct Ao end"], ["pa", "PA  main = duct PA end"]]) {
  const v = beat.map((r) => r[key]);
  const min = Math.min(...v), max = Math.max(...v);
  const iMin = v.indexOf(min), iMax = v.indexOf(max);
  const thr = min + 0.02 * (max - min);
  let iFoot = iMin;
  for (let i = iMin; i < v.length; i++) if (v[i] > thr) { iFoot = i; break; }
  landmarks[key] = { iMin, iFoot, iMax };
  E(`  ${label.padEnd(24)}${fx(ms(iMin), 1, 7)}${fx(ms(iFoot), 1, 17)}${fx(ms(iMax), 1, 14)}      ${fx(min, 1)} / ${fx(max, 1)}`);
}
E(`  >> arch lags ascending aorta by ${fx(ms(landmarks.aar.iFoot - landmarks.aa.iFoot), 1)} ms at the foot,` +
  ` ${fx(ms(landmarks.aar.iMax - landmarks.aa.iMax), 1)} ms at the peak (RC, not transit)`);
E(`  >> at the duct, the pulmonary foot is ${fx(ms(landmarks.pa.iFoot - landmarks.aar.iFoot), 1)} ms after the aortic foot`);

// ------------------------------------------------------------------- the duct itself
if (DUCT) {
  const g = beat.map((r) => r.pa - r.aar);
  E("");
  E("DUCTAL GRADIENT (PA minus AAR, mmHg), every 10 ms through the beat");
  let line = "  ";
  for (let i = 0; i < beat.length; i += Math.round(0.01 / dt)) {
    line += (g[i] >= 0 ? "+" : "") + g[i].toFixed(1) + " ";
    if (line.length > 96) { E(line); line = "  "; }
  }
  if (line.trim()) E(line);

  const f = beat.map((r) => r.duct);
  let rl = 0, lr = 0, firstNeg = -1, negSteps = 0;
  for (let i = 0; i < f.length; i++) {
    if (f[i] < 0) { rl += -f[i] * dt; negSteps++; if (firstNeg < 0) firstNeg = i; }
    else lr += f[i] * dt;
  }
  const iMinF = f.indexOf(Math.min(...f));
  E("");
  E("DUCT FLOW  (+ = left-to-right, aorta -> pulmonary)");
  E(`  left-to-right per beat          ${fx(lr * 1e6, 1, 10)} uL`);
  E(`  right-to-left per beat          ${fx(rl * 1e6, 1, 10)} uL   (${fx((100 * rl) / (rl + lr), 1)} % of total)`);
  E(`  right-to-left onset             ${firstNeg < 0 ? "     none" : fx(ms(firstNeg), 1, 10)} ms after activation`);
  E(`  right-to-left duration          ${fx(negSteps * dt * 1000, 1, 10)} ms of a ${fx((END - A) * dt * 1000, 1)} ms beat`);
  E(`  peak right-to-left at           ${fx(ms(iMinF), 1, 10)} ms after activation`);
  const sysEnd = Math.max(L.close, R.close);
  E(`  (ejection ends at ${fx(ms(sysEnd), 1)} ms; right-to-left in EARLY systole is what the transitional pattern needs)`);
}

if (has("--json")) {
  process.stdout.write(JSON.stringify({
    scenario: SCENARIO, settle: SETTLE,
    beats: per.length,
    summary: SUMMARY, // per-quantity mean / sd / min / max over the beats
    // the fields below are the single analysed beat, as before
    gap_ms: R.pep - L.pep,
    lpep: L.pep, rpep: R.pep, lvet: L.et, rvet: R.et,
    lpep_lvet: L.pep / L.et, rpep_rvet: R.pep / R.et,
    act_et_lv: L.act / L.et, act_et_rv: R.act / R.et,
    rv_lv_pressure_ratio: meanRatio,
    el_max_lv: M.LV.el_max_eff, el_max_rv: M.RV.el_max_eff,
  }, null, 2) + "\n");
}
