import { BaseModelClass } from "../base_models/BaseModelClass";
import { orifice_b, jet_velocity } from "../helpers/Orifice";

/*
The anomalous pulmonary venous channel.

Why this model exists
---------------------
    In total anomalous pulmonary venous connection (TAPVC) the pulmonary veins never reach the left
    atrium. They meet in a confluence behind the heart and drain into the systemic venous system
    instead, so the left heart is filled only by an obligatory right-to-left atrial shunt and the whole
    pulmonary venous return has to travel down one abnormal channel.

    That channel is the lesion. Rudolph (Congenital Diseases of the Heart, 3rd ed, ch 13) organises the
    anomaly by where it goes - supracardiac, cardiac, infracardiac, mixed - but insists that the thing
    which decides the patient's fate is how NARROW it is: "the degree of obstruction of the pulmonary
    venous trunk connecting the pulmonary veins to the systemic veins is one of the most important
    determinants of the hemodynamic effects and clinical manifestations of the anomaly."

    The two faces of the lesion follow from that one number. Because mixing is complete in the right
    atrium, pulmonary and systemic arterial saturations are equal, so arterial saturation is a pure
    read-out of Qp:Qs:

      - A WIDE channel lets pulmonary vascular resistance fall normally after birth. Qp:Qs becomes
        large, and saturation rises with it to 85-88 % (Rudolph; up to 92 % in older children). A
        comfortable blue baby with pulmonary overcirculation, often not diagnosed for weeks.
      - A NARROW channel dams the lungs. Pulmonary venous pressure rises, fluid transudates, and the
        oedema drives alveolar hypoxia on top of passive and reactive pulmonary arterial hypertension.
        Qp FALLS, so saturation falls with it, and pulmonary artery pressure exceeds aortic. This is the
        neonatal surgical emergency, and the one lesion in the duct/foramen-ovale catalogue that
        prostaglandin does not help.

    Rerouting the pulmonary venous return needs no model at all - the scenario simply re-points the
    PV_LA resistor at a systemic vein. What needs a model is the obstruction, because a raw resistance
    is not something anybody measures. An echocardiographer measures a LUMEN and a VELOCITY, and the
    bedside rule is a velocity: suspect obstruction above about 0.5 m/s in the vertical vein, or when
    the normal pulsatile pulmonary venous pattern is lost. This model turns a lumen in millimetres into
    both a resistance and that velocity, so the lever and the read-out are the two things the echo lab
    actually works with.

What it does
------------
    It owns the re-pointed pulmonary venous resistor and rewrites it every step as a quadratic stenosis
    element, exactly as Pda does for the duct:

        dP = res * Q + B * Q^2

    The channel is two segments in series, which is how Rudolph describes the anatomy. In the
    supracardiac type the confluence drains through an ascending vertical vein into the left innominate
    vein and then the superior vena cava; the vertical vein is characteristically pinched where it
    passes between the left bronchus and the left pulmonary artery. So:

      - a WIDE run of `diameter` over (length - stenosis_length): the confluence and the unpinched
        part of the vertical and innominate veins;
      - a NARROWED segment of `diameter_stenosis` over `stenosis_length`: the pinch.

    Rudolph notes both patterns - "occasionally the vertical vein and left innominate vein are somewhat
    narrowed along the whole length; rarely, there may be an obstruction at the junction" - so the
    narrowing is a segment of adjustable length rather than a knife-edge hole. Set diameter_stenosis
    equal to diameter for an unobstructed channel; the two segments then behave as one tube.

    The viscous loss of both segments is Hagen-Poiseuille (fourth power of the radius), and the
    convective loss is a Bernoulli orifice at the narrowest point. The quadratic term is folded into the
    resistor's linear resistance as a flow-dependent B*|Q_prev| with r_k left at zero - the
    semi-implicit linearisation Pda uses. That is not a style choice: the engine's explicit r_k*Q_prev^2
    term diverges whenever the viscous resistance falls below 2*sqrt(B*dP), and a wide venous channel is
    far below it.

Parameters as an echocardiographer would measure them
-----------------------------------------------------
    `diameter` and `diameter_stenosis` are lumens in mm, and `velocity_doppler` is the jet the probe
    sees. Because B = K/A_eff^2, the modified-Bernoulli jet and the continuity velocity Q/A_eff are the
    same number, so the read-out is honest across the whole range instead of only near the stenosis.

    Expect the EFFECTIVE hydraulic diameter that reproduces a given patient to be larger than the
    anatomic diameter measured by echo. The model has no pressure recovery, so it charges the full
    orifice loss where a real vein gives part of it back downstream. Coarctation.diameter_open carries
    the same caveat for the same reason (4.6 mm standing for a 1.9 mm anatomic isthmus).

Not modelled
------------
    The consequences of the obstruction, which live elsewhere: pulmonary oedema is PulmonaryEdema's
    job, and the reactive rise in pulmonary vascular resistance is the pulmonary bed's. This model is
    only the pipe. It also has no opinion about WHERE the channel goes - it drives whatever endpoints
    its resistor names, so the same class serves the supracardiac, cardiac and infracardiac types, and
    partial anomalous drainage too.
*/

// unit conversions and Poiseuille prefactors, as in Pda
const PA_S_PER_M3_TO_MMHG_S_PER_L = 0.00000750062;
const RESISTANCE_PREFACTOR = (8.0 / Math.PI) * PA_S_PER_M3_TO_MMHG_S_PER_L;
const CONICAL_RESISTANCE_PREFACTOR = (8.0 / (3.0 * Math.PI)) * PA_S_PER_M3_TO_MMHG_S_PER_L;
const RESISTANCE_NO_FLOW = 1e8;

export class PulmonaryVenousConnection extends BaseModelClass {
  // static properties
  static model_type = "PulmonaryVenousConnection";

  constructor(model_ref, name = "") {
    super(model_ref, name);

    // -----------------------------------------------
    // initialize independent properties
    // -----------------------------------------------
    // the resistor this model drives. The scenario re-points it at a systemic vein (for the
    // supracardiac type via the innominate vein, the upper-body venous pool); this model never
    // changes comp_from/comp_to itself, it only sets the resistance.
    this.resistor = "PV_LA";
    // the compartment the channel starts at, used for viscosity and the pressure gradient. Empty =
    // take it from the resistor's own resolved inlet.
    this.inlet = "PV";
    // The compartment it empties INTO, which is what makes this lesion one Darling type rather than
    // another: a systemic vein for the supracardiac and infracardiac types, the right atrium itself
    // for the cardiac type. The model only needs it for the outlet pressure, and would manage without
    // it by reading the resistor's resolved comp_to - but naming it here is what lets anything else
    // know the route, which a resolved object reference does not survive serialization to tell. Empty
    // = fall back on the resistor.
    this.outlet = "";

    // Defaults describe an UNOBSTRUCTED wide channel, so a bare instance is harmless and the
    // scenario only has to narrow it. See the calibration table in docs/PulmonaryVenousConnection.md:
    // at this lesion's high pulmonary flow an 8 mm channel costs a few mmHg and runs at ~1 m/s, while
    // 3.0 mm reproduces Rudolph's moderately obstructed patient and 2.5 mm his severe one.
    this.diameter = 8.0;           // lumen of the unpinched channel (mm)
    this.diameter_stenosis = 8.0;  // lumen of the narrowed segment (mm); = diameter when unobstructed
    this.length = 40.0;            // whole run, confluence -> systemic vein (mm)
    this.stenosis_length = 8.0;    // length of the narrowed segment (mm)
    // vena-contracta area / anatomic area at the narrowest point. A pinched vein is a smooth,
    // gradual narrowing rather than a sharp-edged hole, so this sits at the high end (Orifice.js:
    // ~0.6-0.65 sharp-edged hole, ~0.9 smooth funnel).
    this.discharge_coeff = 0.8;
    this.viscosity = 6.0;          // blood viscosity (cP), read from the inlet compartment each step

    // factor layers, so interventions and scaling compose (see ARCHITECTURE.md §7a)
    this.diameter_factor = 1.0;
    this.diameter_factor_ps = 1.0;
    this.diameter_factor_scaling_ps = 1.0;
    this.diameter_stenosis_factor = 1.0;
    this.diameter_stenosis_factor_ps = 1.0;
    this.diameter_stenosis_factor_scaling_ps = 1.0;

    // -----------------------------------------------
    // initialize dependent properties
    // -----------------------------------------------
    this.diameter_eff = 0.0;           // channel lumen after the factor layers (mm)
    this.diameter_stenosis_eff = 0.0;  // narrowed lumen after the factor layers (mm)
    this.res = 0.0;                    // viscous resistance of the whole channel (mmHg·s/L)
    this.bernoulli_b = 0.0;            // orifice coefficient B = K/A_eff² (mmHg·s²/L²)
    this.flow = 0.0;                   // flow down the channel (L/s); +ve = pulmonary veins -> systemic
    this.pres_in = 0.0;                // pressure at the confluence (mmHg) = the pulmonary venous pressure
    this.pres_out = 0.0;               // pressure in the receiving systemic vein (mmHg)
    this.pres_gradient = 0.0;          // pres_in - pres_out (mmHg), the obstruction's own gradient
    this.velocity = 0.0;               // bulk mean velocity in the narrowed segment, Q/A (m/s)
    this.velocity_doppler = 0.0;       // jet velocity from the Bernoulli term, Q/A_eff (m/s)
    this.velocity_doppler_max = 0.0;   // peak of velocity_doppler over the previous beat (m/s)
    this.velocity_doppler_min = 0.0;   // minimum of velocity_doppler over the previous beat (m/s)
    this.pres_gradient_max = 0.0;      // peak gradient over the previous beat (mmHg)

    // -----------------------------------------------
    // initialize local properties (preceded with _)
    // -----------------------------------------------
    this._res = null;    // the Resistor this model drives
    this._inlet = null;  // the confluence compartment (viscosity and inlet pressure)
    this._outlet = null; // the compartment it empties into (outlet pressure)
    this._heart = null;  // Heart, for the beat boundary of the per-beat envelope
    this._beat_jmax = -Infinity;
    this._beat_jmin = Infinity;
    this._beat_gmax = -Infinity;
    this._beat_n = 0;
    this._prev_ncc = -1;
  }

  init_model(args = {}) {
    super.init_model(args);
    this._res = this._model_engine.models[this.resistor] || null;
    this._inlet = (this.inlet && this._model_engine.models[this.inlet]) || null;
    this._outlet = (this.outlet && this._model_engine.models[this.outlet]) || null;
    this._heart = this._model_engine.models["Heart"] || null;
    this._is_initialized = true;
  }

  // the effective lumen of a diameter after its three factor layers, additively against the base as
  // the house convention requires: d_eff = d + (f-1)*d + (f_ps-1)*d + (f_scaling_ps-1)*d
  _effective(base, f, f_ps, f_scaling_ps) {
    const d = base + (f - 1.0) * base + (f_ps - 1.0) * base + (f_scaling_ps - 1.0) * base;
    return d > 0.0 ? d : 0.0;
  }

  // latch the per-beat envelope when the ventricular activation counter restarts (a new beat), as
  // Pda does, so the read-outs are beat measurements rather than instantaneous samples
  _track_beat() {
    const ncc = this._heart?.ncc_ventricular ?? -1;
    if (ncc < this._prev_ncc && this._beat_n > 0) {
      this.velocity_doppler_max = this._beat_jmax;
      this.velocity_doppler_min = this._beat_jmin;
      this.pres_gradient_max = this._beat_gmax;
      this._beat_jmax = -Infinity;
      this._beat_jmin = Infinity;
      this._beat_gmax = -Infinity;
      this._beat_n = 0;
    }
    this._prev_ncc = ncc;
    const j = this.velocity_doppler;
    if (j > this._beat_jmax) this._beat_jmax = j;
    if (j < this._beat_jmin) this._beat_jmin = j;
    if (this.pres_gradient > this._beat_gmax) this._beat_gmax = this.pres_gradient;
    this._beat_n += 1;
  }

  calc_model() {
    const res_model = this._res;
    // no resistor named, or a configuration without the channel: do nothing rather than dereference null
    if (!res_model) return;

    // viscosity from the confluence, falling back to the resistor's resolved inlet; tracks
    // haematocrit changes automatically
    const inlet = this._inlet ?? res_model._comp_from ?? null;
    this.viscosity = inlet?.viscosity ?? 6.0;

    // ----- geometry -----
    const d_ch = this._effective(
      this.diameter, this.diameter_factor, this.diameter_factor_ps, this.diameter_factor_scaling_ps);
    // the narrowed segment is never wider than the channel it sits in
    const d_st = Math.min(
      this._effective(
        this.diameter_stenosis, this.diameter_stenosis_factor, this.diameter_stenosis_factor_ps,
        this.diameter_stenosis_factor_scaling_ps),
      d_ch);
    this.diameter_eff = d_ch;
    this.diameter_stenosis_eff = d_st;

    // ----- pressures and flow (read before the resistor is rewritten) -----
    this.flow = res_model.flow;
    this.pres_in = inlet?.pres ?? 0.0;
    this.pres_out = (this._outlet ?? res_model._comp_to)?.pres ?? 0.0;
    this.pres_gradient = this.pres_in - this.pres_out;

    // ----- atretic channel: seal it -----
    // A common pulmonary vein that never connected has no lumen at all. Everything below degenerates
    // (fourth-power divisions, the Bernoulli sqrt), so take it as a special case.
    if (d_st <= 0.0) {
      res_model.no_flow = true;
      res_model.r_for = RESISTANCE_NO_FLOW;
      res_model.r_back = RESISTANCE_NO_FLOW;
      res_model.r_k = 0.0;
      this.res = RESISTANCE_NO_FLOW;
      this.bernoulli_b = 0.0;
      this.velocity = 0.0;
      this.velocity_doppler = 0.0;
      this._track_beat();
      return;
    }
    res_model.no_flow = false;

    // ----- viscous loss: the wide run plus the narrowed segment -----
    // The transition between them is charged as a cone, so a focal pinch and a channel narrowed along
    // its whole length both come out right rather than only the first.
    const l_st = Math.min(Math.max(this.stenosis_length, 0.0), this.length);
    const l_ch = this.length - l_st;
    const res =
      (l_ch > 0.0 ? this.calc_resistance(d_ch, l_ch, this.viscosity) : 0.0) +
      (l_st > 0.0 ? this.calc_resistance(d_st, l_st, this.viscosity) : 0.0);
    this.res = res;

    // ----- convective loss at the vena contracta of the narrowest point -----
    const b = orifice_b(d_st, this.discharge_coeff) || RESISTANCE_NO_FLOW;
    this.bernoulli_b = b;

    // Semi-implicit linearisation of B*Q²: fold it into the linear resistance as B*|Q_prev|, so the
    // resistor solves flow = dP/(res + B*|Q_prev|). At steady state this reproduces dP = res*Q + B*Q²
    // exactly, and unlike the engine's explicit r_k*Q_prev² term it is unconditionally stable. The
    // explicit form cannot be used here: an unobstructed venous channel's viscous resistance is far
    // below 2*sqrt(B*dP). Keep r_k = 0. (Same reasoning as Pda; see its calc_model.)
    const r_bernoulli = b * Math.abs(res_model.flow);
    res_model.r_for = res + r_bernoulli;
    res_model.r_back = res + r_bernoulli;
    res_model.r_k = 0.0;

    // ----- velocity read-outs -----
    // The jet from the Bernoulli term alone: B*Q² (mmHg) = ½ρv². Because B = K/A_eff², this is exactly
    // the continuity velocity Q/A_eff through the vena contracta, so no viscous loss is attributed to
    // velocity. Signed by the flow, so a transient reversal reads as one.
    this.velocity_doppler = jet_velocity(b, res_model.flow);

    // bulk mean velocity through the anatomic lumen of the narrowed segment (Q/A), for reference
    const r_m = d_st * 0.0005;
    const area = Math.PI * r_m * r_m;
    this.velocity = area > 0.0 ? (res_model.flow * 1.0e-3) / area : 0.0;

    this._track_beat();
  }

  calc_resistance(diameter, length = 40.0, viscosity = 6.0) {
    // Poiseuille's law for a uniform cylinder: R = (8 · μ · L) / (π · r⁴)
    // diameter (mm), length (mm), viscosity (cP).
    if (diameter <= 0.0 || length <= 0.0) return RESISTANCE_NO_FLOW;

    const n_pas = viscosity * 0.001; // cP → Pa·s
    const length_m = length * 0.001; // mm → m
    const r_m = diameter * 0.0005;   // mm/2 → m
    const r2 = r_m * r_m;
    const r4 = r2 * r2;
    return (RESISTANCE_PREFACTOR * n_pas * length_m) / r4;
  }

  calc_conical_resistance(d1, d2, length = 10.0, viscosity = 6.0) {
    // Hagen-Poiseuille integrated over a linearly tapered cone:
    //   R = (8 · μ · L) / (3 · π) · (r1² + r1·r2 + r2²) / (r1³ · r2³)
    // diameters (mm), length (mm), viscosity (cP).
    if (d1 <= 0.0 || d2 <= 0.0 || length <= 0.0) return RESISTANCE_NO_FLOW;

    const n_pas = viscosity * 0.001;
    const length_m = length * 0.001;
    const r1 = d1 * 0.0005;
    const r2 = d2 * 0.0005;
    const numerator = r1 * r1 + r1 * r2 + r2 * r2;
    const denominator = r1 * r1 * r1 * r2 * r2 * r2;
    return (CONICAL_RESISTANCE_PREFACTOR * n_pas * length_m * numerator) / denominator;
  }
}
