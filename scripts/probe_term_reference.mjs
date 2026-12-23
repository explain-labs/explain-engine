// Model-vs-literature reference probe (term neonate at 72 h by default).
//
// Builds a scenario headless, settles it, measures every variable listed in a reference set and
// prints the model value next to the reference: mean ± SD, the study's own normal range, the
// deviation in SD where an SD exists, and a flag (ok / LOW / HIGH / ref = no numeric reference,
// n/a = no model read-out). Reference sets:
//   scripts/reference/term_neonate_72h.json    (docs/TermNeonateReference.md, the default)
//   scripts/reference/term_neonate_12h.json    (docs/TermTransitionReference.md)
//   scripts/reference/tof_pink.json, tof.json, tof_severe.json, tof_pa.json   (docs/TofReference.md)
//   scripts/reference/adult_female.json        (docs/AdultFemaleReference.md; adds the pvr, svr, hepatic_total, icp, cpp read-outs)
//   scripts/reference/adult_male.json          (docs/AdultMaleReference.md; the same rows as adult_female, male values)
//   scripts/reference/fetus_24wk.json          (docs/Fetus24wkReference.md; fetal read-outs switch on when the placenta runs)
//   The probe also reads rows no current set uses ( svo2_ra, pda_v_rtl,
//   spo2_post), for sets made later.
//
//   scripts/reference/coarctation.json, iaa.json   (docs/CoarctationReference.md; adds the arm-leg
//                                              gradient, the saturation split and the isthmus Doppler)
//   scripts/reference/tapvc_infracardiac.json, tapvc_infracardiac_obstructed.json  (the same, plus the
//                                              portal vein's pressure, the liver / ductus venosus split
//                                              and the duct's own jet)
//   scripts/reference/paivs.json, paivs_small_rv.json  (docs/PaivsReference.md; adds the blind right ventricle's
//                                              peak pressure and RV/LV ratio, the tricuspid regurgitant volume
//                                              and jet, and the systemic venous saturation of the blood that
//                                              crosses the foramen; uses the ToF duct-closure test)
//   scripts/reference/tapvc.json, tapvc_obstructed.json  (docs/TapvcReference.md; adds the anomalous
//                                              channel's pressure, gradient, jet and flow, the pulmonary
//                                              capillary pressure and flooded fraction, the obligatory
//                                              atrial shunt and the PA/systemic pressure ratio)
//
// Usage:
//   node scripts/probe_term_reference.mjs [scenario] [--ref path.json] [--settle S] [--window W] [--json out.json] [--file path.json] [--restricted F] [--closed-settle S] [--duct-open R]
// A reference set with *_closed rows (the ToF duct-closure test) makes the probe close the duct after the
// main window, settle again and measure SpO2 and Qp:Qs a second time.
// A set with *_restricted rows (the arch-obstruction sets) instead runs the full three-state pass: the
// main window is the duct as the scenario ships it, then the duct is narrowed to --restricted x its own
// diameter (default 0.3) and finally closed, re-measuring every state-dependent row at each point.
// The closed state may need far longer to settle than the other two, because the consequences the
// literature measures there are metabolic rather than haemodynamic: flow falls within a beat, but pH
// and lactate take hours. A reference set states its own requirement as "closed_settle_s"; --closed-settle
// overrides it, and without either the closed state settles for --settle like the rest.
// A set with *_duct_open rows (the TAPVC sets) runs the manoeuvre the other way round: the obstructed TAPVC
// patient ships with a closed duct, so the probe OPENS it to --duct-open x the full relative diameter (the set's
// own "duct_open_rel"), settles and re-measures. Opening it should LOWER SpO2 and lower the pulmonary venous
// pressure and oedema at the same time - the arc that makes PGE1 the wrong drug in this lesion.
// A row may carry "limitation": a known, deliberate mismatch between the model and the reference. It is
// flagged "lim" instead of LOW/HIGH and its text is printed under the table, so a documented shortfall is
// never mistaken for an uninvestigated one.

import fs from "node:fs";
import { register } from "node:module";
register("./resolve-extensionless.mjs", import.meta.url);
import { measureVitals } from "./_probe.mjs";

const argv = process.argv.slice(2);
const scenario = argv.find((a, i) => !a.startsWith("-") && !/^\d/.test(a) && !argv[i - 1]?.startsWith("--")) || "term_neonate_72h";
const opt = (n, d) => { const i = argv.indexOf(n); return i >= 0 && argv[i + 1] !== undefined ? argv[i + 1] : d; };
const SETTLE = Number(opt("--settle", 180));
const WINDOW = Number(opt("--window", 20));
const JSON_OUT = opt("--json", null);

const MMHG_TO_CMH2O = 1.3595;
const HB_MMOL_TO_GDL = 1.611; // Hb monomer mmol/L -> g/dL
const MCHC = 33.0; // g/dL, as in Blood.js
const O2_ML_PER_MMOL = 22.4;
const BLOOD_TYPES = new Set(["BloodCapacitance", "BloodVessel", "BloodTimeVaryingElastance", "HeartChamber"]);
const NON_PATIENT = /^(ECLS|PL_(?!IVS$)|MP|URINE$)/; // device, fetal-placenta and bladder compartments (URINE is a BloodCapacitance); the maternal uterine bed (UT_*) and intervillous space (PL_IVS) are the mother's blood

let live = null;
globalThis.self = globalThis;
globalThis.postMessage = (m) => {
  if (!m || !m.type) return;
  if (m.type === "state") live = m.payload;
  if (m.type === "error") console.error("ENGINE ERROR:", m.message, m.payload ?? "");
};
const _log = console.log;
console.log = () => {};

await import("../ModelEngine.js");
const { calc_blood_composition } = await import("../component_models/BloodComposition.js");
const { jet_velocity } = await import("../helpers/Orifice.js");
const send = (type, message, payload) => self.onmessage({ data: { type, message, payload } });
const FILE = opt("--file", null); // probe a scenario file outside model_definitions/ (e.g. a prototype)
const json = JSON.parse(fs.readFileSync(FILE ?? new URL(`../model_definitions/${scenario}.json`, import.meta.url), "utf8"));
send("POST", "build", json.model_definition || json);
send("GET", "state", []);
const model = live;
if (!model?.models) { console.log = _log; console.error(`Build failed for "${scenario}".`); process.exit(1); }
const M = model.models;
const W = model.weight;
const dt = model.modeling_stepsize;

// settle, then the monitor + arterial gas window (same averaging as probe_vitals / the builder)
send("POST", "calc", SETTLE);
const vit = measureVitals(model, send, { window: WINDOW });

// second window, stepped directly so per-step values (heart volumes, flows, gas uptake, FRC) are sampled
const flowNames = ["LV_AA", "RV_PA", "RV_AA", "LL_VEN_PV", "RL_VEN_PV", "RAIVCI_RV", "RASVC_RV", "AA_BR_ART", "AA_RUB", "AAR_AD", "AD_LS_ART", "AD_KID_ART", "AD_INT_ART", "SVC_RASVC", "AAR_DA", "LA_RAIVCI", "LA_RASVC", "AA_COR"];
const acc = {};
const add = (k, v) => { acc[k] = (acc[k] || 0) + (Number.isFinite(v) ? v : 0); };
let frcMin = Infinity;
const peaks = { insp: [], exp: [] }; let curIn = 0, curEx = 0, seenBreath = false; // per-breath peak airway flows
const steps = Math.round(WINDOW / dt);
// fetal scenarios (placenta running, cord patent): flow shares, umbilical and
// site gases, and the umbilical Fick uptake, the way the fetal reference values were measured
const FETAL = M.Placenta?.placenta_running === true && M.Placenta?.umb_clamped === false;
// the anomalous pulmonary venous channel and the oedema model, by model_type rather than by name: the TAPVC
// scenarios call the channel "Tapvc", but nothing in the engine requires that name.
const byType = (t) => Object.values(M).find((m) => m?.model_type === t && m?.is_enabled);
// The anomalous channel is the model named Tapvc. Look it up by NAME first: the infracardiac patients carry a
// second PulmonaryVenousConnection (DuctusVenosus, the portal vein's bypass to the IVC), and a by-type lookup
// would return whichever one happens to come first.
const PVC = (M.Tapvc?.is_enabled ? M.Tapvc : null) ?? byType("PulmonaryVenousConnection");
const DV = M.DuctusVenosus ?? null; // infracardiac type only
// pulmonary atresia with an intact ventricular septum: no RV outflow at all (pulmonary valve atretic, no VSD, no
// overriding aorta), so the RV's only outlet is tricuspid regurgitation
const PAIVS = (M.RV_PA?.no_flow || M.RV_PA?.is_enabled === false) && !M.RV_AA?.is_enabled && !(M.Shunts?.diameter_vsd > 0);
// major aortopulmonary collateral arteries (Mapca, docs/PavsdReference.md): aorta -> lung, so like the duct they are
// taken off the aortic output to give the systemic output
const MAPCAS = Object.entries(M).filter(([, m]) => m.model_type === "Mapca" && m.is_enabled);
const mapcaRes = MAPCAS.map(([, m]) => m.resistor);
const mapcaFlow = () => mapcaRes.reduce((q, r) => q + (M[r]?.flow ?? 0), 0);
let svSo2W = 0, svW = 0; // PA-IVS: systemic venous so2, weighted by the right-to-left foramen flow out of each RA half
const EDEMA = byType("PulmonaryEdema");
const fetalFlows = ["PL_UMB_VEN_IVCI", "PAAL_LL_ART", "PAAR_RL_ART"];
const gasSites = { uv: "PL_UMB_VEN", ua: "PL_UMB_ART", aa: "AA", dao: "AD", ivc: "IVCI", svc: "SVC" };
const gasAcc = {}; let gasN = 0;
let raSo2 = 0, raN = 0;
// systemic venous return as it enters the RV (RAIVCI and RASVC so2, weighted by their tricuspid flows) and the PA
// so2: in tetralogy of Fallot the PA (the Monitor's SvO2 site) is not mixed venous blood
let ivciSo2 = 0, svcSo2 = 0, paSo2 = 0;
// per-beat peak pressures (RV, LV, PA), latched at each ventricular activation: VSD restrictiveness and RVOT gradient
// aa/ad: the pre- and post-ductal aorta, for the arch-obstruction sets (the arm-leg gradient is the
// difference of their per-beat peaks, as a cuff measures it; the mean gradient uses the window means)
const beatPk = { rv: -Infinity, lv: -Infinity, pa: -Infinity, q: -Infinity, v: -Infinity, dg: -Infinity, aa: -Infinity, ad: -Infinity, tr: -Infinity },
  pkList = { rv: [], lv: [], pa: [], q: [], v: [], dg: [], aa: [], ad: [], tr: [] };
// ductal flow direction and Doppler per beat (open duct only): time right-to-left, peak systolic and end-diastolic velocity
// fetal shunt direction by VOLUME (share of the shunt's volume that goes right-to-left): a step count is polluted by the
// step-to-step sign chatter of a flap/orifice resistor near zero gradient, a volume share is not
let foRtlVol = 0, foTotVol = 0, daRtlVol = 0, daTotVol = 0;
let foRtoL = 0, daRtoL = 0, daSteps = 0, beatVmax = -Infinity, beatVmin = Infinity; const vPeaks = [], vEnds = [];
// ventricular dP/dt per beat. Peak: the largest rate of pressure rise in the chamber. Echo: the mean rate while the
// ventricle-atrium gradient climbs the range a regurgitant jet is timed over, 4->36 mmHg left (1->3 m/s) and 4->16 mmHg
// right (1->2 m/s), so it compares with echo thresholds; it is much lower than the peak.
const dpdtSides = [
  { key: "lv", v: M.LV, a: () => M.LA?.pres, lo: 4, hi: 36 },
  { key: "rv", v: M.RV, a: () => (M.RAIVCI?.pres + M.RASVC?.pres) / 2, lo: 4, hi: 16 },
].map((d) => ({ ...d, prev: null, prevG: null, tLo: null, peak: -Infinity, peaks: [], echo: [] }));
// isovolumic and ejection times per beat, from the valve flows: contraction runs from inflow stopping to outflow starting,
// ejection while outflow runs, relaxation from outflow stopping to inflow starting. A VSD makes the "isovolumic" phases
// nominal, since the ventricle can still eject through the defect.
const timingSides = [
  { key: "lv", inn: ["LA_LV"], out: ["LV_AA"] },
  { key: "rv", inn: ["RAIVCI_RV", "RASVC_RV"], out: ["RV_PA", "RV_AA"] },
].map((d) => ({ ...d, prevIn: 0, prevOut: 0, tInEnd: null, tOut: null, tOutEnd: null, ivct: [], ej: [], ivrt: [] }));
// atrial gradient LA - RA (positive drives left-to-right flow through the FO): mean, and peak per beat
let foGradSum = 0, foGradPk = -Infinity; const foGradPks = [];
// uterine artery inflow waveform per beat (AD_UT_ART, when the scenario has a uterus): pulsatility and resistance index as
// Doppler reports them, (max - min) / mean and (max - min) / max, with the flow standing in for the velocity
let utMax = -Infinity, utMin = Infinity, utSum = 0, utN = 0; const utPi = [], utRi = [];
for (let i = 0; i < steps; i++) {
  for (const k in M) M[k].step_model();
  model.model_time_total += dt;
  for (const n of flowNames) add(n, M[n]?.flow);
  for (const n of mapcaRes) add(n, M[n]?.flow);
  if (MAPCAS.length) { add("PAAL_LL_ART", M.PAAL_LL_ART?.flow); add("PAAR_RL_ART", M.PAAR_RL_ART?.flow); }
  add("vsd", M.Shunts?.flow_vsd);
  for (const [k, c] of [["rv", M.RV], ["lv", M.LV], ["pa", M.PA], ["aa", M.AA], ["ad", M.AD]]) if (c?.pres > beatPk[k]) beatPk[k] = c.pres;
  if (M.RV_PA?.flow > beatPk.q) beatPk.q = M.RV_PA.flow;
  // RVOT jet: the peak velocity while the leaflets are more than half open. The closing transient is
  // excluded on purpose — a vanishing orifice still carries the last of the forward flow and reports a
  // spurious jet (tof_pink: 3.73 m/s at zeta 0.05, against 2.21 at peak flow, where 4v^2 equals the
  // instantaneous gradient). A valve without geometry has no zeta and keeps its old formula below.
  if (M.RV_PA?.zeta >= 0.5 && M.RV_PA?.velocity > beatPk.v) beatPk.v = M.RV_PA.velocity;
  { const g = (M.RV?.pres ?? NaN) - (M.PA?.pres ?? NaN); if (g > beatPk.dg) beatPk.dg = g; }
  if (M.Heart?.ncc_ventricular === 1) {
    for (const k in beatPk) { if (Number.isFinite(beatPk[k])) pkList[k].push(beatPk[k]); beatPk[k] = -Infinity; }
  }
  for (const d of dpdtSides) {
    const p = d.v?.pres, g = p - d.a();
    if (d.prev !== null && (p - d.prev) / dt > d.peak) d.peak = (p - d.prev) / dt;
    if (d.prevG !== null) {
      if (d.prevG < d.lo && g >= d.lo) d.tLo = i;
      if (d.tLo !== null && d.prevG < d.hi && g >= d.hi) { d.echo.push((d.hi - d.lo) / ((i - d.tLo) * dt)); d.tLo = null; }
      if (g < d.lo) d.tLo = null;
    }
    d.prev = p; d.prevG = g;
    if (M.Heart?.ncc_ventricular === 1) { if (Number.isFinite(d.peak)) d.peaks.push(d.peak); d.peak = -Infinity; }
  }
  for (const d of timingSides) {
    const qIn = d.inn.reduce((q, n) => q + (M[n]?.flow ?? 0), 0), qOut = d.out.reduce((q, n) => q + (M[n]?.flow ?? 0), 0);
    if (d.prevIn > 0 && qIn <= 0) d.tInEnd = i;
    if (d.prevOut <= 0 && qOut > 0) { if (d.tInEnd !== null) d.ivct.push((i - d.tInEnd) * dt * 1000); d.tInEnd = null; d.tOut = i; }
    if (d.prevOut > 0 && qOut <= 0 && d.tOut !== null) { d.ej.push((i - d.tOut) * dt * 1000); d.tOutEnd = i; d.tOut = null; }
    if (d.prevIn <= 0 && qIn > 0 && d.tOutEnd !== null) { d.ivrt.push((i - d.tOutEnd) * dt * 1000); d.tOutEnd = null; }
    d.prevIn = qIn; d.prevOut = qOut;
  }
  if (M.AD_UT_ART) {
    const q = M.AD_UT_ART.flow; if (q > utMax) utMax = q; if (q < utMin) utMin = q; utSum += q; utN++;
    if (M.Heart?.ncc_ventricular === 1 && utN > 1) { const mean = utSum / utN; utPi.push((utMax - utMin) / mean); utRi.push((utMax - utMin) / utMax); utMax = -Infinity; utMin = Infinity; utSum = 0; utN = 0; }
  }
  const foGrad = M.LA?.pres - (M.RAIVCI?.pres + M.RASVC?.pres) / 2;
  foGradSum += foGrad; if (foGrad > foGradPk) foGradPk = foGrad;
  if (M.Heart?.ncc_ventricular === 1) { if (Number.isFinite(foGradPk)) foGradPks.push(foGradPk); foGradPk = -Infinity; }
  // mixed right-atrial blood (both RA halves) as it enters the RV: SvO2 for patients with a left-to-right duct, where
  // the PA (the Monitor's SvO2 site) also receives oxygenated aortic blood
  if (M.Pda && M.Pda.diameter_relative > 0) {
    daSteps++; if (M.AAR_DA.flow < 0) daRtoL++;
    { const q = M.AAR_DA.flow ?? 0; daTotVol += Math.abs(q); if (q < 0) daRtlVol -= q; }
    const v = M.Pda.velocity_doppler; if (v > beatVmax) beatVmax = v; if (v < beatVmin) beatVmin = v;
    if (M.Heart?.ncc_ventricular === 1) { if (Number.isFinite(beatVmax)) { vPeaks.push(beatVmax); vEnds.push(beatVmin); } beatVmax = -Infinity; beatVmin = Infinity; }
  }
  if (i % 25 === 0 && M.RV) {
    calc_blood_composition(M.RV); raN++; raSo2 += M.RV.so2 ?? NaN;
    for (const c of [M.RAIVCI, M.RASVC, M.PA]) if (c) calc_blood_composition(c);
    ivciSo2 += M.RAIVCI?.so2 ?? NaN; svcSo2 += M.RASVC?.so2 ?? NaN; paSo2 += M.PA?.so2 ?? NaN;
    if (PAIVS) for (const [ra, fo] of [[M.RAIVCI, M.LA_RAIVCI], [M.RASVC, M.LA_RASVC]]) {
      const q = -(fo?.flow ?? 0); if (q > 0 && Number.isFinite(ra?.so2)) { svSo2W += q * ra.so2; svW += q; }
    }
  }
  if (FETAL) {
    for (const n of fetalFlows) add(n, M[n]?.flow);
    if ((M.LA_RAIVCI?.flow ?? 0) + (M.LA_RASVC?.flow ?? 0) < 0) foRtoL++; // foramen flow right-to-left this step
    { const q = (M.LA_RAIVCI?.flow ?? 0) + (M.LA_RASVC?.flow ?? 0); foTotVol += Math.abs(q); if (q < 0) foRtlVol -= q; }
    if (i % 25 === 0) {
      gasN++;
      for (const [site, n] of Object.entries(gasSites)) {
        const c = M[n]; if (!c) continue;
        calc_blood_composition(c);
        for (const p of ["so2", "po2", "pco2", "ph", "be", "to2", "tco2"]) gasAcc[`${site}_${p}`] = (gasAcc[`${site}_${p}`] || 0) + (c[p] ?? NaN);
      }
    }
  }
  const H = M.Heart;
  for (const k of ["lv_edv", "lv_esv", "lv_sv", "lv_ef", "rv_edv", "rv_esv", "rv_sv", "rv_ef"]) add(k, H?.[k]);
  add("vt", M.Breathing?.exp_tidal_volume);
  add("mv", M.Breathing?.minute_volume);
  add("ds_vol", M.DS?.vol);
  add("gfr", M.Kidneys?.gfr); // pressure-following, so averaged rather than read at the end
  add("ips", (M.IPSL?.flow ?? 0) + (M.IPSR?.flow ?? 0)); add("alv_po2", ((M.ALL?.po2 ?? NaN) + (M.ALR?.po2 ?? NaN)) / 2); // intrapulmonary shunt, alveolar pO2
  add("aa_pres", M.AA?.pres); add("ad_pres", M.AD?.pres); add("la_pres", M.LA?.pres); if (MAPCAS.length) add("lung_art_pres", (M.LL_ART.pres + M.RL_ART.pres) / 2); add("icp", M.Brain?.icp); add("cpp", M.Brain?.cpp); // PVR (mean LA as the wedge) and the cerebral pressures
  // anomalous pulmonary venous connection (TAPVC sets): the confluence pressure is the wedge-equivalent — the
  // pressure the lung drains AGAINST, which in this lesion is upstream of the left atrium and therefore has no
  // relation to it. Gradient and flow come from the channel model, not from the resistor, because the resistor
  // carries the linearised Bernoulli term and its own pressures are the raw ones.
  if (PVC) {
    add("pv_pres", M.PV?.pres); add("pvc_grad", PVC.pres_gradient); add("pvc_flow", PVC.flow);
    add("pc_cap", (M.LL_CAP?.pres + M.RL_CAP?.pres) / 2);
    add("flooded", 50 * ((EDEMA?.fraction_left ?? 0) + (EDEMA?.fraction_right ?? 0))); // mean of the two lungs, in %
  }
  // PA-IVS: the regurgitant (backward) tricuspid volume, and the TR jet as backward flow / open area of each half
  // (the valve's own velocity read-out is blank while its leaflets are shut, which is all of systole here)
  if (PAIVS) {
    for (const v of [M.RAIVCI_RV, M.RASVC_RV]) {
      if (!(v?.flow < 0)) continue;
      add("tr_back", -v.flow);
      if (v.area_eff > 0) { const u = -v.flow / 1000 / v.area_eff; if (u > beatPk.tr) beatPk.tr = u; }
    }
  }
  // infracardiac TAPVC: the portal vein and its two ways out to the IVC (the liver, the ductus venosus)
  if (M.PORTAL) {
    add("portal_pres", M.PORTAL.pres); add("portal_ivc_grad", M.PORTAL.pres - M.IVCI.pres);
    add("q_liver", M.PORTAL_IVCI_HEP?.flow); add("q_dv", M.PORTAL_IVCI_DV?.flow);
    add("so2_aa_pa", M.AA.so2 - M.PA.so2);
  }
  add("urine", M.Kidneys?.urine_flow);
  add("o2_uptake", -((M.GASEX_LL?.flux_o2 ?? 0) + (M.GASEX_RL?.flux_o2 ?? 0))); // mmol per step, +ve = blood takes up O2
  add("co2_out", (M.GASEX_LL?.flux_co2 ?? 0) + (M.GASEX_RL?.flux_co2 ?? 0));
  const fl = M.MOUTH_DS?.flow ?? 0;
  if (M.Breathing?.ncc_insp === 1) { if (seenBreath) { peaks.insp.push(curIn); peaks.exp.push(curEx); } curIn = 0; curEx = 0; seenBreath = true; }
  if (fl > curIn) curIn = fl; if (fl < curEx) curEx = fl;
  const gas = (M.ALL?.vol ?? 0) + (M.ALR?.vol ?? 0) + (M.DS?.vol ?? 0);
  if (gas < frcMin) frcMin = gas;
}
for (const k in acc) acc[k] /= steps;
const perKgMin = (lps) => (lps * 60000) / W; // L/s -> mL/kg/min
const meanOf = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : NaN);

// static read-outs at the end of the window
const AA = M.AA;
const lungC = 1 / M.ALL.el_eff + 1 / M.ALR.el_eff; // L/mmHg, the two lungs in parallel
const chestC = 1 / (M.THORAX.el_eff || M.THORAX.el_base);
const crs = (1 / (1 / lungC + 1 / chestC)) * 1000 / MMHG_TO_CMH2O; // mL/cmH2O
const rrs = (M.MOUTH_DS.r_for_eff + 1 / (1 / M.DS_ALL.r_for_eff + 1 / M.DS_ALR.r_for_eff)) * MMHG_TO_CMH2O;
let bloodVol = 0;
for (const [name, m] of Object.entries(M)) if (BLOOD_TYPES.has(m.model_type) && m.is_enabled && !NON_PATIENT.test(name)) bloodVol += m.vol || 0;
const bsa = 0.024265 * Math.pow(W, 0.5378) * Math.pow((model.height || Math.pow(W / 3.545, 1 / 3) * 0.519) * 100, 0.3964); // Haycock, m2
const hb = (AA?.solutes?.hemoglobin ?? NaN) * HB_MMOL_TO_GDL;
const toKgMl = (L) => (L * 1000) / W;

// tetralogy of Fallot read-outs (docs/TofReference.md). The duct (AAR_DA) is positive aorta -> PA, so the ductal
// flow is taken off the aortic output to give the systemic output
const qMapca = mapcaRes.reduce((q, r) => q + (acc[r] ?? 0), 0);
const qs = acc.LV_AA + acc.RV_AA - acc.AAR_DA - qMapca; // L/s
const qp = acc.LL_VEN_PV + acc.RL_VEN_PV;
const pk = (k) => meanOf(pkList[k].slice(1)); // first beat may be partial
const tricuspid = acc.RAIVCI_RV + acc.RASVC_RV;
const svo2Ven = (acc.RAIVCI_RV * ivciSo2 + acc.RASVC_RV * svcSo2) / raN / tricuspid;
// The RVOT gradient, in the convention its target band was derived from: the peak INSTANTANEOUS
// RV - PA difference, which is what 4v^2 of the jet velocity estimates. The catheter peak-to-peak
// value (the beat's peak RV pressure minus its peak PA pressure, which do not occur together) runs
// about 6 mmHg lower and is reported as the rvot_grad_pp cross-check.
const rvotOpen = !(M.RV_PA?.no_flow || M.RV_PA?.is_enabled === false);
const rvotGradPP = rvotOpen ? pk("rv") - pk("pa") : NaN;
const rvotGrad = rvotOpen ? pk("dg") : NaN;
// net ventricular shunt (L->R positive): what the RV sends to the PA beyond the systemic venous blood it received.
// With the aorta overriding, R->L blood leaves the RV straight into the aorta (RV_AA), not back through the VSD
// resistor, so Shunts.flow_vsd alone (vsd_flow) does not show the direction of the ventricular shunt
const tof = {
  qs: perKgMin(qs), qp_qs: qp / qs, rv_lv_peak: pk("rv") - pk("lv"), rvot_grad: rvotGrad, // RVOT jet velocity as Doppler measures it: the dynamic valve's own per-beat peak velocity; for a valve without
  // geometry from the orifice (r_k) at the peak flow, or from the peak-to-peak gradient of a linear RVOT
  rvot_v: !rvotOpen ? NaN : M.RV_PA?.diameter > 0 ? pk("v") : M.RV_PA?.r_k_eff > 0 ? jet_velocity(M.RV_PA.r_k_eff, pk("q")) : Math.sqrt(Math.max(rvotGrad, 0) / 4),
  svo2_ven: svo2Ven, pa_so2: paSo2 / raN, rv_step_up: raSo2 / raN - svo2Ven, vsd_net: perKgMin(acc.RV_PA - tricuspid), vsd_flow: perKgMin(acc.vsd), rvpa: perKgMin(acc.RV_PA),
  duct: perKgMin(acc.AAR_DA), override: (100 * acc.RV_AA) / (acc.RV_AA + acc.LV_AA), vsd_size: M.Shunts?.diameter_vsd,
};

// aortic-arch-obstruction read-outs (docs/CoarctationReference.md). AA is the pre-ductal aorta (upper body),
// AD the post-ductal aorta (lower body, and the kidneys and gut); in these scenarios the duct is re-pointed
// AD <-> PA, so Pda.flow stays positive aorta -> PA and runs NEGATIVE when the duct supplies the lower body.
// grad_sys is the difference of the per-beat PEAKS, which is what an arm and a leg cuff compare; grad_map is
// the difference of the true window means. The isthmus velocity comes from the Doppler probe's `dao` site,
// whose insonated diameter the generator sets to the coarcted isthmus.
const dopBeat = M.Doppler?.beat ?? {};
const arch = {
  grad_map: acc.aa_pres - acc.ad_pres,
  grad_sys: pk("aa") - pk("ad"),
  spo2_split: vit.spo2_pre - vit.spo2_post,
  isthmus_v: dopBeat.dao_vmax,
  q_isth: perKgMin(acc.AAR_AD),
  duct_d: M.Pda?.diameter_pa,
};

// total anomalous pulmonary venous connection read-outs (docs/TapvcReference.md). The whole pulmonary venous
// return leaves through ONE channel (the vertical vein), so its flow is the pulmonary venous return and its
// gradient is the pulmonary venous hypertension. The left atrium is downstream of the atrial communication,
// not of the lungs, so pawp (mean LA) is NOT the wedge pressure here — pv_pres is. The atrial shunt is
// obligatory and right-to-left, so it is reported POSITIVE in the right-to-left direction, unlike the fo row.
// rd_ld is a surrogate: the model has no chamber dimensions, so the ratio of the cube roots of the
// end-diastolic volumes stands in for the echo RV/LV inner-diameter ratio (see the row's note).
const tapvc = !PVC ? {} : {
  pv_pres: acc.pv_pres, pawp_pv_grad: acc.pv_pres - acc.la_pres,
  pvc_grad: acc.pvc_grad, pvc_grad_max: PVC.pres_gradient_max,
  pvc_v: dopBeat.pvc_vmax, pvc_vmean: dopBeat.pvc_vmean,
  pvc_flow: perKgMin(acc.pvc_flow), pvc_d: PVC.diameter_stenosis_eff, pvc_route: PVC.length,
  pc_cap: acc.pc_cap, flooded: acc.flooded,
  ...(!M.PORTAL ? {} : {
    portal_pres: acc.portal_pres, portal_ivc_grad: acc.portal_ivc_grad,
    liver_flow: perKgMin(acc.q_liver), dv_flow: perKgMin(acc.q_dv),
    dv_share: (100 * acc.q_dv) / ((acc.q_dv ?? 0) + (acc.q_liver ?? 0)),
    dv_d: DV?.diameter_stenosis_eff, dv_v: dopBeat.dv_vmax, so2_aa_pa: acc.so2_aa_pa,
  }),
  asd_size: M.Shunts?.diameter_fo, asd_flow: -perKgMin(acc.LA_RAIVCI + acc.LA_RASVC),
  pap_map: vit.pap_m / vit.map,
  pa_v: dopBeat.pv_vmax, aa_v: dopBeat.av_vmax, mv_e: dopBeat.mv_e,
  lv_sv_ml: acc.lv_sv * 1000,
  rd_ld: Math.cbrt(acc.rv_edv / acc.lv_edv),
};

// pulmonary atresia with intact ventricular septum read-outs (docs/PaivsReference.md). The RV has no outflow, so
// the net tricuspid flow is ~0 and the ToF svo2_ven (weighted by the tricuspid inflow) is undefined; the systemic
// venous saturation is instead the blood crossing the foramen right-to-left, which is the whole systemic venous
// return. The atrial shunt is reported POSITIVE right-to-left, as in the TAPVC sets.
const paivs = !PAIVS ? {} : {
  rv_peak: pk("rv"), lv_peak: pk("lv"), rv_lv_ratio: pk("rv") / pk("lv"),
  tr_flow: perKgMin(acc.tr_back ?? 0), tr_v: pk("tr"),
  svo2_ven: svW > 0 ? svSo2W / svW : NaN,
  asd_flow: -perKgMin(acc.LA_RAIVCI + acc.LA_RASVC), asd_size: M.Shunts?.diameter_fo,
  ra_m: vit.cvp, la_m: acc.la_pres, tv_mv: (Math.SQRT2 * M.RAIVCI_RV.diameter) / M.LA_LV.diameter,
  ecc_es: M.IVS?.ecc_index_es,
};

// PA-VSD with collaterals: how much each source sends to the lungs, and what the collaterals look like
const pavsd = !MAPCAS.length ? {} : {
  mapca_flow: perKgMin(qMapca), mapca_n: MAPCAS.length, mapca_d: meanOf(MAPCAS.map(([, m]) => m.diameter_min)),
  mapca_v: meanOf(MAPCAS.map(([, m]) => m.velocity_peak)), mapca_v_ed: meanOf(MAPCAS.map(([, m]) => m.velocity_min)), mapca_frac: (100 * qMapca) / qp,
  native_pa: perKgMin((acc.PAAL_LL_ART ?? 0) + (acc.PAAR_RL_ART ?? 0)),
  lung_art_m: acc.lung_art_pres, rv_peak: pk("rv"), lv_peak: pk("lv"),
};

const model_values = {
  hr: vit.hr, sbp: vit.sys, dbp: vit.dia, map: vit.map, pp: vit.sys - vit.dia, cvp: vit.cvp, pap_s: vit.pap_s, pap_d: vit.pap_d, pap_m: vit.pap_m,
  lv_edv: toKgMl(acc.lv_edv), lv_esv: toKgMl(acc.lv_esv), lv_sv: toKgMl(acc.lv_sv), lv_ef: acc.lv_ef * 100,
  rv_edv: toKgMl(acc.rv_edv), rv_esv: toKgMl(acc.rv_esv), rv_sv: toKgMl(acc.rv_sv), rv_ef: acc.rv_ef * 100,
  lvo: perKgMin(acc.LV_AA), rvo: perKgMin(acc.RV_PA), svc: perKgMin(acc.SVC_RASVC), dao: perKgMin(acc.AAR_AD),
  cbf: perKgMin(acc.AA_BR_ART), sma: perKgMin(acc.AD_INT_ART), renal: perKgMin(acc.AD_KID_ART), hepatic_art: perKgMin(acc.AD_LS_ART),
  rr: vit.rr, vt: toKgMl(acc.vt), mv: toKgMl(acc.mv), ti_ttot: M.Breathing?.ie_ratio, ptif: meanOf(peaks.insp) * 60 / W, ptef: -meanOf(peaks.exp) * 60 / W, crs, rrs, frc: toKgMl(frcMin), vd: toKgMl(acc.ds_vol),
  spo2: vit.spo2_pre, ph: vit.ph, pco2: vit.pco2, hco3: vit.hco3, be: vit.be, po2: vit.po2, etco2: vit.etco2, svo2: vit.svo2,
  svo2_ra: raSo2 / raN,
  pda_rtol_pct: daSteps ? (100 * daRtoL) / daSteps : NaN, pda_v_peak: meanOf(vPeaks.slice(1)), pda_v_ed: meanOf(vEnds.slice(1)),
  pda_v_ratio: meanOf(vPeaks.slice(1)) / meanOf(vEnds.slice(1)), // peak / end-diastolic (beat minimum) ductal velocity
  pda_v_rtl: meanOf(vEnds.slice(1).map((v) => -v)), spo2_post: vit.spo2_post,
  vo2: (acc.o2_uptake / dt) * 60 * O2_ML_PER_MMOL / W, temp: vit.temp, glucose: AA?.solutes?.glucose, lactate: M.Lactate?.arterial_lactate,
  hb, hct: hb / MCHC * 100, blood_volume: toKgMl(bloodVol),
  gfr: acc.gfr * 1.73 / bsa, urine: acc.urine * 60 / W,
  pda: perKgMin(acc.AAR_DA), fo: perKgMin(acc.LA_RAIVCI + acc.LA_RASVC),
  // coronary inflow (mL/min, whole heart) and myocardial O2 use (mL/100 g/min)
  // adult rows: vascular resistances in Wood units (mmHg·min/L), the liver inflow (LS = liver + spleen bed plus the
  // portal inflow through the gut bed), and the cerebral pressures
  pvr: (vit.pap_m - acc.la_pres) / ((acc.LL_VEN_PV + acc.RL_VEN_PV) * 60), svr: (acc.aa_pres - vit.cvp) / (acc.LV_AA * 60), // true mean
  hepatic_total: perKgMin(acc.AD_LS_ART + acc.AD_INT_ART), icp: acc.icp, cpp: acc.cpp,
  pawp: acc.la_pres, // mean left atrial pressure as the wedge pressure
  na: AA?.solutes?.na, k: AA?.solutes?.k, chloride: AA?.solutes?.cl, albumin: AA?.solutes?.albumin, uma: AA?.solutes?.uma, // arterial plasma chemistry
  ut_flow: M.AD_UT_ART ? (M.Uterus?.ut_blood_flow ?? NaN) : NaN, ut_vo2: M.Uterus?.ut_vo2_ml ?? NaN, // mL/min, mL O2/min
  ut_pi: meanOf(utPi.slice(1)), ut_ri: meanOf(utRi.slice(1)),
  // pregnancy: absolute GFR (pregnancy GFR is not indexed to 1.73 m2), placental flow and the uterine + placental (incl. fetal
  // sink) O2 consumption
  gfr_abs: acc.gfr, pl_flow: M.MaternalPlacenta?.mp_blood_flow ?? NaN,
  uteroplacental_vo2: (M.Uterus?.ut_vo2_ml ?? NaN) + (M.MaternalPlacenta?.mp_vo2_ml ?? 0),
  map_mean: acc.aa_pres, // true (time-averaged) mean of the ascending aorta; the map row is the clinical dia + pp/3
  cor_flow: (acc.AA_COR ?? NaN) * 60000, mvo2: (M.Mob?.mob_vo2 ?? NaN) * 60 * O2_ML_PER_MMOL / (M.Mob?.hw ?? NaN) * 100,
  // rows for other reference sets
  lvo_rvo: acc.LV_AA / acc.RV_PA, pda_diam: (M.Pda?.diameter_relative ?? NaN) * (M.Pda?.diameter_pa_max ?? NaN),
  cl: (lungC * 1000) / MMHG_TO_CMH2O / W, ccw: (chestC * 1000) / MMHG_TO_CMH2O / W, vd_vt: acc.ds_vol / acc.vt,
  fio2: M.Gas?.fio2, p50: M.Blood?.P50_0, rq: Math.abs(acc.co2_out / acc.o2_uptake),
  incubator_temp: M.Thermoregulation?.env_temp, humidity: (M.Thermoregulation?.rel_humidity ?? NaN) * 100,
  ...tof,
  ...arch,
  ...tapvc,
  ...paivs,
  ...pavsd,
};
if (FETAL) {
  // shares of combined ventricular output (CVO); duct and foramen flows are positive left-to-right in the
  // model, so the fetal right-to-left direction is reported as a positive share
  const cvo = acc.LV_AA + acc.RV_PA; // L/s
  const pct = (q) => (100 * q) / cvo;
  const g = (k) => gasAcc[k] / gasN;
  const PL_FETAL = ["PL_UMB_ART", "PL_FETAL_ART", "PL_FETAL_CAP", "PL_FETAL_VEN", "PL_UMB_VEN"];
  const plVol = PL_FETAL.reduce((s, n) => s + (M[n]?.vol || 0), 0);
  const umb = acc.PL_UMB_VEN_IVCI; // L/s, umbilical vein -> IVC
  // umbilical Fick uptake/output (mmol/L x L/s), as the fetal VO2 references were measured
  const o2up = (g("uv_to2") - g("ua_to2")) * umb, co2out = (g("ua_tco2") - g("uv_tco2")) * umb;
  Object.assign(model_values, {
    pa_ao: vit.pap_m - vit.map,
    cvo: perKgMin(cvo), rv_share: pct(acc.RV_PA), lung_share: pct(acc.PAAL_LL_ART + acc.PAAR_RL_ART),
    fo_share: -pct(acc.LA_RAIVCI + acc.LA_RASVC), da_share: -pct(acc.AAR_DA), placental_share: pct(umb),
    uv_flow: perKgMin(umb), svc_share: pct(acc.SVC_RASVC), dao_share: pct(acc.AAR_AD),
    uv_so2: g("uv_so2"), uv_po2: g("uv_po2"), uv_pco2: g("uv_pco2"), uv_ph: g("uv_ph"), uv_be: g("uv_be"),
    ua_so2: g("ua_so2"), ua_po2: g("ua_po2"), ua_pco2: g("ua_pco2"), ua_ph: g("ua_ph"),
    uv_ua_pco2: g("ua_pco2") - g("uv_pco2"),
    aa_so2: g("aa_so2"), ivc_so2: g("ivc_so2"), svc_so2: g("svc_so2"), dao_so2: g("dao_so2"),
    bv_body: toKgMl(bloodVol), bv_fetoplacental: toKgMl(bloodVol + plVol), bv_placental_fraction: (100 * plVol) / (bloodVol + plVol),
    vo2: o2up * 60 * O2_ML_PER_MMOL / W, rq: co2out / o2up,
    // fetal shunt directions (share of the window's steps), the fetal-maternal temperature gradient, the size
    da_rtl: daTotVol > 0 ? Math.min(100, (100 * daRtlVol) / daTotVol) : NaN, fo_rtl: foTotVol > 0 ? Math.min(100, (100 * foRtlVol) / foTotVol) : NaN, // clamp: summing |q| and -q can round to 100 + 1e-14
    temp_gradient: vit.temp - (M.PL_MAT?.temp ?? NaN), weight: W,
  });
}
const extras = {
  lv_sv_from_output: model_values.lvo / model_values.hr, // mL/kg per beat, flow-based cross-check of lv_sv
  rvot_grad_pp: rvotGradPP, // the catheter peak-to-peak RVOT gradient, beside the instantaneous rvot_grad row
  cbf_pct_lvo: (100 * acc.AA_BR_ART) / acc.LV_AA, sma_pct_lvo: (100 * acc.AD_INT_ART) / acc.LV_AA,
  renal_pct_lvo: (100 * acc.AD_KID_ART) / acc.LV_AA, ls_pct_lvo: (100 * acc.AD_LS_ART) / acc.LV_AA,
  vd_vt: acc.ds_vol / acc.vt, vo2_setting: M.Metabolism?.vo2, bsa,
  ...Object.fromEntries(dpdtSides.flatMap((d) => [[`${d.key}_dpdt_peak`, meanOf(d.peaks.slice(1))], [`${d.key}_dpdt_echo`, meanOf(d.echo.slice(1))]])), // mmHg/s
  ...Object.fromEntries(timingSides.flatMap((d) => ["ivct", "ej", "ivrt"].map((t) => [`${d.key}_${t}`, meanOf(d[t].slice(1))]))), // ms
  ips_pct: (100 * acc.ips) / acc.RV_PA, aa_do2: acc.alv_po2 - vit.po2, // intrapulmonary shunt (% of RV output), alveolar-arterial pO2 difference (mmHg)
  fo_grad_mean: foGradSum / steps, fo_grad_peak: meanOf(foGradPks.slice(1)), // mmHg, LA - RA
  pda_no_flow: M.AAR_DA?.no_flow, fo_no_flow: M.LA_RAIVCI?.no_flow && M.LA_RASVC?.no_flow,
  // isthmus Doppler waveform (arch-obstruction sets): end-diastolic velocity and the peak/end-diastolic
  // ratio are the quantitative form of "diastolic run-off"; rl is the share of the beat running backwards
  isthmus_ved: dopBeat.dao_ved, isthmus_ped: dopBeat.dao_ped, isthmus_ri: dopBeat.dao_ri, isthmus_rl: dopBeat.dao_rl,
  ad_pres_mean: acc.ad_pres, // true mean of the post-ductal aorta, beside map_mean (the pre-ductal one)
  // anomalous pulmonary venous channel cross-checks: the Doppler probe's own 4v2 gradient beside the model's
  // true pressure difference, the oedema loop's target and threshold, and the channel's own resistance terms
  pvc_pg_max: dopBeat.pvc_pg_max, pvc_pg_mean: dopBeat.pvc_pg_mean, pvc_rl: dopBeat.pvc_rl,
  edema_target: EDEMA ? 50 * (EDEMA.target_left + EDEMA.target_right) : undefined,
  edema_threshold: EDEMA?.pres_threshold, edema_oncotic: EDEMA?.oncotic_plasma,
  pvc_res: PVC?.res, pvc_b: PVC?.bernoulli_b, pvc_d_channel: PVC?.diameter_eff,
};

const REF = opt("--ref", null);
const ref = JSON.parse(fs.readFileSync(REF ?? new URL("./reference/term_neonate_72h.json", import.meta.url), "utf8"));
// --- arch-obstruction duct states (coarctation / IAA sets) ---------------------------------------
// Those sets describe ONE patient at three points along a single lever, duct diameter: the unsuffixed
// rows are the duct wide open on PGE1, *_restricted a partly constricted duct (the state the published
// PGE1 cohorts were actually in, their ducts having largely failed to reopen), *_closed the duct shut.
// Re-measure everything state-dependent at each point rather than the two values the ToF test takes.
function archState(settle = SETTLE) {
  send("POST", "calc", settle);
  const v = measureVitals(model, send, { window: WINDOW });
  const n = Math.round(WINDOW / dt);
  let aaSum = 0, adSum = 0, efSum = 0, isthSum = 0, ductSum = 0;
  const pkA = [], pkD = []; let bA = -Infinity, bD = -Infinity;
  for (let i = 0; i < n; i++) {
    for (const k in M) M[k].step_model();
    model.model_time_total += dt;
    aaSum += M.AA?.pres ?? 0; adSum += M.AD?.pres ?? 0; efSum += M.Heart?.lv_ef ?? 0;
    isthSum += M.AAR_AD?.flow ?? 0; ductSum += M.AAR_DA?.flow ?? 0;
    if ((M.AA?.pres ?? -Infinity) > bA) bA = M.AA.pres;
    if ((M.AD?.pres ?? -Infinity) > bD) bD = M.AD.pres;
    if (M.Heart?.ncc_ventricular === 1) {
      if (Number.isFinite(bA)) pkA.push(bA);
      if (Number.isFinite(bD)) pkD.push(bD);
      bA = -Infinity; bD = -Infinity;
    }
  }
  const d = M.Doppler?.beat ?? {};
  return {
    grad_map: aaSum / n - adSum / n,
    grad_sys: meanOf(pkA.slice(1)) - meanOf(pkD.slice(1)),
    spo2: v.spo2_pre, spo2_post: v.spo2_post, spo2_split: v.spo2_pre - v.spo2_post,
    map: v.map, ph: v.ph, lactate: M.Lactate?.arterial_lactate, lv_ef: (efSum / n) * 100,
    isthmus_v: d.dao_vmax, isthmus_ved: d.dao_ved,
    q_isth: perKgMin(isthSum / n), duct: perKgMin(ductSum / n), duct_d: M.Pda?.diameter_pa,
    urine: (M.Kidneys?.urine_flow ?? NaN) * 60 / W,
    sma: perKgMin((M.AD_INT_ART?.flow ?? NaN)), renal: perKgMin((M.AD_KID_ART?.flow ?? NaN)),
  };
}
// how far the duct is narrowed for the _restricted state, as a fraction of the scenario's own diameter
const RESTRICTED = Number(opt("--restricted", 0.3));
// how long the closed state is given to settle: the set's own requirement unless overridden
const CLOSED_SETTLE = Number(opt("--closed-settle", ref.closed_settle_s ?? SETTLE));
if (ref.variables.some((r) => r.key.endsWith("_restricted")) && M.Pda) {
  const base = M.Pda.diameter_relative;
  for (const [suffix, rel, settle] of [["_restricted", RESTRICTED * base, SETTLE], ["_closed", 0, CLOSED_SETTLE]]) {
    M.Pda.diameter_relative = rel;
    for (const [k, v] of Object.entries(archState(settle))) model_values[k + suffix] = v;
  }
  M.Pda.diameter_relative = base;
} else if (ref.variables.some((r) => r.key.endsWith("_closed")) && M.Pda) {
  // duct-closure test (ToF sets): close the duct, settle, measure SpO2 and Qp:Qs again
  M.Pda.diameter_relative = 0;
  send("POST", "calc", SETTLE);
  const vc = measureVitals(model, send, { window: WINDOW });
  let qpc = 0, qsc = 0;
  const n = Math.round(WINDOW / dt);
  for (let i = 0; i < n; i++) {
    for (const k in M) M[k].step_model();
    model.model_time_total += dt;
    qpc += (M.LL_VEN_PV?.flow ?? 0) + (M.RL_VEN_PV?.flow ?? 0);
    qsc += (M.LV_AA?.flow ?? 0) + (M.RV_AA?.flow ?? 0) - (M.AAR_DA?.flow ?? 0) - mapcaFlow();
  }
  Object.assign(model_values, { spo2_closed: vc.spo2_pre, qp_qs_closed: qpc / qsc, map_closed: vc.map, ph_closed: vc.ph });
}

// --- the TAPVC duct manoeuvre (*_duct_open rows) -------------------------------------------------
// The obstructed TAPVC patient ships with a CLOSED duct, so its lever runs the other way from the arch
// sets': the manoeuvre is to OPEN the duct. Rudolph's teaching point is that a wide duct caps pulmonary
// artery pressure at systemic and shunts right-to-left, which lowers pulmonary flow and pulmonary venous
// pressure — LESS oedema, WORSE hypoxaemia — so PGE1 is the wrong drug. The set declares how wide with
// "duct_open_rel" (relative diameter, as Pda.diameter_relative takes it); --duct-open overrides it.
const DUCT_OPEN_REL = Number(opt("--duct-open", ref.duct_open_rel ?? 1.0));
if (ref.variables.some((r) => r.key.endsWith("_duct_open")) && M.Pda && PVC) {
  const base = M.Pda.diameter_relative;
  M.Pda.diameter_relative = DUCT_OPEN_REL;
  send("POST", "calc", SETTLE);
  const vd = measureVitals(model, send, { window: WINDOW });
  const n = Math.round(WINDOW / dt);
  let pvSum = 0, floodSum = 0, gradSum = 0, qpSum = 0, qsSum = 0, ductSum = 0, pcSum = 0;
  for (let i = 0; i < n; i++) {
    for (const k in M) M[k].step_model();
    model.model_time_total += dt;
    pvSum += M.PV?.pres ?? 0; gradSum += PVC.pres_gradient ?? 0;
    floodSum += 50 * ((EDEMA?.fraction_left ?? 0) + (EDEMA?.fraction_right ?? 0));
    pcSum += ((M.LL_CAP?.pres ?? 0) + (M.RL_CAP?.pres ?? 0)) / 2;
    qpSum += (M.LL_VEN_PV?.flow ?? 0) + (M.RL_VEN_PV?.flow ?? 0);
    qsSum += (M.LV_AA?.flow ?? 0) + (M.RV_AA?.flow ?? 0) - (M.AAR_DA?.flow ?? 0);
    ductSum += M.AAR_DA?.flow ?? 0;
  }
  Object.assign(model_values, {
    spo2_duct_open: vd.spo2_pre, pv_pres_duct_open: pvSum / n, pvc_grad_duct_open: gradSum / n,
    flooded_duct_open: floodSum / n, pc_cap_duct_open: pcSum / n, qp_qs_duct_open: qpSum / qsSum,
    pda_duct_open: perKgMin(ductSum / n), map_duct_open: vd.map,
    pap_map_duct_open: vd.pap_m / vd.map,
  });
  M.Pda.diameter_relative = base;
}

const rows = ref.variables.map((r) => {
  const v = model_values[r.key];
  const hasNum = r.mean != null || r.low != null || r.high != null;
  const z = r.mean != null && r.sd && Number.isFinite(v) ? (v - r.mean) / r.sd : null;
  let flag = hasNum ? "ok" : "ref";
  if (Number.isFinite(v)) {
    if (r.low != null && v < r.low) flag = "LOW";
    else if (r.high != null && v > r.high) flag = "HIGH";
    else if (z != null && Math.abs(z) > 2) flag = z < 0 ? "LOW" : "HIGH";
  } else flag = "n/a";
  // reference only: no model counterpart (the fetal set's urine), or a row kept for its evidence rather
  // than as a target (anatomy, strain, creatinine, a qualitative Doppler pattern)
  if (r.model_readout == null || r.model_readout.startsWith("none") || r.model_readout.includes("reference only")) flag = "ref";
  // a known, documented mismatch: keep the target visible but do not report it as an open failure
  if (r.limitation && flag !== "ok" && flag !== "ref") flag = "lim";
  return { key: r.key, group: r.group, label: r.label, unit: r.unit, model: v, mean: r.mean, sd: r.sd, low: r.low, high: r.high, z, flag, grade: r.grade, limitation: r.limitation ?? null };
});

console.log = _log;
const f = (x, d = 2) => (x == null || !Number.isFinite(x) ? "—" : Math.abs(x) >= 100 ? x.toFixed(0) : Math.abs(x) >= 10 ? x.toFixed(1) : x.toFixed(d));
const closedTxt = CLOSED_SETTLE !== SETTLE ? `, closed-state settle ${CLOSED_SETTLE} s` : "";
console.log(`reference probe (${ref.name}) — ${scenario}, ${W} kg, settle ${SETTLE} s, window ${WINDOW} s${closedTxt}\n`);
let group = "";
for (const r of rows) {
  if (r.group !== group) { group = r.group; console.log(`-- ${group}`); }
  const refTxt = `${f(r.mean)}${r.sd ? " ± " + f(r.sd) : ""}`.padStart(13);
  const rangeTxt = (r.low != null || r.high != null ? `${f(r.low)}–${f(r.high)}` : "").padStart(12);
  console.log(`${r.label.padEnd(36)} ${f(r.model).padStart(8)}  ref ${refTxt} ${rangeTxt}  ${(r.z == null ? "" : (r.z >= 0 ? "+" : "") + r.z.toFixed(1) + " SD").padStart(8)}  ${r.flag.padEnd(4)} ${r.grade} ${r.unit}`);
}
const lims = rows.filter((r) => r.flag === "lim");
if (lims.length) {
  console.log("\n-- known limitations (flagged lim, not open failures)");
  for (const r of lims) console.log(`${r.label}: ${r.limitation}`);
}
console.log("\n-- cross-checks");
for (const [k, v] of Object.entries(extras)) console.log(`${k.padEnd(20)} ${typeof v === "number" ? f(v) : v}`);
if (JSON_OUT) fs.writeFileSync(JSON_OUT, JSON.stringify({ scenario, settle: SETTLE, closed_settle: CLOSED_SETTLE, window: WINDOW, rows, extras }, null, 2));
