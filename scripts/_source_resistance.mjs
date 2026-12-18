// Calibrate the ventricular source resistance (HeartChamber.sr_ks) on a LIVE built model.
//
// An ejecting ventricle develops less pressure than the same muscle would standing still, because
// shortening velocity costs force (Shroff et al. 1985, doi 10.1152/ajpheart.1985.249.2.H358; Mynard
// et al. 2012). HeartChamber lowers its recoil pressure by (1 - sr_ks * Q_out), with Q_out the flow
// through its own outflow valves in mL/s. sr_ks therefore carries the units of 1/flow and cannot be
// stated size-free; what IS size-free is the FRACTION of its developed pressure a ventricle loses at
// its own peak outflow:
//
//   sr_ks = fraction / peak outflow
//
// Peak outflow depends on sr_ks, so this is a fixed point, reached here by iteration on the live
// model. The fractions are a model choice (LV 13 %, RV 25 %); their ORDER is not — Mynard's Table I
// gives a coefficient about five times larger for the RV than for the LV (its exponent is misprinted,
// so only the ratio is usable). See scripts/_fix_heart_valves.mjs and docs/HeartValve.md.
//
// Why the generators call this instead of relying on ModelScaler's `heart_source_resistance` group:
// the group scales sr_ks inversely with weight, which holds the coefficient dimensionally right but
// not the fraction, because peak outflow per kg is not constant across development (scaling the term
// neonate's coefficient to 0.65 kg gives 8.27e-3, the re-fit 6.82e-3, 21 % apart). A generated
// scenario should rest at the fraction, so it re-fits.

const VALVES = { LV: ["LV_AA", "LV_PA"], RV: ["RV_PA", "RV_AA"] };

// Peak forward outflow (mL/s) of each ventricle over `beats` beats of the live model.
function peakOutflow(eng, model, chambers, beats) {
  const M = model.models;
  const dt = model.modeling_stepsize;
  const q = Object.fromEntries(chambers.map((c) => [c, 0]));
  let n = 0;
  while (n < beats) {
    eng.calc(dt);
    for (const ch of chambers) {
      let f = 0;
      for (const v of VALVES[ch]) if (M[v] && M[v].flow > 0) f += M[v].flow;
      if (f * 1000.0 > q[ch]) q[ch] = f * 1000.0;
    }
    if (M.Heart.ncc_ventricular === 1) n++;
  }
  return q;
}

// Fit sr_ks on the live model and leave it applied. Returns { LV, RV } (absent chambers omitted).
// `settle` seconds run between iterations so each measurement is of a heart that has accepted the
// previous coefficient; 30 s is enough (the change is beat-to-beat, not a controller).
export function calibrateSourceResistance(eng, model, opts = {}) {
  const { lv = 0.13, rv = 0.25, settle = 30, beats = 4, iterations = 6, tol = 0.005, log } = opts;
  const M = model.models;
  const frac = { LV: lv, RV: rv };
  const chambers = ["LV", "RV"].filter((c) => M[c] && M[c].sr_ks !== undefined);
  if (!chambers.length) return {};

  // What the physics uses is sr_ks_EFF, the base through its scaling layer. A generator that has
  // rescaled the body has already written that layer (ModelScaler's `heart_source_resistance`), so the
  // fit targets the effective value and divides back into the base — otherwise the layer multiplies the
  // fitted coefficient a second time, the ventricle is over-taxed, the fixed point runs away upward,
  // and `incorporate` then bakes the inflated base (seen at 24 wk: 6.8e-3 fitted, 0.117 stored).
  const layer = Object.fromEntries(chambers.map((c) => [c, M[c].sr_ks_factor_scaling_ps ?? 1.0]));
  let ks = Object.fromEntries(chambers.map((c) => [c, (M[c].sr_ks || 0) * layer[c]]));
  for (let i = 0; i < iterations; i++) {
    for (const ch of chambers) M[ch].sr_ks = ks[ch] / layer[ch];
    eng.calc(settle);
    const q = peakOutflow(eng, model, chambers, beats);
    const next = {};
    let moved = 0;
    for (const ch of chambers) {
      // a chamber that does not eject (atresia, a disabled side) keeps its coefficient
      next[ch] = q[ch] > 0 ? frac[ch] / q[ch] : ks[ch];
      if (next[ch] > 0) moved = Math.max(moved, Math.abs(next[ch] - ks[ch]) / next[ch]);
    }
    ks = next;
    if (moved < tol) break;
  }
  for (const ch of chambers) M[ch].sr_ks = ks[ch] / layer[ch];

  if (log) {
    log.push(
      `source resistance re-fit: ` +
        chambers.map((ch) => `${ch} ${(frac[ch] * 100).toFixed(0)} % of its pressure at peak outflow (ks ${ks[ch].toExponential(3)} s/mL)`).join(", ") +
        (chambers.length === 2 ? `; RV/LV coefficient ratio ${(ks.RV / ks.LV).toFixed(1)}` : "")
    );
  }
  return ks;
}
