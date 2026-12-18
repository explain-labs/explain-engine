// One-off, idempotent: valve timing of the term neonates (Heart activation settings + RV source resistance).
//
//   node scripts/_fix_term_valve_timing.mjs [scenario ...] [--write]      (default: every scenario in RV_SR_KS)
//
// The ventricles contracted from the QRS onset on a slow raised cosine, so isovolumic contraction was far too
// long (LV 75, RV 58 ms against 45 +- 11 and 37 +- 9 on day 3, Bokiniec 2013, doi 10.5603/KP.2013.0296) and
// the pulmonary valve opened too early. Values from the valve timing study of 2026-12-18, which fitted one
// set to the term babies of 12 and 24 h against Lindner 1985 (doi 10.1007/BF02336549):
//   em_delay 35 ms, act_rise 0.75, act_peak x0.91, act_peak_rv x0.93 (both of 0.85), RV sr_ks x1.5.
// Values are absolute, so running it twice changes nothing. Relaxation (relax_frac) is left alone.
import fs from "node:fs";

const heart = { act_peak: 0.7735, act_peak_rv: 0.7905, act_rise: 0.75, em_delay: 0.035 };
// RV source resistance (s/mL): x1.5 of the value the 25 % rule gave (scripts/_source_resistance.mjs)
const RV_SR_KS = {
  term_neonate_72h: 0.00846215, // was 0.00564143
  term_neonate_24h: 0.00808951, // was 0.00539301
  term_neonate_12h: 0.00780694, // was 0.00520462
  term_neonate_1h: 0.00811004, // was 0.00540669
};

const WRITE = process.argv.includes("--write");
const args = process.argv.slice(2).filter((a) => !a.startsWith("--"));
for (const name of args.length ? args : Object.keys(RV_SR_KS)) {
  if (!(name in RV_SR_KS)) throw new Error(`no RV source resistance for ${name}`);
  const file = new URL(`../model_definitions/${name}.json`, import.meta.url);
  const json = JSON.parse(fs.readFileSync(file, "utf8"));
  const H = json.model_definition.models.Heart, RV = H.components.RV;
  if (!("act_peak" in H)) throw new Error(`${name}: Heart.act_peak not found`);
  const log = (n, a, b) => console.error(`${name} ${n}: ${a ?? "(default)"} -> ${b}`);
  for (const [k, v] of Object.entries(heart)) log(`Heart.${k}`, H[k], v);
  log("RV.sr_ks", RV.sr_ks, RV_SR_KS[name]);

  // keep the key order: the new settings go right after act_peak
  const next = {};
  for (const [k, v] of Object.entries(H)) {
    if (k in heart && k !== "act_peak") continue;
    next[k] = v;
    if (k === "act_peak") Object.assign(next, heart);
  }
  RV.sr_ks = RV_SR_KS[name];
  json.model_definition.models.Heart = next;
  if (WRITE) fs.writeFileSync(file, JSON.stringify(json, null, 2));
}
if (!WRITE) console.error("dry run (pass --write to save)");
