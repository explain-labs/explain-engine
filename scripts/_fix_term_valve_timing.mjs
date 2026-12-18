// One-off, idempotent: valve timing of term_neonate_72h (Heart activation settings + RV source resistance).
//
//   node scripts/_fix_term_valve_timing.mjs [--write]
//
// The ventricles contracted from the QRS onset on a slow raised cosine, so isovolumic contraction was far too
// long (LV 75, RV 58 ms against 45 +- 11 and 37 +- 9 on day 3, Bokiniec 2013, doi 10.5603/KP.2013.0296) and
// the pulmonary valve opened too early. Values from the valve timing study of 2026-12-18, which fitted one
// set to the term babies of 12 and 24 h against Lindner 1985 (doi 10.1007/BF02336549):
//   em_delay 35 ms, act_rise 0.75, act_peak x0.91, act_peak_rv x0.93 (both of 0.85), RV sr_ks x1.5.
// Values are absolute, so running it twice changes nothing. Relaxation (relax_frac) is left alone.
import fs from "node:fs";

const file = new URL("../model_definitions/term_neonate_72h.json", import.meta.url);
const json = JSON.parse(fs.readFileSync(file, "utf8"));
const H = json.model_definition.models.Heart, RV = H.components.RV;
const heart = { act_peak: 0.7735, act_peak_rv: 0.7905, act_rise: 0.75, em_delay: 0.035 };
const RV_SR_KS = 0.00846215; // was 0.00564143

const log = (n, a, b) => console.error(`${n}: ${a ?? "(default)"} -> ${b}`);
for (const [k, v] of Object.entries(heart)) log(`Heart.${k}`, H[k], v);
log("RV.sr_ks", RV.sr_ks, RV_SR_KS);

// keep the key order: the new settings go right after act_peak
const next = {};
for (const [k, v] of Object.entries(H)) {
  if (k in heart && k !== "act_peak") continue;
  next[k] = v;
  if (k === "act_peak") Object.assign(next, heart);
}
if (!("act_peak" in H)) throw new Error("Heart.act_peak not found");
RV.sr_ks = RV_SR_KS;
json.model_definition.models.Heart = next;
if (process.argv.includes("--write")) fs.writeFileSync(file, JSON.stringify(json, null, 2));
else console.error("dry run (pass --write to save)");
