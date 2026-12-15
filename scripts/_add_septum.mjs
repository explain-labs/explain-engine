// Idempotent patch: add the interventricular Septum (IVS) to a scenario and bake in its baseline-preserving
// free-wall split.
//
// For every scenario with two working ventricles, the scenario is first run WITHOUT a septum and recorded; the
// LV and RV free-wall el_max and el_k (el_min follows el_k) are then fitted so that, with the septum, the same
// ventricular volumes give the same pressures (scripts/_septum.mjs, preserveBaseline). The fitted values are
// written into Heart.components.LV / RV and the Septum is inserted right after the RV. The patient's baseline
// is kept; the interaction appears when the load changes.
//
// Skipped: scenarios that already have an IVS, and single-ventricle hearts (no enabled LV outflow valve,
// e.g. hlhs).
//
//   node scripts/_add_septum.mjs <scenario> [<scenario> ...]
//   node scripts/_add_septum.mjs --all
//   node scripts/_add_septum.mjs --refit <scenario> ...   undo the baked split (IVS.fw_factors), remove the IVS
//                                                         and fit again; run this after a generator (_make_*.mjs)
//                                                         rebuilt a scenario from one that already had a septum
import fs from "node:fs";
import { preserveBaseline, removeSeptum } from "./_septum.mjs";

const args = process.argv.slice(2);
const scenarios = args.includes("--all")
  ? JSON.parse(fs.readFileSync(new URL("../model_definitions/index.json", import.meta.url), "utf8"))
  : args.filter((a) => !a.startsWith("-"));
if (!scenarios.length) console.error("usage: node scripts/_add_septum.mjs [--refit] <scenario> ... | --all");

for (const scenario of scenarios) {
  const file = new URL(`../model_definitions/${scenario}.json`, import.meta.url);
  const json = JSON.parse(fs.readFileSync(file, "utf8"));
  let def = json.model_definition || json;
  if (args.includes("--refit") && def.models.Heart?.components?.IVS) def = removeSeptum(def);
  const comps = def.models.Heart?.components;
  if (!comps?.LV || !comps?.RV) { console.error(`SKIP ${scenario}: no LV/RV in Heart.components`); continue; }
  if (comps.IVS) { console.error(`${scenario}: already has IVS`); continue; }
  const lvOut = [comps.LV_AA, comps.LV_PA].some((v) => v && v.is_enabled);
  if (!lvOut) { console.error(`SKIP ${scenario}: single ventricle (no enabled LV outflow)`); continue; }

  const { def: patched, walls, rms_mmHg } = await preserveBaseline(def);
  if (json.model_definition) json.model_definition = patched;
  else Object.assign(json, patched);
  fs.writeFileSync(file, JSON.stringify(json, null, 2));
  console.error(
    `${scenario}: added IVS; LV el_max x${walls.lv.max.toFixed(3)} el_k x${walls.lv.k.toFixed(3)}, ` +
      `RV el_max x${walls.rv.max.toFixed(3)} el_k x${walls.rv.k.toFixed(3)}; fit rms (mmHg) ${JSON.stringify(rms_mmHg)}`
  );
}
