import { BaseModelClass } from "../base_models/BaseModelClass";

/*
Pulmonary oedema: alveolar flooding driven by pulmonary capillary pressure.

Why this model exists
---------------------
    The engine had no lung water at all. Nothing connected pulmonary venous hypertension to gas
    exchange, which left a hole under every lesion that dams the lungs: obstructed TAPVC, a restrictive
    atrial septum in HLHS, mitral stenosis, cor triatriatum. In all of those the hypoxaemia is as much
    oedema as it is reduced pulmonary flow, and the simulator could only produce the second half.

    Rudolph states the mechanism plainly for obstructed pulmonary venous drainage (Congenital Diseases
    of the Heart, 3rd ed, ch 13): "if the veins are obstructed, pulmonary venous pressure becomes
    elevated. If plasma oncotic pressure is exceeded, increased transudation of fluid into the
    pulmonary alveoli will occur; when the rate of fluid accumulation exceeds the ability of lymphatic
    drainage to remove it, pulmonary edema results. This interferes with alveolar ventilation,
    decreasing the Po2 to which the pulmonary arterioles are exposed, with resulting pulmonary
    vasoconstriction."

    That is a closed loop, and it is the point of the model: pressure floods alveoli, flooded alveoli
    stop exchanging gas and are still perfused (shunt), hypoxia constricts the pulmonary arterioles,
    and the constriction reduces flow and so relieves the pressure. Rudolph goes on to say that "a
    balance would be established, but this could readily be upset by changes in pulmonary vascular
    resistance" - which is exactly what makes these patients so unstable, and what a simulator should
    be able to show.

What it does
------------
    A flooded alveolus behaves, for gas exchange, like a collapsed one: it loses its aerated volume,
    its share of the compliance, and its exchange surface, while its blood still flows past it. The
    engine already models precisely that, in Respiration's atelectasis machinery, together with the
    hypoxic-vasoconstriction split of the flooded units' perfusion. So this model does not re-implement
    any of it. It computes a flooded FRACTION per lung and adds it to Respiration's collapsed fraction.

    Per lung, every update interval:

        Pc           the lung's capillary pressure (an *_CAP compartment: LL_CAP, RL_CAP)
        pi_plasma    oncotic_base * albumin / albumin_ref        (the Interstitium / Kidneys law)
        threshold    sigma * pi_plasma + safety_margin
        excess       max(0, Pc - threshold)
        target       fraction_max * excess / (excess + pres_half)
        fraction     relaxes toward target: tau_fill when filling, tau_clear when clearing

    The oncotic term is taken from the blood, not hard-coded, and uses the same law as Interstitium and
    Kidneys, so hypoalbuminaemia lowers the threshold and worsens the oedema as it does in a patient.

    `safety_margin` stands for the lung's interstitial and lymphatic reserve. Alveolar flooding is the
    SECOND stage: fluid first fills the interstitium, where rising interstitial pressure and recruited
    lymph flow buffer it, and only then spills into the alveoli. This model skips straight to the
    alveolar stage and represents the whole buffer as one pressure offset, so it has no interstitial
    oedema and no lung-water volume - see the limitations in docs/PulmonaryEdema.md.

Why not Interstitium
--------------------
    Interstitium already does albumin-driven Starling filtration with lymph drainage, and the lung is
    deliberately not one of its filtration sites. Adding it would be wrong rather than merely risky:
    Interstitium is ONE WELL-MIXED POOL, and lung water is not the same compartment as peripheral
    oedema - a baby can drown in its lungs with dry legs. So the oncotic law is shared and the pool is
    not.

How it writes
-------------
    By DELTA, not by assignment: it adds the change in its own fraction to Respiration.atelectasis_*
    rather than overwriting the field. That way oedema composes with whatever else put units out of
    action - the atelectasis of RDS, a bronchial plug - instead of erasing it, and disabling this model
    hands those units back without disturbing them. Respiration polls the field on its own 15 ms
    interval and applies the gas- and blood-side consequences.

    One interaction has to be handled in the SCENARIO: Respiration's recruitment model (opening and
    closing pressures with hysteresis) acts on any non-zero collapsed fraction, and it would fight a
    fraction written from here. Flooded alveoli are not recruitable in that sense - PEEP redistributes
    alveolar fluid, it does not pop a flooded unit open at an opening pressure - so a scenario using
    this model sets `Respiration.atelectasis_recruitable: false`.
*/

export class PulmonaryEdema extends BaseModelClass {
  // static properties
  static model_type = "PulmonaryEdema";

  constructor(model_ref, name = "") {
    super(model_ref, name);

    // -----------------------------------------------
    // initialize independent properties
    // -----------------------------------------------
    // the capillary compartment whose pressure drives each lung's flooding. Per-lung, so unilateral
    // pulmonary venous obstruction (the mixed Darling types) floods only its own side.
    this.bed_left = "LL_CAP";
    this.bed_right = "RL_CAP";
    this.respiration = "Respiration"; // the model whose collapsed fraction this one adds to

    // oncotic law, shared with Interstitium and Kidneys so one change moves all three
    this.oncotic_base = 18.0; // mmHg — plasma oncotic pressure at albumin_ref
    this.albumin_ref = 25.0;  // g/L
    this.sigma = 0.9;         // albumin reflection coefficient of the pulmonary capillary (high: the
                              // lung's barrier is tighter than the systemic beds' 0.85)
    // the lung's interstitial + lymphatic reserve, as one pressure offset: how far above the oncotic
    // pressure the capillary has to go before fluid reaches the ALVEOLI rather than the interstitium
    this.safety_margin = 4.0; // mmHg

    this.fraction_max = 0.6;  // most of the lung that can flood (1.0 is not survivable, and the
                              // atelectasis machinery degenerates as the open fraction reaches 0)
    this.pres_half = 10.0;    // mmHg of excess pressure that floods half of fraction_max

    // asymmetric kinetics: oedema accumulates in minutes and clears over hours, as lymph carries it
    // away. No neonatal measurement found for either; see docs/PulmonaryEdema.md.
    this.tau_fill = 300.0;    // s — time constant while filling
    this.tau_clear = 3600.0;  // s — time constant while clearing

    // -----------------------------------------------
    // initialize dependent properties
    // -----------------------------------------------
    this.fraction_left = 0.0;   // flooded fraction of the left lung (0..fraction_max)
    this.fraction_right = 0.0;
    this.target_left = 0.0;     // the fraction the current pressure would eventually flood
    this.target_right = 0.0;
    this.pres_cap_left = 0.0;   // left capillary pressure (mmHg)
    this.pres_cap_right = 0.0;
    this.pres_excess_left = 0.0;  // how far it exceeds the flooding threshold (mmHg)
    this.pres_excess_right = 0.0;
    this.pres_threshold = 0.0;  // sigma * oncotic_plasma + safety_margin (mmHg)
    this.oncotic_plasma = 0.0;  // plasma oncotic pressure from the blood's albumin (mmHg)

    // -----------------------------------------------
    // initialize local properties (preceded with _)
    // -----------------------------------------------
    this._bed_left = null;
    this._bed_right = null;
    this._resp = null;
    this._written_left = 0.0;  // the fraction this model has already added to Respiration
    this._written_right = 0.0;
    this._update_interval = 0.015; // s — the same cadence Respiration itself updates on
    this._update_counter = 0.0;
  }

  init_model(args = {}) {
    super.init_model(args);
    const models = this._model_engine.models;
    this._bed_left = models[this.bed_left] || null;
    this._bed_right = models[this.bed_right] || null;
    this._resp = models[this.respiration] || null;

    // Adopt whatever fraction the definition carries as ALREADY WRITTEN. A scenario serialized while
    // flooded saves both this model's fraction_* and Respiration's atelectasis_*, which already
    // includes it - but _written_* is a local and does not survive. Starting it at zero makes the first
    // update post the whole fraction a second time, doubling the oedema on every reload. (Found by the
    // probe: a scenario built at SpO2 71 reloaded at 41.)
    this._written_left = this.fraction_left;
    this._written_right = this.fraction_right;

    this._is_initialized = true;
  }

  // plasma oncotic pressure from albumin, the Interstitium / Kidneys law
  _oncotic(albumin) {
    return this.oncotic_base * ((albumin ?? this.albumin_ref) / this.albumin_ref);
  }

  // the fraction one lung's pressure would eventually flood
  _target(bed) {
    const pc = bed?.pres ?? 0.0;
    const excess = pc - this.pres_threshold;
    if (!(excess > 0.0)) return { pc, excess: 0.0, target: 0.0 };
    return { pc, excess, target: (this.fraction_max * excess) / (excess + this.pres_half) };
  }

  // relax a fraction toward its target over the appropriate time constant
  _relax(fraction, target, dt) {
    const tau = target > fraction ? this.tau_fill : this.tau_clear;
    if (!(tau > 0.0)) return target;
    const f = fraction + ((target - fraction) * dt) / tau;
    return Math.min(Math.max(f, 0.0), this.fraction_max);
  }

  calc_model() {
    const resp = this._resp;
    if (!resp) return;

    this._update_counter += this._t;
    if (this._update_counter < this._update_interval) return;
    const dt = this._update_counter;
    this._update_counter = 0.0;

    // ----- the flooding threshold, from the blood's own albumin -----
    // taken from the left bed, falling back to the right: both see the same arterial plasma
    const albumin =
      this._bed_left?.solutes?.albumin ?? this._bed_right?.solutes?.albumin ?? this.albumin_ref;
    this.oncotic_plasma = this._oncotic(albumin);
    this.pres_threshold = this.sigma * this.oncotic_plasma + this.safety_margin;

    // ----- per lung: pressure -> target -> lagged fraction -----
    const l = this._target(this._bed_left);
    const r = this._target(this._bed_right);
    this.pres_cap_left = l.pc;
    this.pres_cap_right = r.pc;
    this.pres_excess_left = l.excess;
    this.pres_excess_right = r.excess;
    this.target_left = l.target;
    this.target_right = r.target;
    this.fraction_left = this._relax(this.fraction_left, l.target, dt);
    this.fraction_right = this._relax(this.fraction_right, r.target, dt);

    // ----- hand the change to Respiration as a delta -----
    // Adding the delta rather than assigning the fraction lets the oedema compose with any other cause
    // of collapsed units instead of erasing it, and lets this model be disabled cleanly.
    const d_left = this.fraction_left - this._written_left;
    const d_right = this.fraction_right - this._written_right;
    if (d_left !== 0.0) {
      resp.atelectasis_left = Math.min(Math.max(resp.atelectasis_left + d_left, 0.0), resp.atelectasis_max);
      this._written_left = this.fraction_left;
    }
    if (d_right !== 0.0) {
      resp.atelectasis_right = Math.min(Math.max(resp.atelectasis_right + d_right, 0.0), resp.atelectasis_max);
      this._written_right = this.fraction_right;
    }
  }
}
