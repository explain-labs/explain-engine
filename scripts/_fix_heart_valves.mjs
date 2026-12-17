// One-off migration: give a scenario's heart valves their anatomy (Mynard 2012 dynamic valve) and
// calibrate the ventricular source resistance.
//
//   node scripts/_fix_heart_valves.mjs [scenario] [--write] [--lv 0.13] [--rv 0.25] [--settle 120]
//
// Without --write it reports what it would write and leaves the definition alone.
//
// WHAT IT WRITES
//
// 1. Valve geometry (`diameter`, `k_vo`, `k_vc`, `l_eff`) on every HeartValve inside Heart.components.
//    Annulus diameters are the term-neonate echo norms (Joshi 2026, KUMJ, measured at 2.9 kg and
//    scaled to this scenario's body surface area by sqrt(BSA / BSA_term), i.e. an area that grows with
//    BSA as a flow-carrying orifice should). A tricuspid valve split over two inflow resistors
//    (RAIVCI_RV + RASVC_RV, the split right atrium) gets d/sqrt(2) per half, so the two halves add up
//    to the one annulus. Opening and closing rate constants are Mynard's Table III, converted from
//    cm^2 dyn^-1 s^-1 to 1/(Pa*s) (x10); they are not scaled with body size, because the relative
//    closing volume they produce is the same in a term neonate (2.5-3 % of the stroke volume) as in
//    an adult (2.4 %). `l_eff` is the blood column that moves with the leaflets, 1 cm.
//
// 2. `sr_ks` (s/mL) on the LV and RV, calibrated so each ventricle loses a fixed fraction of its
//    developed pressure at its own peak outflow (`--lv`, `--rv`). The fraction is the size-free form
//    of the coefficient: ks = fraction / peak outflow, found by fixed-point iteration on the built
//    scenario, so the same fractions give the right coefficient at any body size.
//
//    The fractions themselves are a model choice, but their ORDER is not: Mynard's Table I gives a
//    source-resistance coefficient five times larger for the RV than for the LV (its exponent is
//    misprinted, so only the ratio is usable). The defaults keep the RV coefficient the larger one.
//    Raising the LV fraction flattens its ejection further (20 % -> 25 % -> 30 % lowers the aortic peak
//    velocity 1.39 -> 1.28 -> 1.17 m/s in the term neonate) without moving any validated row, but it
//    narrows that ratio, and the remaining gap to the measured 0.93 m/s is a property of the aortic
//    load, not of the muscle (see docs/TermNeonateReference.md).
import fs from "node:fs";
import { createEngine } from "./_harness.mjs";

const argv = process.argv.slice(2);
const WRITE = argv.includes("--write");
const opt = (n, d) => { const i = argv.indexOf(n); return i >= 0 && argv[i + 1] !== undefined ? Number(argv[i + 1]) : d; };
const SCENARIO = argv.find((a) => !a.startsWith("-") && !/^[\d.]/.test(a)) || "term_neonate_72h";
const FRAC = { LV: opt("--lv", 0.13), RV: opt("--rv", 0.25) };
const SETTLE = opt("--settle", 120);
const out = (...a) => process.stderr.write(a.join(" ") + "\n");

// Haycock body surface area (m^2) from weight (kg) and height (cm), as the reference probe uses
const bsa = (w, h) => 0.024265 * Math.pow(w, 0.5378) * Math.pow(h, 0.3964);
const BSA_TERM = bsa(3.545, 51.9); // the term neonate the annulus table belongs to

// annulus diameter at term (mm), opening and closing rate (1/(Pa*s)), per valve name
const VALVES = {
  LV_AA: { d: 8.4, k_vo: 0.12, k_vc: 0.12 }, // aortic
  RV_PA: { d: 8.9, k_vo: 0.2, k_vc: 0.2 },   // pulmonary
  LA_LV: { d: 12.2, k_vo: 0.3, k_vc: 0.4 },  // mitral
  RA_RV: { d: 15.0, k_vo: 0.3, k_vc: 0.4 },  // tricuspid, undivided atrium
  RAIVCI_RV: { d: 15.0 / Math.SQRT2, k_vo: 0.3, k_vc: 0.4 }, // tricuspid, split atrium: half the area each
  RASVC_RV: { d: 15.0 / Math.SQRT2, k_vo: 0.3, k_vc: 0.4 },
  // the cross connections of the conotruncal lesions (overriding aorta / transposition): the semilunar
  // valve they represent is the one they leave the ventricle through
  LV_PA: { d: 8.9, k_vo: 0.2, k_vc: 0.2 },
  RV_AA: { d: 8.4, k_vo: 0.12, k_vc: 0.12 },
};
const L_EFF = 0.01; // m

const path = new URL(`../model_definitions/${SCENARIO}.json`, import.meta.url);
const json = JSON.parse(fs.readFileSync(path, "utf8"));
const def = json.model_definition || json;
const heart = def.models.Heart;
const size = Math.sqrt(bsa(def.weight, def.height * 100) / BSA_TERM);
out(`${SCENARIO}: ${def.weight} kg, ${(def.height * 100).toFixed(1)} cm -> annulus scale x${size.toFixed(3)}`);

// --- 1. valve geometry -------------------------------------------------------------------------
const geometry = {};
for (const [name, c] of Object.entries(heart.components)) {
  if (c.model_type !== "HeartValve") continue;
  const v = VALVES[name];
  if (!v) { out(`  ${name}: no annulus in the table, left as a resistor`); continue; }
  geometry[name] = { diameter: Number((v.d * size).toFixed(3)), k_vo: v.k_vo, k_vc: v.k_vc, l_eff: L_EFF };
  out(`  ${name}: diameter ${geometry[name].diameter} mm, k_vo ${v.k_vo}, k_vc ${v.k_vc}, l_eff ${L_EFF} m`);
}

// --- 2. source resistance ----------------------------------------------------------------------
// peak forward outflow (mL/s) of each ventricle over `beats` beats, with the geometry applied
const eng = await createEngine();
async function peaks(ks, beats = 4) {
  const d = JSON.parse(JSON.stringify(def));
  for (const [n, g] of Object.entries(geometry)) Object.assign(d.models.Heart.components[n], g);
  for (const ch of ["LV", "RV"]) d.models.Heart.components[ch].sr_ks = ks[ch];
  const model = eng.build(d);
  const M = model.models, dt = model.modeling_stepsize;
  eng.calc(SETTLE);
  const q = { LV: 0, RV: 0 };
  const valves = { LV: ["LV_AA", "LV_PA"], RV: ["RV_PA", "RV_AA"] };
  let n = 0;
  while (n < beats) {
    eng.calc(dt);
    for (const ch of ["LV", "RV"]) {
      let f = 0;
      for (const v of valves[ch]) if (M[v] && M[v].flow > 0) f += M[v].flow;
      q[ch] = Math.max(q[ch], f * 1000.0);
    }
    if (M.Heart.ncc_ventricular === 1) n++;
  }
  return q;
}

let ks = { LV: 0, RV: 0 };
for (let i = 0; i < 6; i++) {
  const q = await peaks(ks);
  const next = { LV: FRAC.LV / q.LV, RV: FRAC.RV / q.RV };
  const moved = Math.max(Math.abs(next.LV - ks.LV) / next.LV, Math.abs(next.RV - ks.RV) / next.RV);
  out(`  iteration ${i + 1}: peak outflow LV ${q.LV.toFixed(1)} RV ${q.RV.toFixed(1)} mL/s -> ks LV ${next.LV.toExponential(3)} RV ${next.RV.toExponential(3)} s/mL`);
  ks = next;
  if (moved < 0.005) break;
}
out(`  source resistance: LV ${(FRAC.LV * 100).toFixed(0)} % of its pressure at peak outflow (ks ${ks.LV.toExponential(3)} s/mL), RV ${(FRAC.RV * 100).toFixed(0)} % (ks ${ks.RV.toExponential(3)}); RV/LV coefficient ratio ${(ks.RV / ks.LV).toFixed(1)}`);

// --- write -------------------------------------------------------------------------------------
if (!WRITE) { out("DRY RUN — pass --write to edit the scenario in place"); process.exit(0); }
for (const [n, g] of Object.entries(geometry)) Object.assign(heart.components[n], g);
for (const ch of ["LV", "RV"]) heart.components[ch].sr_ks = Number(ks[ch].toPrecision(6));
fs.writeFileSync(path, JSON.stringify(json, null, 2) + "\n");
out(`WROTE ${SCENARIO}.json`);
