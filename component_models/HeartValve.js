import { Resistor } from "../base_models/Resistor";
import { K_BERNOULLI, jet_velocity } from "../helpers/Orifice";

// A heart valve with leaflets that take time to open and close, after Mynard et al. 2012
// (Int J Numer Method Biomed Eng 28:626, doi 10.1002/cnm.1466). The valve is an orifice whose area
// follows the pressure difference, not a one-way resistor that switches at Δp = 0:
//
//   leaflet state   dζ/dt = k_vo · (1 − ζ) · Δp   (Δp > 0, opening)
//                   dζ/dt = k_vc · ζ · Δp          (Δp < 0, closing)     Δp in Pa, k in 1/(Pa·s)
//   effective area  A = (A_max − A_min)·ζ + A_min,  A_max = open_frac · π·(d/2)²
//   flow            Δp = B·|Q|·Q + L·dQ/dt + r_visc·Q,  B = ρ/(2A²) (helpers/Orifice.js),
//                                                       L = ρ·l_eff/A
//
// What this buys over the switching resistor: the flow is a state with momentum, so ejection
// decelerates instead of being cut off at Δp = 0, the pulmonary valve closes after the aortic one
// (the A2–P2 split), and `velocity` is a real Doppler read-out. Lesions become geometry: a stenosis
// is a smaller `diameter` or `open_frac`, regurgitation is `a_min_frac` > 0, atresia is `no_flow`.
//
// `diameter` 0 keeps the inherited one-way resistor (Resistor.calc_flow with no_back_flow), so a
// scenario that carries no valve geometry behaves exactly as before.
export class HeartValve extends Resistor {
  // static properties
  static model_type = "HeartValve";

  constructor(model_ref, name = "") {
    // call the constructor of the parent class
    super(model_ref, name);

    // initialize independent properties
    this.diameter = 0.0; // annulus diameter (mm); 0 = the inherited one-way resistor
    this.open_frac = 1.0; // fraction of the annulus area open at ζ = 1 (effective orifice / annulus)
    this.a_min_frac = 0.0; // leak area as a fraction of A_max (0 = competent, > 0 = regurgitant)
    this.k_vo = 0.0; // opening rate coefficient (1/(Pa·s)), Mynard Table III
    this.k_vc = 0.0; // closing rate coefficient (1/(Pa·s))
    this.l_eff = 0.0; // effective length of the blood column moved with the valve (m)
    this.r_visc = 0.0; // optional linear (viscous) resistance in series (mmHg·s/L)

    // non-persistent property factors. These factors reset to 1.0 after each model step
    this.diameter_factor = 1.0; // non-persistent annulus diameter factor

    // persistent property factors. These factors are persistent and do not reset
    this.diameter_factor_ps = 1.0; // persistent annulus diameter factor

    // scaling factors
    this.diameter_factor_scaling_ps = 1.0; // persistent scaling factor for the annulus diameter

    // initialize dependent properties
    this.zeta = 0.0; // leaflet state, 0 = closed … 1 = fully open
    this.area_eff = 0.0; // effective orifice area (m²)
    this.velocity = 0.0; // Q / A_eff through the orifice (m/s): the Doppler velocity
    this.gradient = 0.0; // p_from − p_to (mmHg)

    // local variables
    this.diameter_eff = 0.0; // calculated annulus diameter (mm)
    this.b_eff = 0.0; // calculated Bernoulli coefficient (mmHg·s²/L²)
    this.l_valve = 0.0; // calculated inertance at the current area (mmHg·s²/L)
  }

  calc_flow() {
    // a valve without geometry keeps the inherited one-way resistor behaviour
    if (!(this.diameter > 0.0)) return super.calc_flow();

    // incorporate all factors influencing the annulus diameter
    this.diameter_eff =
      this.diameter +
      (this.diameter_factor - 1) * this.diameter +
      (this.diameter_factor_ps - 1) * this.diameter +
      (this.diameter_factor_scaling_ps - 1) * this.diameter;

    // reset the non persistent factors
    this.diameter_factor = 1.0;

    // get the pressure of the volume containing compartments and incorporate the external pressures
    const _p1_t = this._comp_from.pres + this.p1_ext;
    const _p2_t = this._comp_to.pres + this.p2_ext;

    // reset the external pressures
    this.p1_ext = 0.0;
    this.p2_ext = 0.0;

    // the pressure difference drives both the leaflets and the flow
    const dp = _p1_t - _p2_t;
    this.gradient = dp;

    // a closed connection holds the leaflets shut and carries no flow
    if (this.no_flow || this.no_flow_ext) {
      this.flow = 0.0;
      this.zeta = 0.0;
      this.area_eff = 0.0;
      this.velocity = 0.0;
      return;
    }

    // move the leaflets: they open while the valve is driven forward and close while it is driven
    // back, both at a rate proportional to the pressure difference (Mynard eq. 5-6)
    const _dp_pa = dp * 133.322; // mmHg -> Pa
    if (_dp_pa > 0.0) this.zeta += this.k_vo * (1.0 - this.zeta) * _dp_pa * this._t;
    else this.zeta += this.k_vc * this.zeta * _dp_pa * this._t;
    // the closing term is multiplicative, so a shut valve's leaflet state decays towards zero without
    // ever reaching it. Below a millionth of the annulus the orifice carries nothing measurable, so it
    // is treated as shut: it keeps denormal numbers out of the arithmetic and out of a saved state.
    this.zeta = this.zeta > 1.0 ? 1.0 : this.zeta > 1e-6 ? this.zeta : 0.0;

    // the orifice area at the current leaflet position, and the Bernoulli and inertial coefficients
    // that belong to it (both grow as the opening narrows)
    const _r_m = this.diameter_eff * 0.0005; // mm diameter -> m radius
    const _a_max = this.open_frac * Math.PI * _r_m * _r_m;
    const _a_min = this.a_min_frac * _a_max;
    const _area = (_a_max - _a_min) * this.zeta + _a_min;
    this.area_eff = _area;

    // a shut, competent valve carries no flow at all
    if (!(_area > 1e-12)) {
      this.flow = 0.0;
      this.velocity = 0.0;
      this.b_eff = 0.0;
      this.l_valve = 0.0;
      return;
    }

    const _b = K_BERNOULLI / (_area * _area); // mmHg per (L/s)²
    const _l = (1060.0 * this.l_eff) / _area / 133.322 / 1000.0; // ρ·l/A: Pa·s²/m³ -> mmHg·s²/L
    this.b_eff = _b;
    this.l_valve = _l;

    // semi-implicit flow update, as Resistor._calc_inertial_flow: dp = (B·|f0| + r_visc)·f + L·(f − f0)/dt,
    // with the quadratic term linearised at the previous flow. Unconditionally stable for the valve itself.
    const _f0 = this.flow;
    const _r = _b * Math.abs(_f0) + this.r_visc;
    let _f;
    if (_l > 0.0) {
      const _a = this._t / _l;
      _f = (_f0 + _a * dp) / (1.0 + _a * _r);
    } else {
      // without inertance the quasi-steady orifice law dp = B·|f|·f + r_visc·f, solved exactly
      _f =
        (Math.sign(dp) * (2.0 * Math.abs(dp))) /
        (this.r_visc + Math.sqrt(this.r_visc * this.r_visc + 4.0 * _b * Math.abs(dp)));
    }

    this.flow = _f;
    // no Doppler read-out through a shut valve: Q/A of a vanishing area is numerical noise
    this.velocity = this.zeta > 0.05 ? jet_velocity(_b, _f) : 0.0;

    // update the volumes of the connected components but do not remove the volume which could not be
    // removed from the upstream component (to prevent volume loss)
    if (_f > 0.0) {
      const vol_not_removed = this._comp_from.volume_out(_f * this._t);
      this._comp_to.volume_in(_f * this._t - vol_not_removed, this._comp_from);
    } else if (_f < 0.0) {
      const vol_not_removed = this._comp_to.volume_out(-_f * this._t);
      this._comp_from.volume_in(-_f * this._t - vol_not_removed, this._comp_to);
    }
  }
}
