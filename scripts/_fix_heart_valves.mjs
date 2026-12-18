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
//    Annulus diameters come from one of two measured anchors, scaled to the scenario's body surface
//    area by sqrt(BSA / BSA_anchor) — an orifice area that grows with BSA, as a flow-carrying orifice
//    should. Two anchors, not one, because the proportions change with development: the newborn's
//    mitral annulus is 1.45 times its aortic one, the adult's only 1.06, so extrapolating either table
//    across the whole range misses the other end by 15 %.
//      - `term`  Joshi 2026 (KUMJ) term-neonate echo norms, measured at 2.9 kg, scaled to 3.545 kg.
//                Used for neonates and, scaled down, for the fetal scenarios (no fetal annulus
//                nomogram to hand; the fetal proportions, with a dominant right heart, are an open
//                point — see docs/HeartValve.md).
//      - `adult` Mynard et al. 2012 Table II/text: the aortic and pulmonary annulus equal the outflow
//                tract areas (6.8 and 7.1 cm^2), the mitral and tricuspid are 7.7 and 8.0 cm^2. The
//                paper describes a generic normal adult, taken here as 1.80 m^2 (70 kg, 170 cm).
//    A tricuspid valve split over two inflow resistors (RAIVCI_RV + RASVC_RV, the split right atrium)
//    gets d/sqrt(2) per half, so the two halves add up to the one annulus. Opening and closing rate
//    constants are Mynard's Table III, converted from cm^2 dyn^-1 s^-1 to 1/(Pa*s) (x10); they are not
//    scaled with body size, because the relative closing volume they produce is the same in a term
//    neonate (2.5-3 % of the stroke volume) as in an adult (2.4 %). `l_eff` is the blood column that
//    moves with the leaflets: 1 cm, Mynard's outflow tract length.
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
// diameter (mm) of a circular annulus of the given area (cm^2)
const d_of = (area_cm2) => 20.0 * Math.sqrt(area_cm2 / Math.PI);

// opening and closing rate (1/(Pa*s)) per valve type, Mynard Table III x10
const AORTIC = { k_vo: 0.12, k_vc: 0.12 };
const PULMONARY = { k_vo: 0.2, k_vc: 0.2 };
const AV = { k_vo: 0.3, k_vc: 0.4 }; // mitral and tricuspid

// the two measured anchors: annulus diameter (mm) per valve at the anchor's body surface area
const ANCHORS = {
  term: { bsa: bsa(3.545, 51.9), ao: 8.4, pv: 8.9, mv: 12.2, tv: 15.0 },
  adult: { bsa: bsa(70, 170), ao: d_of(6.8), pv: d_of(7.1), mv: d_of(7.7), tv: d_of(8.0) },
};
// which anchor a scenario belongs to, and the body it is scaled to when that is not the scenario's own
// (a pregnant woman's annulus belongs to the woman, not to the weight the pregnancy adds)
const SCENARIOS = {
  adult_male: { anchor: "adult" },
  adult_female: { anchor: "adult" },
  adult_female_pregnant_24wk: { anchor: "adult", weight: 60, height: 165 },
  adult_female_pregnant_30wk: { anchor: "adult", weight: 60, height: 165 },
  adult_female_pregnant_36wk: { anchor: "adult", weight: 60, height: 165 },
};
const L_EFF = 0.01; // m

const path = new URL(`../model_definitions/${SCENARIO}.json`, import.meta.url);
const json = JSON.parse(fs.readFileSync(path, "utf8"));
const def = json.model_definition || json;
const heart = def.models.Heart;
const cfg = SCENARIOS[SCENARIO] ?? { anchor: "term" };
const anchor = ANCHORS[cfg.anchor];
const _w = cfg.weight ?? def.weight;
const _h = cfg.height ?? def.height * 100;
const size = Math.sqrt(bsa(_w, _h) / anchor.bsa);
out(`${SCENARIO}: ${_w} kg, ${_h.toFixed(1)} cm, BSA ${bsa(_w, _h).toFixed(3)} m2 -> ${cfg.anchor} anchor x${size.toFixed(3)}`);

// annulus diameter (mm) per valve name at this scenario's size. A tricuspid split over the two halves
// of a divided right atrium gets d/sqrt(2) each, so the halves add up to the one annulus. The cross
// connections of the conotruncal lesions (overriding aorta / transposition) carry the semilunar valve
// the ventricle ejects through.
const VALVES = {
  LV_AA: { d: anchor.ao, ...AORTIC },
  RV_PA: { d: anchor.pv, ...PULMONARY },
  LA_LV: { d: anchor.mv, ...AV },
  RA_RV: { d: anchor.tv, ...AV },
  RAIVCI_RV: { d: anchor.tv / Math.SQRT2, ...AV },
  RASVC_RV: { d: anchor.tv / Math.SQRT2, ...AV },
  LV_PA: { d: anchor.pv, ...PULMONARY },
  RV_AA: { d: anchor.ao, ...AORTIC },
};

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
// NOTE: the generators now re-fit this themselves through scripts/_source_resistance.mjs, which runs
// the same fixed point on a LIVE model (and accounts for ModelScaler's sr_ks scaling layer). This
// script keeps its own copy because it works on a definition file, rebuilding per iteration, for
// scenarios it is pointed at directly. Change the fractions or the rule in BOTH, or move this to the
// helper when the migration this script performs is no longer needed.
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
