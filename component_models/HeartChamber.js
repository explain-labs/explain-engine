import { TimeVaryingElastance } from "../base_models/TimeVaryingElastance";
import { mix_blood_in } from "../helpers/BloodMixing";

// This class represents a blood time-varying elastance model, which is a subclass of the TimeVaryingElastance class.
// This class adds functionality to handle blood-specific properties such as temperature, viscosity, solute and drug concentrations.
export class HeartChamber extends TimeVaryingElastance {
  // static properties
  static model_type = "HeartChamber";

  constructor(model_ref, name = "") {
    super(model_ref, name);

    // initialize independent properties unique to a HeartChamber
    this.temp = 37.0; // blood temperature (dgs C)
    this.viscosity = 6.0; // blood viscosity (centipoise, cP = mPa·s)
    this.solutes = {}; // dictionary holding all solutes
    this.drugs = {}; // dictionary holding all drug concentrations
    this.ans_sens = 1.0; // sensitivity of this blood time varying elastance for autonomic control. 0.0 is no effect, 1.0 is full effect
    this.ans_activity = 1.0; // activiaty of the ans
    this.el_max_mob_factor = 1.0; // contractility factor from the myocardial oxygen balance model (Mob); 1.0 = no effect
    this.el_max_drug_factor = 1.0; // contractility (inotropy) factor from the Drugs PK/PD model; 1.0 = no effect
    this.el_min_drug_factor = 1.0; // lusitropy (diastolic relaxation) factor from the Drugs PK/PD model; <1.0 = better relaxation, 1.0 = no effect

    // load-induced contractility factors written by the HeartFunction model (1.0 = no effect, NOT reset each step)
    this.el_max_load_factor = 1.0; // acute, reversible contractility depression from high wall stress (afterload mismatch / over-dilation)
    this.el_max_remodel_factor = 1.0; // chronic remodeling change in contractility (maladaptive decline)
    this.el_k_remodel_factor = 1.0; // chronic remodeling change in diastolic stiffness (concentric stiffening)
    this.u_vol_remodel_factor = 1.0; // chronic remodeling change in unstressed volume (eccentric cavity dilation)

    // Source resistance (Shroff et al. 1985, doi 10.1152/ajpheart.1985.249.2.H358; Mynard et al. 2012):
    // an ejecting ventricle develops less pressure than the same muscle would at the same volume while
    // standing still, because shortening velocity costs force (force-velocity relation). The recoil
    // pressure is therefore lowered in proportion to the chamber's own outflow:
    //
    //   p = p_elastance · (1 − sr_ks · Q_out),   Q_out = flow through its outflow valves (mL/s)
    //
    // Without it a ventricle ejects as if the muscle were isometric: the flow jumps to its peak as soon
    // as the valve opens, instead of rising to a mid-systolic dome. sr_ks is a patient property, in
    // s/mL, calibrated so a chamber loses a fixed fraction of its pressure at its own peak outflow
    // (scripts/_fix_source_resistance.mjs); 0 = off, the chamber behaves as before.
    this.sr_ks = 0.0; // source-resistance coefficient (s/mL)

    // Scaling layer for sr_ks. Only the scaling layer: sr_ks is a calibration coefficient, not an
    // intervention target, and ModelScaler must be able to scale it (it multiplies an absolute flow
    // in mL/s, so a rescaled body needs a rescaled coefficient). House convention for the name and
    // for the additive composition below; `incorporate` bakes it into sr_ks.
    this.sr_ks_factor_scaling_ps = 1.0; // persistent scaling factor for the source-resistance coefficient

    // initialize dependent properties unique to a HeartChamber
    this.sr_q_out = 0.0; // current outflow through this chamber's own outflow valves (mL/s)
    this.sr_ks_eff = 0.0; // calculated source-resistance coefficient (s/mL)
    this.to2 = 0.0; // total oxygen concentration (mmol/l)
    this.tco2 = 0.0; // total carbon dioxide concentration (mmol/l)
    this.ph = -1.0; // ph (unitless)
    this.pco2 = -1.0; // pco2 (mmHg)
    this.po2 = -1.0; // po2 (mmHg)
    this.so2 = -1.0; // o2 saturation
    this.hco3 = -1.0; // bicarbonate concentration (mmol/l)
    this.be = -1.0; // base excess (mmol/l)

    // local variables
    this._sr_valves = null; // cached references to this chamber's outflow valves
    this._sr_version = -1; // _models_version the cache was resolved at
  }

  // this method overrides calc_model to measure the chamber's own outflow before the pressure is
  // calculated from it (see sr_ks above)
  calc_model() {
    if (this.sr_ks > 0.0) {
      // the outflow valves: HeartValves leaving this chamber for something that is not a heart chamber
      // (so an atrioventricular valve does not count as the atrium's ejection). Cached and re-resolved
      // when the engine's model set may have changed, as Resistor does with its own references.
      const version = this._model_engine._models_version;
      if (this._sr_valves === null || this._sr_version !== version) {
        this._sr_valves = Object.values(this._model_engine.models).filter(
          (m) =>
            m.constructor?.model_type === "HeartValve" &&
            m.comp_from === this.name &&
            !(this._model_engine.models[m.comp_to] instanceof HeartChamber)
        );
        this._sr_version = version;
      }
      // the previous step's forward flow (this step's is not known until the valve runs), in mL/s
      let _q = 0.0;
      for (const v of this._sr_valves) if (v.flow > 0.0) _q += v.flow;
      this.sr_q_out = _q * 1000.0;
    } else {
      this.sr_q_out = 0.0;
    }

    // call the parent method to calculate the elastances, volumes and pressure
    super.calc_model();
  }

  // the method overrides 'recoil_at' of the TimeVaryingElastance class to lower the developed pressure
  // in proportion to the chamber's own ejection (see sr_ks above). The interventricular septum evaluates
  // a free wall at a shifted volume through this method, so it sees the same correction.
  recoil_at(vol) {
    const _p = super.recoil_at(vol);
    if (!(this.sr_ks > 0.0)) return _p;
    this.sr_ks_eff = this.sr_ks + (this.sr_ks_factor_scaling_ps - 1.0) * this.sr_ks;
    return _p * (1.0 - this.sr_ks_eff * this.sr_q_out);
  }
  // this method overrides the calc_elastances method of the 
  calc_elastances() {    
    // calculate the elastances and non-linear elastance incorporating the factors
    //  β-adrenergic receptors dominate in the myocardium
    
    // diastolic modulation: relaxation factors, drug lusitropy and the ANS (B1 receptor activation ->
    // lusitropic effect). It scales the whole diastolic curve, the linear el_min and the non-linear el_k,
    // so it keeps working when a chamber's diastolic stiffness is (partly) quadratic
    const el_min_mod =
          (this.el_min_factor - 1)
        + (this.el_min_factor_ps - 1)
        + (this.el_min_factor_scaling_ps - 1)
        + (this.el_min_drug_factor - 1)   // drug lusitropy (Drugs PK/PD): <1 lowers the stiffness = better relaxation
        - (this.ans_activity - 1) * this.ans_sens
    this.el_min_eff = this.el_min * (1 + el_min_mod)

    // ans influences ANS systolic function B1 receptor activation -> positive intropic effect
    this.el_max_eff = this.el_max
        + (this.el_max_factor - 1) * this.el_max
        + (this.el_max_factor_ps - 1) * this.el_max
        + (this.el_max_factor_scaling_ps - 1) * this.el_max
        + (this.el_max_mob_factor - 1) * this.el_max
        + (this.el_max_drug_factor - 1) * this.el_max    // drug inotropy (Drugs PK/PD model)
        + (this.el_max_load_factor - 1) * this.el_max    // acute load-induced contractility depression (HeartFunction)
        + (this.el_max_remodel_factor - 1) * this.el_max // chronic remodeling contractility change (HeartFunction)
        + (this.ans_activity - 1) * this.el_max * this.ans_sens

    this.el_k_eff = this.el_k
        + (this.el_k_factor - 1) * this.el_k
        + (this.el_k_factor_ps - 1) * this.el_k
        + (this.el_k_factor_scaling_ps - 1) * this.el_k
        + (this.el_k_remodel_factor - 1) * this.el_k     // chronic remodeling diastolic stiffening (HeartFunction)
        + el_min_mod * this.el_k                         // the diastolic modulation above

    // the ANS and drug lusitropy terms subtract, so the sum could fall below zero: an elastance can't be
    // negative (it would give a negative diastolic pressure)
    if (this.el_min_eff < 0.0) this.el_min_eff = 0.0;
    if (this.el_k_eff < 0.0) this.el_k_eff = 0.0;

    // make sure that el_max is not smaller than el_min
    if (this.el_max_eff < this.el_min_eff) {
      this.el_max_eff = this.el_min_eff;
    }

    // reset the non persistent factors
    this.el_min_factor = 1.0;
    this.el_max_factor = 1.0;
    this.el_k_factor = 1.0;
  }

  // override calc_volumes to incorporate the chronic eccentric-dilation remodeling factor (HeartFunction)
  calc_volumes() {
    this.u_vol_eff = this.u_vol
        + (this.u_vol_factor - 1) * this.u_vol
        + (this.u_vol_factor_ps - 1) * this.u_vol
        + (this.u_vol_factor_scaling_ps - 1) * this.u_vol
        + (this.u_vol_remodel_factor - 1) * this.u_vol; // chronic eccentric cavity dilation (HeartFunction)
    // the factor layers add up and can take the sum below zero; an unstressed volume can't be negative
    if (this.u_vol_eff < 0.0) this.u_vol_eff = 0.0;

    // reset the non persistent factors
    this.u_vol_factor = 1.0;
  }

  // the method overrides the 'volume_in' method of the TimeVaryingElastance class and
  // mixes the incoming blood composition (see helpers/BloodMixing.js)
  volume_in(dvol, comp_from) {
    // call the parent method from the TimeVaryingElastance class to update the volume
    super.volume_in(dvol, comp_from);

    // mix to2, tco2, solutes, drugs and temperature by the incoming volume fraction (viscosity follows Hb, see Blood)
    mix_blood_in(this, dvol, comp_from);
  }
}
