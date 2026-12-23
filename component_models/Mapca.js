import { BaseModelClass } from "../base_models/BaseModelClass";
import { orifice_b, jet_velocity } from "../helpers/Orifice";

/*
One major aortopulmonary collateral artery (MAPCA).

Why this model exists
---------------------
    In pulmonary atresia with a ventricular septal defect the lungs may be supplied, wholly or in part,
    by collateral arteries that arise from the descending thoracic aorta (or its branches) and run to
    the hilum, where they join intrapulmonary arteries. They are remnants of the fetal segmental
    arteries between the dorsal aorta and the lung buds, which normally regress once the sixth arch
    forms the central pulmonary arteries (Rudolph, Congenital Diseases of the Heart, 3rd ed., ch. 14).
    Patients have two to five of them, median four, supplying a median of 15 of the 20 lung segments
    (Reddy 1995, doi 10.1016/S0022-5223(95)70305-5).

    What a collateral does to the circulation is set by its lumen:
      - Unobstructed, it carries systemic arterial pressure straight into the lung. Flow is limited only
        by the pulmonary vascular resistance, which is why large MAPCAs flood the lungs as that
        resistance falls and load the left ventricle into failure within weeks.
      - Narrowed - at its origin from the aorta or along its course - it limits the flow and protects
        the lung from systemic pressure, at the price of cyanosis. Stenoses are seldom significant in
        the newborn, but they develop and progress with age (Rudolph ch. 14).
    So the lumen is the parameter a teacher wants to move, and it is given here in millimetres, as an
    angiogram or CT measures it, not as a resistance.

What it does
------------
    The collateral is one resistor from `comp_from` (the descending aorta) to `comp_to` (an
    intrapulmonary artery), which this model owns as a component and rewrites every step:
        viscous:    Hagen-Poiseuille over the vessel - a cylinder of `diameter` over its length, with an
                    optional stenotic segment of `stenosis_diameter` over `stenosis_length`;
        convective: the Bernoulli loss B·Q² at the narrowest lumen, B = K/A_eff², A_eff = Cd·A (see
                    helpers/Orifice). The resistor solves r·Q + B·Q² exactly per step.
    The velocity read-out is the jet velocity that Bernoulli term implies, which is the continuity
    velocity through the vena contracta: the number a Doppler of the collateral would show.

    Set `diameter` to 0 to occlude the collateral (ligation, coil occlusion, or unifocalization that
    takes it out of the aorta): the resistor is sealed and the outputs read zero.

Not modelled
------------
    Dual supply within a segment (a collateral that also connects to a native pulmonary artery) is
    represented only as far as both feed the same lung artery compartment. The lung is two compartments
    (left and right), so a collateral supplies a whole lung, not one lobe; several collaterals to one
    lung act in parallel. The thickening and tortuosity collaterals acquire with age, and the pulmonary
    vascular disease that systemic pressure causes over months, are not computed.
*/

const PA_S_PER_M3_TO_MMHG_S_PER_L = 0.00000750062;
const RESISTANCE_PREFACTOR = (8.0 / Math.PI) * PA_S_PER_M3_TO_MMHG_S_PER_L;
const RESISTANCE_NO_FLOW = 1e8;

export class Mapca extends BaseModelClass {
  // static properties
  static model_type = "Mapca";

  constructor(model_ref, name = "") {
    super(model_ref, name);

    // -----------------------------------------------
    // independent properties
    // -----------------------------------------------
    this.resistor = ""; // name of the Resistor component (comp_from -> comp_to) this model drives
    this.diameter = 3.0; // lumen of the collateral (mm); 0 = occluded
    this.length = 25.0; // from the aortic origin to the hilum (mm)
    this.stenosis_diameter = 0.0; // lumen of a stenotic segment (mm); 0 = no stenosis
    this.stenosis_length = 3.0; // length of that segment (mm)
    // Vena-contracta contraction at the narrowest lumen (Cd, 0..1): a smooth vessel narrows like a
    // funnel (~0.9, as the duct); a discrete origin stenosis is closer to a sharp-edged ridge (~0.65)
    this.discharge_coeff = 0.9;

    // -----------------------------------------------
    // dependent properties (recomputed each step)
    // -----------------------------------------------
    this.diameter_min = 0.0; // narrowest lumen (mm)
    this.viscosity = 6.0; // blood viscosity (cP), from the upstream compartment
    this.res = 0.0; // viscous resistance (mmHg·s/L)
    this.bernoulli_b = 0.0; // orifice coefficient B = K/A_eff² (mmHg·s²/L²)
    this.flow = 0.0; // flow through the collateral (L/s), +ve = aorta -> lung
    this.velocity = 0.0; // jet velocity at the narrowest lumen (m/s), signed with the flow
    this.pres_drop = 0.0; // pressure drop along the collateral (mmHg)
    this.velocity_peak = 0.0; // peak jet velocity over the previous beat (m/s), the systolic Doppler peak
    this.velocity_min = 0.0; // lowest jet velocity over the previous beat (m/s), the end-diastolic Doppler value

    // -----------------------------------------------
    // local references (preceded with _)
    // -----------------------------------------------
    this._res = null;
    this._heart = null; // for the beat boundary of the per-beat velocity envelope
    this._prev_ncc = -1;
    this._beat_max = -Infinity;
    this._beat_min = Infinity;
  }

  init_model(args = {}) {
    super.init_model(args);
    this._res = this._model_engine.models[this.resistor] ?? null;
    this._heart = this._model_engine.models["Heart"] ?? null;
  }

  // latch the per-beat velocity envelope when the ventricular counter restarts (a new beat)
  _track_beat() {
    const ncc = this._heart ? this._heart.ncc_ventricular : 0;
    if (ncc < this._prev_ncc && this._beat_max > -Infinity) {
      this.velocity_peak = this._beat_max;
      this.velocity_min = this._beat_min;
      this._beat_max = -Infinity;
      this._beat_min = Infinity;
    }
    this._prev_ncc = ncc;
    if (this.velocity > this._beat_max) this._beat_max = this.velocity;
    if (this.velocity < this._beat_min) this._beat_min = this.velocity;
  }

  // Poiseuille for a uniform cylinder: R = 8·μ·L / (π·r⁴); diameter and length in mm, viscosity in cP
  calc_resistance(diameter, length, viscosity) {
    if (diameter <= 0.0 || length <= 0.0) return 0.0;
    const r_m = diameter * 0.0005;
    const r2 = r_m * r_m;
    return (RESISTANCE_PREFACTOR * viscosity * 0.001 * length * 0.001) / (r2 * r2);
  }

  calc_model() {
    const res = this._res;
    if (!res) return;
    this.viscosity = res._comp_from?.viscosity ?? 6.0;

    const d = this.diameter;
    const ds = this.stenosis_diameter > 0.0 ? Math.min(this.stenosis_diameter, d) : d;
    this.diameter_min = d > 0.0 ? ds : 0.0;
    if (!(d > 0.0) || !(ds > 0.0)) {
      // occluded
      res.no_flow = true;
      res.r_for = res.r_back = RESISTANCE_NO_FLOW;
      res.r_k = 0.0;
      this.res = RESISTANCE_NO_FLOW;
      this.bernoulli_b = 0.0;
      this.flow = this.velocity = this.pres_drop = 0.0;
      this._track_beat();
      return;
    }
    res.no_flow = false;

    const l_s = ds < d ? Math.min(Math.max(this.stenosis_length, 0.0), this.length) : 0.0;
    const r = this.calc_resistance(d, this.length - l_s, this.viscosity) + this.calc_resistance(ds, l_s, this.viscosity);
    const b = orifice_b(ds, this.discharge_coeff);
    this.res = r;
    this.bernoulli_b = b;
    res.r_for = r;
    res.r_back = r;
    res.r_k = b;

    const q = res.flow;
    this.flow = q;
    this.velocity = jet_velocity(b, q);
    this.pres_drop = r * q + b * q * Math.abs(q);
    this._track_beat();
  }
}
