// Idempotent patch: add the read-only Doppler probe (device_models/Doppler.js) to scenarios, as the last
// model, so it samples the finished step. It changes no physiology.
//
// The valves, the duct and the septal defects carry their own diameters. The two vessel sites need one:
//   dao  (arch -> descending aorta, so the isthmus)  13.0 mm x sqrt(BSA): Abushaban 2018, 268 healthy preterm
//        infants of 0.6-3.4 kg, isthmus in midsystole (doi 10.1016/j.jsha.2017.09.003, Table 3: 3.8 mm at
//        0.09 m2, 4.5 at 0.12, 5.2 at 0.16). Term and adult values are extrapolations.
//   lpa  0.55 x the pulmonary valve annulus: an ASSUMPTION, no published source found yet.
// BSA by Mosteller, or Meeh-type 0.1 x W^(2/3) when the definition has no usable height.
//
//   node scripts/_add_doppler.mjs <scenario> [<scenario> ...]   add where missing
//   node scripts/_add_doppler.mjs --all
//   node scripts/_add_doppler.mjs --refresh --all               rewrite the config of an existing probe
import fs from "node:fs";

const args = process.argv.slice(2);
const refresh = args.includes("--refresh");
const scenarios = args.includes("--all")
  ? JSON.parse(fs.readFileSync(new URL("../model_definitions/index.json", import.meta.url), "utf8"))
  : args.filter((a) => !a.startsWith("-"));
if (!scenarios.length) console.error("usage: node scripts/_add_doppler.mjs [--refresh] <scenario> ... | --all");

const round = (x, d = 2) => Number(x.toFixed(d));

export function dopplerDefinition(def) {
  const heart = def.models.Heart?.components ?? {};
  const w = def.weight;
  const h_cm = (def.height ?? 0) * 100;
  const bsa = h_cm > 20 ? Math.sqrt((h_cm * w) / 3600) : 0.1 * Math.pow(w, 2 / 3);
  const pv = heart.RV_PA?.diameter || heart.LV_PA?.diameter || 0;
  return {
    name: "Doppler",
    description: "echo Doppler probe (read-only)",
    is_enabled: true,
    model_type: "Doppler",
    components: {},
    sites: [
      { name: "pda", kind: "jet", sources: ["Pda.velocity_doppler"], open_if: "Pda.diameter_pa", profile: 0 },
      { name: "fo", kind: "jet", sources: ["Shunts.velocity_fo_doppler"], open_if: "Shunts.diameter_fo", profile: 0 },
      { name: "vsd", kind: "jet", sources: ["Shunts.velocity_vsd_doppler"], open_if: "Shunts.diameter_vsd", profile: 0 },
      { name: "mv", kind: "valve", sources: ["LA_LV"], profile: 0 },
      { name: "tv", kind: "valve", sources: ["RAIVCI_RV", "RASVC_RV"], profile: 0 },
      { name: "av", kind: "valve", sources: ["LV_AA", "RV_AA"], profile: 0 },
      { name: "pv", kind: "valve", sources: ["RV_PA", "LV_PA"], profile: 0 },
      { name: "dao", kind: "vessel", sources: ["AAR_AD"], diameter: round(13.0 * Math.sqrt(bsa)), profile: 9 },
      { name: "lpa", kind: "vessel", sources: ["PA_PAAL"], diameter: round(0.55 * pv), profile: 9 },
    ],
  };
}

for (const scenario of scenarios) {
  const file = new URL(`../model_definitions/${scenario}.json`, import.meta.url);
  const text = fs.readFileSync(file, "utf8");
  const json = JSON.parse(text);
  const def = json.model_definition || json;
  if (def.models.Doppler && !refresh) { console.error(`${scenario}: already has a Doppler probe`); continue; }
  delete def.models.Doppler; // re-insert at the end
  def.models.Doppler = dopplerDefinition(def);
  fs.writeFileSync(file, JSON.stringify(json, null, 2) + (text.endsWith("\n") ? "\n" : ""));
  const s = Object.fromEntries(def.models.Doppler.sites.map((x) => [x.name, x.diameter]));
  console.error(`${scenario}: Doppler probe added (dao ${s.dao} mm, lpa ${s.lpa} mm)`);
}
