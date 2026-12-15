import { BaseModelClass } from "../base_models/BaseModelClass";

// The interventricular septum: direct (parallel) interaction between the left and right ventricle.
//
// Each ventricle is a free wall plus the shared septum. The septum's position is one number, the septal
// deflection volume vol_spt (L): positive = bulging into the RV (normal, LV pressure is higher), negative =
// bulging into the LV (the flattened / D-shaped septum of pulmonary hypertension). Every step the septum
// finds the vol_spt where it is in force balance (Smith, Chase et al. 2004, Med Eng Phys 26:131):
//
//   P_lvf(V_lv - vol_spt) - P_rvf(V_rv + vol_spt) = E_spt * (vol_spt - u_vol)
//
// P_lvf / P_rvf are the LV and RV chamber pressure laws (TimeVaryingElastance.recoil_at, plus each chamber's
// external pressure), applied to the volume the free wall holds. The septal elastance E_spt follows the LV
// free wall: it is (1 - gain) / gain times the free wall's current stiffness, so the right-to-left cross-talk
// gain dP_lv/dP_rv (isovolumic LV) is gain_rl in systole and gain_rl_dia in diastole (blended by the LV
// activation), and it tracks every contractility / relaxation / drug / ANS change of the LV. gain_rl defaults
// to 0.146, measured in systole by Maughan, Sunagawa & Sagawa 1987 (Am J Physiol 253:H1381). gain_rl_dia
// defaults to 0.33, the direct diastolic gain dLVEDP/dRVEDP measured with series interaction held constant by
// Slinker, Goto & LeWinter 1989 (Am J Physiol 256:H567). Their gain includes the pericardium; with the slack
// pericardium of the shipped scenarios the septum carries all of it.
//
// The septum must step AFTER the LV and RV and BEFORE the heart valves: it corrects the ventricles'
// pres_in / pres of the current step, which the valves then read.
export class Septum extends BaseModelClass {
  // static properties
  static model_type = "Septum";

  constructor(model_ref, name = "") {
    super(model_ref, name);

    // independent properties
    this.lv = "LV"; // name of the left ventricle
    this.rv = "RV"; // name of the right ventricle
    this.gain_rl = 0.146; // right-to-left systolic cross-talk gain dP_lv/dP_rv (unitless, 0 < gain < 1)
    this.gain_rl_dia = 0.33; // right-to-left diastolic cross-talk gain dLVEDP/dRVEDP (unitless, 0 < gain < 1); < 0 = same as gain_rl
    this.u_vol = 0.0; // septal deflection at zero transseptal pressure (L)

    // septal stiffness factors (on E_spt): non-persistent, persistent, persistent scaling
    this.el_factor = 1.0;
    this.el_factor_ps = 1.0;
    this.el_factor_scaling_ps = 1.0;

    // dependent properties
    this.vol_spt = 0.0; // septal deflection volume (L), + = into the RV, - = into the LV
    this.pres_trans = 0.0; // transseptal pressure P_lv - P_rv (mmHg)
    this.el_spt = 0.0; // septal elastance used this step (mmHg/L)
    this.lv_vol_fw = 0.0; // volume held by the LV free wall (L)
    this.rv_vol_fw = 0.0; // volume held by the RV free wall (L)
    this.iterations = 0; // Newton iterations used this step

    // local properties
    this._lv = null;
    this._rv = null;
  }

  init_model(args = []) {
    super.init_model(args);
    this._lv = this._model_engine.models[this.lv] || null;
    this._rv = this._model_engine.models[this.rv] || null;

    // the septum corrects the ventricles' pressure of the current step, so it has to step after both
    const order = Object.keys(this._model_engine.models);
    const me = order.indexOf(this.name);
    if (this._lv && this._rv && (order.indexOf(this.lv) > me || order.indexOf(this.rv) > me)) {
      console.warn(`${this.name}: must step after ${this.lv} and ${this.rv}; the septum will lag one step.`);
    }
    this._is_initialized = true;
  }

  calc_model() {
    const lv = this._lv;
    const rv = this._rv;
    // single-ventricle hearts (or a disabled ventricle): no septal interaction
    if (!lv || !rv || !lv.is_enabled || !rv.is_enabled) {
      this.vol_spt = 0.0;
      return;
    }

    // external (pericardial/thoracic) pressure each ventricle saw this step
    const ext_l = lv.pres - lv.pres_in;
    const ext_r = rv.pres - rv.pres_in;

    // septal stiffness: a multiple of the LV free wall's current stiffness, which sets the cross-talk gain.
    // The multiple goes from its diastolic to its systolic value with the LV activation, so a relaxed septum
    // can be relatively softer (it flattens easily) than a contracting one.
    const clamp = (x) => Math.min(Math.max(x, 1e-6), 1 - 1e-6);
    const g_sys = clamp(this.gain_rl);
    const g_dia = clamp(this.gain_rl_dia < 0.0 ? this.gain_rl : this.gain_rl_dia);
    const r_sys = (1 - g_sys) / g_sys;
    const r_dia = (1 - g_dia) / g_dia;
    const ratio = r_dia + (r_sys - r_dia) * lv.act_factor;
    const el_mod =
      1.0 +
      (this.el_factor - 1) +
      (this.el_factor_ps - 1) +
      (this.el_factor_scaling_ps - 1);
    const el_spt = Math.max(ratio * lv.stiffness_at(lv.vol - this.vol_spt) * el_mod, 0.0);

    // force balance: septal deflection for the current ventricular volumes
    const { x, iterations } = this.solve(lv.vol, rv.vol, this.vol_spt, el_spt, ext_l, ext_r);
    this.iterations = iterations;
    this.vol_spt = x;
    this.el_spt = el_spt;

    // the ventricles' pressure is their free wall's pressure at the volume it holds
    this.lv_vol_fw = lv.vol - x;
    this.rv_vol_fw = rv.vol + x;
    lv.pres_in = lv.recoil_at(this.lv_vol_fw);
    lv.pres = lv.pres_in + ext_l;
    rv.pres_in = rv.recoil_at(this.rv_vol_fw);
    rv.pres = rv.pres_in + ext_r;
    this.pres_trans = lv.pres - rv.pres;

    // reset the non-persistent factor
    this.el_factor = 1.0;
  }

  // septal deflection x (L) where P_lv - P_rv = el_spt * (x - u_vol), for ventricular volumes v_lv / v_rv.
  // f(x) is monotonic decreasing, so Newton from x0 (the previous position) converges in 1-2 iterations.
  // No side effects: also used by probes to measure the cross-talk gains.
  solve(v_lv, v_rv, x0, el_spt, ext_l = 0.0, ext_r = 0.0) {
    const lv = this._lv;
    const rv = this._rv;
    let x = x0;
    let i = 0;
    for (; i < 20; i++) {
      const f =
        lv.recoil_at(v_lv - x) + ext_l - (rv.recoil_at(v_rv + x) + ext_r) - el_spt * (x - this.u_vol);
      const fp = -(lv.stiffness_at(v_lv - x) + rv.stiffness_at(v_rv + x) + el_spt);
      if (fp > -1e-9) break; // all walls slack: leave the septum where it is
      const dx = -f / fp;
      x += dx;
      if (Math.abs(dx) < 1e-12) break;
    }
    return { x, iterations: i };
  }
}
