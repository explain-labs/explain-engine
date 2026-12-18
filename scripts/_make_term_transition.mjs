// Generate the transitional term neonates term_neonate_1h / _12h / _24h (a healthy term neonate 1, 12 or 24 h
// after birth) from term_neonate_72h. Reference values: docs/TermTransitionReference.md and
// scripts/reference/term_neonate_<age>h.json; check with
//   node scripts/probe_term_reference.mjs term_neonate_24h --ref scripts/reference/term_neonate_24h.json
//
//   node scripts/_make_term_transition.mjs --age 1|12|24 [--settle 300] [--final 600] [--write | --out FILE] [--levers none|all|a,b,...]
//     prototyping: [--pda-mm 1.6] [--pda-lc 2] [--pda-cd 0.9] [--pvr 1.5] [--rv-el 1.3] [--kf 0.6] [--rq 0.889] [--map 55.4] [--svr 0.65] [--el-max 1.5] [--hr 1.025] (the map and output levers)
//
// The 12 h (24 h) baby is the SAME baby as term_neonate_72h, 60 h (48 h) younger (same cord clamping, same red cell mass).
// The scenario is a SNAPSHOT of that age: the levers (LEVERS below, factors relative to 72 h) are applied,
// the model settles, and then every controller is re-anchored to the new resting state, so the loaded
// scenario holds it instead of drifting back toward 72 h. Controller inventory (engine 838e959):
//   re-anchored here     baroreflex (resting effector activity folded into the base values it acts on,
//                        BR_MAP.set_value -> mean firing 0.5, as scripts/_fix_baro_setpoint.mjs);
//                        chemoreflex CR_PCO2 / CR_PO2 / CR_PH set-points = the resting arterial gases;
//                        Hormones volume / renal perfusion / Na / K set-points = the resting values;
//                        Glucose set-point = the resting arterial glucose; Lactate resting site O2
//                        (re-captured); Thermoregulation heat-loss trim (re-seeded); HeartFunction resting
//                        wall-stress set-points (re-learned, as scripts/_relearn_heartfunction.mjs);
//                        Blood.viscosity_ref (re-calibrated after a haemoglobin change).
//   kept from 72 h       (user decision 2026-11-05) Brain cbf_setpoint / co2_ref / o2_ref: the 12 h CBF is
//                        the 72 h set-point moved by the CO2 and O2-content reactivity; Mob.cor_ext_ref: the
//                        coronary flow follows demand at the 72 h extraction; Kidneys myogenic_p_set /
//                        tgf_setpoint: renal autoregulation keeps its set-points, Kidneys.kf is the lever.
//   re-seeds itself      Interstitium (its resting balance is not saved; it seeds 30 s after every load).
//                        Here it is re-seeded after the levers so it does not filter while they settle.
// Then the live state is serialized at a sinus-node firing (as scripts/reseed_term_neonate.mjs).
//
// With --levers none the generator must reproduce term_neonate_72h (the neutrality check of the
// re-anchoring); levers are added one at a time, each checked with the reference probe.
import fs from "node:fs";
import { removeSeptum } from "./_septum.mjs";
import { createEngine } from "./_harness.mjs";
import { serializeState } from "./_serialize_state.mjs";
import { calibrateSourceResistance } from "./_source_resistance.mjs";

const argv = process.argv.slice(2);
const opt = (n, d) => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : d; };
const SETTLE = Number(opt("--settle", 300)); // s after the levers, before re-anchoring
const FINAL = Number(opt("--final", 600)); // s after re-anchoring, before saving
const WRITE = argv.includes("--write");
const OUT = opt("--out", null);
const SOURCE = opt("--source", "term_neonate_72h");
const say = (...a) => process.stderr.write(a.join(" ") + "\n");

// Profiles per postnatal age (h). Each value can be overridden on the command line (prototyping).
const PROFILES = {
  12: {
    title: "NORMAL NEONATE (12H, DUCT CONSTRICTING)",
    description: "healthy term neonate (3.545 kg) 12 h after a vaginal birth: the term_neonate_72h baby 60 h younger, " +
      "in transition (constricting duct, raised pulmonary pressure, higher output); room air, dressed at room temperature",
    map: 55.4, // 72 h MAP 58 x 0.955 (Taiwo 2022: 50.2 at 12 h vs ~52.55 at 72 h, 1/3 rule)
    pda_mm: 1.6, // user decision 2026-11-05 (Kang 2.47; the shunt target needs the narrower effective lumen)
    pvr: 1.5, // user decision 2026-11-05: x1.5 with RV x1.3 and the 1.6 mm duct (PA 63/35, mean 44)
    rv_el: 1.4, // user decision 2026-12-17 (was 1.3): RV EF 47.7, RV output 197 at PVR x1.5, now that the source
    //         resistance taxes the RV in proportion to its ejection (same targets as the 2026-11-05 fit)
    rv_sr: 0.34, // RV source resistance: share of its pressure lost at peak outflow (the 25 % fit x1.5)
    kf: 0.6, // user decision 2026-11-05: GFR ~23, urine ~1.0
    rq: 0.889, // Zoppi 1998 x1.045
  },
  1: {
    title: "NORMAL NEONATE (1H, DUCT OPEN)",
    description: "healthy term neonate (3.545 kg) 1 h after a vaginal birth: the term_neonate_72h baby 71 h younger, " +
      "early in the transition (wide bidirectional duct, near-systemic pulmonary pressure, high output, acidosis of birth); room air",
    map: 52.1, // 72 h MAP 58 x 0.898 (Taiwo 2022: 47.2 within 1 h of birth vs ~52.55 at 72 h)
    pda_mm: 4.85, pda_ao: 5.3, // Agata 1994 5.1 at 1 h, Kang 2016 4.6 at 2 h: a wide, unrestrictive duct
    pvr: 1.5, // user decision 2026-12-17 (was 1.6): with the Mynard valves + ventricular source resistance x1.6 held the
    //         PA pressures above their reference means and the duct shunt below 60; x1.5 gives PA mean 47, net shunt 66
    rv_delay: 0.0, // user decision 2026-12-17 (was -0.035): the -35 ms lever was a stand-in for the PA pressure wave
    //         reaching the duct first, but it kicks the WHOLE ventricle, giving a reversed A2-P2 split of -33 ms.
    //         Yoshida 1983 (24 normal term infants, both semilunar valves recorded together, first 3 days,
    //         doi 10.1002/jcu.1870110805) found RPEP/LVET > LPEP/LVET on day 1 -- the aortic valve normally opens
    //         FIRST at this age -- with the A2-P2 interval wider than 15 ms in only 56 % even by day 3. Riggs 1977
    //         (Pediatrics 59:338, PMID 840552) and Miyazaki 1992 (doi 10.1136/hrt.68.12.574) agree that RPEP is
    //         longest right after birth and shortens over the first week. With the lever gone the model gives a
    //         narrow +6 ms split, as it should. A duct-local transit delay was tried as the physiological
    //         replacement (Pda.transit_delay_ao, 5-12 ms) and REJECTED by the author 2026-12-17: it cannot
    //         produce the early-systolic R->L anyway (the model's R->L sits in late systole, where an older
    //         aortic sample is HIGHER, so the delay shifts the gradient toward L->R and shrinks it).
    rv_el: 1.7, // user decision 2026-12-17 (was 1.5, then 1.6): the source resistance taxes the RV in proportion to its
    //         ejection, which costs this age most (it works against the highest PA pressure of any scenario). 1.6 left
    //         RV EF at 45.91 against a 45.90 floor; 1.7 gives EF 48.0 and RV output 200.6 (the 2026-11-09 target was
    //         "RV EF 47, RV output 203"), with the duct shunt easing to 76.3 under its 80 ceiling. 1.8 was tested and
    //         rejected: it pushes LV stroke volume over its SD band.
    rv_sr: 0.335, // RV source resistance: share of its pressure lost at peak outflow (the 25 % fit x1.5)
    kf: 0.6, rq: 0.908,
    hr: 1.13, bvf: 1.039, lact: 2.2, uma: 1.8, pco2: 36, mv: 1.08,
    lung_u: 0.85, // user decision 2026-11-09: FRC ~27 (Lee 1999), compliance unchanged
    levers: ["duct", "pvr", "rv", "kidney", "rq", "hr", "blood", "acidbase", "vent", "lung", "map"], // "rvdelay" dropped 2026-12-17
  },
  24: {
    title: "NORMAL NEONATE (24H, SMALL DUCT)",
    description: "healthy term neonate (3.545 kg) 24 h after a vaginal birth: the term_neonate_72h baby 48 h younger, " +
      "late in the transition (small closing duct, pulmonary pressure falling); room air, dressed at room temperature",
    map: 56.5, // 72 h MAP 58 x 0.974 (Taiwo 2022: 51.2 at 24 h vs ~52.55 at 72 h)
    pda_mm: 1.1, // user decision 2026-11-06 (grid 0.9-1.22 mm x PVR 1.2/1.3): shunt 32, inside Kang's range (1.89 +/- 0.41)
    pvr: 1.3, // user decision 2026-12-17 (was 1.2, PA mean 34.4 = Kang 24 h): with the Mynard valves the systolic
    //         aorta-PA gradient is higher (the peaked LV ejection), pushing the duct peak velocity over 2.55 m/s;
    //         x1.3 brings it back to 2.54 at PA mean 35.5, still close to Kang. The row stays at the top of its
    //         range until the ejection waveform itself is addressed (docs/TermTransitionReference.md)
    rv_el: 1.15, // between 72 h (1.0) and 12 h (1.3): RV output ~203, RV EF ~51
    rv_sr: 0.335, // RV source resistance: share of its pressure lost at peak outflow (the 25 % fit x1.5)
    kf: 0.6, // GFR target the same Smeets value (19.6)
    rq: 0.864, // Zoppi 1998 x1.017
  },
};
const AGE = Number(opt("--age", 12));
const P = PROFILES[AGE];
if (!P) { say(`usage: _make_term_transition.mjs --age <${Object.keys(PROFILES).join("|")}> ...`); process.exit(1); }
const NAME = `term_neonate_${AGE}h`;
const MAP_TARGET = Number(opt("--map", P.map));
const PDA_MM = Number(opt("--pda-mm", P.pda_mm)), PDA_LC = Number(opt("--pda-lc", 2.0)), PDA_CD = Number(opt("--pda-cd", 0.9));
const PVR = Number(opt("--pvr", P.pvr));
const RV_EL = Number(opt("--rv-el", P.rv_el));
const KF = Number(opt("--kf", P.kf)), RQ = Number(opt("--rq", P.rq));
const OUT_SVR = Number(opt("--svr", 0.65)), OUT_EL_MAX = Number(opt("--el-max", 1.5)), OUT_HR = Number(opt("--hr", 1.025));
const DESCRIPTION = P.description;
const PDA_AO = Number(opt("--pda-ao", P.pda_ao ?? 3.0));
const HR_F = Number(opt("--hr-f", P.hr ?? 1.0)), BVF = Number(opt("--bvf", P.bvf ?? 1.0));
const LACT = Number(opt("--lact", P.lact ?? 1.5)), UMA_D = Number(opt("--uma", P.uma ?? 0.0));
const PCO2_T = Number(opt("--pco2", P.pco2 ?? 39.4)), MV_F = Number(opt("--mv", P.mv ?? 1.0));
const RV_DELAY = Number(opt("--rv-delay", P.rv_delay ?? 0.0));
const LUNG_U = Number(opt("--lung-u", P.lung_u ?? 1.0)), LUNG_EL = Number(opt("--lung-el", P.lung_el ?? 1.0));

// --- levers (applied to the live 72 h model, in this order) -------------------------------------
// Each: { why, apply(M, model), settle? }. Added one at a time (step 3 onwards of the 12 h plan).
const LEVERS = {
  // 1. the duct, open at its 12 h size. USER DECISION 2026-11-05: an effective pulmonary-end lumen of 1.6 mm
  //    (with PVR x1.5 and RV x1.3, levers 3-4; first chosen with PVR x1.6): at Kang's 2.47 the model carried ~106 mL/kg/min against the within-study
  //    target 25-47; 1.6 mm gives 45, peak 2.03 / end-diastolic 1.23 m/s, a closing spectrum. 1.6 is -1.8 SD
  //    against Kang 2016 (2.47 +/- 0.49), near Tohoku 2002 (2.1 +/- 0.6) and between Ha 2018's 0-12 h and 12-24 h
  //    medians (2.24, 1.34); colour Doppler tends to overestimate a small duct.
  //    Constriction starts as a focal narrowing at the pulmonary end (Hiraishi 1987) and leaves the
  //    aortic ampulla (Rudolph): the ampulla keeps the 72 h anatomic maximum (3 mm over the 14 mm length),
  //    the last constriction_length mm (default 2) narrow to the pulmonary-end diameter. Cd 0.9 (smooth
  //    converging duct); the earlier Cd 0.3 was a workaround for the pre-#131 cylinder.
  duct: {
    why: `Pda pulmonary end ${PDA_MM} mm (Kang 2016: 2.47), aortic ampulla 3 mm, constriction length ${PDA_LC} mm, Cd ${PDA_CD}`,
    apply(M) {
      const P = M.Pda;
      P.diameter_ao_max = Math.max(3.0, PDA_AO); // the aortic ampulla (3 mm at 72 h; wider while the whole duct is open)
      P.diameter_pa_max = Math.max(3.0, PDA_MM);
      P.diameter_relative = PDA_MM / P.diameter_pa_max;
      P.constriction_length = PDA_LC;
      P.discharge_coeff = PDA_CD;
      M.AAR_DA.no_flow = false;
    },
  },
  // 2. the baroreflex defends the 12 h blood pressure while the levers settle (it is then folded and
  //    re-anchored as always). Target: the 72 h MAP x Taiwo's 12 h / 72 h change (55.4 by the 1/3 rule); the reflex senses
  //    the time-averaged pressure, so its set-point is the target plus the current gap between the two
  //    means (as helpers/Calibrator.js). Without it the 72 h set-point (60.6) fights every lever that
  //    moves the pressure, and the fold then bakes that fight in as tachycardia and vasoconstriction.
  map: {
    why: `baroreflex set-point at the ${AGE} h MAP ${MAP_TARGET} (72 h x Taiwo ${AGE}/72 h change, 1/3 rule) while settling`,
    settle: true, // re-applied during the settle (the gap moves with the waveform)
    apply(M) {
      const mm = M.Monitor?.minmax;
      const gap = Number.isFinite(mm?.abp_pre_pres_mean_int) && Number.isFinite(mm?.abp_pre_pres_mean) ? mm.abp_pre_pres_mean_int - mm.abp_pre_pres_mean : 0;
      M.BR_MAP.set_value = MAP_TARGET + gap;
    },
  },
  // 3. pulmonary vascular resistance still raised at 12 h (Kang 2016: PA 52.5/23.4, mean 40.9 vs 25.3 at 72 h).
  //    The pulmonary vessels' scaling layer (as ModelScaler.scale_pulmonary_resistances) and the
  //    intrapulmonary shunt resistance alike, so the shunt fraction stays (raising PVR alone pushed blood
  //    through the foramen ovale right-to-left in the 2026-10 work). Baked before saving.
  pvr: {
    why: `pulmonary resistance x${PVR} (scaling layer of blood_pulmonary.resistance) and Shunts.ips_res alike`,
    apply(M, model) {
      for (const n of model.scaler_config.blood_pulmonary.resistance) M[n].r_factor_scaling_ps = PVR;
      M.Shunts.ips_res *= PVR;
    },
  },
  // 4. the transitional right ventricle: just out of fetal life, where it was the dominant, systemic-pressure
  //    ventricle, so it still ejects well against the raised 12 h pulmonary resistance (the 72 h RV, at PVR x1.6,
  //    fell to EF ~40 % and an output ~173). RV contractility only, so the LV keeps Ha 2018's unchanged EF.
  rv: {
    why: `RV el_max x${RV_EL} (scaling layer)`,
    apply(M) { M.RV.el_max_factor_scaling_ps = RV_EL; },
  },
  // 5. glomerular filtration on day 1: Smeets 2022, 19.6 on day 1 vs 30 on day 3 (x0.653). The filtration
  //    coefficient is the lever; the renal autoregulation set-points stay at 72 h (user decision; re-anchoring
  //    them collapsed GFR in the 2026-10 work).
  kidney: {
    why: `Kidneys.kf x${KF} (user decision 2026-11-05: GFR ~23, urine ~1.0)`,
    apply(M) { M.Kidneys.kf *= KF; },
  },
  // 6. respiratory quotient before milk: Zoppi 1998, 0.94 at 6 h, 0.88 at 30 h -> 72 h target x1.045 (0.889)
  rq: {
    why: `Metabolism.resp_q ${RQ}`,
    apply(M) { M.Metabolism.resp_q = RQ; },
  },
  // 7. heart rate in the first hours (Agata 1994 147 at 1 h vs ~120 at 96 h; Tveiten 2021 126 at 2 h vs ~121): the
  //    resting rate reference, before the baroreflex fold
  hr: {
    why: `Heart.heart_rate_ref x${HR_F}`,
    apply(M) { M.Heart.heart_rate_ref *= HR_F; },
  },
  // 8. blood soon after a placental transfusion (Nelle 1993): the same red cell mass in a larger plasma volume, so
  //    blood volume x BVF and haemoglobin (with each compartment's O2 content, same saturation) / BVF
  blood: {
    why: `blood volume x${BVF}, haemoglobin / ${BVF} (same red cell mass)`,
    apply(M, model) {
      eng.scale("blood_volume", BVF);
      const hbOld = M.Blood.solutes.hemoglobin, hbNew = hbOld / BVF;
      M.Blood.set_solute("hemoglobin", hbNew);
      for (const [n, m] of Object.entries(M)) if (m?.solutes && m !== M.Blood && typeof m.to2 === "number" && !/^(PL_|UT|MP|URINE$|ECLS)/.test(n)) m.to2 *= hbNew / hbOld;
      return { hb: true };
    },
  },
  // 9. the metabolic acidosis of birth (1 h: BE ~-5, lactate 2.2, GLOW 2021): lactate baseline and the unmeasured
  //    anions, in every blood compartment
  acidbase: {
    why: `lactate ${LACT}, unmeasured anions +${UMA_D} mmol/L`,
    apply(M) {
      M.Lactate.lact_baseline = LACT;
      for (const [n, m] of Object.entries(M)) {
        if (!m?.solutes || /^(PL_|UT|MP|URINE$|ECLS)/.test(n)) continue;
        if (typeof m.solutes.lact === "number") m.solutes.lact = LACT;
        if (typeof m.solutes.uma === "number") m.solutes.uma += UMA_D;
      }
    },
  },
  // 10. the chemoreflex defends the age's pCO2 while the levers settle (re-anchored afterwards), as the map lever
  //     does for the pressure; the ventilation reference moves with it so the reflex does not carry the change
  vent: {
    why: `CR_PCO2 set-point ${PCO2_T} while settling, minute_volume_ref x${MV_F}`,
    settle: true,
    apply(M) {
      if (!this._done) { M.Breathing.minute_volume_ref *= MV_F; this._done = true; }
      M.CR_PCO2.set_value = PCO2_T;
    },
  },
  // 11. ventricular timing: the RV activates before the LV (Heart.rv_delay < 0), so the PA pressure rises first and
  //     the duct shunts right-to-left in early systole (prototyping)
  rvdelay: {
    why: `Heart.rv_delay ${RV_DELAY * 1000} ms`,
    apply(M) { M.Heart.rv_delay = RV_DELAY; },
  },
  // 12. lung liquid not yet cleared at 1 h (Lee 1999: FRC 23.1 at 4-6 h vs 24.9 at 24 h): the alveolar unstressed
  //     volume smaller and the alveoli slightly stiffer
  lung: {
    why: `alveolar u_vol x${LUNG_U}, el_base x${LUNG_EL}`,
    apply(M) { for (const n of ["ALL", "ALR"]) { M[n].u_vol *= LUNG_U; M[n].el_base *= LUNG_EL; } },
  },
  // 13. systemic output after birth (catecholamine surge; Agata 1991/1994 LVO ~290 at 12 h): the upper and
  //    lower body (and the systemic conduits) dilate, the organ beds (brain, gut, liver + spleen, kidneys)
  //    keep their 72 h resistance (Agata 1994: organ flows not higher on day 1), and contractility and rate
  //    rise. Starting values from the 2026-10 12 h work; re-tuned here.
  output: {
    why: `systemic resistance x${OUT_SVR} outside the organ beds, chamber el_max x${OUT_EL_MAX} (not COR), heart_rate_ref x${OUT_HR}`,
    apply(M) {
      const beds = new Set(["BR_ART", "BR_CAP", "BR_VEN", "INT_ART", "INT_CAP", "INT_VEN", "LS_ART", "LS_CAP", "LS_VEN", "KID_ART", "KID_CAP", "KID_VEN"]);
      for (const n of model.scaler_config.blood_systemic.resistance) if (!beds.has(n)) M[n].r_factor_scaling_ps = OUT_SVR;
      for (const n of ["LA", "LV", "RAIVCI", "RASVC", "RV"]) M[n].el_max_factor_scaling_ps = OUT_EL_MAX;
      M.Heart.heart_rate_ref *= OUT_HR;
    },
  },
};
const pick = opt("--levers", "all");
const DEFAULT = P.levers ?? ["duct", "pvr", "rv", "kidney", "rq", "map"]; // "output" and "rvdelay" are opt-in (prototyping)
const active = pick === "none" ? [] : pick === "all" ? DEFAULT : pick.split(",");
for (const k of active) if (!LEVERS[k]) { say(`unknown lever ${k}; known: ${Object.keys(LEVERS).join(", ") || "(none yet)"}`); process.exit(1); }

// --- build --------------------------------------------------------------------------------------
const dir = new URL("../model_definitions/", import.meta.url);
const j = JSON.parse(fs.readFileSync(new URL(`${SOURCE}.json`, dir), "utf8"));
// build from the source WITHOUT its interventricular septum (undo its baked free-wall split); add the septum
// to the result afterwards with: node scripts/_add_septum.mjs <scenario>
j.model_definition = removeSeptum(j.model_definition);
const baselineWeight = j.model_definition._baseline_weight;
const eng = await createEngine();
const send = eng.send;
const model = eng.build(j.model_definition);
if (!model?.models) { say(`build of ${SOURCE} failed`); process.exit(1); }
const M = model.models;
eng.calc(60); // the loaded state settles (the Interstitium seeds at 30 s)

let hbChanged = false;
for (const k of active) {
  const r = LEVERS[k].apply(M, model);
  if (r?.hb) hbChanged = true;
  say(`lever ${k}: ${LEVERS[k].why}`);
}
if (hbChanged) M.Blood.calibrate_viscosity_ref();
if (active.length) reseedInterstitium();
// settle in steps; levers flagged `settle` are re-applied in between
const settleLevers = active.filter((k) => LEVERS[k].settle);
for (let t = 0; t < SETTLE; t += 60) { eng.calc(Math.min(60, SETTLE - t)); settleLevers.forEach((k) => LEVERS[k].apply(M, model)); }

// --- re-anchor ----------------------------------------------------------------------------------
const log = [];
reanchorBaroreflex();
eng.calc(60);
reanchorChemoreflex();
reanchorHormonesGlucose();
reseedLactateThermo();
reseedInterstitium();
relearnHeartFunction();
// the ventricular source resistance is a fraction of each ventricle's OWN peak outflow, so it must be
// re-fit for this age: the 1 h RV ejects more than the 72 h RV and would otherwise carry the 72 h
// coefficient (which taxed it ~28 % harder than the 25 % rule intends). Before the final settle, so
// the state this generator saves rests at the coefficient it saves. The RV loses about a third instead of
// the usual 25 %, as at 72 h since the valve timing was set (scripts/_fix_term_valve_timing.mjs: RV sr_ks x1.5).
// The activation settings (Heart.em_delay, act_rise, act_peak, act_peak_rv) come along with the 72 h source.
calibrateSourceResistance(eng, model, { rv: P.rv_sr ?? 0.35, log });
eng.calc(FINAL);
// save at a sinus-node firing: a loaded heart fires on its first step, so the stored volumes belong to
// the phase the cycle restarts in
const H = M.Heart;
for (let i = 0; i < 400; i++) { const b = H._sa_node_timer; eng.calc(model.modeling_stepsize); if (H._sa_node_timer < b) break; }
// bake the scaling layer into the base values (the scaler's groups are absolute, so a scaling stored in the
// file would be wiped by the first scale command in the app)
eng.scale("incorporate", 1);
log.forEach((l) => say("  " + l));

const Mon = M.Monitor;
say(`${NAME}: levers [${active.join(", ") || "none"}]; after ${SETTLE}+${FINAL} s HR ${Mon.heart_rate.toFixed(1)}, ` +
  `MAP ${Mon.abp_pre?.toFixed?.(1) ?? "?"}, SpO2 ${Mon.sao2_pre.toFixed(1)}`);

model.age = AGE / (24 * 365); // years, as the scenario format stores it
model.name = NAME;
model.description = DESCRIPTION;
j.name = NAME;
j.description = DESCRIPTION;
if (j.diagram_definition?.components?.TITLE) j.diagram_definition.components.TITLE.label = P.title; // the caption under the diagram
j.provenance = "script-generated";
j.provenance_note = `derived from ${SOURCE} by scripts/_make_term_transition.mjs --age ${AGE}; reference values in docs/TermTransitionReference.md`;
j.model_definition = serializeState(model);
if (baselineWeight !== undefined) j.model_definition._baseline_weight = baselineWeight;
const text = JSON.stringify(j, null, 2);
JSON.parse(text);
if (WRITE) {
  fs.writeFileSync(new URL(`${NAME}.json`, dir), text);
  const idxUrl = new URL("index.json", dir);
  const idx = JSON.parse(fs.readFileSync(idxUrl, "utf8"));
  if (!idx.includes(NAME)) { idx.splice(1, 0, NAME); fs.writeFileSync(idxUrl, JSON.stringify(idx, null, 2) + "\n"); }
  say(`wrote model_definitions/${NAME}.json`);
} else if (OUT) {
  fs.writeFileSync(OUT, text);
  say(`wrote ${OUT}`);
} else say("dry run (pass --write or --out FILE)");

// --- helpers --------------------------------------------------------------------------------------
// time-average fn() over sec of model time in 20 ms steps (each fn() returns an object of numbers)
function avgOver(sec, fn) {
  const N = Math.round(sec / 0.02), acc = {};
  for (let i = 0; i < N; i++) {
    send("POST", "calc", 0.02);
    const v = fn();
    for (const k in v) acc[k] = (acc[k] ?? 0) + v[k] / N;
  }
  return acc;
}

// Baroreflex: fold the resting effector activity into the base values the effectors act on (the
// engine's own formulas, as scripts/_fix_baro_setpoint.mjs), reset the reflex to neutral and find the
// BR_MAP set-point that gives a mean firing rate of 0.5 at the resting arch pressure.
function reanchorBaroreflex() {
  const EF = ["EF_HR", "EF_SVR", "EF_HEART"];
  const rest = avgOver(20, () => ({ aar: M.AAR.pres, ...Object.fromEntries(EF.map((k) => [k, M[k].effector])) }));
  const mult = {};
  mult["Heart.heart_rate_ref"] = 1 + (M.EF_HR.effector - 1) * M.Heart.ans_sens;
  for (const [n, c] of Object.entries(M)) {
    if (c.model_type !== "HeartChamber" || !c.ans_sens) continue;
    const a = c.ans_activity;
    mult[`${n}.el_max`] = 1 + (a - 1) * c.ans_sens;
    for (const p of ["el_min", "el_k"]) if (c[p] > 0) mult[`${n}.${p}`] = 1 - (a - 1) * c.ans_sens;
  }
  for (const [n, v] of Object.entries(M)) {
    if (v.model_type !== "BloodVessel" || !(v.ans_sens || v.u_vol_ans_sens)) continue;
    const f = 1 + (v.ans_activity - 1) * (v.ans_sens ?? 0);
    if (Math.abs(f - 1) > 1e-9) {
      for (const p of ["r_for", "r_back", "r_k"]) mult[`${n}.${p}`] = f;
      mult[`${n}.el_base`] = Math.pow(f, v.alpha);
    }
    const fu = 1 - (v.ans_activity - 1) * (v.u_vol_ans_sens ?? 0);
    if (Math.abs(fu - 1) > 1e-9) mult[`${n}.u_vol`] = fu;
  }
  for (const [k, f] of Object.entries(mult)) { const [n, p] = k.split("."); M[n][p] *= f; }
  const neutral = {
    "Heart.ans_activity": 1, "Heart.ans_activity_hr": 1, "Circulation.ans_activity": 1, "Circulation.prev_ans_activity": 1,
    "BR_MAP.firing_rate": 0.5, ...Object.fromEntries(EF.flatMap((k) => [[`${k}.effector`, 1], [`${k}.firing_rate`, 0.5]])),
  };
  for (const [n, v] of Object.entries(M)) if ((v.model_type === "BloodVessel" || v.model_type === "HeartChamber") && v.ans_sens) neutral[`${n}.ans_activity`] = 1;
  for (const [k, v] of Object.entries(neutral)) { const [n, p] = k.split("."); if (p in M[n]) M[n][p] = v; }
  const before = M.BR_MAP.set_value;
  M.BR_MAP.set_value = rest.aar;
  for (let it = 0; it < 8; it++) {
    eng.calc(60);
    const d = avgOver(20, () => ({ fr: M.BR_MAP.firing_rate })).fr - 0.5;
    if (Math.abs(d) < 0.002) break;
    M.BR_MAP.set_value += d / (0.5 / (M.BR_MAP.max_value - M.BR_MAP.set_value));
  }
  const maxf = Math.max(...Object.values(mult).map((f) => Math.abs(f - 1)));
  log.push(`baroreflex: resting ${EF.map((k) => `${k} ${rest[k].toFixed(3)}`).join(" ")}, AAR ${rest.aar.toFixed(2)}; ` +
    `folded ${Object.keys(mult).length} base values (max |f-1| ${maxf.toExponential(2)}); BR_MAP.set_value ${before.toFixed(2)} -> ${M.BR_MAP.set_value.toFixed(2)}`);
}

// Chemoreflex: set-points = the resting (time-averaged) inputs, so the firing rates rest at 0.5
function reanchorChemoreflex() {
  const CR = ["CR_PCO2", "CR_PO2", "CR_PH"];
  const a = avgOver(20, () => Object.fromEntries(CR.map((k) => [k, M[M[k].input_model][M[k].input_prop]])));
  for (const k of CR) { const b = M[k].set_value; M[k].set_value = a[k]; log.push(`${k}.set_value ${b} -> ${a[k].toFixed(4)}`); }
}

// Hormones and Glucose: set-points = the resting sensed values
function reanchorHormonesGlucose() {
  const Hm = M.Hormones, G = M.Glucose;
  const a = avgOver(20, () => ({ vol: Hm.sensed_volume, perf: Hm.sensed_perfusion, na: Hm.sensed_na, k: Hm.sensed_k, glu: G.glucose }));
  const pairs = [["volume_setpoint", a.vol], ["perfusion_setpoint", a.perf], ["osmo_na_setpoint", a.na], ["k_setpoint", a.k]];
  for (const [p, v] of pairs) { const b = Hm[p]; Hm[p] = v; log.push(`Hormones.${p} ${b} -> ${v.toFixed(5)}`); }
  const b = G.glucose_setpoint; G.glucose_setpoint = a.glu; log.push(`Glucose.glucose_setpoint ${b} -> ${a.glu.toFixed(4)}`);
}

// Lactate resting site O2 and the Thermoregulation heat-loss trim re-seed themselves after a warm-up
function reseedLactateThermo() {
  const L = M.Lactate, T = M.Thermoregulation;
  L.baseline_captured = false; L.baseline_to2 = {}; L._warmup_counter = 0.0;
  const trim = T.loss_trim;
  T.loss_trim_seeded = false; T._warmup_counter = 0.0;
  log.push(`Lactate baseline_to2 re-captured (${L._warmup_delay} s); Thermoregulation loss_trim ${trim.toFixed(4)} re-seeded`);
}

// Interstitium: re-seed its resting balance (offsets, lymph pressure) at the current state
function reseedInterstitium() {
  const I = M.Interstitium;
  if (!I?.is_enabled) return;
  I.p_offsets = []; I._seed_sums = null; I.isf_volume_rest = I.isf_volume;
}

// HeartFunction: clear the four resting wall-stress set-points and let it learn them at rest
function relearnHeartFunction() {
  const HF = M.HeartFunction;
  const KEYS = ["sigma_es_ref_lv", "sigma_ed_ref_lv", "sigma_es_ref_rv", "sigma_ed_ref_rv"];
  const before = KEYS.map((k) => HF[k].toFixed(2));
  for (const k of KEYS) { HF[k] = 0.0; HF._learn[k] = true; }
  HF._warmup_elapsed = 0.0;
  eng.calc(HF.setpoint_warmup + 5.0);
  log.push(`HeartFunction ${KEYS.join("/")} ${before.join("/")} -> ${KEYS.map((k) => HF[k].toFixed(2)).join("/")}`);
}
