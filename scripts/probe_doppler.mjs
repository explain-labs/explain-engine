// Echo Doppler read-outs at every site of the Doppler probe, next to published values.
//
// Builds a scenario headless, warms it up, then averages Doppler.beat.* over `--beats` beats. The
// published column is for comparison only: nothing was tuned to it here. Like every probe it prints a
// table to read; it exits 0 whatever the numbers are.
//
// Usage:
//   node scripts/probe_doppler.mjs [scenario] [--warmup S] [--beats N] [--duct MM]
//   --duct MM   hold the pulmonary end of the duct at MM mm (widened over 10 s, then 60 s to settle)
import fs from "node:fs";
import { createEngine } from "./_harness.mjs";
import { resolveScenarioName } from "../helpers/ScenarioAliases.js";

const argv = process.argv.slice(2);
const opt = (n, d) => { const i = argv.indexOf(n); return i >= 0 && argv[i + 1] !== undefined ? argv[i + 1] : d; };
const scenario = resolveScenarioName(argv.find((a, i) => !a.startsWith("-") && !String(argv[i - 1]).startsWith("--")) || "term_neonate_72h");
const WARMUP = Number(opt("--warmup", 60));
const BEATS = Number(opt("--beats", 10));
const DUCT = opt("--duct", null);

// Published comparators [low, high, source]; a single figure is given as mean ± 2 SD where the SD is known
const TERM_DAY3 = {
  av_at: [null, null, "53 ms: Shiraishi 1987, term day 4 (doi 10.1136/hrt.57.2.161)"],
  av_et: [null, null, "195 ms: Shiraishi 1987, HR 117"],
  pv_at: [null, null, "120 ms: Shiraishi 1987; 59 ms: Jain 2017, day 2"],
  pv_et: [null, null, "215 ms: Shiraishi 1987; 216 ms: Jain 2017"],
  mv_ea: [null, null, "1.1: Jain 2017, day 1-2"],
  ivrt_l: [16, 80, "48 ± 16 ms: Bokiniec 2013, tissue Doppler, day 3 (doi 10.5603/KP.2013.0296)"],
  ivrt_r: [24, 78, "51 ± 13 ms: Bokiniec 2013, tissue Doppler"],
};
const REF = { term_neonate_72h: TERM_DAY3 };
// duct velocities of the transitional scenarios: the rows already in scripts/reference/
const refFile = new URL(`./reference/${scenario}.json`, import.meta.url);
if (fs.existsSync(refFile)) {
  const vars = JSON.parse(fs.readFileSync(refFile, "utf8")).variables;
  for (const [key, out] of [["pda_v_peak", "pda_vmax"], ["pda_v_ed", "pda_ved"], ["pda_v_ratio", "pda_ped"]]) {
    const v = Array.isArray(vars) ? vars.find((x) => x.key === key) : vars[key];
    if (v && v.low != null) (REF[scenario] ??= {})[out] = [v.low, v.high, (v.sources ?? []).join(", ")];
  }
}

const json = JSON.parse(fs.readFileSync(new URL(`../model_definitions/${scenario}.json`, import.meta.url), "utf8"));
const eng = await createEngine();
const M = eng.build(json.model_definition || json).models;
eng.calc(WARMUP);
if (DUCT !== null) {
  const start = M.Pda.diameter_relative, target = Number(DUCT) / M.Pda.diameter_pa_max;
  for (let i = 1; i <= 20; i++) { M.Pda.diameter_relative = start + ((target - start) * i) / 20; eng.calc(0.5); }
  eng.calc(60);
}

const D = M.Doppler;
const sum = {};
let n = 0, hr = 0;
for (let i = 0; i < 400000 && n < BEATS; i++) {
  eng.calc(0.0005);
  if (M.Heart.ncc_ventricular !== 1 || !(D.heart_rate > 0)) continue;
  for (const k in D.beat) sum[k] = (sum[k] ?? 0) + D.beat[k];
  hr += D.heart_rate;
  n++;
}
const b = Object.fromEntries(Object.entries(sum).map(([k, v]) => [k, v / n]));
const w = eng.model.weight;
const out = (s) => process.stderr.write(s + "\n");

const ROWS = {
  flow: [["vmax", "peak forward", "m/s", 2], ["vmin", "lowest", "m/s", 2], ["ved", "end-diastolic", "m/s", 2], ["pg_max", "peak gradient", "mmHg", 1]],
  shunt: [["ped", "peak / ED", "", 2], ["rl", "right to left", "% beat", 0]],
  outflow: [["vti", "VTI", "cm", 1], ["at", "acceleration time", "ms", 0], ["et", "ejection time", "ms", 0], ["at_et", "AT/ET", "", 2], ["co", "output", "mL/kg/min", 0]],
  inflow: [["e", "E", "m/s", 2], ["a", "A", "m/s", 2], ["ea", "E/A", "", 2], ["vti", "VTI", "cm", 1]],
  vessel: [["ri", "RI", "", 2], ["pi", "PI", "", 2], ["vti", "VTI", "cm", 1]],
};
const SITES = {
  pda: ["Ductus arteriosus (+ = left to right)", "flow", "shunt"], fo: ["Foramen ovale (+ = left to right)", "flow", "shunt"],
  vsd: ["VSD (+ = left to right)", "flow", "shunt"], mv: ["Mitral inflow", "inflow"], tv: ["Tricuspid inflow", "inflow"],
  av: ["Aortic outflow", "flow", "outflow"], pv: ["Pulmonary outflow", "flow", "outflow"],
  dao: ["Descending aorta (isthmus)", "flow", "vessel"], lpa: ["Left pulmonary artery", "flow", "vessel"],
};
const line = (key, label, unit, digits, value) => {
  const r = REF[scenario]?.[key];
  const flag = !r || r[0] == null || DUCT !== null ? "" : value < r[0] ? "LOW " : value > r[1] ? "HIGH" : "ok  ";
  const ref = r && DUCT === null ? `${r[0] == null ? "" : `${r[0]} - ${r[1]}  `}${r[2]}` : "";
  out(`    ${label.padEnd(18)}${value.toFixed(digits).padStart(8)} ${unit.padEnd(10)}${flag.padEnd(5)}${ref}`);
};
out(`${scenario}: HR ${(hr / n).toFixed(0)} bpm, mean of ${n} beats${DUCT !== null ? `, duct held at ${DUCT} mm` : ""}`);
for (const [site, [title, ...groups]] of Object.entries(SITES)) {
  if (!D.available[site]) { out(`  ${title}: not present or closed`); continue; }
  out(`  ${title}`);
  for (const g of groups) for (const [f, label, unit, digits] of ROWS[g]) {
    const v = b[`${site}_${f}`];
    line(`${site}_${f}`, label, unit, digits, f === "co" ? v / w : v);
  }
}
out("  Isovolumic relaxation");
line("ivrt_l", "left", "ms", 0, b.ivrt_l);
line("ivrt_r", "right", "ms", 0, b.ivrt_r);
